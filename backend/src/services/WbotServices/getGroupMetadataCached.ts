import { WASocket as AnyWASocket, GroupMetadata } from "baileys";
import { LRUCache } from "lru-cache";
import cacheLayer from "../../libs/cache";
import logger from "../../utils/logger";

const GROUP_META_TTL_MS = Number(
  process.env.GROUP_META_TTL_MS || 5 * 60 * 1000
);
const GROUP_META_CACHE_MAX = Number(process.env.GROUP_META_CACHE_MAX || 5000);
const GROUP_META_MIN_INTERVAL_MS = Number(
  process.env.GROUP_META_MIN_INTERVAL_MS || 250
);
const GROUP_META_REDIS_ENABLED =
  String(process.env.GROUP_META_REDIS_ENABLED || "true").toLowerCase() !==
  "false";

type GroupMetaCacheItem = { data: GroupMetadata; timestamp: number };

const groupMetaCache = new LRUCache<string, GroupMetaCacheItem>({
  max: GROUP_META_CACHE_MAX,
  ttl: GROUP_META_TTL_MS,
  allowStale: false,
  updateAgeOnGet: true
});
const groupMetaInFlight = new Map<string, Promise<GroupMetadata>>();
const groupMetaLastCall = new Map<string, number>();
const groupMetaGate = new Map<string, Promise<void>>();

const buildGroupMetaKey = (wbotId: number | undefined, jid: string) =>
  `wbot:groupmeta:${String(wbotId ?? "0")}:${jid}`;

const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

const isRateLimitError = (err: any) => {
  const msg = String(err?.message || err || "").toLowerCase();
  const name = String(err?.name || "").toLowerCase();
  const status = (err?.output?.statusCode || err?.status || err?.code) as
    | number
    | string
    | undefined;
  return (
    msg.includes("rate-overlimit") ||
    msg.includes("rate limit") ||
    name.includes("ratelimit") ||
    status === 429
  );
};

export async function getGroupMetadataCached(
  wbot: AnyWASocket & { id?: number; store?: any },
  jid: string,
  opts?: { ensureParticipants?: boolean }
): Promise<GroupMetadata> {
  const redisKey = buildGroupMetaKey(wbot.id, jid);

  const mem = groupMetaCache.get(redisKey);
  const now = Date.now();
  if (mem && now - mem.timestamp < GROUP_META_TTL_MS) {
    if (opts?.ensureParticipants && !mem.data?.participants?.length) {
      // força refresh
    } else {
      return mem.data;
    }
  }

  const inFlight = groupMetaInFlight.get(redisKey);
  if (inFlight) return inFlight;

  const fetcher = (async () => {
    if (GROUP_META_REDIS_ENABLED && !opts?.ensureParticipants) {
      try {
        const cached = await cacheLayer.get(redisKey);
        if (cached) {
          try {
            const parsed = JSON.parse(cached) as GroupMetadata;
            groupMetaCache.set(redisKey, {
              data: parsed,
              timestamp: Date.now()
            });
            return parsed;
          } catch {}
        }
      } catch (e) {
        logger.warn?.(
          `Falha ao ler cache Redis para ${jid}: ${e?.message || e}`
        );
      }
    }

    const maxAttempts = 5;
    let attempt = 0;
    let lastErr: any;
    while (attempt < maxAttempts) {
      attempt++;
      try {
        const sessionKey = `wbot:${String(wbot.id ?? "0")}`;
        const prev = groupMetaGate.get(sessionKey) || Promise.resolve();
        const gated = prev
          .catch(() => {})
          .then(async () => {
            const last = groupMetaLastCall.get(sessionKey) || 0;
            const now = Date.now();
            const wait = Math.max(0, GROUP_META_MIN_INTERVAL_MS - (now - last));
            if (wait > 0) await sleep(wait);
            groupMetaLastCall.set(sessionKey, Date.now());
          });
        groupMetaGate.set(sessionKey, gated);
        await gated;

        let metadata;
        try {
          // Tentar usar store.fetchGroupMetadata primeiro (para Baileys)
          if ((wbot as any)?.store?.fetchGroupMetadata) {
            metadata = await (wbot as any).store.fetchGroupMetadata(jid, wbot);
          }
          // Se não tiver store ou retornar null, usar wbot.groupMetadata
          if (!metadata && wbot.groupMetadata) {
            metadata = await wbot.groupMetadata(jid);
          }
          // Se ainda não tiver metadata, lançar erro
          if (!metadata) {
            throw new Error(`groupMetadata returned null/undefined for ${jid}`);
          }
        } catch (metadataError: any) {
          // Se for WhatsMeow e falhar, retornar metadados mínimos em vez de lançar erro
          if ((wbot as any)?.provider === "whatsmeow") {
            logger.warn?.(
              `Falha ao buscar metadados do grupo ${jid} via WhatsMeow, retornando metadados mínimos: ${metadataError?.message || metadataError}`
            );
            metadata = {
              id: jid,
              subject: jid.split("@")[0],
              size: 0,
              participants: [],
              creation: 0,
              owner: "",
              desc: "",
              restrict: false,
              announce: false
            } as GroupMetadata;
          } else {
            throw metadataError;
          }
        }

        groupMetaCache.set(redisKey, { data: metadata, timestamp: Date.now() });

        if (GROUP_META_REDIS_ENABLED && !opts?.ensureParticipants) {
          try {
            const lean = {
              id: metadata.id,
              subject: metadata.subject,
              size: metadata.size
            } as Partial<GroupMetadata> as GroupMetadata;
            const payload = JSON.stringify(lean);
            if (payload.length < 32 * 1024) {
              await cacheLayer.set(
                redisKey,
                payload,
                "EX",
                Math.floor(GROUP_META_TTL_MS / 1000)
              );
            }
          } catch (e) {
            logger.warn?.(
              `Falha ao gravar cache Redis para ${jid}: ${e?.message || e}`
            );
          }
        }
        return metadata;
      } catch (error) {
        lastErr = error;
        const rate = isRateLimitError(error);
        if (!rate && attempt >= 2) break;
        const base = 400 * Math.pow(2, attempt - 1);
        const jitter = Math.floor(Math.random() * 150);
        const wait = Math.min(10000, base + jitter);
        logger.error(
          `Falha ao buscar metadados do grupo ${jid} (tentativa ${attempt}/${maxAttempts})${
            rate ? " por rate limit" : ""
          }: ${error?.message || error}. Aguardando ${wait}ms para retry.`
        );
        await sleep(wait);
      }
    }

    logger.error(
      `Não foi possível obter metadados do grupo após várias tentativas (${jid}): ${
        lastErr?.message || lastErr
      }`
    );
    throw lastErr;
  })();

  groupMetaInFlight.set(redisKey, fetcher);
  try {
    const result = await fetcher;
    if (opts?.ensureParticipants && !result?.participants?.length) {
      try {
        const full = (await wbot.groupMetadata(jid)) as GroupMetadata;
        groupMetaCache.set(redisKey, { data: full, timestamp: Date.now() });
        return full;
      } catch {}
    }
    return result;
  } finally {
    groupMetaInFlight.delete(redisKey);
  }
}

export async function invalidateGroupMetadata(
  wbotId: number | undefined,
  jid: string
) {
  const key = buildGroupMetaKey(wbotId, jid);
  groupMetaCache.delete(key);
  if (GROUP_META_REDIS_ENABLED) {
    try {
      await cacheLayer.del(key);
    } catch (e) {
      logger.warn?.(
        `Falha ao invalidar cache Redis para ${jid}: ${e?.message || e}`
      );
    }
  }
}
