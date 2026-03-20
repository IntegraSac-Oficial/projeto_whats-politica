import * as Sentry from "@sentry/node";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  makeInMemoryStore,
  WAMessage,
  WAMessageKey,
  WASocket,
  isJidBroadcast,
  isJidGroup,
  jidNormalizedUser,
  fetchLatestWaWebVersion,
  WAVersion,
  MessageRetryMap
} from "baileys";
import { FindOptions } from "sequelize/types";
import Whatsapp from "../models/Whatsapp";
import logger from "../utils/logger";
import { useMultiFileAuthState } from "../helpers/useMultiFileAuthState";
import { Boom } from "@hapi/boom";
import AppError from "../errors/AppError";
import { getIO } from "./socket";
import { StartWhatsAppSession } from "../services/WbotServices/StartWhatsAppSession";
import DeleteBaileysService from "../services/BaileysServices/DeleteBaileysService";
import cacheLayer from "../libs/cache";
import ImportWhatsAppMessageService from "../services/WhatsappService/ImportWhatsAppMessageService";
import { add } from "date-fns";
import moment from "moment";
import {
  getTypeMessage,
  isValidMsg
} from "../services/WbotServices/wbotMessageListener";
import { addLogs } from "../helpers/addLogs";
import DispatchBaileysWebhookService from "../services/WebhookService/DispatchBaileysWebhookService";
import { LRUCache } from "lru-cache";
import { Store } from "./store";
import "dotenv/config";

import pino from "pino";

interface CacheStore {
  get(key: string): any | undefined;
  set(key: string, value: any): void;
  del(key: string): void;
  flushAll(): void;
}

const msgRetryCounterLRU = new LRUCache<string, number>({
  max: 5000,
  ttl: 600 * 1000,
  allowStale: false,
  updateAgeOnGet: true
});

const msgRetryCounterMap = new Proxy<MessageRetryMap>({} as MessageRetryMap, {
  get(target, prop, receiver) {
    if (typeof prop === "string") {
      return msgRetryCounterLRU.get(prop);
    }
    return Reflect.get(target, prop, receiver);
  },
  set(target, prop, value) {
    if (typeof prop === "string" && typeof value === "number") {
      msgRetryCounterLRU.set(prop, value);
      return true;
    }
    return Reflect.set(target, prop, value);
  },
  deleteProperty(target, prop) {
    if (typeof prop === "string") {
      msgRetryCounterLRU.delete(prop);
      return true;
    }
    return Reflect.deleteProperty(target, prop);
  },
  has(target, prop) {
    if (typeof prop === "string") {
      return msgRetryCounterLRU.has(prop);
    }
    return Reflect.has(target, prop);
  },
  ownKeys() {
    return Array.from(msgRetryCounterLRU.keys());
  },
  getOwnPropertyDescriptor(target, prop) {
    if (typeof prop === "string" && msgRetryCounterLRU.has(prop)) {
      return {
        configurable: true,
        enumerable: true,
        value: msgRetryCounterLRU.get(prop)
      };
    }
    return undefined;
  }
});

const msgCacheLRU = new LRUCache<string, string>({
  max: 5000,
  ttl: 600 * 1000,
  allowStale: false,
  updateAgeOnGet: true
});

const msgCache: CacheStore = {
  get: (key: string) => msgCacheLRU.get(key),
  set: (key: string, value: any) => msgCacheLRU.set(key, value as string),
  del: (key: string) => msgCacheLRU.delete(key),
  flushAll: () => msgCacheLRU.clear()
};

const baileysLogSuppress = new Map<string, number>();
const shouldSuppressBaileysLog = (key: string, windowMs = 60_000) => {
  if (!key) return false;
  const now = Date.now();
  const last = baileysLogSuppress.get(key) || 0;
  if (now - last < windowMs) return true;
  baileysLogSuppress.set(key, now);
  return false;
};

const loggerBaileys = pino({
  level: process.env.BAILEYS_LOG_LEVEL || "error",
  hooks: {
    logMethod(args, method) {
      try {
        const first = args?.[0] as any;
        const msgStr =
          (first?.msg as string) ||
          (args.find(a => typeof a === "string") as string) ||
          "";
        const errName = first?.err?.name || first?.error?.name;
        
        // Suprimir erros de descriptografia
        const isDecryptFail =
          /failed to decrypt message/i.test(msgStr) ||
          errName === "PreKeyError";
        if (isDecryptFail) {
          const k = first?.key || {};
          const suppressKey = [k?.remoteJid, k?.participant || ""]
            .filter(Boolean)
            .join("|");
          if (!shouldSuppressBaileysLog(suppressKey)) {
            (this as any).warn(
              first || {},
              "Mensagem não pôde ser descriptografada (PreKey). Um retry automático será solicitado pelo Baileys."
            );
          }
          return;
        }
        
        // Suprimir erros 428 (Connection Closed) após erro 515
        // Esses erros são esperados quando conexão é fechada e Baileys tenta processar mensagens
        const isConnectionClosedError =
          /Connection Closed/i.test(msgStr) ||
          /unexpected error in 'processing message'/i.test(msgStr) ||
          (first?.output?.statusCode === 428) ||
          (first?.output?.payload?.statusCode === 428);
        if (isConnectionClosedError) {
          // Suprimir silenciosamente - é esperado quando conexão fecha
          return;
        }
      } catch {
        // segue o fluxo
      }
      method.apply(this, args as any);
    }
  }
});

type Session = WASocket & {
  id?: number;
  store?: Store;
  authState?: any;
  accountLid?: string;
  accountJid?: string;
};

const sessions: Session[] = [];

const retriesQrCodeMap = new Map<number, number>();
const handlingDisconnect = new Set<number>();
const pendingRestartTimers = new Map<number, NodeJS.Timeout>();

export default function msg() {
  return {
    get: (key: WAMessageKey) => {
      const { id } = key;
      if (!id) return;
      let data = msgCache.get(id);
      if (data) {
        try {
          let msg = JSON.parse(data);
          return msg?.message;
        } catch (error) {
          logger.error(error);
        }
      }
    },
    save: (msg: WAMessage) => {
      const { id } = msg.key;
      const msgtxt = JSON.stringify(msg);
      try {
        msgCache.set(id as string, msgtxt);
      } catch (error) {
        logger.error(error);
      }
    }
  };
}

export const getWbot = (whatsappId: number): Session => {
  const sessionIndex = sessions.findIndex(s => s.id === whatsappId);

  if (sessionIndex === -1) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }
  const session = sessions[sessionIndex];
  if ((session as any).__paused) {
    throw new AppError("ERR_WAPP_PAUSED");
  }
  try {
    const wpp = Whatsapp.findByPk
      ? (Whatsapp as any).findByPk(whatsappId)
      : null;
    if (wpp && typeof (wpp as any).then === "function") {
      // skip
    }
  } catch {}
  return session;
};

export const restartWbot = async (
  companyId: number,
  whatsappId?: number
): Promise<void> => {
  try {
    if (typeof whatsappId === "number") {
      const idx = sessions.findIndex(s => s.id === whatsappId);
      if (idx !== -1) {
        try {
          sessions[idx].ws.close();
        } catch {}
      } else {
        const one = await Whatsapp.findOne({
          where: { id: whatsappId, companyId }
        });
        if (one) {
          try {
            await StartWhatsAppSession(one, companyId);
          } catch {}
        }
      }
      return;
    }

    const options: FindOptions = {
      where: { companyId },
      attributes: ["id"]
    };

    const whatsapps = await Whatsapp.findAll(options);

    for (const c of whatsapps) {
      const sessionIndex = sessions.findIndex(s => s.id === c.id);
      if (sessionIndex !== -1) {
        try {
          sessions[sessionIndex].ws.close();
        } catch {}
      } else {
        try {
          await StartWhatsAppSession(c, companyId);
        } catch {}
      }
    }
  } catch (err) {
    logger.error(err);
  }
};

export const pauseWbot = async (whatsappId: number): Promise<void> => {
  try {
    const idx = sessions.findIndex(s => s.id === whatsappId);
    if (idx !== -1) {
      (sessions[idx] as any).__paused = true;
    }
  } catch (err) {
    logger.error(err);
  }
};

export const resumeWbot = async (whatsappId: number): Promise<void> => {
  try {
    const idx = sessions.findIndex(s => s.id === whatsappId);
    if (idx !== -1) {
      (sessions[idx] as any).__paused = false;
    }
  } catch (err) {
    logger.error(err);
  }
};

export const removeWbot = async (
  whatsappId: number,
  isLogout = true
): Promise<void> => {
  try {
    const sessionIndex = sessions.findIndex(s => s.id === whatsappId);
    if (sessionIndex !== -1) {
      if (isLogout) {
        await sessions[sessionIndex].logout();
      }

      sessions[sessionIndex].ev.removeAllListeners("connection.update");
      sessions[sessionIndex].ev.removeAllListeners("creds.update");
      sessions[sessionIndex].ev.removeAllListeners("presence.update");
      sessions[sessionIndex].ev.removeAllListeners("groups.upsert");
      sessions[sessionIndex].ev.removeAllListeners("groups.update");
      sessions[sessionIndex].ev.removeAllListeners("group-participants.update");
      sessions[sessionIndex].ev.removeAllListeners("contacts.upsert");
      sessions[sessionIndex].ev.removeAllListeners("chats.upsert");
      sessions[sessionIndex].ev.removeAllListeners("chats.update");
      sessions[sessionIndex].ev.removeAllListeners("chats.delete");
      sessions[sessionIndex].ev.removeAllListeners("message-receipt.update");
      sessions[sessionIndex].ev.removeAllListeners("blocklist.set");
      sessions[sessionIndex].ev.removeAllListeners("blocklist.update");
      sessions[sessionIndex].end(null);

      sessions[sessionIndex].ws.removeAllListeners();
      await sessions[sessionIndex].ws.close();

      sessions.splice(sessionIndex, 1);
    }
  } catch (err) {
    logger.error(err);
  }
};

export var dataMessages: any = {};

function sortByMessageTimestamp(a, b) {
  return b.messageTimestamp - a.messageTimestamp;
}

/**
 * Calcula timeout dinâmico baseado no intervalo de datas
 * Fórmula: min(max(60, dias * 10), 300) segundos
 * @param dateOldLimit Timestamp da data inicial
 * @param dateRecentLimit Timestamp da data final
 * @returns Timeout em milissegundos
 */
function calculateDynamicTimeout(
  dateOldLimit: number,
  dateRecentLimit: number
): number {
  const daysDiff = Math.ceil(
    (dateRecentLimit - dateOldLimit) / (1000 * 60 * 60 * 24)
  );
  // 10 segundos por dia, mínimo 60s, máximo 300s
  const minTimeout = 60; // 60 segundos
  const maxTimeout = 300; // 300 segundos (5 minutos)
  const timeoutSeconds = Math.min(
    Math.max(minTimeout, daysDiff * 10),
    maxTimeout
  );
  return timeoutSeconds * 1000; // converter para ms
}

/**
 * Interface para rastreamento de progresso
 */
interface ProgressTracker {
  messagesAtStart: number;
  messagesAtLastCheck: number;
  lastCheckTime: number;
  messagesPerSecond: number;
  isStalled: boolean;
}

/**
 * Verifica o progresso da preparação e detecta se está travado
 * @param whatsappId ID do WhatsApp
 * @param tracker Objeto de rastreamento de progresso
 * @returns 'progressing' | 'stalled'
 */
function checkProgress(
  whatsappId: number | string,
  tracker: ProgressTracker
): "progressing" | "stalled" {
  const now = Date.now();
  const timeDiff = (now - tracker.lastCheckTime) / 1000; // segundos
  const currentMessagesCount = dataMessages[whatsappId]?.length || 0;
  const messagesDiff = currentMessagesCount - tracker.messagesAtLastCheck;

  if (timeDiff > 0) {
    const currentRate = messagesDiff / timeDiff;
    tracker.messagesPerSecond = currentRate;
    tracker.messagesAtLastCheck = currentMessagesCount;
    tracker.lastCheckTime = now;

    const minMessagesPerSecond = 0.017; // 1 msg/minuto = 0.017 msg/s
    const stallTimeout = 5 * 60 * 1000; // 5 minutos

    // Se taxa < mínima por mais de 5 minutos, considerar travado
    if (
      currentRate < minMessagesPerSecond &&
      timeDiff > stallTimeout / 1000
    ) {
      tracker.isStalled = true;
      addLogs({
        fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
        text: `ALERTA: Taxa de coleta muito baixa (${currentRate.toFixed(
          4
        )} msg/s). Considerando iniciar importação com ${currentMessagesCount} mensagens já coletadas.`
      });
      return "stalled";
    }
  }

  tracker.isStalled = false;
  return "progressing";
}

/**
 * Verifica se deve iniciar a importação baseado em múltiplas condições
 * @param whatsappId ID do WhatsApp
 * @param dateOldLimit Timestamp da data inicial
 * @param dateRecentLimit Timestamp da data final
 * @param lastStatusTimestamp Timestamp do último status
 * @param lastEventTime Timestamp do último evento messaging-history.set
 * @param tracker Objeto de rastreamento de progresso (opcional)
 * @returns true se deve iniciar importação
 */
function shouldStartImport(
  whatsappId: number | string,
  dateOldLimit: number,
  dateRecentLimit: number,
  lastStatusTimestamp: number,
  lastEventTime: number,
  tracker?: ProgressTracker
): boolean {
  const messagesCount = dataMessages[whatsappId]?.length || 0;
  const minMessagesToStart = 10; // Mínimo de 10 mensagens
  const inactivityTimeout = 120 * 1000; // 120 segundos (2 minutos)

  const dynamicTimeout = calculateDynamicTimeout(
    dateOldLimit,
    dateRecentLimit
  );
  const timeoutReached =
    Date.now() - lastStatusTimestamp >= dynamicTimeout;
  const timeSinceLastEvent = Date.now() - lastEventTime;

  // Condição 1: Timeout dinâmico atingido E tem mensagens
  if (timeoutReached && messagesCount > 0) {
    addLogs({
      fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
      text: `Iniciando importação: Timeout dinâmico atingido (${Math.round(
        dynamicTimeout / 1000
      )}s) com ${messagesCount} mensagens coletadas.`
    });
    return true;
  }

  // Condição 2: Tem mensagens suficientes E sem eventos por período de inatividade
  if (
    messagesCount >= minMessagesToStart &&
    timeSinceLastEvent >= inactivityTimeout
  ) {
    addLogs({
      fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
      text: `Iniciando importação: ${messagesCount} mensagens coletadas e ${Math.round(
        timeSinceLastEvent / 1000
      )}s sem novos eventos.`
    });
    return true;
  }

  // Condição 3: Progresso travado E tem mensagens coletadas
  if (tracker && tracker.isStalled && messagesCount > 0) {
    addLogs({
      fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
      text: `Iniciando importação: Progresso travado detectado (taxa: ${tracker.messagesPerSecond.toFixed(
        4
      )} msg/s) com ${messagesCount} mensagens coletadas.`
    });
    return true;
  }

  return false;
}

export const msgDB = msg();

export const initWASocket = async (whatsapp: Whatsapp): Promise<Session> => {
  return new Promise(async (resolve, reject) => {
    try {
      (async () => {
        const io = getIO();

        const whatsappUpdate = await Whatsapp.findOne({
          where: { id: whatsapp.id }
        });

        if (!whatsappUpdate) return;

        const { id, name, allowGroup, companyId, groupAsTicket } =
          whatsappUpdate as any;

        logger.info(`Iniciando conexão ${name}`);
        let retriesQrCode = 0;

        let wsocket: Session = null;
        const { state, saveCreds } = await useMultiFileAuthState(whatsapp);

        let waVersionToUse: WAVersion | undefined;

        if (process.env.WA_WSOCKETVERSION) {
          try {
            const parsed = JSON.parse(
              process.env.WA_WSOCKETVERSION
            ) as number[];
            if (Array.isArray(parsed) && parsed.length >= 3) {
              waVersionToUse = parsed as WAVersion;
              logger.info(
                `Usando a versão WA_WSOCKETVERSION do env: ${waVersionToUse.join(
                  "."
                )}`
              );
            } else {
              logger.warn(
                `WA_WSOCKETVERSION inválida no env: valor precisa ser um array JSON com 3 números`
              );
            }
          } catch (e) {
            logger.warn(
              `Falha ao analisar WA_WSOCKETVERSION: ${e.message}. Tentando versão mais recente.`
            );
          }
        }

        if (!waVersionToUse) {
          try {
            const fetchedVersionData = await fetchLatestWaWebVersion({});
            if (fetchedVersionData && fetchedVersionData.version) {
              waVersionToUse = fetchedVersionData.version;
              logger.info(
                `Usando a versão mais recente: ${waVersionToUse.join(".")}`
              );
            }
          } catch (e) {
            logger.warn(
              `Falha ao buscar a versão mais recente: ${e.message}. Usando versão padrão do Baileys.`
            );
          }
        }

        wsocket = makeWASocket({
          version: waVersionToUse,
          logger: loggerBaileys,
          printQRInTerminal: false,
          auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger)
          },
          generateHighQualityLinkPreview: true,
          linkPreviewImageThumbnailWidth: 192,
          shouldIgnoreJid: jid => {
            if (typeof jid !== "string") {
              return false;
            }
            const ignore =
              isJidBroadcast(jid) ||
              (!allowGroup && groupAsTicket !== "enabled" && isJidGroup(jid)) ||
              jid?.endsWith("newsletter") ||
              jid === "status@broadcast";
            if (ignore) {
              try {
                logger.debug(
                  `[WPP][shouldIgnoreJid] ignoring jid=${jid} allowGroup=${String(
                    allowGroup
                  )} groupAsTicket=${String(groupAsTicket)}`
                );
              } catch {}
            }
            return ignore;
          },
          browser: Browsers.ubuntu(
            (process.env.WHATSAPP_API_NAME || "Chrome") as string
          ),
          defaultQueryTimeoutMs: 60_000,
          msgRetryCounterMap,
          markOnlineOnConnect: false,
          retryRequestDelayMs: 500,
          emitOwnEvents: true,
          fireInitQueries: true,
          transactionOpts: { maxCommitRetries: 10, delayBetweenTriesMs: 3000 },
          connectTimeoutMs: 25_000,
          getMessage: async key => {
            try {
              const cached = msgDB.get(key as any);
              if (cached) return cached as any;
            } catch {}

            return undefined as any;
          }
        });

        const store = makeInMemoryStore({
          logger: loggerBaileys
        });

        store.bind(wsocket.ev);
        wsocket.store = store;

        // Interceptar erros de stream ANTES que o Baileys tente processar mensagens
        // Isso previne erro 428 ao pausar processamento quando detecta erro 515
        try {
          if (wsocket.ws) {
            // Listener para erros de stream (erro 515, 401, etc)
            wsocket.ws.on('error', (error: any) => {
              try {
                const errorCode = error?.attrs?.code || error?.code;
                if (errorCode === 515 || errorCode === '515') {
                  // Pausar processamento imediatamente quando detecta erro 515
                  (wsocket as any).__paused = true;
                  wsocket.ev.removeAllListeners("messages.upsert");
                  wsocket.ev.removeAllListeners("messages.update");
                  wsocket.ev.removeAllListeners("message-receipt.update");
                  logger.debug(`[WPP][STREAM][${name}] Pausado processamento devido a erro 515 no stream`);
                }
              } catch (e) {
                logger.debug(`[WPP][STREAM][${name}] Erro ao processar erro de stream: ${e?.message || e}`);
              }
            });
          }
        } catch (e) {
          logger.debug(`[WPP][STREAM][${name}] Erro ao configurar listener de stream: ${e?.message || e}`);
        }

        setTimeout(async () => {
          const wpp = await Whatsapp.findByPk(whatsapp.id);
          if (wpp?.importOldMessages && wpp.status === "CONNECTED") {
            let dateOldLimit = new Date(wpp.importOldMessages).getTime();
            let dateRecentLimit = new Date(wpp.importRecentMessages).getTime();

            addLogs({
              fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
              forceNewFile: true,
              text: `Aguardando conexão para iniciar a importação de mensagens:
Whatsapp nome: ${wpp.name}
Whatsapp Id: ${wpp.id}
Criação do arquivo de logs: ${moment().format("DD/MM/YYYY HH:mm:ss")}
Selecionado Data de inicio de importação: ${moment(dateOldLimit).format(
                "DD/MM/YYYY HH:mm:ss"
              )} 
Selecionado Data final da importação: ${moment(dateRecentLimit).format(
                "DD/MM/YYYY HH:mm:ss"
              )} 
Intervalo: ${Math.ceil(
                (dateRecentLimit - dateOldLimit) / (1000 * 60 * 60 * 24)
              )} dias
Timeout dinâmico calculado: ${Math.round(
                calculateDynamicTimeout(dateOldLimit, dateRecentLimit) / 1000
              )} segundos
`
            });

            const statusImportMessages = new Date().getTime();
            const preparationStartTime = Date.now();
            const maxPreparationTimeout = 30 * 60 * 1000; // 30 minutos

            await wpp.update({
              statusImportMessages
            });

            // Prevenir múltiplos listeners - remover listener anterior se existir
            if ((wsocket as any).__importListenerRegistered) {
              wsocket.ev.removeAllListeners("messaging-history.set");
              addLogs({
                fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                text: `Listener anterior removido para evitar duplicação.`
              });
            }

            let lastEventTime = Date.now();
            let lastStatusTimestamp = statusImportMessages;
            let checkTimeoutInterval: NodeJS.Timeout | null = null;
            let maxTimeoutTimer: NodeJS.Timeout | null = null;
            let progressUpdateInterval: NodeJS.Timeout | null = null;

            // Inicializar tracker de progresso
            const progressTracker: ProgressTracker = {
              messagesAtStart: 0,
              messagesAtLastCheck: 0,
              lastCheckTime: Date.now(),
              messagesPerSecond: 0,
              isStalled: false
            };

            // Processamento em lote com debounce
            let messageBatch: any[] = [];
            let batchTimeout: NodeJS.Timeout | null = null;
            const BATCH_SIZE = 100; // Processar quando atingir 100 mensagens
            const BATCH_DEBOUNCE_MS = 2000; // Ou após 2 segundos sem novas mensagens

            const processBatch = async () => {
              if (messageBatch.length === 0) return;

              const batch = [...messageBatch];
              messageBatch = [];
              if (batchTimeout) {
                clearTimeout(batchTimeout);
                batchTimeout = null;
              }

              const whatsappId = whatsapp.id;

              if (!dataMessages[whatsappId]) {
                dataMessages[whatsappId] = [];
              }

              dataMessages[whatsappId].push(...batch);
              dataMessages[whatsappId].sort(sortByMessageTimestamp);

              // Atualizar timestamp apenas uma vez por lote (debounce)
              const statusImportMessages = new Date().getTime();
              lastStatusTimestamp = statusImportMessages;
              await wpp.update({
                statusImportMessages
              });

              // Verificar progresso
              checkProgress(whatsappId, progressTracker);

              // Emitir atualização de progresso
              const io = getIO();
              setTimeout(async () => {
                const wppUpdate = await Whatsapp.findByPk(whatsappId);

                io.of(String(companyId)).emit(
                  `importMessages-${wppUpdate.companyId}`,
                  {
                    action: "update",
                    status: {
                      this: -1,
                      all: -1,
                      messagesCollected: dataMessages[whatsappId]?.length || 0,
                      lastEventTime: lastEventTime,
                      startTime: preparationStartTime,
                      messagesPerSecond: progressTracker.messagesPerSecond,
                      isStalled: progressTracker.isStalled
                    }
                  }
                );

                io.of(String(companyId)).emit(
                  `company-${companyId}-whatsappSession`,
                  {
                    action: "update",
                    session: wppUpdate
                  }
                );
              }, 100);
            };

            // Timeout máximo para fase de preparação
            maxTimeoutTimer = setTimeout(async () => {
              const wppCheck = await Whatsapp.findByPk(whatsapp.id);
              if (wppCheck?.importOldMessages) {
                const messagesCount =
                  dataMessages[whatsapp.id]?.length || 0;
                addLogs({
                  fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                  text: `Timeout máximo atingido (${Math.round(
                    maxPreparationTimeout / 60000
                  )} minutos). Iniciando importação com ${messagesCount} mensagens coletadas.`
                });

                if (messagesCount > 0) {
                  await ImportWhatsAppMessageService(whatsapp.id);
                  await wppCheck.update({
                    statusImportMessages: "Running"
                  });
                } else {
                  await wppCheck.update({
                    statusImportMessages: null,
                    importOldMessages: null,
                    importRecentMessages: null
                  });
                  addLogs({
                    fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                    text: `Timeout máximo atingido mas nenhuma mensagem foi coletada. Cancelando importação.`
                  });
                }

                if (checkTimeoutInterval) {
                  clearInterval(checkTimeoutInterval);
                }
                if (progressUpdateInterval) {
                  clearInterval(progressUpdateInterval);
                }
              }
            }, maxPreparationTimeout);

            wsocket.ev.on("messaging-history.set", async (messageSet: any) => {
              lastEventTime = Date.now();

              const whatsappId = whatsapp.id;
              let filteredMessages = messageSet.messages;
              let filteredDateMessages = [];

              filteredMessages.forEach(msg => {
                const timestampMsg = Math.floor(
                  msg.messageTimestamp["low"] * 1000
                );
                if (
                  isValidMsg(msg) &&
                  timestampMsg >= dateOldLimit &&
                  timestampMsg <= dateRecentLimit
                ) {
                  if (msg.key?.remoteJid.split("@")[1] != "g.us") {
                    // Log apenas para primeiras mensagens para não sobrecarregar
                    if (messageBatch.length < 10) {
                      addLogs({
                        fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                        text: `Adicionando mensagem para pos processamento:
Não é Mensagem de GRUPO >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
Data e hora da mensagem: ${moment(timestampMsg).format(
                          "DD/MM/YYYY HH:mm:ss"
                        )}
Contato da Mensagem : ${msg.key?.remoteJid}
Tipo da mensagem : ${getTypeMessage(msg)}

`
                      });
                    }
                    filteredDateMessages.push(msg);
                  } else {
                    if (wpp?.importOldMessagesGroups) {
                      // Log apenas para primeiras mensagens
                      if (messageBatch.length < 10) {
                        addLogs({
                          fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                          text: `Adicionando mensagem para pos processamento:
Mensagem de GRUPO >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
Data e hora da mensagem: ${moment(timestampMsg).format(
                            "DD/MM/YYYY HH:mm:ss"
                          )}
Contato da Mensagem : ${msg.key?.remoteJid}
Tipo da mensagem : ${getTypeMessage(msg)}

`
                        });
                      }
                      filteredDateMessages.push(msg);
                    }
                  }
                }
              });

              // Adicionar mensagens ao lote
              messageBatch.push(...filteredDateMessages);

              // Processar lote se atingir tamanho ou após debounce
              if (messageBatch.length >= BATCH_SIZE) {
                await processBatch();
              } else {
                // Resetar timer de debounce
                if (batchTimeout) {
                  clearTimeout(batchTimeout);
                }
                batchTimeout = setTimeout(processBatch, BATCH_DEBOUNCE_MS);
              }
            });

            // Marcar listener como registrado
            (wsocket as any).__importListenerRegistered = true;

            // Emitir atualizações periódicas mesmo sem novos eventos
            progressUpdateInterval = setInterval(async () => {
              const wppUpdate = await Whatsapp.findByPk(whatsapp.id);
              if (wppUpdate?.importOldMessages) {
                const messagesCount = dataMessages[whatsapp.id]?.length || 0;
                const io = getIO();
                
                io.of(String(companyId)).emit(
                  `importMessages-${wppUpdate.companyId}`,
                  {
                    action: "update",
                    status: {
                      this: -1,
                      all: -1,
                      messagesCollected: messagesCount,
                      lastEventTime: lastEventTime,
                      startTime: preparationStartTime,
                      messagesPerSecond: progressTracker.messagesPerSecond,
                      isStalled: progressTracker.isStalled
                    },
                    whatsappId: whatsapp.id
                  }
                );
              }
            }, 5000); // A cada 5 segundos

            // Verificar periodicamente se deve iniciar importação
            const dynamicTimeout = calculateDynamicTimeout(
              dateOldLimit,
              dateRecentLimit
            );
            const checkInterval = Math.min(dynamicTimeout / 2, 30000); // Verificar a cada metade do timeout ou 30s, o que for menor

            checkTimeoutInterval = setInterval(async () => {
              const wppCheck = await Whatsapp.findByPk(whatsapp.id);

              if (wppCheck?.importOldMessages) {
                let isTimeStamp = !isNaN(
                  new Date(
                    Math.floor(parseInt(wppCheck?.statusImportMessages))
                  ).getTime()
                );

                  if (isTimeStamp) {
                    // Verificar progresso periodicamente
                    checkProgress(whatsapp.id, progressTracker);

                    const shouldStart = shouldStartImport(
                      whatsapp.id,
                      dateOldLimit,
                      dateRecentLimit,
                      lastStatusTimestamp,
                      lastEventTime,
                      progressTracker
                    );

                  if (shouldStart) {
                    if (checkTimeoutInterval) {
                      clearInterval(checkTimeoutInterval);
                    }
                    if (maxTimeoutTimer) {
                      clearTimeout(maxTimeoutTimer);
                    }
                    if (progressUpdateInterval) {
                      clearInterval(progressUpdateInterval);
                    }

                    await ImportWhatsAppMessageService(wppCheck.id);
                    await wppCheck.update({
                      statusImportMessages: "Running"
                    });
                  }
                } else {
                  // Status não é timestamp, importação já iniciou ou foi cancelada
                  if (checkTimeoutInterval) {
                    clearInterval(checkTimeoutInterval);
                  }
                  if (maxTimeoutTimer) {
                    clearTimeout(maxTimeoutTimer);
                  }
                  if (progressUpdateInterval) {
                    clearInterval(progressUpdateInterval);
                  }
                }
              } else {
                // Importação foi cancelada
                if (checkTimeoutInterval) {
                  clearInterval(checkTimeoutInterval);
                }
                if (maxTimeoutTimer) {
                  clearTimeout(maxTimeoutTimer);
                }
                if (progressUpdateInterval) {
                  clearInterval(progressUpdateInterval);
                }
              }

              io.of(String(companyId)).emit(
                `company-${companyId}-whatsappSession`,
                {
                  action: "update",
                  session: wppCheck
                }
              );
            }, checkInterval);
          }
        }, 2500);

        wsocket.ev.on(
          "connection.update",
          async ({ connection, lastDisconnect, qr }) => {
            const connectionStatusMap = {
              connecting: "Conectando",
              open: "Conectado",
              close: "Desconectado"
            };

            // Verificar se há erro 515 (restartRequired) antes de processar
            // Isso previne erro 428 ao tentar processar mensagens com conexão fechada
            if (lastDisconnect?.error) {
              const error = lastDisconnect.error as Boom<any>;
              const statusCode = error?.output?.statusCode;
              if (statusCode === DisconnectReason.restartRequired || statusCode === 515) {
                // Pausar processamento de mensagens imediatamente para evitar erro 428
                try {
                  if (wsocket) {
                    (wsocket as any).__paused = true;
                    wsocket.ev.removeAllListeners("messages.upsert");
                    wsocket.ev.removeAllListeners("messages.update");
                    wsocket.ev.removeAllListeners("message-receipt.update");
                    logger.debug(`[WPP][CONN][${name}] Pausado processamento de mensagens devido a erro 515`);
                  }
                } catch (e) {
                  logger.debug(`[WPP][CONN][${name}] Erro ao pausar processamento: ${e?.message || e}`);
                }
              }
            }

            if (connection === "open") {
              const currentStatusDisplay =
                connectionStatusMap[connection] || connection;
              logger.info(
                `Conexão ${name} Atualização de Status: ${currentStatusDisplay}`
              );

              await whatsapp.update({
                status: "CONNECTED",
                qrcode: "",
                retries: 0,
                number:
                  wsocket.type === "md"
                    ? jidNormalizedUser((wsocket as WASocket).user.id).split(
                        "@"
                      )[0]
                    : "-"
              });

              try {
                await saveCreds();
              } catch {}

              io.of(String(companyId)).emit(
                `company-${whatsapp.companyId}-whatsappSession`,
                {
                  action: "update",
                  session: whatsapp
                }
              );

              const sessionIndex = sessions.findIndex(
                s => s.id === whatsapp.id
              );
              if (sessionIndex === -1) {
                wsocket.id = whatsapp.id;
                sessions.push(wsocket);
              }

              resolve(wsocket);

              // Dispatch webhook externo para connection.update
              try {
                DispatchBaileysWebhookService({
                  eventType: "connection.update",
                  companyId,
                  whatsappId: whatsapp.id,
                  data: {
                    connection: "open",
                    whatsapp: { id: whatsapp.id, name, status: "CONNECTED" }
                  }
                }).catch(() => {});
              } catch (e) {}
            }

            if (connection === "close") {
              if (handlingDisconnect.has(id)) {
                try {
                  logger.debug(
                    `[WPP][CONN][${name}] ignorando close reentrante (id=${id})`
                  );
                } catch {}
                return;
              }
              handlingDisconnect.add(id);
              
              // Remover listeners de mensagens imediatamente para evitar erro 428
              try {
                if (wsocket) {
                  wsocket.ev.removeAllListeners("messages.upsert");
                  wsocket.ev.removeAllListeners("messages.update");
                  wsocket.ev.removeAllListeners("message-receipt.update");
                  logger.debug(`[WPP][CONN][${name}] Removidos listeners de mensagens para evitar erro 428`);
                }
              } catch (e) {
                logger.debug(`[WPP][CONN][${name}] Erro ao remover listeners: ${e?.message || e}`);
              }
              
              try {
                const lastDisconnectError = lastDisconnect?.error as Boom<any>;
                let reasonMessage = "Causa desconhecida";

                const statusCode = lastDisconnectError?.output?.statusCode;
                const errorMessageFromBoom =
                  lastDisconnectError?.output?.payload?.message;
                const genericErrorMessage = lastDisconnectError?.message;

                const baileysDisconnectReasonMap = {
                  [DisconnectReason.connectionClosed]:
                    "Conexão fechada (código 428)",
                  [DisconnectReason.connectionLost]:
                    "Conexão perdida ou tempo esgotado (código 408)",
                  [DisconnectReason.connectionReplaced]:
                    "Conexão substituída por outra sessão (código 440)",
                  [DisconnectReason.loggedOut]:
                    "Usuário desconectado (logout no celular/web - código 401). Requer novo QR Code.",
                  [DisconnectReason.badSession]:
                    "Sessão inválida (arquivos da sessão podem estar corrompidos - código 500). Pode requerer limpeza e novo QR Code.",
                  [DisconnectReason.restartRequired]:
                    "Reinicialização da conexão solicitada pelo servidor WhatsApp (código 515)",
                  [DisconnectReason.multideviceMismatch]:
                    "Incompatibilidade Multi-dispositivos (necessário ler QR Code novamente - código 411)",
                  [DisconnectReason.forbidden]:
                    "Acesso Proibido (código 403). Pode ser problema de versão ou bloqueio. Requer novo QR Code.",
                  [DisconnectReason.unavailableService]:
                    "Serviço do WhatsApp indisponível temporariamente (código 503)"
                };

                if (statusCode) {
                  if (baileysDisconnectReasonMap[statusCode]) {
                    reasonMessage = baileysDisconnectReasonMap[statusCode];
                  } else if (errorMessageFromBoom) {
                    reasonMessage = `Erro ${statusCode}: ${errorMessageFromBoom}`;
                  } else if (genericErrorMessage) {
                    reasonMessage = `Erro ${statusCode}: ${genericErrorMessage}`;
                  } else {
                    reasonMessage = `Código de erro não mapeado: ${statusCode}`;
                  }
                } else if (genericErrorMessage) {
                  reasonMessage = genericErrorMessage;
                }

                logger.info(
                  `📵 Conexão ${name} Desconectou. Razão: ${reasonMessage}`
                );

                const isCritical =
                  statusCode === DisconnectReason.loggedOut ||
                  statusCode === DisconnectReason.badSession ||
                  statusCode === DisconnectReason.forbidden ||
                  statusCode === DisconnectReason.multideviceMismatch;

                if (isCritical) {
                  logger.info(
                    `Desconexão crítica para ${name} (Status: ${statusCode}). Limpando sessão e solicitando novo QR Code.`
                  );
                  try {
                    await whatsapp.update({ status: "PENDING", session: "" });
                  } catch {}
                  try {
                    await DeleteBaileysService(whatsapp.id);
                  } catch {}
                  try {
                    await cacheLayer.delFromPattern(
                      `sessions:${whatsapp.id}:*`
                    );
                  } catch {}
                  try {
                    io.of(String(companyId)).emit(
                      `company-${whatsapp.companyId}-whatsappSession`,
                      {
                        action: "update",
                        session: whatsapp
                      }
                    );
                  } catch {}
                  try {
                    removeWbot(id, false);
                  } catch {}

                  if (pendingRestartTimers.has(id)) {
                    clearTimeout(pendingRestartTimers.get(id));
                  }
                  const t = setTimeout(async () => {
                    pendingRestartTimers.delete(id);
                    try {
                      await StartWhatsAppSession(whatsapp, whatsapp.companyId);
                    } catch (e) {
                      logger.error(e);
                    }
                  }, 2000);
                  pendingRestartTimers.set(id, t);
                } else {
                  try {
                    removeWbot(id, false);
                  } catch {}
                  if (pendingRestartTimers.has(id)) {
                    clearTimeout(pendingRestartTimers.get(id));
                  }
                  const t = setTimeout(async () => {
                    pendingRestartTimers.delete(id);
                    try {
                      await StartWhatsAppSession(whatsapp, whatsapp.companyId);
                    } catch (e) {
                      logger.error(e);
                    }
                  }, 2000);
                  pendingRestartTimers.set(id, t);
                }
              } finally {
                handlingDisconnect.delete(id);
              }
            }

            if (qr !== undefined) {
              const maxRetries = process.env.NODE_ENV === "development" ? 6 : 3;
              if (
                retriesQrCodeMap.get(id) &&
                retriesQrCodeMap.get(id) >= maxRetries
              ) {
                await whatsappUpdate.update({
                  status: "DISCONNECTED",
                  qrcode: ""
                });
                await DeleteBaileysService(whatsappUpdate.id);
                await cacheLayer.delFromPattern(`sessions:${whatsapp.id}:*`);
                io.of(String(companyId)).emit(
                  `company-${whatsapp.companyId}-whatsappSession`,
                  {
                    action: "update",
                    session: whatsappUpdate
                  }
                );
                wsocket.ev.removeAllListeners("connection.update");
                wsocket.ws.close();
                wsocket = null;
                retriesQrCodeMap.delete(id);
              } else {
                logger.info(`Conexão QRCode Gerado ${name}`);
                retriesQrCodeMap.set(id, (retriesQrCode += 1));

                await whatsapp.update({
                  qrcode: qr,
                  status: "qrcode",
                  retries: 0,
                  number: ""
                });
                const sessionIndex = sessions.findIndex(
                  s => s.id === whatsapp.id
                );

                if (sessionIndex === -1) {
                  wsocket.id = whatsapp.id;
                  sessions.push(wsocket);
                }

                io.of(String(companyId)).emit(
                  `company-${whatsapp.companyId}-whatsappSession`,
                  {
                    action: "update",
                    session: whatsapp
                  }
                );
              }
            }
          }
        );
        wsocket.ev.on("creds.update", saveCreds);

        try {
          wsocket.ev.on("chats.upsert", (chats: any) => {
            try {
              if ((wsocket as any).__paused) return;
              const io = getIO();
              io.of(String(companyId)).emit(`chats-${companyId}`, {
                action: "upsert",
                chats
              });
            } catch (e) {
              logger.warn({ e }, "Falha em chats.upsert");
            }
          });

          wsocket.ev.on("chats.update", (updates: any) => {
            try {
              if ((wsocket as any).__paused) return;
              const io = getIO();
              io.of(String(companyId)).emit(`chats-${companyId}`, {
                action: "update",
                updates
              });
            } catch (e) {
              logger.warn({ e }, "Falha em chats.update");
            }
          });

          wsocket.ev.on("chats.delete", (deletions: any) => {
            try {
              if ((wsocket as any).__paused) return;
              const io = getIO();
              io.of(String(companyId)).emit(`chats-${companyId}`, {
                action: "delete",
                deletions
              });
            } catch (e) {
              logger.warn({ e }, "Falha em chats.delete");
            }
          });

          wsocket.ev.on("message-receipt.update", (updates: any) => {
            try {
              if ((wsocket as any).__paused) return;
              const io = getIO();
              io.of(String(companyId)).emit(`message-receipt-${companyId}`, {
                action: "update",
                updates
              });
            } catch (e) {
              logger.warn({ e }, "Falha em message-receipt.update");
            }
          });

          wsocket.ev.on("presence.update", (presence: any) => {
            try {
              if ((wsocket as any).__paused) return;
              const io = getIO();
              io.of(String(companyId)).emit(`presence-${companyId}`, {
                action: "update",
                presence
              });
            } catch (e) {
              logger.warn({ e }, "Falha em presence.update");
            }
          });

          wsocket.ev.on("blocklist.set", (blocklist: any) => {
            try {
              const io = getIO();
              io.of(String(companyId)).emit(`blocklist-${companyId}`, {
                action: "set",
                blocklist
              });
            } catch (e) {
              logger.warn({ e }, "Falha em blocklist.set");
            }
          });

          wsocket.ev.on("blocklist.update", (updates: any) => {
            try {
              const io = getIO();
              io.of(String(companyId)).emit(`blocklist-${companyId}`, {
                action: "update",
                updates
              });
            } catch (e) {
              logger.warn({ e }, "Falha em blocklist.update");
            }
          });
        } catch (e) {
          logger.warn({ e }, "Falha ao registrar listeners adicionais");
        }
      })();
    } catch (error) {
      Sentry.captureException(error);
      logger.error(error);
      reject(error);
    }
  });
};
