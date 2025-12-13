import { WAMessage, delay } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Whatsapp from "../../models/Whatsapp";
import formatBody from "../../helpers/Mustache";
import logger from "../../utils/logger";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";

interface Request {
  ticket: Ticket;
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
  msdelay?: number;
}

const SendWhatsAppLocation = async ({
  ticket,
  latitude,
  longitude,
  name,
  address,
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

    const locationMessage = {
      location: {
        degreesLatitude: latitude,
        degreesLongitude: longitude,
        name: name ? formatBody(name, ticket) : "",
        address: address ? formatBody(address, ticket) : ""
      }
    };

    let sentMessage: any;

    if (useProvider) {
      try {
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        
        // Verificar se o provider suporta localização
        if (provider.sendLocationMessage) {
          logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '📍 Enviando localização via provider');
          
          const locationData = {
            latitude,
            longitude,
            name: name ? formatBody(name, ticket) : undefined,
            address: address ? formatBody(address, ticket) : undefined
          };

          const providerMessage = await provider.sendLocationMessage(
            whatsapp.id,
            number,
            locationData
          );

          // Converter IWhatsAppMessage para WAMessage para compatibilidade
          sentMessage = {
            key: {
              id: providerMessage.key.id,
              remoteJid: number,
              fromMe: true,
              participant: providerMessage.key.participant
            },
            message: providerMessage.message || locationMessage,
            messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
          } as WAMessage;

          logger.info({ whatsappId: whatsapp.id, messageId: sentMessage.key.id }, '✅ Localização enviada via provider');
        } else {
          // Provider não suporta localização, usar Baileys como fallback
          logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não suporta localização, usando Baileys como fallback');
          const wbot = await GetTicketWbot(ticket);
          sentMessage = await wbot.sendMessage(number, locationMessage);
        }
      } catch (providerError: any) {
        logger.error({ 
          error: providerError, 
          whatsappId: whatsapp.id, 
          provider: whatsapp.provider 
        }, '❌ Erro ao enviar localização via provider, usando Baileys como fallback');
        
        // Fallback para Baileys em caso de erro
        const wbot = await GetTicketWbot(ticket);
        sentMessage = await wbot.sendMessage(number, locationMessage);
      }
    } else {
      // Usar Baileys
      const wbot = await GetTicketWbot(ticket);
      sentMessage = await wbot.sendMessage(number, locationMessage);
    }

    const lastMessageText = name ? `Localização: ${name}` : "Localização enviada";
    await ticket.update({ 
      lastMessage: lastMessageText, 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar localização');
    throw new AppError("ERR_SENDING_LOCATION");
  }
};

export default SendWhatsAppLocation;

