import {
  WAMessage,
  AnyMessageContent,
  MiscMessageGenerationOptions
} from "baileys";
import * as Sentry from "@sentry/node";
import fs from "fs";
import { promises as fsp } from "fs";
import path from "path";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import AppError from "../../errors/AppError";
import Ticket from "../../models/Ticket";
import mime from "mime-types";
import Contact from "../../models/Contact";
import { getWbot } from "../../libs/wbot";
import CreateMessageService from "../MessageServices/CreateMessageService";
import formatBody from "../../helpers/Mustache";
import { formatMediaLastMessage } from "../../helpers/mediaTypeHelper";
import { getIO } from "../../libs/socket";
import Message from "../../models/Message";
import logger from "../../utils/logger";
import { buildMentionedJid } from "./buildMentionedJid";
import buildQuotedMessage from "../../helpers/BuildQuotedMessage";
import { WhatsAppServiceFactory } from "../WhatsAppService/WhatsAppServiceFactory";
import { IWhatsAppMessage } from "../WhatsAppService/interfaces/IWhatsAppProvider";
import Whatsapp from "../../models/Whatsapp";

interface Request {
  media: Express.Multer.File;
  ticket: Ticket;
  companyId?: number;
  body?: string;
  quotedMsg?: Message;
  isPrivate?: boolean;
  isForwarded?: boolean;
  optimisticWid?: string;
}

const publicFolder = path.resolve(__dirname, "..", "..", "..", "public");

(() => {
  try {
    let resolvedPath: string | undefined =
      typeof ffmpegStatic === "string" ? (ffmpegStatic as string) : undefined;
    if (!resolvedPath) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const installer = require("@ffmpeg-installer/ffmpeg");
        if (installer?.path && typeof installer.path === "string") {
          resolvedPath = installer.path;
        }
      } catch {}
    }
    if (resolvedPath) {
      ffmpeg.setFfmpegPath(resolvedPath);
    } else {
      logger.warn(
        "ffmpeg não encontrado via libs em SendWhatsAppMedia; usando PATH do sistema."
      );
    }
  } catch (e) {
    logger.warn(
      { e },
      "Falha ao configurar ffmpeg via libs em SendWhatsAppMedia; tentando PATH do SO"
    );
  }
})();

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const safeUnlink = async (
  filePath: string,
  attempts: number = 5,
  waitMs: number = 150
): Promise<void> => {
  for (let i = 0; i < attempts; i++) {
    try {
      await fsp.unlink(filePath);
      return;
    } catch (err: any) {
      const code = err?.code;
      if (code === "ENOENT") return;
      if ((code === "EBUSY" || code === "EPERM") && i < attempts - 1) {
        await delay(waitMs);
        continue;
      }
      throw err;
    }
  }
};

export const convertAudioToUniversal = async (
  url: string,
  companyId: number = 0
): Promise<string> => {
  return new Promise<string>((resolve, reject) => {
    try {
      const converter = ffmpeg({ source: url });
      const timestamp = Date.now();
      const unique = `${timestamp}-${process.pid}-${Math.floor(
        Math.random() * 1e6
      )}`;
      const newMediaFileName = `${unique}.ogg`;

      const companyDir = `${publicFolder}/company${companyId}`;
      if (companyId > 0 && !fs.existsSync(companyDir)) {
        fs.mkdirSync(companyDir, { recursive: true });
      }

      const outputFile =
        companyId > 0
          ? `${companyDir}/${newMediaFileName}`
          : `${publicFolder}/${newMediaFileName}`;

      converter
        .outputFormat("ogg")
        .noVideo()
        .audioCodec("libopus")
        .addOutputOptions("-avoid_negative_ts make_zero")
        .audioChannels(1)
        .audioBitrate("64k")
        .on("end", async () => {
          resolve(outputFile);
        })
        .on("error", (err: Error) => {
          reject(err);
        })
        .save(outputFile);
    } catch (error) {
      reject(error);
    }
  });
};

export const getMessageOptions = async (
  fileName: string,
  pathMedia: string,
  companyId?: string,
  body: string = " "
): Promise<any> => {
  const mimeType = mime.lookup(pathMedia);
  const typeMessage = mimeType.split("/")[0];

  try {
    if (!mimeType) {
      throw new Error("Invalid mimetype");
    }
    let options: AnyMessageContent;

    if (typeMessage === "video") {
      options = {
        video: await fsp.readFile(pathMedia),
        caption: body ? body : null,
        fileName: fileName
      };
    } else if (typeMessage === "audio") {
      const mt = String(mimeType).toLowerCase();
      const isOgg = mt.includes("ogg");
      const hasOpus = mt.includes("opus");
      if (isOgg && !hasOpus) {
        const convert = await convertAudioToUniversal(
          pathMedia,
          Number(companyId)
        );
        options = {
          audio: await fsp.readFile(convert),
          mimetype: "audio/ogg; codecs=opus",
          ptt: true
        };
        await safeUnlink(convert);
      } else if (isOgg || hasOpus) {
        options = {
          audio: await fsp.readFile(pathMedia),
          mimetype: hasOpus
            ? typeof mimeType === "string"
              ? mimeType
              : "audio/ogg; codecs=opus"
            : "audio/ogg; codecs=opus",
          ptt: true
        };
      } else {
        const convert = await convertAudioToUniversal(
          pathMedia,
          Number(companyId)
        );
        options = {
          audio: await fsp.readFile(convert),
          mimetype: "audio/ogg; codecs=opus",
          ptt: true
        };
        await safeUnlink(convert);
      }
    } else if (typeMessage === "document") {
      options = {
        document: await fsp.readFile(pathMedia),
        caption: body ? body : null,
        fileName: fileName,
        mimetype: mimeType
      };
    } else if (typeMessage === "application") {
      options = {
        document: await fsp.readFile(pathMedia),
        caption: body ? body : null,
        fileName: fileName,
        mimetype: mimeType
      };
    } else {
      options = {
        image: await fsp.readFile(pathMedia),
        caption: body ? body : null
      };
    }

    return options;
  } catch (e) {
    Sentry.captureException(e);
    logger.error(e);
    return null;
  }
};

const SendWhatsAppMedia = async ({
  media,
  ticket,
  body = "",
  quotedMsg,
  isPrivate = false,
  isForwarded = false,
  optimisticWid
}: Request): Promise<WAMessage> => {
  try {
    if (!ticket.whatsappId) {
      logger.error(`❌ Erro: Ticket ${ticket.id} não tem WhatsApp associado`);
      throw new AppError("ERR_WAPP_NOT_INITIALIZED");
    }

    // Buscar dados ATUALIZADOS do WhatsApp do banco (evitar cache)
    const whatsappData = await Whatsapp.findByPk(ticket.whatsappId);
    
    if (!whatsappData) {
      logger.error(`❌ Erro: WhatsApp ${ticket.whatsappId} não encontrado no banco`);
      throw new AppError("ERR_WAPP_NOT_INITIALIZED");
    }

    if (whatsappData.status !== "CONNECTED") {
      logger.error(
        `❌ Erro ao enviar mídia na company ${ticket.companyId} - ticket ID: ${ticket.id}`
      );
      logger.error(
        `📋 Detalhes: status do ticket: ${ticket.status}, canal: ${ticket.channel}, whatsappId: ${ticket.whatsappId}`
      );
      logger.error(
        `📱 Status do WhatsApp (RECARREGADO DO BANCO): ${whatsappData.status}`
      );
      throw new AppError("ERR_WAPP_NOT_CONNECTED");
    }
    
    // Verificar se deve usar provider (somente WhatsMeow)
    const useProvider = whatsappData?.channel === "whatsapp" && 
                       whatsappData?.provider === "whatsmeow";
    
    let wbot: any;
    let provider: any;
    
    if (useProvider) {
      provider = WhatsAppServiceFactory.getProvider(whatsappData);
    } else {
      wbot = await getWbot(ticket.whatsappId);
    }
    
    const companyId = ticket.companyId.toString();

    const pathMedia = media.path;
    const typeMessage = media.mimetype.split("/")[0];
    let options: AnyMessageContent;
    let bodyTicket = "";
    const bodyMedia = ticket ? formatBody(body, ticket) : body;

    const isGroup = Boolean(ticket.isGroup);
    let mentionedJid: string[] | undefined = undefined;
    if (isGroup && bodyMedia) {
      try {
        const contactNumber = await Contact.findByPk(ticket.contactId);
        const groupJid = contactNumber.remoteJid?.includes("@")
          ? contactNumber.remoteJid
          : `${contactNumber.number}@g.us`;
        
        // Para buildMentionedJid, precisamos do wbot mesmo quando usando provider
        // Tentar obter wbot temporariamente
        if (useProvider && provider) {
          try {
            const tempWbot = await getWbot(ticket.whatsappId);
            mentionedJid = await buildMentionedJid(
              tempWbot as any,
              groupJid,
              bodyMedia
            );
          } catch {
            // Se falhar, continuar sem mentionedJid
          }
        } else {
          mentionedJid = await buildMentionedJid(
            wbot as any,
            groupJid,
            bodyMedia
          );
        }
      } catch {}
    }

    const hasCaption = !!(bodyMedia && bodyMedia.trim().length > 0);

    if (typeMessage === "video") {
      options = {
        video: await fsp.readFile(pathMedia),
        ...(hasCaption ? { caption: bodyMedia } : {}),
        fileName: media.originalname.replace("/", "-"),
        contextInfo: {
          forwardingScore: isForwarded ? 2 : 0,
          isForwarded: isForwarded,
          ...(mentionedJid ? { mentionedJid } : {})
        }
      };
      bodyTicket = "🎥 Arquivo de vídeo";
    } else if (typeMessage === "audio") {
      const mt = media.mimetype?.toLowerCase() || "";
      const isOgg = mt.includes("ogg");
      const hasOpus = mt.includes("opus");
      if (isOgg && !hasOpus) {
        const convert = await convertAudioToUniversal(
          media.path,
          ticket.companyId
        );
        options = {
          audio: await fsp.readFile(convert),
          mimetype: "audio/ogg; codecs=opus",
          ptt: true,
          ...(hasCaption ? { caption: bodyMedia } : {}),
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: false,
            ...(mentionedJid ? { mentionedJid } : {})
          }
        };
        await safeUnlink(convert);
      } else if (isOgg || hasOpus) {
        options = {
          audio: await fsp.readFile(pathMedia),
          mimetype: hasOpus ? media.mimetype : "audio/ogg; codecs=opus",
          ptt: true,
          ...(hasCaption ? { caption: bodyMedia } : {}),
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: false
          }
        };
      } else {
        const convert = await convertAudioToUniversal(
          media.path,
          ticket.companyId
        );
        options = {
          audio: await fsp.readFile(convert),
          mimetype: "audio/ogg; codecs=opus",
          ptt: true,
          ...(hasCaption ? { caption: bodyMedia } : {}),
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: false,
            ...(mentionedJid ? { mentionedJid } : {})
          }
        };
        await safeUnlink(convert);
      }
      bodyTicket = "🎵 Arquivo de áudio";
    } else if (typeMessage === "document" || typeMessage === "text") {
      options = {
        document: await fsp.readFile(pathMedia),
        ...(hasCaption ? { caption: bodyMedia } : {}),
        fileName: media.originalname.replace("/", "-"),
        mimetype: media.mimetype,
        contextInfo: {
          forwardingScore: isForwarded ? 2 : 0,
          isForwarded: isForwarded,
          ...(mentionedJid ? { mentionedJid } : {})
        }
      };
      bodyTicket = "📂 Documento";
    } else if (typeMessage === "application") {
      options = {
        document: await fsp.readFile(pathMedia),
        ...(hasCaption ? { caption: bodyMedia } : {}),
        fileName: media.originalname.replace("/", "-"),
        mimetype: media.mimetype,
        contextInfo: {
          forwardingScore: isForwarded ? 2 : 0,
          isForwarded: isForwarded,
          ...(mentionedJid ? { mentionedJid } : {})
        }
      };
      bodyTicket = "📎 Outros anexos";
    } else {
      if (media.mimetype.includes("gif")) {
        options = {
          image: await fsp.readFile(pathMedia),
          ...(hasCaption ? { caption: bodyMedia } : {}),
          mimetype: "image/gif",
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: isForwarded,
            ...(mentionedJid ? { mentionedJid } : {})
          },
          gifPlayback: true
        };
      } else {
        options = {
          image: await fsp.readFile(pathMedia),
          ...(hasCaption ? { caption: bodyMedia } : {}),
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: isForwarded,
            ...(mentionedJid ? { mentionedJid } : {})
          }
        };
      }
      bodyTicket = "📎 Outros anexos";
    }

    if (isPrivate === true) {
      const messageData = {
        wid: `PVT${companyId}${ticket.id}${body.substring(0, 6)}`,
        ticketId: ticket.id,
        contactId: undefined,
        body: bodyMedia,
        fromMe: true,
        mediaUrl: media.filename,
        mediaType: media.mimetype.split("/")[0],
        read: true,
        quotedMsgId: quotedMsg?.id || null,
        ack: 2,
        remoteJid: null,
        participant: null,
        dataJson: null,
        ticketTrakingId: null,
        isPrivate
      };

      await CreateMessageService({ messageData, companyId: ticket.companyId });

      return;
    }

    const contactNumber = await Contact.findByPk(ticket.contactId);

    let number: string;

    if (
      contactNumber.remoteJid &&
      contactNumber.remoteJid !== "" &&
      contactNumber.remoteJid.includes("@")
    ) {
      number = contactNumber.remoteJid;
    } else {
      number = `${contactNumber.number}@${
        ticket.isGroup ? "g.us" : "s.whatsapp.net"
      }`;
    }

    let sentMessage: WAMessage | IWhatsAppMessage;
    
    // Usar provider se disponível
    if (provider && useProvider) {
      // Converter arquivo para base64 para enviar via API
      const fileBuffer = await fsp.readFile(pathMedia);
      const base64Media = fileBuffer.toString('base64');
      const mediaUrl = `data:${media.mimetype};base64,${base64Media}`;
      
      // Converter quotedMsg para formato do provider se necessário
      let quotedProviderMsg = undefined;
      if (quotedMsg) {
        const chatMessages = await Message.findOne({
          where: { id: quotedMsg.id }
        });
        if (chatMessages?.dataJson) {
          try {
            const quotedData = JSON.parse(chatMessages.dataJson);
            quotedProviderMsg = {
              key: {
                id: quotedData.key?.id,
                remoteJid: quotedData.key?.remoteJid || number,
                fromMe: quotedData.key?.fromMe || false,
                participant: quotedData.key?.participant
              },
              message: quotedData.message || {},
              messageTimestamp: quotedData.messageTimestamp
            };
          } catch {}
        }
      }
      
      // Enviar mídia via provider
      const providerMessage = await provider.sendMediaMessage(
        whatsappData.id,
        number,
        {
          url: mediaUrl,
          mimetype: media.mimetype,
          filename: media.originalname.replace("/", "-"),
          caption: bodyMedia
        },
        {
          quoted: quotedProviderMsg,
          mentionedJid,
          isForwarded
        }
      );
      
      // Converter IWhatsAppMessage para WAMessage para compatibilidade
      sentMessage = {
        key: {
          id: providerMessage.key.id,
          remoteJid: providerMessage.key.remoteJid,
          fromMe: providerMessage.key.fromMe,
          participant: providerMessage.key.participant
        },
        message: providerMessage.message,
        messageTimestamp: providerMessage.messageTimestamp
      } as WAMessage;
    } else {
      // Usar Baileys diretamente (comportamento original)
      let messageOptions: MiscMessageGenerationOptions | undefined;

      if (quotedMsg) {
        const chatMessages = await Message.findOne({
          where: {
            id: quotedMsg.id
          }
        });

        const quotedMessage = buildQuotedMessage(chatMessages ?? quotedMsg);

        if (quotedMessage) {
          messageOptions = {
            quoted: quotedMessage
          };
        }
      }

      sentMessage = await wbot.sendMessage(number, options, messageOptions);
    }

    try {
      if (optimisticWid) {
        const realWid = sentMessage?.key?.id;
        let createdAt = sentMessage?.messageTimestamp
          ? new Date(Number(sentMessage.messageTimestamp) * 1000)
          : new Date();
        if (realWid) {
          const optimistic = await Message.findOne({
            where: { wid: optimisticWid, companyId: ticket.companyId },
            include: [
              {
                model: Ticket,
                as: "ticket",
                include: [
                  {
                    model: Contact,
                    attributes: [
                      "id",
                      "name",
                      "number",
                      "email",
                      "profilePicUrl",
                      "acceptAudioMessage",
                      "active",
                      "urlPicture",
                      "companyId"
                    ],
                    include: ["extraInfo", "tags"]
                  }
                ]
              },
              { model: Message, as: "quotedMsg", include: ["contact"] }
            ]
          });
          if (optimistic) {
            try {
              const { ensureMonotonicCreatedAt } = await import(
                "../../helpers/ensureMonotonicCreatedAt"
              );
              createdAt = await ensureMonotonicCreatedAt(
                optimistic.ticketId,
                createdAt
              );
            } catch {}
            await optimistic.update({
              wid: realWid,
              createdAt,
              ack: 1,
              dataJson: JSON.stringify(sentMessage)
            });
            const io = (await import("../../libs/socket")).getIO();
            io.of(String(ticket.companyId)).emit(
              `company-${ticket.companyId}-appMessage`,
              {
                action: "update",
                message: optimistic
              }
            );
          }
        }
      }
    } catch {}

    const lastMsg = formatMediaLastMessage(
      media.mimetype,
      media.originalname.replace("/", "-"),
      bodyMedia
    );
    await ticket.update({ lastMessage: lastMsg, imported: null });
    try {
      const io = getIO();
      io.of(String(ticket.companyId)).emit(
        `company-${ticket.companyId}-ticket`,
        {
          action: "update",
          ticket
        }
      );
    } catch {}
    return sentMessage;
  } catch (err) {
    if (err?.message === "ERR_WAPP_PAUSED") {
      throw new AppError("ERR_WAPP_PAUSED", 423);
    }
    logger.error(
      `ERRO AO ENVIAR MIDIA ${ticket.id} media ${media.originalname}`
    );
    Sentry.captureException(err);
    logger.error(err);
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};

export default SendWhatsAppMedia;
