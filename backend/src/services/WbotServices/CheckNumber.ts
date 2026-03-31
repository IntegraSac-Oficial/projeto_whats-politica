import AppError from "../../errors/AppError";
import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import { getWbot } from "../../libs/wbot";
import { delay } from "baileys";
import logger from "../../utils/logger";
import cache from "../../libs/cache";

// Cache local em memória apenas para metadados de grupo (menos frequente)
const groupMetadataCache = new Map<
  string,
  {
    metadata: any;
    timestamp: number;
  }
>();

// TTL e configurações
const CACHE_TTL = 30 * 60 * 1000; // 30 minutos em ms
const CACHE_TTL_SECONDS = 30 * 60; // 30 minutos em segundos (para Redis)
const MAX_RETRIES = 5;
const RETRY_DELAY = 2000;

// Prefixo para chaves de cache no Dragonfly/Redis
const CONTACT_CHECK_PREFIX = "contact:check:";

/**
 * @param wbot
 * @param jid
 * @returns
 */
const getGroupMetadataWithRetry = async (
  wbot: any,
  jid: string
): Promise<any> => {
  const cacheEntry = groupMetadataCache.get(jid);
  const now = Date.now();

  if (cacheEntry && now - cacheEntry.timestamp < CACHE_TTL) {
    return cacheEntry.metadata;
  }

  let lastError;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      await delay(Math.random() * 500);

      const metadata = await wbot.groupMetadata(jid);

      groupMetadataCache.set(jid, {
        metadata,
        timestamp: Date.now()
      });

      return metadata;
    } catch (error) {
      lastError = error;

      if (error.data === 429) {
        logger.warn(
          `checkNumber: Rate limit ao buscar metadados do grupo ${jid}, tentativa ${attempt + 1
          }/${MAX_RETRIES}`
        );
        const backoffTime = RETRY_DELAY * Math.pow(2, attempt);
        await delay(backoffTime);
      } else {
        await delay(1000);
      }
    }
  }

  logger.error(
    `Falha após ${MAX_RETRIES} tentativas ao buscar metadados do grupo ${jid}`
  );
  throw lastError;
};

export const normalizeNumber = (number: string): string => {
  const digits = number.replace(/\D/g, "");

  if (digits.startsWith("55")) {
    const afterCountryCode = digits.substring(2);

    if (afterCountryCode.length >= 10) {
      const ddd = afterCountryCode.substring(0, 2);

      if (
        afterCountryCode.length === 10 &&
        afterCountryCode.charAt(2) !== "9"
      ) {
        return `55${ddd}9${afterCountryCode.substring(2)}`;
      }
    }
  } else if (digits.length === 10 || digits.length === 11) {
    if (digits.length === 10) {
      const ddd = digits.substring(0, 2);
      const number = digits.substring(2);
      return `55${ddd}9${number}`;
    } else if (digits.length === 11) {
      return `55${digits}`;
    }
  }

  return digits;
};

/**
 * Helper para buscar do cache distribuído (Dragonfly/Redis)
 */
const getContactFromCache = async (
  normalizedNumber: string,
  companyId: number
): Promise<{ exists: boolean; jid: string } | null> => {
  try {
    const cacheKey = `${CONTACT_CHECK_PREFIX}${normalizedNumber}:${companyId}`;
    const cached = await cache.get(cacheKey);

    if (cached) {
      const data = JSON.parse(cached);
      return data;
    }
  } catch (error) {
    logger.debug(`Erro ao buscar cache de contato: ${error.message}`);
  }
  return null;
};

/**
 * Helper para salvar no cache distribuído (Dragonfly/Redis)
 */
const setContactInCache = async (
  normalizedNumber: string,
  companyId: number,
  exists: boolean,
  jid: string
): Promise<void> => {
  try {
    const cacheKey = `${CONTACT_CHECK_PREFIX}${normalizedNumber}:${companyId}`;
    const data = JSON.stringify({ exists, jid, timestamp: Date.now() });
    await cache.set(cacheKey, data, "EX", CACHE_TTL_SECONDS);
  } catch (error) {
    logger.debug(`Erro ao salvar cache de contato: ${error.message}`);
  }
};

const CheckContactNumber = async (
  number: string,
  companyId: number,
  isGroup: boolean = false
): Promise<string> => {
  const wahtsappList = await GetDefaultWhatsApp(companyId);
  const wbot = getWbot(wahtsappList.id);

  let numberArray;

  if (isGroup) {
    try {
      const grupoMeta = await getGroupMetadataWithRetry(wbot, number);
      numberArray = [
        {
          jid: grupoMeta.id,
          exists: true
        }
      ];
    } catch (error) {
      logger.error(`Erro ao verificar grupo ${number}: ${error.message}`);
      throw new AppError(
        "Não foi possível verificar este grupo. Tente novamente mais tarde."
      );
    }
  } else {
    const normalizedNumber = normalizeNumber(number);

    // Verificar cache distribuído (Dragonfly/Redis)
    const cachedContact = await getContactFromCache(normalizedNumber, companyId);

    if (cachedContact) {
      if (cachedContact.exists) {
        return cachedContact.jid.split("@")[0];
      }
      throw new AppError("Este número não está cadastrado no whatsapp");
    }

    try {
      const jid = `${normalizedNumber}@s.whatsapp.net`;

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          numberArray = await wbot.onWhatsApp(jid);
          break;
        } catch (error) {
          if (error.data === 429 || error.message?.includes("rate")) {
            logger.warn(
              `checkNumber: Rate limit ao verificar número ${normalizedNumber}, tentativa ${attempt + 1
              }/${MAX_RETRIES}`
            );
            const backoffTime = RETRY_DELAY * Math.pow(2, attempt);
            await delay(backoffTime);
          } else {
            logger.error(
              `Erro ao verificar número ${normalizedNumber}: ${error.message}`
            );
            throw error;
          }
        }
      }

      if (!numberArray) {
        throw new AppError(
          "Falha ao verificar o número após várias tentativas"
        );
      }
    } catch (error) {
      logger.error(
        `Erro ao verificar número ${normalizedNumber}: ${error.message}`
      );
      throw new AppError(
        "Não foi possível verificar este número. Tente novamente mais tarde."
      );
    }
  }

  const isNumberExit = numberArray;

  if (!isNumberExit || !isNumberExit.length || !isNumberExit[0]?.exists) {
    if (!isGroup) {
      const normalizedNumber = normalizeNumber(number);
      // Salvar no cache distribuído (número inválido)
      await setContactInCache(
        normalizedNumber,
        companyId,
        false,
        `${normalizedNumber}@s.whatsapp.net`
      );
    }

    throw new AppError("Este número não está cadastrado no whatsapp");
  }

  if (!isGroup) {
    const normalizedNumber = normalizeNumber(number);
    // Salvar no cache distribuído (número válido)
    await setContactInCache(
      normalizedNumber,
      companyId,
      true,
      isNumberExit[0].jid
    );
  }

  return isGroup ? number.split("@")[0] : isNumberExit[0].jid.split("@")[0];
};

export default CheckContactNumber;
