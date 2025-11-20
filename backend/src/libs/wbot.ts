import * as Sentry from "@sentry/node";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  makeCacheableSignalKeyStore,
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
const initializingSession = new Set<number>(); // Lock para evitar inicializações simultâneas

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

        // Verificar se já está inicializando
        if (initializingSession.has(id)) {
          logger.warn(`⚠️  Conexão ${name} (ID: ${id}) já está sendo inicializada. Ignorando chamada duplicada.`);
          return reject(new Error(`Session ${id} already initializing`));
        }

        // Marcar como inicializando
        initializingSession.add(id);
        logger.info(`🔄 Iniciando conexão ${name} (ID: ${id})`);
        let retriesQrCode = 0;

        let wsocket: Session = null;
        const { state, saveCreds } = await useMultiFileAuthState(whatsapp);

        let waVersionToUse: WAVersion | undefined = undefined;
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
            `Falha ao buscar a versão mais recente: ${e.message}. Usando fallback.`
          );
        }

        if (!waVersionToUse && process.env.WA_WSOCKETVERSION) {
          try {
            waVersionToUse = JSON.parse(process.env.WA_WSOCKETVERSION);
            logger.info(
              `Usando a versão WA_WSOCKETVERSION do env: ${waVersionToUse.join(
                "."
              )}`
            );
          } catch (e) {
            logger.warn(
              `Falha ao analisar WA_WSOCKETVERSION: ${e.message}. Usando padrão.`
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
          defaultQueryTimeoutMs: 90_000,
          msgRetryCounterMap,
          markOnlineOnConnect: false,
          retryRequestDelayMs: 2_000,
          emitOwnEvents: true,
          fireInitQueries: false,
          transactionOpts: { maxCommitRetries: 20, delayBetweenTriesMs: 3_000 },
          connectTimeoutMs: 90_000,
          qrTimeout: 60_000,
          keepAliveIntervalMs: 30_000,
          getMessage: async key => {
            const messageKey = key as WAMessageKey;
            const messageId = messageKey?.id;

            if (!messageId) {
              return undefined;
            }

            try {
              const cachedMessage = msgDB.get(messageKey);
              if (cachedMessage) {
                return cachedMessage as any;
              }
            } catch (cacheErr) {
              logger.debug(
                {
                  err: cacheErr,
                  action: "getMessage-cache-read",
                  messageId,
                  remoteJid: messageKey?.remoteJid
                },
                "[WPP][getMessage] Falha ao recuperar mensagem do cache"
              );
            }

            const store = (wsocket as Session | undefined)?.store as
              | Store
              | undefined;
            if (store?.loadMessage && messageKey.remoteJid) {
              try {
                const stored = (await store.loadMessage(
                  messageKey.remoteJid,
                  messageId,
                  undefined
                )) as WAMessage | undefined;

                if (stored?.message) {
                  try {
                    msgDB.save(stored);
                  } catch (cacheSaveErr) {
                    logger.debug(
                      {
                        err: cacheSaveErr,
                        action: "getMessage-cache-write",
                        messageId,
                        remoteJid: messageKey.remoteJid
                      },
                      "[WPP][getMessage] Falha ao persistir mensagem no cache"
                    );
                  }

                  return stored.message as any;
                }
              } catch (storeErr) {
                logger.warn(
                  {
                    err: storeErr,
                    action: "getMessage-store-load",
                    messageId,
                    remoteJid: messageKey.remoteJid
                  },
                  "[WPP][getMessage] Falha ao carregar mensagem do store"
                );
              }
            }

            return undefined;
          }
        });

        wsocket.authState = state;

        const refreshSessionIdentity = () => {
          try {
            const creds = (wsocket.authState || state).creds;
            const meContact: any = creds?.me || (wsocket as WASocket).user;
            const rawId = (meContact?.id as string | undefined) || undefined;
            const meJid =
              (meContact?.jid as string | undefined) ||
              (rawId ? jidNormalizedUser(rawId) : undefined);
            const meLid = meContact?.lid as string | undefined;

            wsocket.accountJid = meJid;

            const accountLid =
              ((creds?.account as any)?.lid as string | undefined) || meLid;
            wsocket.accountLid = accountLid || undefined;

            try {
              logger.debug(
                `[WPP][LID][socket] me.id=${rawId || "-"} me.jid=${
                  meJid || "-"
                } me.lid=${meLid || "-"} account.lid=${
                  (creds?.account as any)?.lid || "-"
                } ownJid=${wsocket.accountJid || "-"} ownLid=${
                  wsocket.accountLid || "-"
                }`
              );
            } catch {}
          } catch (identityErr) {
            try {
              logger.warn(
                {
                  err: identityErr
                },
                "[WPP][LID][socket] Falha ao sincronizar identidade"
              );
            } catch {}
          }
        };

        refreshSessionIdentity();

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
`
            });

            const statusImportMessages = new Date().getTime();

            await wpp.update({
              statusImportMessages
            });
            wsocket.ev.on("messaging-history.set", async (messageSet: any) => {
              const statusImportMessages = new Date().getTime();

              await wpp.update({
                statusImportMessages
              });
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
                    addLogs({
                      fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                      text: `Adicionando mensagem para pos processamento:
Não é Mensagem de GRUPO >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
Data e hora da mensagem: ${moment(timestampMsg).format("DD/MM/YYYY HH:mm:ss")}
Contato da Mensagem : ${msg.key?.remoteJid}
Tipo da mensagem : ${getTypeMessage(msg)}

`
                    });
                    filteredDateMessages.push(msg);
                  } else {
                    if (wpp?.importOldMessagesGroups) {
                      addLogs({
                        fileName: `preparingImportMessagesWppId${whatsapp.id}.txt`,
                        text: `Adicionando mensagem para pos processamento:
Mensagem de GRUPO >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
Data e hora da mensagem: ${moment(timestampMsg).format("DD/MM/YYYY HH:mm:ss")}
Contato da Mensagem : ${msg.key?.remoteJid}
Tipo da mensagem : ${getTypeMessage(msg)}

`
                      });
                      filteredDateMessages.push(msg);
                    }
                  }
                }
              });

              if (!dataMessages?.[whatsappId]) {
                dataMessages[whatsappId] = [];
              }

              dataMessages[whatsappId].push(...filteredDateMessages);

              if (
                dataMessages[whatsappId] &&
                dataMessages[whatsappId].length > 0
              ) {
                dataMessages[whatsappId].sort(sortByMessageTimestamp);
              }

              setTimeout(async () => {
                const wpp = await Whatsapp.findByPk(whatsappId);

                io.of(String(companyId)).emit(
                  `importMessages-${wpp.companyId}`,
                  {
                    action: "update",
                    status: { this: -1, all: -1 }
                  }
                );

                io.of(String(companyId)).emit(
                  `company-${companyId}-whatsappSession`,
                  {
                    action: "update",
                    session: wpp
                  }
                );
              }, 500);

              setTimeout(async () => {
                const wpp = await Whatsapp.findByPk(whatsappId);

                if (wpp?.importOldMessages) {
                  let isTimeStamp = !isNaN(
                    new Date(
                      Math.floor(parseInt(wpp?.statusImportMessages))
                    ).getTime()
                  );

                  if (isTimeStamp) {
                    const ultimoStatus = new Date(
                      Math.floor(parseInt(wpp?.statusImportMessages))
                    ).getTime();
                    const dataLimite = +add(ultimoStatus, {
                      seconds: +15
                    }).getTime();

                    if (dataLimite < new Date().getTime()) {
                      ImportWhatsAppMessageService(wpp.id);
                      wpp.update({
                        statusImportMessages: "Running"
                      });
                    } else {
                    }
                  }
                }
                io.of(String(companyId)).emit(
                  `company-${companyId}-whatsappSession`,
                  {
                    action: "update",
                    session: wpp
                  }
                );
              }, 1000 * 15);
            });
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

              refreshSessionIdentity();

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

              // Remover lock de inicialização
              initializingSession.delete(id);
              logger.info(`✅ Conexão ${name} (ID: ${id}) inicializada com sucesso`);

              resolve(wsocket);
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

                const isRestartRequired = statusCode === DisconnectReason.restartRequired;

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
                } else if (isRestartRequired) {
                  // Erro 515 (restart_required) durante pareamento - IGNORAR
                  logger.warn(
                    `⚠️  Conexão ${name} recebeu código 515 (restart_required). Ignorando reconexão automática para evitar conflito.`
                  );
                  try {
                    removeWbot(id, false);
                  } catch {}
                  if (pendingRestartTimers.has(id)) {
                    clearTimeout(pendingRestartTimers.get(id));
                    pendingRestartTimers.delete(id);
                  }
                  // Remover lock de inicialização
                  initializingSession.delete(id);
                  // NÃO reconecta automaticamente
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
        wsocket.ev.on("creds.update", async () => {
          try {
            logger.info(`🔐 [Baileys][${name}] Salvando credenciais...`);
            await saveCreds();
            logger.info(`✅ [Baileys][${name}] Credenciais salvas com sucesso`);
          } catch (err) {
            logger.error(`❌ [Baileys][${name}] Erro ao salvar credenciais:`, err);
          } finally {
            refreshSessionIdentity();
          }
        });

        try {
          const storeAny: any = (wsocket as any)?.store;
          if (storeAny?.bind && typeof storeAny.bind === "function") {
            storeAny.bind(wsocket.ev);
          }
        } catch {}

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
      // Remover lock em caso de erro
      const whatsappId = whatsapp?.id;
      if (whatsappId) {
        initializingSession.delete(whatsappId);
        logger.error(`❌ Erro ao inicializar sessão ID ${whatsappId}:`, error);
      }
      Sentry.captureException(error);
      logger.error(error);
      reject(error);
    }
  });
};
