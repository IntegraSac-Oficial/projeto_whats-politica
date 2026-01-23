import { Request, Response } from "express";
import AppError from "../errors/AppError";
import fs from "fs";
import { promises as fsp } from "fs";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import Message from "../models/Message";
import Queue from "../models/Queue";
import User from "../models/User";
import Whatsapp from "../models/Whatsapp";
import path from "path";
import { isNil } from "lodash";
import ListMessagesService from "../services/MessageServices/ListMessagesService";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import DeleteWhatsAppMessage from "../services/WbotServices/DeleteWhatsAppMessage";
import SendWhatsAppMedia from "../services/WbotServices/SendWhatsAppMedia";
import SendWhatsAppMessage from "../services/WbotServices/SendWhatsAppMessage";
import CreateMessageService from "../services/MessageServices/CreateMessageService";
import { sendFacebookMessageMedia } from "../services/FacebookServices/sendFacebookMessageMedia";
import sendFaceMessage from "../services/FacebookServices/sendFacebookMessage";
import sendWebsiteMessage from "../services/WebsiteServices/sendWebsiteMessage";
import ShowPlanCompanyService from "../services/CompanyService/ShowPlanCompanyService";
import ListMessagesServiceAll from "../services/MessageServices/ListMessagesServiceAll";
import ShowContactService from "../services/ContactServices/ShowContactService";
import FindOrCreateTicketService from "../services/TicketServices/FindOrCreateTicketService";
import Contact from "../models/Contact";
import UpdateTicketService from "../services/TicketServices/UpdateTicketService";
import ShowMessageService from "../services/MessageServices/ShowMessageService";
import CompaniesSettings from "../models/CompaniesSettings";
import {
  verifyMessageFace,
  verifyMessageMedia
} from "../services/FacebookServices/facebookMessageListener";
import EditWhatsAppMessage from "../services/MessageServices/EditWhatsAppMessage";
import logger from "../utils/logger";
import { Op } from "sequelize";
import Ticket from "../models/Ticket";
import SendWhatsAppReaction from "../services/WbotServices/SendWhatsAppReaction";
import CheckDiskQuotaService from "../services/CompanyService/CheckDiskQuotaService";
import { publishMessage } from "../rabbitmq";
import * as Sentry from "@sentry/node";
import { SendMessage } from "../helpers/SendMessage";
import generateMessageId from "../helpers/generateMessageId";
import { formatMediaLastMessage } from "../helpers/mediaTypeHelper";
import { getIO } from "../libs/socket";
import formatBody from "../helpers/Mustache";

const sanitizeNumber = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\D/g, "");
};

const buildVcardEntry = (contact: any): string => {
  const rawName =
    typeof contact?.name === "string" && contact.name.trim().length > 0
      ? contact.name.trim()
      : "Contato";

  const [firstNameCandidate, ...rest] = rawName.split(/\s+/);
  const firstName = firstNameCandidate || rawName;
  const lastName = rest.join(" ");

  const digits = sanitizeNumber(contact?.number);
  const telLine = digits ? `TEL;type=CELL;waid=${digits}:+${digits}\n` : "";

  return (
    `BEGIN:VCARD\n` +
    `VERSION:3.0\n` +
    `N:${lastName};${firstName};;;\n` +
    `FN:${rawName}\n` +
    telLine +
    `END:VCARD`
  );
};

const buildVcardBody = (vCard: any): string => {
  if (!vCard) return "";

  if (Array.isArray(vCard)) {
    return vCard.map(buildVcardEntry).join("\n\n");
  }

  return buildVcardEntry(vCard);
};

const resolveVcardMediaType = (
  vCard: any
): "contactMessage" | "contactsArrayMessage" => {
  if (Array.isArray(vCard)) {
    return vCard.length > 1 ? "contactsArrayMessage" : "contactMessage";
  }

  return "contactMessage";
};

type IndexQuery = {
  pageNumber: string;
  ticketTrakingId: string;
  selectedQueues?: string;
  includePrivate?: string;
  processed?: string;
  allTickets?: string;
  limit?: string;
  aroundMessageId?: string; // Para busca: carregar mensagens ao redor deste ID
};

type MessageData = {
  body: string;
  fromMe: boolean;
  read: boolean;
  quotedMsg?: Message;
  number?: string;
  isPrivate?: string;
  vCard?: Contact | Contact[];
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { ticketId } = req.params;
  const {
    pageNumber,
    selectedQueues: queueIdsStringified,
    includePrivate,
    processed,
    allTickets,
    aroundMessageId
  } = req.query as IndexQuery;
  const { companyId } = req.user;
  let queues: number[] = [];

  const user = await User.findByPk(req.user.id, {
    include: [{ model: Queue, as: "queues" }]
  });

  if (queueIdsStringified) {
    queues = JSON.parse(queueIdsStringified);
  } else {
    user.queues.forEach(queue => {
      queues.push(queue.id);
    });
  }

  if (user.allUserChat === "enabled" || user.profile === "admin") {
    if (!queues.length) {
      user.queues.forEach(queue => {
        if (!queues.includes(queue.id)) {
          queues.push(queue.id);
        }
      });
    }
  }

  const processedMode = String(processed) === "true";
  const includePriv = String(includePrivate) === "true";
  const allTicketsMode = String(allTickets) === "true";
  const parsedLimit = Number(req.query?.limit);
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined;

  const parsedAroundMessageId = aroundMessageId ? Number(aroundMessageId) : undefined;

  const { count, messages, ticket, hasMore, hasMoreBefore, hasMoreAfter } = await ListMessagesService({
    pageNumber,
    ticketId,
    companyId,
    queues,
    user,
    includePrivate: includePriv,
    strictTicketOnly: processedMode && !allTicketsMode,
    order: processedMode ? "ASC" : "DESC",
    limit,
    allTickets: allTicketsMode,
    aroundMessageId: parsedAroundMessageId
  });

  if (ticket.channel === "whatsapp" && ticket.whatsappId) {
    SetTicketMessagesAsRead(ticket);
  }

  return res.json({ count, messages, ticket, hasMore, hasMoreBefore, hasMoreAfter });
};

function obterNomeEExtensaoDoArquivo(url) {
  var urlObj = new URL(url);
  var pathname = urlObj.pathname;
  var filename = pathname.split("/").pop();
  var parts = filename.split(".");

  var nomeDoArquivo = parts[0];
  var extensao = parts[1];

  return `${nomeDoArquivo}.${extensao}`;
}

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { ticketId } = req.params;

  const { body, quotedMsg, vCard, isPrivate = "false" }: MessageData = req.body;
  const medias = req.files as Express.Multer.File[];
  const { companyId } = req.user;

  const ticket = await ShowTicketService(ticketId, companyId);

  if (ticket.channel === "whatsapp" && ticket.whatsappId) {
    SetTicketMessagesAsRead(ticket);
  }

  try {
    if (medias && medias.length > 0) {
      let totalMediaSize = 0;
      for (const media of medias) {
        totalMediaSize += media.size;
      }

      const quotaExceeded = await CheckDiskQuotaService({
        companyId,
        incomingFileSizeInBytes: totalMediaSize
      });

      if (quotaExceeded) {
        const mediaFileNames = medias.map(m => m.filename).join(", ");
        const alertBody = `O envio da(s) mídia(s) (${mediaFileNames}) falhou pois o limite de armazenamento da empresa foi atingido.`;
        const messageDataQuotaAlert = {
          wid: `quota_alert_send_${Date.now()}_${ticket.id}`,
          ticketId: ticket.id,
          body: alertBody,
          fromMe: true,
          mediaType: "chat",
          read: true,
          ack: 3,
          companyId: companyId,
          remoteJid: ticket.contact.remoteJid,
          isPrivate: true
        };
        try {
          await CreateMessageService({
            messageData: messageDataQuotaAlert,
            companyId
          });
        } catch (e) {
          logger.error(
            `Erro ao criar msg de alerta de quota (nota interna) no ticket ${ticket.id} para envio bloqueado: ${e.message}`
          );
        }

        for (const media of medias) {
          const filePath = path.resolve(
            "public",
            `company${companyId}`,
            media.filename
          );
          if (fs.existsSync(filePath)) {
            try {
              fs.unlinkSync(filePath);
            } catch (unlinkErr) {
              logger.error(
                `Erro ao excluir arquivo ${media.filename} após falha de quota: ${unlinkErr.message}`
              );
            }
          }
        }
        try {
          const published = await publishMessage("maintenance", {
            companyId: companyId,
            type: "maintenance",
            maintenanceType: "invalidateDiskUsageCache",
            body: `Upload de mídia cancelado e arquivos removidos para company ${companyId} devido à quota excedida.`,
            timestamp: new Date(),
            whatsappId: ticket.whatsappId || 0
          });
          
          if (!published) {
            logger.error(
              `❌ Falha ao publicar mensagem de manutenção (invalidateDiskUsageCache) no RabbitMQ. CompanyId: ${companyId}`
            );
            // Não lançar erro - operação de limpeza já foi feita, apenas logar
          }
        } catch (rabbitError) {
          logger.error(
            `Erro ao publicar mensagem de invalidação de cache para companyId ${companyId}: ${rabbitError.message}`
          );
          Sentry.captureException(rabbitError);
        }
        throw new AppError("ERR_DISK_QUOTA_EXCEEDED_COMPANY", 403);
      }

      await Promise.all(
        medias.map(async (media: Express.Multer.File, index) => {
          if (ticket.channel === "whatsapp") {
            try {
              const optimisticWid = generateMessageId();
              const bodyText = Array.isArray(body) ? body[index] : body;
              const optimisticData = {
                wid: optimisticWid,
                ticketId: ticket.id,
                contactId: undefined,
                body: bodyText || "",
                fromMe: true,
                mediaUrl: media.filename,
                mediaType: media.mimetype.split("/")[0],
                read: true,
                quotedMsgId: quotedMsg?.id || null,
                ack: 0,
                remoteJid: ticket.contact?.remoteJid,
                participant: null,
                dataJson: null,
                ticketTrakingId: null,
                isPrivate: isPrivate === "true",
                createdAt: new Date().toISOString()
              } as any;
              const optimistic = await CreateMessageService({
                messageData: optimisticData,
                companyId
              });
              const io = getIO();
              io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
                action: "create",
                message: optimistic,
                ticket,
                contact: ticket.contact
              });

              try {
                const preview = formatMediaLastMessage(
                  media.mimetype,
                  media.originalname.replace("/", "-"),
                  bodyText
                );
                await ticket.update({ lastMessage: preview, imported: null });
                io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
                  action: "update",
                  ticket
                });
              } catch {}

              SendWhatsAppMedia({
                media,
                ticket,
                body: bodyText,
                isPrivate: isPrivate === "true",
                isForwarded: false,
                optimisticWid
              }).catch(async err => {
                logger.error(
                  `❌ Erro ao enviar mídia WhatsApp (bg): ${
                    err?.message || err
                  }`
                );
                try {
                  const failed = await Message.findOne({
                    where: { wid: optimisticWid, companyId }
                  });
                  if (failed) {
                    await failed.update({ ack: 8 });
                    io.of(String(companyId)).emit(
                      `company-${companyId}-appMessage`,
                      {
                        action: "update",
                        message: failed
                      }
                    );
                  }
                } catch {}
              });
            } catch (error) {
              logger.error(
                `❌ Erro ao enviar mídia WhatsApp: ${error.message}`
              );
              if (error.message === "ERR_WAPP_NOT_CONNECTED") {
                throw new AppError(
                  "WhatsApp desconectado. Reconecte antes de enviar mensagens.",
                  403
                );
              }
              if (error.message === "ERR_WAPP_PAUSED") {
                throw new AppError("ERR_WAPP_PAUSED", 423);
              }
              throw error;
            }
          }

          if (["facebook", "instagram"].includes(ticket.channel)) {
            try {
              const sentMedia = await sendFacebookMessageMedia({
                media,
                ticket,
                body: Array.isArray(body) ? body[index] : body
              });

              if (ticket.channel === "facebook") {
                await verifyMessageMedia(
                  sentMedia,
                  ticket,
                  ticket.contact,
                  true
                );
              }
            } catch (error) {
              logger.error(error);
            }
          }

          if (ticket.channel === "website") {
            // Para website, apenas criar a mensagem (mídia será exibida no widget)
            // O widget fará polling ou usará WebSocket para buscar mensagens
            try {
              const messageData = {
                wid: `website_${ticket.id}_${Date.now()}_${index}`,
                ticketId: ticket.id,
                contactId: ticket.contactId,
                body: Array.isArray(body) ? body[index] : body || "📎 Arquivo",
                fromMe: true,
                mediaUrl: media.filename, // Apenas o filename, a URL completa será construída no getMessages
                mediaType: media.mimetype.split("/")[0],
                read: true,
                ack: 3,
                remoteJid: ticket.contact?.number,
                participant: null,
                dataJson: JSON.stringify({
                  filename: media.originalname,
                  mimetype: media.mimetype,
                  size: media.size,
                  channel: "website"
                })
              };

              await CreateMessageService({
                messageData,
                companyId: ticket.companyId
              });

              const preview = formatMediaLastMessage(
                media.mimetype,
                media.originalname.replace("/", "-"),
                Array.isArray(body) ? body[index] : body
              );
              await ticket.update({ lastMessage: preview });

              const io = getIO();
              io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
                action: "update",
                ticket
              });
            } catch (error) {
              logger.error("Erro ao criar mensagem de mídia para website", error);
            }
          }

          const filePath = path.resolve(
            "public",
            `company${companyId}`,
            media.filename
          );
          try {
            // Não deletar arquivo se for website (precisa ser acessível pelo widget)
            // Não deletar se for whatsapp (precisa ser enviado)
            // Deletar apenas se for outro canal e não for privado
            if (ticket.channel !== "whatsapp" && ticket.channel !== "website" && isPrivate === "false") {
              await fsp.unlink(filePath);
            }
          } catch (e) {
            // Ignorar erro
          }
        })
      );
    } else {
      if (ticket.channel === "whatsapp" && isPrivate === "false") {
        try {
          const optimisticWid = generateMessageId();
          const hasVcard = !isNil(vCard);
          const optimisticBody = hasVcard ? buildVcardBody(vCard) : body;
          const optimisticMediaType = hasVcard
            ? resolveVcardMediaType(vCard)
            : "extendedTextMessage";

          const optimisticData = {
            wid: optimisticWid,
            ticketId: ticket.id,
            contactId: undefined,
            body: optimisticBody,
            fromMe: true,
            mediaType: optimisticMediaType,
            read: true,
            quotedMsgId: quotedMsg?.id || null,
            ack: 0,
            remoteJid: ticket.contact?.remoteJid,
            participant: null,
            dataJson: null,
            ticketTrakingId: null,
            isPrivate: false,
            createdAt: new Date().toISOString()
          } as any;
          const optimistic = await CreateMessageService({
            messageData: optimisticData,
            companyId
          });
          const io = getIO();
          io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
            action: "create",
            message: optimistic,
            ticket,
            contact: ticket.contact
          });

          try {
            const formatted = formatBody(body || "", ticket);
            if (formatted && formatted.trim().length > 0) {
              await ticket.update({ lastMessage: formatted, imported: null });
              io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
                action: "update",
                ticket
              });
            }
          } catch {}

          SendWhatsAppMessage({
            body,
            ticket,
            quotedMsg,
            vCard,
            optimisticWid
          }).catch(async err => {
            logger.error(
              `❌ Erro ao enviar texto WhatsApp (bg): ${err?.message || err}`
            );
            try {
              const failed = await Message.findOne({
                where: { wid: optimisticWid, companyId }
              });
              if (failed) {
                await failed.update({ ack: 8 });
                io.of(String(companyId)).emit(
                  `company-${companyId}-appMessage`,
                  {
                    action: "update",
                    message: failed
                  }
                );
              }
            } catch {}
          });
        } catch (error) {
          logger.error(`❌ Erro ao enviar mensagem WhatsApp: ${error.message}`);
          if (error.message === "ERR_WAPP_NOT_CONNECTED") {
            return res.status(403).json({
              error:
                "WhatsApp desconectado. Reconecte antes de enviar mensagens."
            });
          }
          if (error.message === "ERR_WAPP_PAUSED") {
            return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
          }
          throw error;
        }
      } else if (ticket.channel === "whatsapp" && isPrivate === "true") {
        const hasVcard = !isNil(vCard);
        const optimisticBody = hasVcard ? buildVcardBody(vCard) : body;
        const optimisticMediaType = hasVcard
          ? resolveVcardMediaType(vCard)
          : "extendedTextMessage";

        const messageData = {
          wid: `PVT${ticket.updatedAt.toString().replace(" ", "")}`,
          ticketId: ticket.id,
          contactId: undefined,
          body: optimisticBody,
          fromMe: true,
          mediaType: optimisticMediaType,
          read: true,
          quotedMsgId: null,
          ack: 2,
          remoteJid: ticket.contact?.remoteJid,
          participant: null,
          dataJson: null,
          ticketTrakingId: null,
          isPrivate: isPrivate === "true"
        };

        await CreateMessageService({
          messageData,
          companyId: ticket.companyId
        });
      } else if (["facebook", "instagram"].includes(ticket.channel)) {
        const sendText = await sendFaceMessage({ body, ticket, quotedMsg });

        if (ticket.channel === "facebook") {
          await verifyMessageFace(sendText, body, ticket, ticket.contact, true);
        }
      } else if (ticket.channel === "website") {
        // Criar mensagem otimista
        const optimisticWid = generateMessageId();
        const messageData = {
          wid: optimisticWid,
          ticketId: ticket.id,
          contactId: ticket.contactId,
          body: body || "",
          fromMe: true,
          mediaType: "chat",
          read: true,
          quotedMsgId: quotedMsg?.id || null,
          ack: 3,
          remoteJid: ticket.contact?.number,
          participant: null,
          dataJson: JSON.stringify({
            channel: "website"
          })
        };

        const optimistic = await CreateMessageService({
          messageData,
          companyId
        });

        const io = getIO();
        io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
          action: "create",
          message: optimistic,
          ticket,
          contact: ticket.contact
        });

        // Enviar mensagem via serviço de website
        await sendWebsiteMessage({ body, ticket, quotedMsg });
      }
    }
    return res.send();
  } catch (error: any) {
    logger.error(error);
    const status =
      typeof error?.statusCode === "number" ? error.statusCode : 400;
    return res.status(status).json({ error: error.message });
  }
};

export const forwardMessage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { messageIds, contactId, signMessage, queueId } = req.body;
  const { id: userId, companyId } = req.user;

  if (!messageIds || !contactId) {
    return res.status(400).json({ error: "MessageIds or ContactId not found" });
  }

  const messages = await Promise.all(
    messageIds.map(messageId => ShowMessageService(messageId))
  );

  const validMessages = messages
    .filter(message => message !== null)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  if (validMessages.length === 0) {
    return res.status(404).json({ error: "No valid messages found" });
  }

  const firstMessage = validMessages[0];
  const contact = await ShowContactService(contactId, companyId);
  if (!contact) {
    return res.status(404).json({ error: "Contact not found" });
  }

  const ticket = await ShowTicketService(
    firstMessage.ticketId,
    firstMessage.companyId
  );

  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  const existingTicket = await Ticket.findOne({
    where: {
      contactId: contact.id,
      status: {
        [Op.or]: ["open", "pending"]
      },
      companyId
    }
  });

  let createTicket;
  let isNewTicket = false;

  if (existingTicket) {
    createTicket = existingTicket;
  } else {
    createTicket = await FindOrCreateTicketService(
      contact,
      ticket?.whatsapp,
      0,
      ticket.companyId,
      queueId || ticket.queueId,
      Number(userId),
      contact.isGroup ? contact : null,
      "whatsapp",
      null,
      true,
      settings,
      false,
      false
    );
    isNewTicket = true;

    await UpdateTicketService({
      ticketData: {
        status: createTicket.isGroup ? "group" : "open",
        userId: Number(userId),
        queueId: queueId || ticket.queueId
      },
      ticketId: createTicket.id,
      companyId: createTicket.companyId
    });
  }

  const publicFolder = path.join(
    __dirname,
    "..",
    "..",
    "..",
    "backend",
    "public"
  );
  const companyFolder = path.join(
    publicFolder,
    `company${createTicket.companyId}`
  );
  if (!fs.existsSync(companyFolder)) {
    fs.mkdirSync(companyFolder, { recursive: true });
  }

  const mediaMessages = validMessages.filter(
    message =>
      message.mediaType !== "conversation" &&
      message.mediaType !== "extendedTextMessage"
  );

  await Promise.all(
    mediaMessages.map(async message => {
      const mediaUrl = message.mediaUrl.replace(`:${process.env.PORT}`, "");
      const fileName = obterNomeEExtensaoDoArquivo(mediaUrl);
      const filePath = path.join(companyFolder, fileName);

      if (!fs.existsSync(filePath)) {
        try {
          const mediaResponse = await fetch(mediaUrl);
          const mediaBuffer = await mediaResponse.arrayBuffer();
          fs.writeFileSync(filePath, new Uint8Array(mediaBuffer));
        } catch (error) {
          logger.error(`Erro ao baixar mídia ${fileName}:`, error);
        }
      }
    })
  );

  for (const message of validMessages) {
    let body = message.body;
    let quotedMsg = null;

    if (message.quotedMsg) {
      quotedMsg = message.quotedMsg;
      if (quotedMsg.mediaUrl) {
        try {
          const quotedMediaUrl = quotedMsg.mediaUrl.replace(
            `:${process.env.PORT}`,
            ""
          );
          const quotedFileName = obterNomeEExtensaoDoArquivo(quotedMediaUrl);
          const quotedFilePath = path.join(companyFolder, quotedFileName);

          if (!fs.existsSync(quotedFilePath)) {
            try {
              const mediaResponse = await fetch(quotedMediaUrl);
              const mediaBuffer = await mediaResponse.arrayBuffer();
              fs.writeFileSync(quotedFilePath, new Uint8Array(mediaBuffer));
            } catch (error) {
              logger.error(
                `Erro ao baixar mídia citada ${quotedFileName}:`,
                error
              );
            }
          }
        } catch (error) {
          logger.error("Erro ao processar mídia da mensagem citada:", error);
        }
      }
    }

    if (
      message.mediaType === "conversation" ||
      message.mediaType === "extendedTextMessage"
    ) {
      await SendWhatsAppMessage({
        body,
        ticket: createTicket,
        quotedMsg,
        isForwarded: message.fromMe ? false : true
      });
    } else {
      const mediaUrl = message.mediaUrl.replace(`:${process.env.PORT}`, "");
      const fileName = obterNomeEExtensaoDoArquivo(mediaUrl);

      if (body === fileName) {
        body = "";
      }

      const filePath = path.join(companyFolder, fileName);

      if (!fs.existsSync(filePath)) {
        await SendWhatsAppMessage({
          body: `Não foi possível encaminhar o arquivo original. Conteúdo: ${
            body || "Arquivo"
          }`,
          ticket: createTicket,
          quotedMsg,
          isForwarded: message.fromMe ? false : true
        });
        continue;
      }

      const mediaSrc = {
        fieldname: "medias",
        originalname: fileName,
        encoding: "7bit",
        mimetype: message.mediaType,
        filename: fileName,
        path: filePath
      } as Express.Multer.File;

      try {
        await SendWhatsAppMedia({
          media: mediaSrc,
          ticket: createTicket,
          body,
          quotedMsg,
          isForwarded: message.fromMe ? false : true
        });
      } catch (error) {
        logger.error("Erro ao processar mídia para encaminhamento:", error);
        await SendWhatsAppMessage({
          body: `Não foi possível encaminhar o arquivo original. Conteúdo: ${
            body || "Arquivo"
          }`,
          ticket: createTicket,
          quotedMsg,
          isForwarded: message.fromMe ? false : true
        });
      }
    }

    await new Promise(resolve => setTimeout(resolve, 150));
  }

  return res.status(200).json({
    status: "success",
    ticket: {
      id: createTicket.id,
      uuid: createTicket.uuid,
      userId: createTicket.userId,
      isNewTicket
    }
  });
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { messageId } = req.params;
  const { companyId } = req.user;

  const message = await DeleteWhatsAppMessage(messageId, companyId);
  const io = getIO();

  if (message.isPrivate) {
    await Message.destroy({
      where: {
        id: message.id
      }
    });
    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "delete",
      message
    });
  } else {
    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "update",
      message
    });
  }

  return res.send();
};

export const allMe = async (req: Request, res: Response): Promise<Response> => {
  try {
    const dateStart: any = req.query.dateStart;
    const dateEnd: any = req.query.dateEnd;
    const fromMeParam: any = req.query.fromMe;

    let fromMe;
    if (fromMeParam === "true") {
      fromMe = true;
    } else if (fromMeParam === "false") {
      fromMe = false;
    } else {
      fromMe = fromMeParam;
    }

    const { companyId } = req.user;

    const response = await ListMessagesServiceAll({
      companyId,
      fromMe,
      dateStart,
      dateEnd
    });

    return res.json(response);
  } catch (error) {
    logger.error("Erro ao buscar estatísticas de mensagens:", error);
    return res
      .status(500)
      .json({ error: "Falha ao processar requisição de mensagens" });
  }
};

export const send = async (req: Request, res: Response): Promise<Response> => {
  const messageData: MessageData = req.body;
  const medias = req.files as Express.Multer.File[];

  try {
    const authHeader = req.headers.authorization;
    const [, token] = authHeader.split(" ");

    const whatsapp = await Whatsapp.findOne({ where: { token } });
    const companyId = whatsapp.companyId;
    const company = await ShowPlanCompanyService(companyId);
    const sendMessageWithExternalApi = company.plan.useExternalApi;

    if (sendMessageWithExternalApi) {
      if (!whatsapp) {
        throw new Error("Não foi possível realizar a operação");
      }

      if (messageData.number === undefined) {
        throw new Error("O número é obrigatório");
      }

      const number = messageData.number;
      const body = messageData.body;

      if (medias && medias.length > 0) {
        try {
          await Promise.all(
            medias.map(async (media: Express.Multer.File) => {
              await SendMessage(whatsapp, {
                number,
                body: media.originalname.replace("/", "-"),
                mediaPath: media.path,
                companyId: companyId
              });
            })
          );
        } catch (err: any) {
          if (err?.message === "ERR_WAPP_PAUSED") {
            for (const media of medias) {
              try {
                if (fs.existsSync(media.path)) {
                  fs.unlinkSync(media.path);
                }
              } catch {}
            }
            return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
          }
          throw err;
        }
      } else {
        try {
          await SendMessage(whatsapp, {
            number,
            body,
            companyId: companyId
          });
        } catch (err: any) {
          if (err?.message === "ERR_WAPP_PAUSED") {
            return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
          }
          throw err;
        }
      }
      return res.send({ mensagem: "Mensagem enviada!" });
    }
    return res.status(400).json({
      error:
        "Essa empresa não tem permissão para usar a API Externa. Entre em contato com o Suporte para verificar nossos planos!"
    });
  } catch (err: any) {
    logger.error(err);
    if (Object.keys(err).length === 0) {
      throw new AppError(
        "Não foi possível enviar a mensagem, tente novamente em alguns instantes"
      );
    } else {
      throw new AppError(err.message);
    }
  }
};

/**
 * Envia mensagem usando template Meta API
 */
export const sendWithTemplate = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { ticketId } = req.params;
    const { companyId } = req.user;
    const { templateName, language, components, body } = req.body;

    if (!templateName) {
      return res.status(400).json({ error: "templateName é obrigatório" });
    }

    // Buscar ticket
    const ticket = await ShowTicketService(ticketId, companyId);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket não encontrado" });
    }

    // Verificar se é Meta API
    const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
    if (!whatsapp || whatsapp.provider !== "meta") {
      return res.status(400).json({ error: "Esta conexão não é Meta API" });
    }

    // Buscar contato
    const contact = await ShowContactService(ticket.contactId, companyId);
    if (!contact) {
      return res.status(404).json({ error: "Contato não encontrado" });
    }

    // Enviar template
    const MetaTemplateService = (await import("../services/MetaAPIServices/MetaTemplateService")).default;
    const templateResponse = await MetaTemplateService.sendTemplateMessage(
      whatsapp.id,
      contact.number,
      templateName,
      language || "pt_BR",
      components
    );

    // Criar mensagem no banco
    const messageId = templateResponse.messages?.[0]?.id || generateMessageId();
    const messageData = {
      wid: messageId,
      ticketId: ticket.id,
      body: body || `[Template: ${templateName}]`,
      contactId: contact.id,
      fromMe: true,
      read: true,
      mediaType: "template",
      quotedMsgId: undefined
    };

    const message = await CreateMessageService({
      messageData,
      companyId
    });

    // Atualizar ticket
    await UpdateTicketService({
      ticketId: ticket.id,
      ticketData: {
        lastMessage: `[Template: ${templateName}]`,
        unreadMessages: 0
      },
      companyId
    });

    // Emitir eventos
    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "create",
      message
    });

    io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
      action: "update",
      ticket: await ShowTicketService(ticketId, companyId)
    });

    logger.info({ 
      ticketId, 
      templateName, 
      messageId: templateResponse.messages?.[0]?.id 
    }, "✅ Mensagem enviada via template");

    return res.status(200).json({ 
      message: "Template enviado com sucesso",
      messageId: templateResponse.messages?.[0]?.id,
      templateName
    });
  } catch (error: any) {
    logger.error({ error: error.message || error }, "❌ Erro ao enviar template");
    return res.status(400).json({ 
      error: error.message || "Erro ao enviar template" 
    });
  }
};

export const edit = async (req: Request, res: Response): Promise<Response> => {
  const { messageId } = req.params;
  const { companyId } = req.user;
  const { body }: MessageData = req.body;

  const { ticket, message } = await EditWhatsAppMessage({ messageId, body });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
    action: "update",
    message
  });

  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "update",
    ticket
  });
  return res.send();
};

export const reaction = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const { messageId, reaction } = req.body;
  const { companyId } = req.user;

  try {
    const ticket = await Ticket.findOne({
      where: { uuid: ticketId, companyId }
    });

    if (!ticket) {
      throw new AppError("Ticket not found", 404);
    }

    const message = await Message.findByPk(messageId);

    if (!message) {
      throw new AppError("Message not found", 404);
    }

    if (ticket.channel === "whatsapp" && ticket.whatsappId) {
      const { messageReaction, updatedMessage } = await SendWhatsAppReaction({
        ticket,
        messageId: message.id,
        reaction
      });

      const io = getIO();
      
      // Garantir que a mensagem tenha quotedMsg carregado antes de emitir
      const messageToEmit = await Message.findByPk(updatedMessage.id, {
        include: [
          "contact",
          {
            model: Ticket,
            as: "ticket",
            include: ["contact"]
          },
          {
            model: Message,
            as: "quotedMsg",
            include: ["contact"]
          }
        ]
      });

      io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
        action: "update",
        message: messageToEmit || updatedMessage
      });

      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "update",
        ticket
      });

      return res.status(200).json(messageReaction);
    }

    // Suporte para reações no canal website
    if (ticket.channel === "website") {
      // Validar reação (deve ser um emoji ou string vazia para remover)
      if (reaction && typeof reaction !== "string") {
        throw new AppError("Reação inválida", 400);
      }

      // Limitar tamanho do emoji (máx 2 caracteres)
      if (reaction && reaction.length > 2) {
        throw new AppError("Reação deve ser um único emoji", 400);
      }

      // Atualizar reação na mensagem
      await message.update({
        reaction: reaction || null
      });

      // Recarregar mensagem com relacionamentos
      const updatedMessage = await Message.findByPk(message.id, {
        include: [
          "contact",
          {
            model: Ticket,
            as: "ticket",
            include: ["contact"]
          },
          {
            model: Message,
            as: "quotedMsg",
            include: ["contact"]
          }
        ]
      });

      const io = getIO();

      // Emitir atualização para o app
      io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
        action: "update",
        message: updatedMessage
      });

      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "update",
        ticket
      });

      logger.info(
        {
          messageId: message.id,
          reaction: reaction || "removed",
          ticketId: ticket.id,
          channel: "website"
        },
        "👍 Website: Reação atualizada pelo agente"
      );

      return res.status(200).json({
        message: "Reação atualizada com sucesso",
        messageId: message.id,
        reaction: reaction || null
      });
    }

    throw new AppError("This channel doesn't support reactions", 400);
  } catch (error) {
    logger.error(error);
    if (error?.message === "ERR_WAPP_PAUSED") {
      return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
    }
    return res
      .status(400)
      .json({ error: error.message || "Error sending reaction" });
  }
};
