import { proto } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";

interface Request {
  ticket: Ticket;
  messageId: string | number;
  reaction: string;
}

interface Response {
  messageReaction: proto.IWebMessageInfo;
  updatedMessage: Message;
}

const SendWhatsAppReaction = async ({
  ticket,
  messageId,
  reaction
}: Request): Promise<Response> => {
  try {
    if (reaction && reaction.length > 2) {
      throw new AppError(
        "Invalid reaction emoji. Use a single emoji or empty string to remove.",
        400
      );
    }

    const message = await Message.findByPk(messageId, {
      include: [
        {
          model: Ticket,
          as: "ticket",
          include: ["contact"]
        }
      ]
    });

    if (!message) {
      throw new AppError("Message not found", 404);
    }

    if (!message.dataJson) {
      throw new AppError("Message data is missing", 400);
    }

    let messageKey;
    try {
      messageKey = JSON.parse(message.dataJson);
    } catch (err) {
      throw new AppError("Failed to parse message data", 400);
    }

    if (!messageKey || !messageKey.key || !messageKey.key.remoteJid) {
      throw new AppError("Invalid message format or missing key", 400);
    }

    // Log para debug: verificar se a mensagem tem quotedMsgId
    logger.info({
      messageId: message.id,
      messageWid: message.wid,
      quotedMsgId: message.quotedMsgId,
      messageKeyId: messageKey.key.id,
      reaction
    }, '❤️ Enviando reação - verificando IDs');

    // Verificar se deve usar provider (WhatsMeow)
    if (!ticket.whatsappId) {
      throw new AppError("ERR_WAPP_NOT_INITIALIZED", 400);
    }

    const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
    if (!whatsapp) {
      throw new AppError("ERR_WAPP_NOT_INITIALIZED", 400);
    }

    const useProvider = whatsapp?.channel === "whatsapp" && 
                       whatsapp?.provider === "whatsmeow";

    let messageReaction: any;

    if (useProvider) {
      // Usar WhatsMeow provider
      const { WhatsAppServiceFactory } = await import("../WhatsappService/WhatsAppServiceFactory");
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);

      if (reaction === "") {
        if (!message.reaction) {
          throw new AppError("No reaction to remove", 400);
        }
      }

      if (!provider.sendReaction) {
        throw new AppError("Provider does not support sendReaction", 400);
      }
      
      messageReaction = await provider.sendReaction(
        whatsapp.id!,
        {
          id: messageKey.key.id,
          remoteJid: messageKey.key.remoteJid,
          participant: messageKey.key.participant
        },
        reaction || ""
      );
    } else {
      // Usar Baileys (wbot)
      const wbot = await GetTicketWbot(ticket);

      if (!wbot) {
        throw new AppError("WhatsApp connection not found", 400);
      }

      if (reaction === "") {
        if (!message.reaction) {
          throw new AppError("No reaction to remove", 400);
        }

        messageReaction = await wbot.sendMessage(messageKey.key.remoteJid, {
          react: {
            text: "",
            key: messageKey.key
          }
        });
      } else {
        messageReaction = await wbot.sendMessage(messageKey.key.remoteJid, {
          react: {
            text: reaction,
            key: messageKey.key
          }
        });
      }
    }

    await message.update({
      reaction
    });

    // Recarregar mensagem com todos os relacionamentos (incluindo quotedMsg) para enviar ao frontend
    await message.reload({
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

    logger.info({
      messageId: message.id,
      reaction,
      hasQuotedMsg: !!message.quotedMsgId,
      quotedMsgLoaded: !!message.quotedMsg
    }, '✅ Reação enviada, mensagem recarregada com relacionamentos');

    return {
      messageReaction,
      updatedMessage: message
    };
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`Error in SendWhatsAppReaction: ${err}`);
    throw err instanceof AppError
      ? err
      : new AppError(`Error sending reaction: ${err.message}`, 500);
  }
};

export default SendWhatsAppReaction;
