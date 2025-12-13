import { WAMessage, delay } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Whatsapp from "../../models/Whatsapp";
import logger from "../../utils/logger";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";

interface Request {
  ticket: Ticket;
  stickerUrl?: string;
  stickerBase64?: string;
  msdelay?: number;
}

const SendWhatsAppSticker = async ({
  ticket,
  stickerUrl,
  stickerBase64,
  msdelay = 0
}: Request): Promise<WAMessage> => {
  if (!ticket.whatsappId) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
  if (!whatsapp) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  if (whatsapp.status !== "CONNECTED") {
    throw new AppError("ERR_WAPP_NOT_CONNECTED");
  }

  const contactNumber = await Contact.findByPk(ticket.contactId);
  if (!contactNumber) {
    throw new AppError("Contact not found");
  }

  let number: string;
  if (contactNumber.remoteJid && contactNumber.remoteJid !== "" && contactNumber.remoteJid.includes("@")) {
    number = contactNumber.remoteJid;
  } else {
    number = `${contactNumber.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`;
  }

  // Verificar se deve usar provider
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     (whatsapp?.provider === "whatsmeow" || 
                      whatsapp?.provider === "meta" || 
                      whatsapp?.provider === "metaapi" ||
                      whatsapp?.provider === "cloudapi");

  try {
    await delay(msdelay);

    let sentMessage: any;

    if (useProvider) {
      // Usar provider para enviar sticker
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);

      // WhatsMeow não aceita sticker via sendMediaMessage (media exige data URL e enviaria como imagem, não sticker).
      // Use endpoint dedicado /send-sticker quando suportado.
      if (provider.sendStickerMessage) {
        sentMessage = await provider.sendStickerMessage(whatsapp.id, number, {
          url: stickerUrl,
          base64: stickerBase64
        });
      } else {
        // Fallback (Baileys)
        const wbot = await GetTicketWbot(ticket);
        let stickerMessage: any = {};
        if (stickerUrl) {
          stickerMessage = { sticker: { url: stickerUrl } };
        } else if (stickerBase64) {
          const buffer = Buffer.from(stickerBase64.replace(/^data:image\/\w+;base64,/, ""), "base64");
          stickerMessage = { sticker: buffer };
        } else {
          throw new AppError("Sticker URL or Base64 is required");
        }
        sentMessage = await wbot.sendMessage(number, stickerMessage);
      }
    } else {
      // Usar Baileys
      const wbot = await GetTicketWbot(ticket);
      
      let stickerMessage: any = {};
      if (stickerUrl) {
        stickerMessage = {
          sticker: { url: stickerUrl }
        };
      } else if (stickerBase64) {
        const buffer = Buffer.from(stickerBase64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
        stickerMessage = {
          sticker: buffer
        };
      } else {
        throw new AppError("Sticker URL or Base64 is required");
      }

      sentMessage = await wbot.sendMessage(number, stickerMessage);
    }

    await ticket.update({ 
      lastMessage: "Sticker enviado", 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar sticker');
    throw new AppError("ERR_SENDING_STICKER");
  }
};

export default SendWhatsAppSticker;

