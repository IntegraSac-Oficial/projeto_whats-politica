import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import { MessageData } from "../../rabbitmq";
import { getIO } from "../../libs/socket";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import {
  verifyMessage,
  verifyMediaMessage
} from "../WbotServices/wbotMessageListener";
import Contact from "../../models/Contact";
import Whatsapp from "../../models/Whatsapp";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";
import { handleMessage } from "../WbotServices/wbotMessageListener";
import { getWbot } from "../../libs/wbot";
import Queue from "../../models/Queue";
import User from "../../models/User";
import Tag from "../../models/Tag";
import Campaign from "../../models/Campaign";
import CampaignShipping from "../../models/CampaignShipping";
import { getMessageOptions } from "../WbotServices/SendWhatsAppMedia";
import path from "path";
import moment from "moment";
import ShowTicketService from "../TicketServices/ShowTicketService";
import GetWhatsappWbot from "../../helpers/GetWhatsappWbot";
import { Mutex } from "async-mutex";
import fs from "fs";
import { Op, QueryTypes } from "sequelize";
import ContactList from "../../models/ContactList";
import ContactListItem from "../../models/ContactListItem";
import { isNull } from "lodash";
import sequelize from "../../database";
import TicketTraking from "../../models/TicketTraking";
import {
  refreshAllViews,
  refreshView
} from "../../jobs/DashboardViewsRefreshJob";
import cache from "../../libs/cache";
import {
  ImportContactsAsync,
  ImportProgress,
  ImportResult
} from "../ContactListService/ImportContactsAsync";
import { CampaignCache } from "../../libs/campaignCache";
import { CampaignRateLimitService } from "../CampaignService/RateLimitService";
import { CampaignBlacklistService } from "../CampaignService/BlacklistService";
import { BusinessHoursService } from "../CampaignService/BusinessHoursService";
import { publishDelayedCampaign } from "../../rabbitmq/producers/delayedProducer";

// --- Fase 1.3: processedMessages com limite (LRU manual) ---
const PROCESSED_MESSAGES_MAX = 10000;
const processedMessages = new Set<string>();

function addProcessedMessage(id: string): void {
  if (processedMessages.size >= PROCESSED_MESSAGES_MAX) {
    // Remove o primeiro (mais antigo) — Set mantém ordem de inserção
    const first = processedMessages.values().next().value;
    processedMessages.delete(first);
  }
  processedMessages.add(id);
}

interface PendingAck {
  messageId: string;
  ack: number;
  companyId: number;
  timestamp: number;
}
const pendingAcks = new Map<string, PendingAck>();

const PENDING_ACK_EXPIRATION = 5 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [key, ack] of pendingAcks.entries()) {
    if (now - ack.timestamp > PENDING_ACK_EXPIRATION) {
      pendingAcks.delete(key);
    }
  }
}, 60 * 1000);

// --- Fase 1.2: Mutex Maps com cleanup periódico ---
const contactLocks = new Map<string, Mutex>();
const numberLocks = new Map<string, Mutex>();
const MUTEX_MAX_SIZE = 5000;
const MUTEX_CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 min

const getContactMutex = (contactId: number, companyId: number): Mutex => {
  const key = `${companyId}:${contactId}`;
  if (!contactLocks.has(key)) {
    contactLocks.set(key, new Mutex());
  }
  return contactLocks.get(key);
};

const getNumberMutex = (number: string, companyId: number): Mutex => {
  const key = `${companyId}:${number}`;
  if (!numberLocks.has(key)) {
    numberLocks.set(key, new Mutex());
  }
  return numberLocks.get(key);
};

// Cleanup periódico: remove mutexes que não estão em uso (não locked)
setInterval(() => {
  let contactCleaned = 0;
  let numberCleaned = 0;

  if (contactLocks.size > MUTEX_MAX_SIZE) {
    for (const [key, mutex] of contactLocks.entries()) {
      if (!mutex.isLocked()) {
        contactLocks.delete(key);
        contactCleaned++;
      }
      if (contactLocks.size <= MUTEX_MAX_SIZE / 2) break;
    }
  }

  if (numberLocks.size > MUTEX_MAX_SIZE) {
    for (const [key, mutex] of numberLocks.entries()) {
      if (!mutex.isLocked()) {
        numberLocks.delete(key);
        numberCleaned++;
      }
      if (numberLocks.size <= MUTEX_MAX_SIZE / 2) break;
    }
  }

  if (contactCleaned > 0 || numberCleaned > 0) {
    logger.info(
      `🧹 Mutex cleanup: contactLocks -${contactCleaned} (${contactLocks.size}), numberLocks -${numberCleaned} (${numberLocks.size})`
    );
  }
}, MUTEX_CLEANUP_INTERVAL);

const recentTicketKeys = new Set<string>();
function makeTicketKey(
  companyId: number,
  contactId: number,
  whatsappId: number
) {
  return `${companyId}:${contactId}:${whatsappId}`;
}
setInterval(() => {
  recentTicketKeys.clear();
}, 60 * 1000);

class RabbitMQService {
  public async processIncomingMessage(messageData: MessageData): Promise<void> {
    logger.debug(
      {
        messageId: messageData.id || messageData.messageId,
        whatsappId: messageData.whatsappId,
        companyId: messageData.companyId,
        contactId: messageData.contactId,
        ticketId: messageData.ticketId,
        isGroup: messageData.isGroup,
        hasOriginalMessage: !!messageData.originalMessage,
        remoteJid: messageData.originalMessage?.key?.remoteJid
      },
      "🔄 RabbitMQService.processIncomingMessage START"
    );
    
    try {
      let whatsapp: Whatsapp | null = null;

      if (!messageData.companyId) {
        if (messageData.whatsappId) {
          whatsapp = await Whatsapp.findByPk(messageData.whatsappId);
          if (whatsapp) {
            messageData.companyId = whatsapp.companyId;
          } else {
            return;
          }
        } else {
          return;
        }
      } else if (messageData.whatsappId) {
        whatsapp = await Whatsapp.findByPk(messageData.whatsappId);
      }

      const provider = whatsapp?.provider?.toLowerCase?.() || "";
      if (provider === "whatsmeow") {
        logger.debug(
          {
            messageId: messageData.id || messageData.messageId,
            whatsappId: messageData.whatsappId,
            companyId: messageData.companyId,
            isGroup: messageData.isGroup,
            remoteJid: messageData.originalMessage?.key?.remoteJid
          },
          "⏭️ RabbitMQService: Ignorando mensagem porque o provider é WhatsMeow (já processado pelo listener do provider)"
        );
        return;
      }

      const messageId = messageData.messageId || messageData.id;

      const cacheKey = `${messageId}:${messageData.ticketId || ""}`;
      if (processedMessages.has(cacheKey)) {
        return;
      }

      addProcessedMessage(cacheKey);

      setTimeout(() => {
        processedMessages.delete(cacheKey);
      }, 60000);

      if (messageId) {
        const messageExists = await Message.findOne({
          where: {
            wid: messageId,
            companyId: messageData.companyId
          }
        });

        if (messageExists) {
          return;
        }
      }

      let senderNumber = null;
      if (messageData.originalMessage?.key?.remoteJid) {
        const remoteJid = messageData.originalMessage.key.remoteJid;
        senderNumber = remoteJid.split("@")[0].replace(/\D/g, "");
      }

      if (
        messageData.originalMessage &&
        messageData.isGroup &&
        messageData.groupContact
      ) {
        let wbot;
        try {
          wbot = getWbot(messageData.whatsappId);
        } catch (err) {
          if (err?.message === "ERR_WAPP_PAUSED") {
            logger.warn(
              `WhatsApp ${messageData.whatsappId} está PAUSED. Ignorando processamento de mensagem de grupo.`
            );
            return;
          }
          throw err;
        }

        if (!wbot) {
          logger.error(
            `WhatsApp não encontrado para ID: ${messageData.whatsappId}`
          );
          return;
        }

        await handleMessage(
          messageData.originalMessage,
          wbot,
          messageData.companyId,
          false
        );

        return;
      }

      if (messageData.isGroup && !messageData.ticketId) {
        const whatsapp = await Whatsapp.findByPk(messageData.whatsappId);

        if (!whatsapp || whatsapp.groupAsTicket !== "enabled") {
          return;
        }
      }

      if (senderNumber) {
        const numberMutex = getNumberMutex(senderNumber, messageData.companyId);

        return await numberMutex.runExclusive(async () => {
          if (!messageData.ticketId && !messageData.contactId) {
            const contact = await Contact.findOne({
              where: {
                number: senderNumber,
                companyId: messageData.companyId
              }
            });

            if (contact) {
              messageData.contactId = contact.id;

              const existingTicket = await Ticket.findOne({
                where: {
                  contactId: contact.id,
                  status: ["open", "pending"],
                  companyId: messageData.companyId
                },
                include: [
                  { model: Contact, as: "contact" },
                  { model: Whatsapp, as: "whatsapp" }
                ],
                order: [["updatedAt", "DESC"]]
              });

              if (existingTicket) {
                await this.processMessageWithTicket(
                  messageData,
                  existingTicket
                );
                return;
              }
            }
          }

          await this.processIncomingMessageInternal(messageData);
        });
      } else {
        return await this.processIncomingMessageInternal(messageData);
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        {
          error: err?.message || err,
          stack: err?.stack,
          errorName: err?.name,
          errorCode: err?.code,
          messageId: messageData.id || messageData.messageId,
          whatsappId: messageData.whatsappId,
          companyId: messageData.companyId,
          contactId: messageData.contactId,
          ticketId: messageData.ticketId,
          isGroup: messageData.isGroup,
          hasOriginalMessage: !!messageData.originalMessage,
          remoteJid: messageData.originalMessage?.key?.remoteJid
        },
        `❌ Erro ao processar mensagem recebida (RabbitMQService.processIncomingMessage): ${
          messageData.id || messageData.messageId
        }`
      );
    }
  }

  public async processIncomingMessageInternal(
    messageData: MessageData
  ): Promise<void> {
    try {
      if (
        !messageData.contactId &&
        messageData.originalMessage &&
        messageData.originalMessage.key &&
        messageData.originalMessage.key.remoteJid
      ) {
        try {
          const number = messageData.originalMessage.key.remoteJid
            .split("@")[0]
            .replace(/\D/g, "");

          if (number) {
            const contact = await Contact.findOne({
              where: {
                number,
                companyId: messageData.companyId
              }
            });

            if (contact) {
              messageData.contactId = contact.id;
            } else {
              logger.warn(`Nenhum contato encontrado para o número: ${number}`);
            }
          }
        } catch (err) {
          logger.error(`Erro ao tentar recuperar contactId: ${err.message}`);
        }
      }

      if (messageData.ticketId) {
        const ticket = await Ticket.findOne({
          where: {
            id: messageData.ticketId,
            companyId: messageData.companyId
          },
          include: [
            { model: Contact, as: "contact" },
            { model: Whatsapp, as: "whatsapp" }
          ]
        });

        if (ticket) {
          await this.processMessageWithTicket(messageData, ticket);
          return;
        } else {
          logger.error(`Ticket não encontrado: ${messageData.ticketId}`);
        }
      }

      if (messageData.contactId) {
        const contactMutex = getContactMutex(
          messageData.contactId,
          messageData.companyId
        );

        return await contactMutex.runExclusive(async () => {
          const contact = await Contact.findByPk(messageData.contactId);

          if (!contact) {
            logger.error(`Contato não encontrado: ${messageData.contactId}`);
            return;
          }

          if (messageData.isGroup) {
            const whatsapp = await Whatsapp.findByPk(messageData.whatsappId);
            if (!whatsapp || whatsapp.groupAsTicket !== "enabled") {
              return;
            }
          }

          const ticket = await Ticket.findOne({
            where: {
              contactId: contact.id,
              status: ["open", "pending"],
              companyId: messageData.companyId,
              whatsappId: messageData.whatsappId
            },
            include: [
              { model: Contact, as: "contact" },
              { model: Whatsapp, as: "whatsapp" }
            ],
            order: [["updatedAt", "DESC"]]
          });

          if (ticket) {
            await this.processMessageWithTicket(messageData, ticket);
            return;
          } else {
            try {
              const whatsapp = await Whatsapp.findByPk(messageData.whatsappId);

              if (!whatsapp) {
                logger.error(
                  `Whatsapp não encontrado: ${messageData.whatsappId}`
                );
                return;
              }

              if (messageData.isGroup && whatsapp.groupAsTicket !== "enabled") {
                return;
              }

              const doubleCheck = await Ticket.findOne({
                where: {
                  contactId: contact.id,
                  status: ["open", "pending"],
                  companyId: messageData.companyId,
                  whatsappId: messageData.whatsappId
                }
              });

              if (doubleCheck) {
                const fullTicket = await Ticket.findByPk(doubleCheck.id, {
                  include: [
                    { model: Contact, as: "contact" },
                    { model: Whatsapp, as: "whatsapp" }
                  ]
                });
                await this.processMessageWithTicket(messageData, fullTicket);
                return;
              }

              let newTicket: Ticket;
              const key = makeTicketKey(
                messageData.companyId,
                contact.id,
                whatsapp.id
              );
              if (recentTicketKeys.has(key)) {
                const existing = await Ticket.findOne({
                  where: {
                    contactId: contact.id,
                    companyId: messageData.companyId,
                    whatsappId: whatsapp.id,
                    status: ["open", "pending"]
                  }
                });
                if (existing) {
                  await this.processMessageWithTicket(messageData, existing);
                  return;
                }
              }
              try {
                newTicket = await Ticket.create({
                  contactId: contact.id,
                  status: "pending",
                  companyId: messageData.companyId,
                  whatsappId: whatsapp.id,
                  isGroup: messageData.isGroup || false
                });
                recentTicketKeys.add(key);
              } catch (e: any) {
                if (e?.name === "SequelizeUniqueConstraintError") {
                  const existing = await Ticket.findOne({
                    where: {
                      contactId: contact.id,
                      companyId: messageData.companyId,
                      whatsappId: whatsapp.id,
                      status: ["open", "pending", "group", "nps", "lgpd"]
                    }
                  });
                  if (existing) {
                    newTicket = existing;
                  } else {
                    throw e;
                  }
                } else {
                  throw e;
                }
              }

              const fullTicket = await Ticket.findByPk(newTicket.id, {
                include: [
                  { model: Contact, as: "contact" },
                  { model: Whatsapp, as: "whatsapp" }
                ]
              });

              await this.processMessageWithTicket(messageData, fullTicket);
              return;
            } catch (err) {
              logger.error(`Erro ao criar novo ticket: ${err.message}`);
            }
          }
        });
      }

      if (
        !messageData.contactId &&
        !messageData.ticketId &&
        messageData.originalMessage &&
        messageData.whatsappId
      ) {
        try {
          const whatsapp = await Whatsapp.findByPk(messageData.whatsappId);
          if (!whatsapp) {
            logger.error(`Whatsapp não encontrado: ${messageData.whatsappId}`);
            return;
          }

          const isGroup =
            messageData.originalMessage.key.remoteJid?.endsWith("@g.us");
          if (isGroup && whatsapp.groupAsTicket !== "enabled") {
            return;
          }

          let wbot;
          try {
            wbot = getWbot(messageData.whatsappId);
          } catch (err) {
            if (err?.message === "ERR_WAPP_PAUSED") {
              logger.warn(
                `WhatsApp ${messageData.whatsappId} está PAUSED. Abortando verificação de contato.`
              );
              return;
            }
            throw err;
          }
          if (!wbot) {
            logger.error(
              `WhatsApp não encontrado para ID: ${messageData.whatsappId}`
            );
            return;
          }

          const remoteJid = messageData.originalMessage.key.remoteJid;
          const number = remoteJid.split("@")[0];

          const numberMutex = getNumberMutex(number, messageData.companyId);

          return await numberMutex.runExclusive(async () => {
            const existingContact = await Contact.findOne({
              where: {
                number,
                companyId: messageData.companyId
              }
            });

            if (existingContact) {
              const existingTicket = await Ticket.findOne({
                where: {
                  contactId: existingContact.id,
                  status: ["open", "pending"],
                  companyId: messageData.companyId,
                  whatsappId: messageData.whatsappId
                },
                include: [
                  { model: Contact, as: "contact" },
                  { model: Whatsapp, as: "whatsapp" }
                ],
                order: [["updatedAt", "DESC"]]
              });

              if (existingTicket) {
                await this.processMessageWithTicket(
                  { ...messageData, contactId: existingContact.id },
                  existingTicket
                );
                return;
              }
            }

            const msgContact = {
              id: remoteJid,
              name: messageData.originalMessage.pushName || number
            };

            const contact = await this.verifyContact(
              msgContact,
              wbot,
              messageData.companyId
            );

            const lastCheckTicket = await Ticket.findOne({
              where: {
                contactId: contact.id,
                status: ["open", "pending"],
                companyId: messageData.companyId,
                whatsappId: whatsapp.id
              },
              include: [
                { model: Contact, as: "contact" },
                { model: Whatsapp, as: "whatsapp" }
              ],
              order: [["updatedAt", "DESC"]]
            });

            if (lastCheckTicket) {
              await this.processMessageWithTicket(
                { ...messageData, contactId: contact.id },
                lastCheckTicket
              );
              return;
            }

            let newTicket: Ticket;
            const key = makeTicketKey(
              messageData.companyId,
              contact.id,
              whatsapp.id
            );
            if (recentTicketKeys.has(key)) {
              const existing = await Ticket.findOne({
                where: {
                  contactId: contact.id,
                  companyId: messageData.companyId,
                  whatsappId: whatsapp.id,
                  status: ["open", "pending"]
                }
              });
              if (existing) {
                await this.processMessageWithTicket(
                  { ...messageData, contactId: contact.id },
                  existing
                );
                return;
              }
            }
            try {
              newTicket = await Ticket.create({
                contactId: contact.id,
                status: "pending",
                companyId: messageData.companyId,
                whatsappId: whatsapp.id,
                isGroup
              });
              recentTicketKeys.add(key);
            } catch (e: any) {
              if (e?.name === "SequelizeUniqueConstraintError") {
                const existing = await Ticket.findOne({
                  where: {
                    contactId: contact.id,
                    companyId: messageData.companyId,
                    whatsappId: whatsapp.id,
                    status: ["open", "pending", "group", "nps", "lgpd"]
                  }
                });
                if (existing) {
                  newTicket = existing;
                } else {
                  throw e;
                }
              } else {
                throw e;
              }
            }

            const fullTicket = await Ticket.findByPk(newTicket.id, {
              include: [
                { model: Contact, as: "contact" },
                { model: Whatsapp, as: "whatsapp" }
              ]
            });

            await this.processMessageWithTicket(
              { ...messageData, contactId: contact.id },
              fullTicket
            );
          });
        } catch (err) {
          logger.error(
            `Erro ao tentar criar automaticamente contato e ticket: ${err.message}`
          );
        }
      }

      logger.error({
        messageId: messageData.messageId || messageData.id,
        whatsappId: messageData.whatsappId,
        companyId: messageData.companyId,
        contactId: messageData.contactId,
        ticketId: messageData.ticketId,
        isGroup: messageData.isGroup,
        hasOriginalMessage: !!messageData.originalMessage,
        remoteJid: messageData.originalMessage?.key?.remoteJid
      }, `❌ Não foi possível processar mensagem sem contactId ou ticketId: ${
        messageData.messageId || messageData.id
      }`);
    } catch (err) {
      Sentry.captureException(err);
      logger.error({
        error: err?.message || err,
        stack: err?.stack,
        errorName: err?.name,
        errorCode: err?.code,
        messageId: messageData.id || messageData.messageId,
        whatsappId: messageData.whatsappId,
        companyId: messageData.companyId,
        contactId: messageData.contactId,
        ticketId: messageData.ticketId,
        isGroup: messageData.isGroup,
        hasOriginalMessage: !!messageData.originalMessage,
        remoteJid: messageData.originalMessage?.key?.remoteJid
      }, `❌ Erro ao processar mensagem recebida (RabbitMQService.processIncomingMessageInternal): ${
        messageData.id || messageData.messageId
      }`);
    }
  }

  public async processMessageWithTicket(
    messageData: MessageData,
    ticket: Ticket
  ): Promise<void> {
    try {
      const messageId = messageData.messageId || messageData.id;

      if (messageId) {
        const messageExistsForTicket = await Message.findOne({
          where: {
            wid: messageId,
            ticketId: ticket.id,
            companyId: ticket.companyId
          }
        });
        if (messageExistsForTicket) {
          return;
        }
        const messageExistsGlobal = await Message.findOne({
          where: { wid: messageId, companyId: ticket.companyId }
        });
        if (messageExistsGlobal) {
          return;
        }
      }

      if (messageData.originalMessage) {
        if (!messageData.originalMessage || !messageData.originalMessage.key) {
          logger.error(
            `Mensagem original inválida: ${JSON.stringify(
              messageData.originalMessage
            )}`
          );
          return;
        }

        // Buscar informações do WhatsApp para verificar provider
        const whatsappData = await Whatsapp.findByPk(messageData.whatsappId);
        const isWhatsMeow = whatsappData?.provider === 'whatsmeow';

        let wbot;
        if (isWhatsMeow) {
          // Para WhatsMeow, criar um mock do wbot
          logger.debug({ whatsappId: messageData.whatsappId }, 'Creating mock wbot for WhatsMeow in RabbitMQ');
          const downloadMediaFromWhatsMeow = async (msg: any) => {
            try {
              const axios = (await import('axios')).default;
              const { WHATSMEOW_API_URL, WHATSMEOW_API_KEY } = await import('../../config/whatsmeow');

              const response = await axios.post(
                `${WHATSMEOW_API_URL}/api/v1/sessions/${messageData.whatsappId}/download-media`,
                { message: msg.message },
                { headers: { 'X-API-Key': WHATSMEOW_API_KEY } }
              );

              const BufferModule = await import('buffer');
              return BufferModule.Buffer.from(response.data.data, 'base64');
            } catch (error) {
              logger.error({ error, whatsappId: messageData.whatsappId }, 'Erro ao baixar mídia via WhatsMeow no RabbitMQ');
              throw error;
            }
          };

          wbot = {
            id: messageData.whatsappId,
            whatsappId: messageData.whatsappId,
            provider: 'whatsmeow',
            user: {
              id: `${whatsappData?.number || messageData.whatsappId}@s.whatsapp.net`,
              name: whatsappData?.name || 'WhatsMeow'
            },
            ev: {
              on: () => {} // No-op
            },
            profilePictureUrl: async (jid: string) => {
              return `${process.env.FRONTEND_URL}/nopicture.png`;
            },
            downloadMediaFromProvider: downloadMediaFromWhatsMeow,
            updateMediaMessage: downloadMediaFromWhatsMeow
          } as any;
        } else {
          // Para Baileys, usar getWbot normalmente
          try {
            wbot = getWbot(messageData.whatsappId);
          } catch (err) {
            if (err?.message === "ERR_WAPP_PAUSED") {
              logger.warn(
                `WhatsApp ${messageData.whatsappId} está PAUSED. Ignorando processamento de mensagem com ticket.`
              );
              return;
            }
            throw err;
          }

          if (!wbot) {
            logger.error(
              `WhatsApp não encontrado para ID: ${messageData.whatsappId}`
            );
            return;
          }
        }

        try {
          const originalMessageId = messageData.originalMessage.key?.id;

          if (originalMessageId) {
            const existingMessage = await Message.findOne({
              where: {
                wid: originalMessageId,
                ticketId: ticket.id,
                companyId: ticket.companyId
              }
            });

            if (existingMessage) {
              return;
            }
          }

          if (messageData.isGroup && messageData.groupContact) {
            await handleMessage(
              messageData.originalMessage,
              wbot,
              ticket.companyId,
              false
            );
          } else {
            await handleMessage(
              messageData.originalMessage,
              wbot,
              ticket.companyId,
              false
            );
          }
        } catch (err) {
          logger.error(`Erro ao processar mensagem original: ${err.message}`);
        }
        return;
      }

      if (messageData.mediaUrl) {
        try {
          const message = await Message.create({
            ticketId: ticket.id,
            body: messageData.body || messageData.mediaUrl.split("/").pop(),
            contactId: ticket.contactId,
            fromMe: false,
            read: false,
            mediaUrl: messageData.mediaUrl,
            mediaType: messageData.mediaUrl
              .split(".")
              .pop()
              .toLowerCase()
              .includes("mp4")
              ? "video"
              : messageData.mediaUrl
                  .split(".")
                  .pop()
                  .toLowerCase()
                  .includes("mp3") ||
                messageData.mediaUrl
                  .split(".")
                  .pop()
                  .toLowerCase()
                  .includes("ogg")
              ? "audio"
              : messageData.mediaUrl
                  .split(".")
                  .pop()
                  .toLowerCase()
                  .includes("pdf")
              ? "document"
              : "image",
            wid: messageData.messageId || messageData.id,
            timestamp: messageData.timestamp
          });

          if (messageId && pendingAcks.has(messageId)) {
            const pendingAck = pendingAcks.get(messageId);
            await message.update({ ack: pendingAck.ack });
            pendingAcks.delete(messageId);

            const io = getIO();
            io.of(String(messageData.companyId)).emit(
              `company-${messageData.companyId}-appMessage`,
              {
                action: "update",
                message
              }
            );
          }

          await ticket.update({
            lastMessage:
              messageData.body || messageData.mediaUrl.split("/").pop()
          });
        } catch (err) {
          logger.error(`Erro ao processar mídia: ${err.message}`);

          await verifyMessage(
            {
              key: { id: messageData.messageId || messageData.id },
              message: { conversation: messageData.body }
            },
            ticket,
            ticket.contact,
            null,
            false,
            false
          );
        }
      } else {
        const messageId = messageData.messageId || messageData.id;
        await verifyMessage(
          {
            key: { id: messageId },
            message: { conversation: messageData.body }
          },
          ticket,
          ticket.contact,
          null,
          false,
          false
        );

        if (messageId && pendingAcks.has(messageId)) {
          const pendingAck = pendingAcks.get(messageId);

          const message = await Message.findOne({
            where: { wid: messageId }
          });

          if (message) {
            await message.update({ ack: pendingAck.ack });
            pendingAcks.delete(messageId);

            const io = getIO();
            io.of(String(messageData.companyId)).emit(
              `company-${messageData.companyId}-appMessage`,
              {
                action: "update",
                message
              }
            );
          }
        }
      }

      const io = getIO();
      io.of(String(messageData.companyId))
        .to(String(ticket.id))
        .emit(`company-${messageData.companyId}-ticket`, {
          action: "newMessage",
          ticketId: ticket.id
        });
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `Erro ao processar mensagem com ticket ${ticket.id}:`,
        {
          error: err.message,
          stack: err.stack,
          messageId: messageData.messageId || messageData.id,
          ticketId: ticket.id,
          companyId: messageData.companyId,
          hasMedia: !!messageData.mediaUrl,
          mediaUrl: messageData.mediaUrl
        }
      );
    }
  }

  public async processOutgoingMessage(messageData: MessageData): Promise<void> {
    try {
      if (!messageData.ticketId) {
        logger.error(
          `Mensagem de saída sem ticketId: ${
            messageData.id || messageData.messageId
          }`
        );
        return;
      }

      const ticket = await Ticket.findOne({
        where: {
          id: messageData.ticketId,
          companyId: messageData.companyId
        }
      });

      if (!ticket) {
        logger.error(
          `Ticket não encontrado para a mensagem: ${messageData.id}, ticketId=${messageData.ticketId}`
        );
        return;
      }

      await SendWhatsAppMessage({
        body: messageData.body,
        ticket,
        quotedMsg: null
      });

      const io = getIO();
      io.of(String(messageData.companyId))
        .to(String(ticket.id))
        .emit(`company-${messageData.companyId}-ticket`, {
          action: "newMessage",
          ticketId: ticket.id
        });
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `Erro ao processar mensagem de saída: ${messageData.id}`,
        err.message
      );
    }
  }

  public async processAckMessage(messageData: MessageData): Promise<void> {
      try {
        if (!messageData.messageId || messageData.ack === undefined) {
          return;
        }

        // Fase 1: Query leve — só busca campos necessários para decidir se precisa atualizar
        const messageToUpdate = await Message.findOne({
          where: {
            wid: messageData.messageId
          },
          attributes: ["id", "ack", "fromMe", "ticketId", "companyId", "contactId"]
        });

        if (!messageToUpdate) {
          pendingAcks.set(messageData.messageId, {
            messageId: messageData.messageId,
            ack: messageData.ack,
            companyId: messageData.companyId,
            timestamp: Date.now()
          });
          return;
        }

        // ACK já é igual ou maior — nada a fazer
        if (messageToUpdate.ack >= messageData.ack) {
          return;
        }

        // Fase 2: UPDATE direto
        await messageToUpdate.update({ ack: messageData.ack });

        // Fase 3: Reload com includes para o socket emit (frontend precisa do objeto completo)
        const fullMessage = await Message.findByPk(messageToUpdate.id, {
          include: [
            "contact",
            {
              model: Ticket,
              as: "ticket",
              include: [
                {
                  model: Contact,
                  attributes: [
                    "id", "name", "number", "email", "profilePicUrl",
                    "acceptAudioMessage", "active", "urlPicture", "companyId"
                  ],
                  include: ["extraInfo", "tags"]
                },
                { model: Queue, attributes: ["id", "name", "color"] },
                { model: Whatsapp, attributes: ["id", "name", "groupAsTicket"] },
                { model: User, attributes: ["id", "name"] },
                { model: Tag, as: "tags", attributes: ["id", "name", "color"] }
              ]
            },
            {
              model: Message,
              as: "quotedMsg",
              include: ["contact"]
            }
          ]
        });

        if (fullMessage) {
          const io = getIO();
          io.of(String(messageData.companyId)).emit(
            `company-${messageData.companyId}-appMessage`,
            {
              action: "update",
              message: fullMessage
            }
          );
        }

        // Fase 4: Atualizar unreadMessages do ticket se necessário
        if (
          messageData.ack >= 3 &&
          !messageToUpdate.fromMe &&
          messageToUpdate.ticketId
        ) {
          const ticket = await Ticket.findOne({
            where: { id: messageToUpdate.ticketId },
            attributes: ["id", "unreadMessages", "companyId"]
          });

          if (ticket && ticket.unreadMessages > 0) {
            await ticket.update({ unreadMessages: 0 });

            await ticket.reload({
              include: [
                { model: Queue, as: "queue", attributes: ["id", "name", "color"] },
                { model: User, as: "user", attributes: ["id", "name"] },
                { model: Contact, as: "contact", attributes: ["id", "name", "number", "profilePicUrl", "companyId"], include: ["tags", "extraInfo"] },
                { model: Whatsapp, as: "whatsapp", attributes: ["id", "name"] },
                { model: Tag, as: "tags", attributes: ["id", "name", "color"] }
              ]
            });

            const io = getIO();
            io.of(String(messageData.companyId)).emit(
              `company-${messageData.companyId}-ticket`,
              {
                action: "update",
                ticket: ticket
              }
            );
          }
        }
      } catch (err) {
        Sentry.captureException(err);
        logger.error(`Erro ao processar ACK: ${err.message}`);
      }
    }



  public async processCampaignMessage(messageData: MessageData): Promise<void> {
    try {
      if (
        !messageData.campaignId ||
        !messageData.contactId ||
        !messageData.whatsappId
      ) {
        logger.error(
          "❌ Dados insuficientes para processar mensagem de campanha"
        );
        return;
      }

      const stageKey = messageData.stage || "main";
      
      // Usar cache Redis distribuído ao invés de Set em memória
      const isProcessed = await CampaignCache.isProcessed(
        messageData.companyId,
        messageData.campaignId,
        messageData.contactId,
        stageKey
      );
      
      if (isProcessed) {
        return;
      }

      const campaign = await Campaign.findByPk(messageData.campaignId, {
        include: [
          {
            model: ContactList,
            as: "contactList",
            attributes: ["id", "name"],
            include: [
              {
                model: ContactListItem,
                as: "contacts",
                where: { id: messageData.contactId },
                required: true
              }
            ]
          },
          {
            model: Whatsapp,
            as: "whatsapp",
            attributes: ["id", "name"]
          },
          {
            model: CampaignShipping,
            as: "shipping"
          }
        ]
      });

      if (!campaign || !campaign.contactList) {
        logger.error(
          `❌ Campanha ${messageData.campaignId} não encontrada ou contato ID ${messageData.contactId} não pertence à lista`
        );
        return;
      }

      if (
        ["CANCELADA", "INATIVA", "FINALIZADA"].includes(
          (campaign as any).status
        )
      ) {
        if (messageData.campaignShippingId) {
          const cs = await CampaignShipping.findByPk(
            messageData.campaignShippingId
          );
          if (cs?.deliveredAt) {
            return;
          }
        }
        logger.warn(
          `⚠️ Campanha ${campaign.id} em status ${campaign.status}. Ignorando mensagem atrasada para contato ${messageData.contactId}.`
        );
        return;
      }

      if (campaign.whatsappId !== messageData.whatsappId) {
        logger.error(
          `❌ WhatsApp ID inconsistente: ${messageData.whatsappId} vs ${campaign.whatsappId} para campanha ${messageData.campaignId}`
        );
        return;
      }

      if (
        !campaign.contactList.contacts ||
        campaign.contactList.contacts.length === 0
      ) {
        logger.error(
          `❌ Contato ID ${messageData.contactId} não pertence à lista da campanha ${messageData.campaignId}`
        );
        return;
      }

      const contactListItem = campaign.contactList.contacts[0];

      // Verificar se contato está na blacklist antes de processar
      const isBlacklisted = await CampaignBlacklistService.isBlacklisted(
        contactListItem.number,
        messageData.companyId
      );

      if (isBlacklisted) {
        logger.info(
          `🚫 Contato ${contactListItem.number} está na blacklist. Cancelando envio.`
        );
        
        if (messageData.campaignShippingId) {
          const campaignShipping = await CampaignShipping.findByPk(
            messageData.campaignShippingId
          );
          if (campaignShipping) {
            await campaignShipping.update({
              error: true,
              errorMessage: "Contato opt-out (blacklist)"
            });
          }
        }
        return;
      }

      if (contactListItem.isGroup) {
        if (messageData.campaignShippingId) {
          const campaignShipping = await CampaignShipping.findByPk(
            messageData.campaignShippingId
          );
          if (campaignShipping) {
            await campaignShipping.update({
              deliveredAt: moment(),
              confirmation: false
            });
          }
        }

        return;
      }

      // Marcar como processado no cache Redis
      await CampaignCache.markAsProcessed(
        messageData.companyId,
        messageData.campaignId,
        messageData.contactId,
        stageKey
      );

      const whatsapp = await Whatsapp.findByPk(messageData.whatsappId);
      if (!whatsapp) {
        logger.error(
          `❌ Whatsapp ${messageData.whatsappId} não encontrado para a campanha ${messageData.campaignId}`
        );
        return;
      }

      // Verificar horário comercial
      const isWithinBusinessHours = await BusinessHoursService.isWithinBusinessHours(
        messageData.companyId
      );

      if (!isWithinBusinessHours) {
        const nextBusinessTime = await BusinessHoursService.getNextBusinessHoursTime(
          messageData.companyId
        );

        if (nextBusinessTime) {
          const delayMs = Math.max(0, nextBusinessTime.getTime() - Date.now());
          logger.info(
            `⏰ Fora do horário comercial. Reagendando mensagem para ${nextBusinessTime.toISOString()}`
          );
          await publishDelayedCampaign(messageData, delayMs);
        }
        return;
      }

      // Verificar rate limiting antes de processar
      const rateLimitCheck = await CampaignRateLimitService.canSendMessage(
        messageData.whatsappId,
        messageData.companyId
      );

      if (!rateLimitCheck.allowed) {
        logger.warn(
          `⏸️ Rate limit atingido para WhatsApp ${messageData.whatsappId}: ${rateLimitCheck.reason}. Aguardando ${rateLimitCheck.waitSeconds}s`
        );
        
        // Reagendar mensagem para depois do cooldown
        if (rateLimitCheck.waitSeconds && rateLimitCheck.waitSeconds > 0) {
          const delayMs = Math.min((rateLimitCheck.waitSeconds + 1) * 1000, 300000); // Max 5 minutos
          await publishDelayedCampaign(
            messageData,
            delayMs
          );
        }
        return;
      }

      let campaignShipping = null;
      if (messageData.campaignShippingId) {
        campaignShipping = await CampaignShipping.findByPk(
          messageData.campaignShippingId
        );
        if (!campaignShipping) {
          logger.error(
            `❌ Registro de envio ID ${messageData.campaignShippingId} não encontrado para a campanha ${messageData.campaignId}`
          );
          return;
        }

        if (
          campaignShipping.deliveredAt ||
          (campaignShipping as any).notConfirmedAt
        ) {
          return;
        }
      }

      let ticket = null;
      const normalizeBool = (val: any): boolean => {
        if (typeof val === "boolean") return val;
        if (!val) return false;
        const s = String(val).toLowerCase();
        return [
          "enabled",
          "habilitado",
          "true",
          "1",
          "sim",
          "ativo",
          "on"
        ].includes(s);
      };

      const normalizeStatus = (val: any): string => {
        if (!val) return "pending";
        const s = String(val).toLowerCase();
        if (["closed", "fechado"].includes(s)) return "closed";
        if (["open", "aberto"].includes(s)) return "open";
        if (["pending", "pendente"].includes(s)) return "pending";
        if (["group", "grupo"].includes(s)) return "group";
        if (["nps"].includes(s)) return "nps";
        if (["lgpd"].includes(s)) return "lgpd";
        return "pending";
      };

      const shouldOpenTicket = normalizeBool((campaign as any).openTicket);

      if (shouldOpenTicket) {
        let contact = await Contact.findOne({
          where: {
            number: contactListItem.number,
            companyId: messageData.companyId
          }
        });

        if (!contact) {
          contact = await Contact.create({
            name: contactListItem.name,
            number: contactListItem.number,
            email: contactListItem.email,
            isGroup: contactListItem.isGroup || false,
            companyId: messageData.companyId
          });
        }

        ticket = await Ticket.findOne({
          where: {
            contactId: contact.id,
            companyId: campaign.companyId,
            whatsappId: whatsapp.id,
            status: ["open", "pending"]
          }
        });

        if (!ticket) {
          const rawStatusTicket = (campaign as any).statusTicket;
          const statusToUse = normalizeStatus(rawStatusTicket);
          logger.info(
            `[CAMPAIGN][TICKET_CREATE] Campanha ${
              campaign.id
            } (openTicket=${String(
              (campaign as any).openTicket
            )}, statusTicketRaw=${String(
              rawStatusTicket
            )}) -> criando ticket com status '${statusToUse}' para contato ${
              contactListItem.number
            }`
          );
          ticket = await Ticket.create({
            companyId: campaign.companyId,
            contactId: contact.id,
            whatsappId: whatsapp.id,
            queueId: campaign.queueId || null,
            userId: campaign.userId || null,
            status: statusToUse
          });
        } else {
          logger.info(
            `[CAMPAIGN][TICKET_REUSE] Reutilizando ticket ${ticket.id} com status '${ticket.status}' para campanha ${campaign.id} e contato ${contactListItem.number}`
          );
        }

        ticket = await ShowTicketService(ticket.id, campaign.companyId);
      }

      try {
        // Se campaign.confirmation=true e stage === 'confirmation', envia a mensagem de confirmação
        if (
          (campaign as any).confirmation &&
          messageData.stage === "confirmation"
        ) {
          if (!campaignShipping) {
            logger.warn(
              `⚠️ campaignShipping não encontrado para envio de confirmação.`
            );
            return;
          }
          const wbot = await GetWhatsappWbot(whatsapp);
          const chatId = contactListItem.isGroup
            ? `${contactListItem.number}@g.us`
            : `${contactListItem.number}@s.whatsapp.net`;
          const body =
            campaignShipping.confirmationMessage || messageData.body || "";
          if (body) {
            await wbot.sendMessage(chatId, { text: body });
            await campaignShipping.update({
              confirmationRequestedAt: moment()
            });
            await this.sendCampaignStatusUpdate(
              campaign.id,
              campaign.companyId
            );
            logger.info(
              `Mensagem de confirmação enviada: Campanha ${campaign.id} → ${
                contactListItem.name || contactListItem.number
              }`
            );
          }
        } else if (
          (campaign as any).confirmation &&
          messageData.stage !== "confirmation"
        ) {
          // Se não confirmou, não envia a mensagem principal
          if (campaignShipping && !campaignShipping.confirmation) {
            logger.info(
              `⏸️ Aguardando confirmação do contato ${contactListItem.number} antes de enviar a principal.`
            );
            return;
          }
          await this.sendCampaignMessageWithListItem(
            messageData,
            campaign,
            contactListItem,
            ticket,
            whatsapp
          );
          // Garantir que o ticket permaneça "open" se a campanha assim exigir
          try {
            if (shouldOpenTicket && ticket) {
              const desired = normalizeStatus((campaign as any).statusTicket);
              if (desired === "open" && ticket.status !== "open") {
                const prev = ticket.status;
                await ticket.update({
                  status: "open",
                  userId: (campaign as any).userId || ticket.userId || null,
                  queueId: (campaign as any).queueId || ticket.queueId || null
                });
                logger.warn(
                  `[CAMPAIGN][TICKET_STATUS_FIX] Ajustado status do ticket ${ticket.id} de '${prev}' para 'open' (campanha ${campaign.id})`
                );
              }
            }
          } catch (fixErr) {
            logger.error(
              `Erro ao reforçar status 'open' no ticket da campanha ${campaign.id}: ${fixErr.message}`
            );
          }
        } else {
          // Sem confirmação habilitada: Segue o fluxo
          await this.sendCampaignMessageWithListItem(
            messageData,
            campaign,
            contactListItem,
            ticket,
            whatsapp
          );
          try {
            if (shouldOpenTicket && ticket) {
              const desired = normalizeStatus((campaign as any).statusTicket);
              if (desired === "open" && ticket.status !== "open") {
                const prev = ticket.status;
                await ticket.update({
                  status: "open",
                  userId: (campaign as any).userId || ticket.userId || null,
                  queueId: (campaign as any).queueId || ticket.queueId || null
                });
                logger.warn(
                  `[CAMPAIGN][TICKET_STATUS_FIX] Ajustado status do ticket ${ticket.id} de '${prev}' para 'open' (campanha ${campaign.id})`
                );
              }
            }
          } catch (fixErr) {
            logger.error(
              `Erro ao reforçar status 'open' no ticket da campanha ${campaign.id}: ${fixErr.message}`
            );
          }
        }

        if (
          messageData.campaignShippingId &&
          campaignShipping &&
          messageData.stage !== "confirmation"
        ) {
          await campaignShipping.update({
            deliveredAt: moment(),
            error: false,
            errorMessage: null
          });

          await this.sendCampaignStatusUpdate(campaign.id, campaign.companyId);
        }

        const target = contactListItem.name || contactListItem.number;
        if (
          (campaign as any).confirmation &&
          messageData.stage === "confirmation"
        ) {
          logger.info(
            `Mensagem de confirmação enviada: Campanha ${messageData.campaignId} → ${target}`
          );
        } else {
          logger.info(
            `✅ Mensagem enviada: Campanha ${messageData.campaignId} → ${target}`
          );
        }
      } catch (sendError) {
        Sentry.captureException(sendError);
        logger.error(
          `❌ Erro ao enviar mensagem de campanha ${messageData.campaignId} para ${contactListItem.name}: ${sendError.message}`
        );

        // Registrar erro para ativar cooldown se necessário
        await CampaignRateLimitService.registerError(
          messageData.whatsappId,
          messageData.companyId,
          sendError.message
        );

        if (messageData.campaignShippingId && campaignShipping) {
          await campaignShipping.update({
            deliveredAt: moment(),
            error: true,
            errorMessage: sendError.message.substring(0, 255)
          });

          await this.sendCampaignStatusUpdate(campaign.id, campaign.companyId);
        }
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `❌ Erro ao processar mensagem de campanha ${messageData.campaignId} para contato ${messageData.contactId}: ${err.message}`
      );
    }
  }

  private async sendCampaignMessageWithListItem(
    messageData: MessageData,
    campaign: Campaign,
    contactListItem: ContactListItem,
    ticket: Ticket | null,
    whatsapp: Whatsapp
  ): Promise<void> {
    try {
      const wbot = await GetWhatsappWbot(whatsapp);

      if (!wbot) {
        logger.error(
          `❌ WhatsApp bot não disponível para envio de campanha ${campaign.id}`
        );
        throw new Error("WhatsApp não conectado");
      }

      const chatId = contactListItem.isGroup
        ? `${contactListItem.number}@g.us`
        : `${contactListItem.number}@s.whatsapp.net`;

      if (!messageData.body) {
        logger.error(`❌ Mensagem vazia para campanha ${campaign.id}`);
        throw new Error("Mensagem vazia");
      }

      const message = `\u200c${messageData.body}`;

      const { exists: mediaExists, path: filePath } =
        await this.validateMediaFile(messageData, campaign);

      if (mediaExists && filePath) {
        try {
          const mediaName = path.basename(filePath);

          const options = await getMessageOptions(
            mediaName,
            filePath,
            String(campaign.companyId),
            message
          );

          if (Object.keys(options).length) {
            if (ticket) {
              const sentMessage = await wbot.sendMessage(chatId, {
                ...options
              });
              await verifyMediaMessage(
                sentMessage,
                ticket,
                ticket.contact,
                null,
                false,
                true,
                wbot
              );
            } else {
              await wbot.sendMessage(chatId, { ...options });
            }
          } else {
            logger.error(
              `❌ Erro ao preparar opções de mídia para campanha ${campaign.id}`
            );
            if (ticket) {
              const sentMessage = await wbot.sendMessage(chatId, {
                text: message
              });
              await verifyMessage(
                sentMessage,
                ticket,
                ticket.contact,
                null,
                true,
                false
              );
            } else {
              await wbot.sendMessage(chatId, { text: message });
            }
          }
        } catch (mediaError) {
          logger.error(
            `❌ Erro ao processar mídia para campanha ${campaign.id}: ${mediaError.message}`
          );
          if (ticket) {
            const sentMessage = await wbot.sendMessage(chatId, {
              text: message
            });
            await verifyMessage(
              sentMessage,
              ticket,
              ticket.contact,
              null,
              true,
              false
            );
          } else {
            await wbot.sendMessage(chatId, { text: message });
          }
        }
      } else {
        if (ticket) {
          const sentMessage = await wbot.sendMessage(chatId, { text: message });
          await verifyMessage(
            sentMessage,
            ticket,
            ticket.contact,
            null,
            true,
            false
          );
        } else {
          await wbot.sendMessage(chatId, { text: message });
        }
      }

      if (messageData.campaignShippingId) {
        const campaignShipping = await CampaignShipping.findByPk(
          messageData.campaignShippingId
        );
        if (campaignShipping) {
          await campaignShipping.update({
            deliveredAt: moment(),
            error: false,
            errorMessage: null
          });

          await this.sendCampaignStatusUpdate(campaign.id, campaign.companyId);
        }
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `❌ Erro ao enviar mensagem de campanha ${campaign.id} para ${
          contactListItem.name || contactListItem.number
        }: ${err.message}`
      );

      if (messageData.campaignShippingId) {
        const campaignShipping = await CampaignShipping.findByPk(
          messageData.campaignShippingId
        );
        if (campaignShipping) {
          await campaignShipping.update({
            deliveredAt: moment(),
            error: true,
            errorMessage: err.message.substring(0, 255)
          });

          await this.sendCampaignStatusUpdate(campaign.id, campaign.companyId);
        }
      }

      throw err;
    }
  }

  private async validateMediaFile(
    messageData: MessageData,
    campaign: Campaign
  ): Promise<{ exists: boolean; path: string | null }> {
    if (!messageData.mediaUrl && !campaign.mediaPath) {
      return { exists: false, path: null };
    }

    try {
      const mediaName = messageData.mediaUrl
        ? path.basename(messageData.mediaUrl)
        : campaign.mediaPath
        ? path.basename(campaign.mediaPath)
        : null;

      if (!mediaName) {
        return { exists: false, path: null };
      }

      const possiblePaths = [
        messageData.mediaUrl
          ? path.resolve("public", messageData.mediaUrl)
          : null,

        path.resolve("public", `company${campaign.companyId}`, mediaName),
        path.resolve(
          __dirname,
          "..",
          "..",
          "..",
          "public",
          `company${campaign.companyId}`,
          mediaName
        ),

        campaign.mediaPath
          ? path.resolve(
              "public",
              `company${campaign.companyId}`,
              campaign.mediaPath
            )
          : null,
        campaign.mediaPath
          ? path.resolve(
              __dirname,
              "..",
              "..",
              "..",
              "public",
              `company${campaign.companyId}`,
              campaign.mediaPath
            )
          : null,

        path.resolve("public", mediaName),
        path.resolve(__dirname, "..", "..", "..", "public", mediaName),

        path.resolve(
          __dirname,
          "..",
          "..",
          "public",
          `company${campaign.companyId}`,
          mediaName
        ),
        path.resolve(__dirname, "..", "..", "public", mediaName),

        path.resolve(`company${campaign.companyId}`, mediaName),
        path.resolve(mediaName)
      ].filter(Boolean);

      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          return { exists: true, path: filePath };
        }
      }

      logger.error(
        `❌ Arquivo de mídia não encontrado para campanha ${campaign.id}`
      );

      if (campaign.mediaPath) {
        await campaign.update({
          mediaPath: null,
          mediaName: null
        });
      }

      return { exists: false, path: null };
    } catch (err) {
      logger.error(`❌ Erro ao validar mídia: ${err.message}`);
      return { exists: false, path: null };
    }
  }

  private async verifyContact(
    msgContact: { id: string; name: string },
    wbot: any,
    companyId: number
  ): Promise<Contact> {
    try {
      const profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;

      const isGroup = msgContact.id.includes("@g.us");
      const number = msgContact.id.split("@")[0];

      const contactData = {
        name: msgContact.name || number,
        number,
        profilePicUrl,
        isGroup,
        companyId
      };

      const [contact] = await Contact.findOrCreate({
        where: {
          number,
          companyId
        },
        defaults: contactData
      });

      return contact;
    } catch (error) {
      logger.error(`Erro ao verificar/criar contato: ${error.message}`);
      throw error;
    }
  }

  private async sendCampaignStatusUpdate(
    campaignId: number,
    companyId: number
  ): Promise<void> {
    try {
      const campaign = await Campaign.findByPk(campaignId, {
        include: [
          {
            model: ContactList,
            as: "contactList",
            attributes: ["id", "name"],
            include: [
              {
                model: ContactListItem,
                as: "contacts",
                attributes: ["id", "name", "number", "email", "isWhatsappValid"]
              }
            ]
          },
          {
            model: Whatsapp,
            as: "whatsapp",
            attributes: ["id", "name"]
          },
          {
            model: CampaignShipping,
            as: "shipping"
          }
        ]
      });

      if (!campaign) return;

      const totalContacts = campaign.contactList?.contacts?.length || 0;
      const delivered = campaign.shipping.filter(
        msg => !isNull(msg.deliveredAt)
      ).length;
      const failed = campaign.shipping.filter(msg => msg.error === true).length;
      const pending = campaign.shipping.filter(
        msg => isNull(msg.deliveredAt) && !msg.error
      ).length;
      const confirmationRequested = campaign.shipping.filter(
        msg => !isNull(msg.confirmationRequestedAt)
      ).length;
      const confirmed = campaign.shipping.filter(
        msg => !isNull(msg.confirmedAt)
      ).length;
      const notConfirmed = campaign.shipping.filter(
        msg => !isNull((msg as any).notConfirmedAt)
      ).length;

      if (
        totalContacts > 0 &&
        delivered + failed + notConfirmed === totalContacts
      ) {
        await campaign.update({
          status: "FINALIZADA",
          completedAt: moment()
        });
      }

      const io = getIO();
      io.of(String(companyId)).emit(`company-${companyId}-campaign`, {
        action: "update",
        record: campaign,
        stats: {
          totalContacts,
          delivered,
          failed,
          pending,
          confirmationRequested,
          confirmed,
          notConfirmed,
          lastUpdate: new Date()
        }
      });
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `❌ Erro ao enviar atualização de status da campanha: ${err.message}`
      );
    }
  }

  public async processMaintenanceMessage(
    messageData: MessageData
  ): Promise<void> {
    try {
      if (!messageData.maintenanceType) {
        logger.error("❌ Tipo de manutenção não especificado");
        return;
      }

      if (!messageData.companyId) {
        logger.error(
          "❌ CompanyId não especificado para operação de manutenção"
        );
        return;
      }

      if (messageData.maintenanceType === "deleteAllContacts") {
        await this.processDeleteAllContacts(messageData);
      } else if (messageData.maintenanceType === "refreshDashboardViews") {
        await this.processRefreshDashboardViews(messageData);
      } else if (messageData.maintenanceType === "invalidateDiskUsageCache") {
        await this.processInvalidateDiskUsageCache(messageData);
      } else if (messageData.maintenanceType === "contactImport") {
        await this.processContactImport(messageData);
      } else {
        logger.error(
          `❌ Tipo de manutenção desconhecido: ${messageData.maintenanceType}`
        );
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `❌ Erro ao processar mensagem de manutenção: ${err.message}`
      );
    }
  }

  private async processDeleteAllContacts(
    messageData: MessageData
  ): Promise<void> {
    if (!messageData.companyId) {
      logger.error(
        "❌ CompanyId não especificado para exclusão em massa de contatos"
      );
      return;
    }

    logger.info(
      `🗑️ Iniciando exclusão em massa de contatos para a empresa ${messageData.companyId}`
    );

    const io = getIO();
    const companyId = messageData.companyId;

    try {
      io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
        action: "deleteAllContacts",
        status: "started",
        timestamp: new Date()
      });

      const LOCK_KEY = 90210;
      const lockRow: any = await sequelize.query(
        "SELECT pg_try_advisory_lock(:key, :companyId) AS locked",
        {
          type: QueryTypes.SELECT,
          replacements: { key: LOCK_KEY, companyId }
        }
      );

      const locked = Array.isArray(lockRow)
        ? (lockRow[0] as any)?.locked
        : (lockRow as any)?.locked;

      if (!locked) {
        logger.warn(
          `⚠️ Já existe uma exclusão em andamento para a empresa ${companyId}. Abortando.`
        );
        return;
      }

      let totalDeletedMessages = 0;
      let totalDeletedTrackings = 0;
      let totalDeletedTickets = 0;
      let totalDeletedOpportunities = 0;
      let totalDeletedContacts = 0;

      const withRetry = async <T>(
        fn: () => Promise<T>,
        label: string,
        max = 5
      ): Promise<T> => {
        let attempt = 0;
        // eslint-disable-next-line no-constant-condition
        while (true) {
          try {
            return await fn();
          } catch (err: any) {
            const msg = err?.message || "";
            const code = err?.parent?.code || err?.original?.code;
            const isDeadlock =
              msg.includes("deadlock detected") || code === "40P01";
            if (isDeadlock && attempt < max) {
              attempt += 1;
              const backoff = Math.min(5000, 300 * attempt);
              logger.warn(
                `Deadlock em ${label}. Tentativa ${attempt}/${max}. Aguardando ${backoff}ms...`
              );
              await new Promise(r => setTimeout(r, backoff));
              continue;
            }
            throw err;
          }
        }
      };

      const ticketBatchSize = 2000;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const ticketRows: any[] = (await sequelize.query(
          `SELECT id FROM "Tickets" WHERE "companyId" = :companyId ORDER BY id LIMIT ${ticketBatchSize}`,
          { type: QueryTypes.SELECT, replacements: { companyId } }
        )) as any[];

        if (!ticketRows.length) break;
        const batchIds = ticketRows.map(r => r.id);

        await withRetry(async () => {
          const t = await sequelize.transaction();
          try {
            const [{ count: messagesCount }]: any = await sequelize.query(
              `SELECT COUNT(*)::int AS count FROM "Messages" WHERE "ticketId" IN (:ids)`,
              { type: QueryTypes.SELECT, replacements: { ids: batchIds } }
            );

            const deletedTrackings = await TicketTraking.destroy({
              where: { ticketId: { [Op.in]: batchIds } },
              transaction: t
            });

            const deletedTickets = await Ticket.destroy({
              where: { id: { [Op.in]: batchIds } },
              transaction: t
            });

            await t.commit();

            totalDeletedTrackings += deletedTrackings;
            totalDeletedMessages += Number(messagesCount || 0);
            totalDeletedTickets += deletedTickets;

            logger.info(
              `🗑️ Lote tickets=${batchIds.length}: trackings=${deletedTrackings}, mensagens≈${messagesCount}, tickets=${deletedTickets}`
            );
          } catch (err) {
            await t.rollback();
            throw err;
          }
        }, "deleteTicketBatch");

        await new Promise(r => setTimeout(r, 50));
      }

      // Excluir Opportunities antes de excluir Contacts (foreign key constraint)
      const opportunityBatchSize = 2000;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const opportunityRows: any[] = (await sequelize.query(
          `SELECT id FROM "Opportunities" WHERE "companyId" = :companyId ORDER BY id LIMIT ${opportunityBatchSize}`,
          { type: QueryTypes.SELECT, replacements: { companyId } }
        )) as any[];

        if (!opportunityRows.length) break;
        const opportunityIds = opportunityRows.map(r => r.id);

        await withRetry(async () => {
          const t = await sequelize.transaction();
          try {
            // Excluir OpportunityHistory e OpportunityProduct primeiro (CASCADE)
            await sequelize.query(
              `DELETE FROM "OpportunityHistories" WHERE "opportunityId" IN (:ids)`,
              { replacements: { ids: opportunityIds }, transaction: t }
            );
            await sequelize.query(
              `DELETE FROM "OpportunityProducts" WHERE "opportunityId" IN (:ids)`,
              { replacements: { ids: opportunityIds }, transaction: t }
            );
            
            // Excluir Opportunities
            const deletedOpportunities = await sequelize.query(
              `DELETE FROM "Opportunities" WHERE id IN (:ids)`,
              { replacements: { ids: opportunityIds }, transaction: t }
            );
            await t.commit();
            totalDeletedOpportunities += opportunityIds.length;
            logger.info(`🗑️ Lote oportunidades=${opportunityIds.length}`);
          } catch (err) {
            await t.rollback();
            throw err;
          }
        }, "deleteOpportunityBatch");

        await new Promise(r => setTimeout(r, 50));
      }

      const contactBatchSize = 2000;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const contactRows: any[] = (await sequelize.query(
          `SELECT id FROM "Contacts" WHERE "companyId" = :companyId ORDER BY id LIMIT ${contactBatchSize}`,
          { type: QueryTypes.SELECT, replacements: { companyId } }
        )) as any[];

        if (!contactRows.length) break;
        const contactIds = contactRows.map(r => r.id);

        await withRetry(async () => {
          const t = await sequelize.transaction();
          try {
            const deletedContacts = await Contact.destroy({
              where: { id: { [Op.in]: contactIds } },
              transaction: t
            });
            await t.commit();
            totalDeletedContacts += deletedContacts;
            logger.info(`🗑️ Lote contatos=${deletedContacts}`);
          } catch (err) {
            await t.rollback();
            throw err;
          }
        }, "deleteContactBatch");

        await new Promise(r => setTimeout(r, 50));
      }

      logger.info(
        `✅ Exclusão em massa concluída: contatos=${totalDeletedContacts}, oportunidades=${totalDeletedOpportunities}, tickets=${totalDeletedTickets}, mensagens≈${totalDeletedMessages}, trackings=${totalDeletedTrackings}`
      );

      io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
        action: "deleteAllContacts",
        status: "completed",
        count: totalDeletedContacts,
        timestamp: new Date()
      });

      io.of(String(companyId)).emit(`company-${companyId}-contact`, {
        action: "refresh",
        timestamp: new Date()
      });

      await sequelize.query("SELECT pg_advisory_unlock(:key, :companyId)", {
        type: QueryTypes.SELECT,
        replacements: { key: LOCK_KEY, companyId }
      });
    } catch (err) {
      Sentry.captureException(err);
      logger.error(`❌ Erro na exclusão em massa de contatos: ${err.message}`);

      io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
        action: "deleteAllContacts",
        status: "error",
        message: err.message,
        timestamp: new Date()
      });

      try {
        const LOCK_KEY = 90210;
        await sequelize.query("SELECT pg_advisory_unlock(:key, :companyId)", {
          type: QueryTypes.SELECT,
          replacements: { key: LOCK_KEY, companyId }
        });
      } catch (e) {
        // ignore
      }
    }
  }

  private async processRefreshDashboardViews(
    messageData: MessageData
  ): Promise<void> {
    try {
      const companyId = messageData.companyId;
      const viewName = messageData.body || "all";

      const io = getIO();

      try {
        io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
          action: "refreshDashboardViews",
          status: "started",
          viewName,
          timestamp: new Date()
        });

        let success = false;

        if (viewName === "all") {
          success = await refreshAllViews();
        } else {
          const functionName = `refresh_${viewName}`;
          success = await refreshView(viewName, functionName);
        }

        const status = success ? "completed" : "failed";

        io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
          action: "refreshDashboardViews",
          status,
          viewName,
          timestamp: new Date()
        });

        io.of(String(companyId)).emit(`company-${companyId}-dashboard`, {
          action: "refresh",
          timestamp: new Date()
        });
      } catch (error) {
        Sentry.captureException(error);
        logger.error(
          `❌ Erro ao atualizar views do dashboard: ${error.message}`
        );

        io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
          action: "refreshDashboardViews",
          status: "error",
          viewName,
          error: error.message,
          timestamp: new Date()
        });
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(
        `❌ Erro ao processar atualização das views do dashboard: ${err.message}`
      );
    }
  }

  private async processInvalidateDiskUsageCache(
    messageData: MessageData
  ): Promise<void> {
    if (!messageData.companyId) {
      logger.error(
        "❌ CompanyId não especificado para invalidação de cache de uso de disco."
      );
      return;
    }
    const companyId = messageData.companyId;
    const cacheKey = `diskUsage:company:${companyId}`;

    await cache.del(cacheKey);

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
      action: "diskUsageCacheInvalidated",
      companyId: companyId,
      timestamp: new Date()
    });
  }

  /**
   * Processa importação de contatos de forma assíncrona
   * Recebe mensagem da fila RabbitMQ com dados do arquivo a ser importado
   */
  private async processContactImport(messageData: MessageData): Promise<void> {
    const io = getIO();
    const companyId = messageData.companyId;
    const contactListId = (messageData as any).contactListId;
    const filePath = (messageData as any).filePath;
    const fileName = (messageData as any).fileName;
    const options = (messageData as any).options || {
      validateNumbers: true,
      batchSize: 500
    };

    if (!companyId) {
      logger.error("❌ CompanyId não especificado para importação de contatos");
      return;
    }

    if (!contactListId) {
      logger.error("❌ ContactListId não especificado para importação de contatos");
      return;
    }

    if (!filePath) {
      logger.error("❌ FilePath não especificado para importação de contatos");
      return;
    }

    logger.info(
      `📥 Iniciando processamento de importação: contactListId=${contactListId}, company=${companyId}, file=${fileName || filePath}`
    );

    // Função helper para emitir eventos Socket.IO
    const emitImportEvent = (data: any) => {
      io.emit("contactList-import", {
        ...data,
        contactListId
      });

      io.of(String(companyId)).emit("contactList-import", {
        ...data,
        contactListId
      });

      io.emit(`${companyId}:contactList-import`, {
        ...data,
        contactListId
      });
    };

    try {
      // Emitir evento de início
      emitImportEvent({
        action: "started",
        message: "Processamento iniciado",
        timestamp: new Date().getTime()
      });

      // Executar importação assíncrona
      const result: ImportResult = await ImportContactsAsync({
        contactListId,
        companyId,
        filePath,
        options,
        onProgress: (progress: ImportProgress) => {
          // Mapear fases para ações do Socket.IO
          let action = "progress";
          switch (progress.phase) {
            case "reading":
              action = "read";
              break;
            case "saving":
              action = "saving-progress";
              break;
            case "validating":
              action = "validation-progress";
              break;
            case "completed":
              action = "complete";
              break;
            case "error":
              action = "error";
              break;
          }

          emitImportEvent({
            action,
            message: progress.message,
            processed: progress.processed,
            total: progress.total,
            validCount: progress.validCount,
            invalidCount: progress.invalidCount,
            progress: progress.progress,
            speed: progress.speed,
            estimatedTimeRemaining: progress.estimatedTimeRemaining,
            timestamp: new Date().getTime()
          });
        }
      });

      // Emitir evento de conclusão
      emitImportEvent({
        action: "complete",
        message: "Importação concluída com sucesso",
        processedCount: result.totalProcessed,
        totalCreated: result.totalCreated,
        totalSkipped: result.totalSkipped,
        validCount: result.validCount,
        invalidCount: result.invalidCount,
        duration: result.duration,
        progress: 100,
        timestamp: new Date().getTime()
      });

      // Emitir evento para recarregar lista de contatos
      io.of(String(companyId)).emit(`company-${companyId}-ContactListItem`, {
        action: "reload",
        contactListId
      });

      io.of(String(companyId)).emit(
        `company-${companyId}-ContactListItem-${contactListId}`,
        {
          action: "reload"
        }
      );

      logger.info(
        `✅ Importação concluída: contactListId=${contactListId}, ` +
          `criados=${result.totalCreated}, ignorados=${result.totalSkipped}, ` +
          `válidos=${result.validCount}, inválidos=${result.invalidCount}, ` +
          `duração=${Math.round(result.duration / 1000)}s`
      );
    } catch (error) {
      Sentry.captureException(error);
      logger.error(
        `❌ Erro na importação de contatos: contactListId=${contactListId}, error=${error.message}`
      );

      emitImportEvent({
        action: "error",
        message: `Erro na importação: ${error.message || "Erro desconhecido"}`,
        error: error.message || "Erro desconhecido",
        timestamp: new Date().getTime()
      });
    }
  }
}

export default new RabbitMQService();
