import { WAMessage } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../errors/AppError";
import mime from "mime-types";
import fs from "fs";
import Ticket from "../models/Ticket";
import GetWhatsappWbot from "./GetWhatsappWbot";
import logger from "../utils/logger";
import { v4 as uuidv4 } from "uuid";
import { publishMessage } from "../rabbitmq";

export interface MessageData {
  number: string;
  body: string;
  mediaPath?: string;
  fileName?: string;
  companyId: number;
  ticket?: Ticket;
  skipQueue?: boolean;
}

export const getMessageOptions = async (
  fileName: string,
  filePath: string,
  companyId: string,
  text?: string
): Promise<any> => {
  try {
    const options: any = {};
    const mimeType = mime.lookup(filePath);
    const fileContent = await fs.promises.readFile(filePath);

    const mimetype = mimeType || "";

    if (mimetype.includes("video")) {
      options.video = fileContent;
      options.fileName = fileName;
      options.caption = text || fileName;
    } else if (mimetype.includes("audio")) {
      options.audio = fileContent;
      options.mimetype = mimetype;
      options.ptt = true;
    } else if (mimetype.includes("pdf")) {
      options.document = fileContent;
      options.fileName = fileName;
      options.caption = text || fileName;
    } else if (mimetype.includes("application")) {
      options.document = fileContent;
      options.fileName = fileName;
      options.caption = text || fileName;
    } else if (mimetype.includes("image")) {
      options.image = fileContent;
      options.caption = text || fileName;
    } else {
      options.document = fileContent;
      options.fileName = fileName;
      options.caption = text || fileName;
    }

    return options;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(err);
    return null;
  }
};

export const SendMessage = async (
  whatsapp: any,
  messageData: MessageData,
  isGroup: boolean = false
): Promise<WAMessage> => {
  try {
    const wbot = await GetWhatsappWbot(whatsapp);

    let destinatario = messageData.number;

    if (isGroup && !destinatario.endsWith("@g.us")) {
      destinatario += "@g.us";
    }

    if (!isGroup && !destinatario.endsWith("@s.whatsapp.net")) {
      destinatario += "@s.whatsapp.net";
    }

    let message: any = {};

    if (messageData.mediaPath) {
      const filePath = messageData.mediaPath;
      const fileName =
        messageData.fileName || messageData.mediaPath.split(/[\\/]/).pop();
      const options = await getMessageOptions(
        fileName || "",
        filePath,
        String(messageData.companyId),
        messageData.body
      );

      const ticketId = messageData.ticket?.id ?? null;

      if (ticketId && !messageData.skipQueue) {
        await publishMessage("outgoing", {
          whatsappId: whatsapp.id,
          companyId: messageData.companyId,
          type: "outgoing",
          body: messageData.body,
          mediaUrl: filePath,
          timestamp: new Date(),
          messageId: uuidv4(),
          ticketId
        });
      }

      if (Object.keys(options).length) {
        if (options.mimetype === "audio/mp4") {
          message = await wbot.sendMessage(destinatario, {
            text: `\u200e${messageData.body}`
          });
        }
        message = await wbot.sendMessage(destinatario, { ...options });
      }
    } else {
      const sentMessage = {
        text: `\u200e${messageData.body}`
      };

      const ticketId = messageData.ticket?.id ?? null;

      if (ticketId && !messageData.skipQueue) {
        const published = await publishMessage("outgoing", {
          whatsappId: whatsapp.id,
          companyId: messageData.companyId,
          type: "outgoing",
          body: messageData.body,
          timestamp: new Date(),
          messageId: uuidv4(),
          ticketId
        });
        
        if (!published) {
          logger.error(
            `❌ Falha ao publicar mensagem outgoing no RabbitMQ. TicketId: ${ticketId}, WhatsappId: ${whatsapp.id}, CompanyId: ${messageData.companyId}`
          );
          Sentry.captureMessage("Falha ao publicar mensagem outgoing no RabbitMQ", {
            level: "error" as any,
            extra: { ticketId, whatsappId: whatsapp.id, companyId: messageData.companyId }
          });
          // Não lançar erro para não quebrar o fluxo de envio, mas logar para investigação
        }
      }

      message = await wbot.sendMessage(destinatario, sentMessage);
    }

    return message;
  } catch (err) {
    if ((err as any)?.message === "ERR_WAPP_PAUSED") {
      throw new AppError("ERR_WAPP_PAUSED", 423);
    }
    Sentry.captureException(err);
    console.log(err);
    logger.error(`Error sending message. Error: ${err}`);
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};
