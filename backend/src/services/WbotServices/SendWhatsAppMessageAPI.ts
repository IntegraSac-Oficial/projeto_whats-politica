import { delay, WAMessage, MiscMessageGenerationOptions } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import Message from "../../models/Message";
import Contact from "../../models/Contact";
import { getWbot } from "../../libs/wbot";
import buildQuotedMessage from "../../helpers/BuildQuotedMessage";
import logger from "../../utils/logger";

interface Request {
  body: string;
  whatsappId: number;
  contact: Contact;
  quotedMsg?: Message;
  msdelay?: number;
}

const SendWhatsAppMessage = async ({
  body,
  whatsappId,
  contact,
  quotedMsg,
  msdelay
}: Request): Promise<WAMessage> => {
  let messageOptions: MiscMessageGenerationOptions | undefined;
  const wbot = await getWbot(whatsappId);
  const number = `${contact.number}@${
    contact.isGroup ? "g.us" : "s.whatsapp.net"
  }`;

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

  try {
    await delay(msdelay);
    const sentMessage = await wbot.sendMessage(
      number,
      {
        text: body
      },
      messageOptions
    );

    return sentMessage;
  } catch (err) {
    if (err?.message === "ERR_WAPP_PAUSED") {
      throw new AppError("ERR_WAPP_PAUSED", 423);
    }
    Sentry.captureException(err);
    logger.error("[SendWhatsAppMessageAPI] Erro ao enviar mensagem:", err);
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};

export default SendWhatsAppMessage;
