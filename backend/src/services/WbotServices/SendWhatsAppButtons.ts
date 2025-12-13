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
  text: string;
  footer?: string;
  buttons: Array<{id: string; displayText: string}>;
  msdelay?: number;
}

const SendWhatsAppButtons = async ({
  ticket,
  text,
  footer,
  buttons,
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

  // Validações
  if (!buttons || buttons.length < 1) {
    throw new AppError("Buttons must have at least 1 button");
  }

  if (buttons.length > 3) {
    throw new AppError("Buttons can have maximum 3 buttons");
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
      try {
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        
        // Verificar se o provider suporta botões interativos
        if (provider.sendInteractiveButtons) {
          logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider, buttonsCount: buttons.length }, '🔘 Enviando botões interativos via provider');
          
          const buttonsData = {
            text: formatBody(text, ticket),
            footer: footer ? formatBody(footer, ticket) : undefined,
            buttons: buttons.map(btn => ({
              id: btn.id,
              displayText: formatBody(btn.displayText, ticket)
            }))
          };

          const providerMessage = await provider.sendInteractiveButtons(
            whatsapp.id,
            number,
            buttonsData
          );

          // Converter IWhatsAppMessage para WAMessage para compatibilidade
          sentMessage = {
            key: {
              id: providerMessage.key.id,
              remoteJid: number,
              fromMe: true,
              participant: providerMessage.key.participant
            },
            message: providerMessage.message || {},
            messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
          } as WAMessage;

          logger.info({ whatsappId: whatsapp.id, messageId: sentMessage.key.id }, '✅ Botões interativos enviados via provider');
        } else {
          // Provider não suporta botões, usar Baileys como fallback
          logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não suporta botões interativos, usando Baileys como fallback');
          const wbot = await GetTicketWbot(ticket);
          const buttonsMessage = {
            text: { text: formatBody(text, ticket) },
            footer: footer ? { text: formatBody(footer, ticket) } : undefined,
            buttons: buttons.map(btn => ({
              buttonId: btn.id,
              buttonText: { displayText: formatBody(btn.displayText, ticket) },
              type: 1 // RESPONSE
            }))
          };
          // Baileys typings variam por versão; em runtime funciona, então fazemos cast.
          sentMessage = await wbot.sendMessage(number, buttonsMessage as any);
        }
      } catch (providerError: any) {
        // Verificar se é erro que permite fallback (501, 404, 405, 503, ou erro de conexão)
        const isNotImplemented = providerError?.isNotImplemented || 
                                 providerError?.statusCode === 501 || 
                                 providerError?.statusCode === 404 ||
                                 providerError?.statusCode === 405 ||
                                 providerError?.statusCode === 503 ||
                                 providerError?.code === 'ECONNREFUSED' ||
                                 providerError?.code === 'ETIMEDOUT';
        
        if (isNotImplemented) {
          logger.warn({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider,
            statusCode: providerError?.statusCode,
            errorCode: providerError?.code
          }, '⚠️ Botões interativos não disponíveis via WhatsMeow, tentando fallback para Baileys');
        } else {
          logger.error({ 
            error: providerError, 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider 
          }, '❌ Erro ao enviar botões interativos via provider, tentando Baileys como fallback');
        }
        
        // Tentar fallback para Baileys
        try {
          const wbot = await GetTicketWbot(ticket);
          const buttonsMessage = {
            text: { text: formatBody(text, ticket) },
            footer: footer ? { text: formatBody(footer, ticket) } : undefined,
            buttons: buttons.map(btn => ({
              buttonId: btn.id,
              buttonText: { displayText: formatBody(btn.displayText, ticket) },
              type: 1 // RESPONSE
            }))
          };
          sentMessage = await wbot.sendMessage(number, buttonsMessage as any);
          logger.info({ whatsappId: whatsapp.id }, '✅ Botões enviados via Baileys (fallback)');
        } catch (baileysError: any) {
          // Se Baileys também falhar, verificar se é porque não está disponível
          if (baileysError?.message === "ERR_WAPP_NOT_INITIALIZED" || baileysError?.statusCode === 400) {
            logger.error({ 
              whatsappId: whatsapp.id,
              provider: whatsapp.provider,
              providerError: providerError?.message || providerError,
              baileysError: baileysError?.message 
            }, '❌ Botões interativos não disponíveis: WhatsMeow não suporta/disponível e Baileys não está inicializado');
            
            // Retornar erro mais claro com instruções
            let errorMsg: string;
            if (providerError?.statusCode === 405) {
              errorMsg = "Interactive buttons were rejected by WhatsApp (405). This feature may only be available for WhatsApp Business accounts. Please use a Baileys provider instance or verify that your WhatsApp account supports interactive messages.";
            } else if (providerError?.statusCode === 404 || providerError?.code === 'ECONNREFUSED') {
              errorMsg = "Interactive buttons are not available. The WhatsMeow service is not running or the endpoint is not found. Please start the WhatsMeow service (docker compose -f services-dev.yml up -d whatsmeow-service) or use a Baileys provider instance for interactive buttons.";
            } else {
              errorMsg = "Interactive buttons are not available. WhatsMeow provider does not support this feature, and Baileys is not initialized for this instance. Please use a Baileys provider instance for interactive buttons.";
            }
            
            throw new AppError(errorMsg);
          }
          
          // Se for outro erro do Baileys, lançar o erro original do provider
          logger.error({ 
            baileysError, 
            providerError,
            whatsappId: whatsapp.id 
          }, '❌ Erro ao usar Baileys como fallback');
          throw providerError;
        }
      }
    } else {
      // Usar Baileys
      const wbot = await GetTicketWbot(ticket);
      const buttonsMessage = {
        text: { text: formatBody(text, ticket) },
        footer: footer ? { text: formatBody(footer, ticket) } : undefined,
        buttons: buttons.map(btn => ({
          buttonId: btn.id,
          buttonText: { displayText: formatBody(btn.displayText, ticket) },
          type: 1 // RESPONSE
        }))
      };
      sentMessage = await wbot.sendMessage(number, buttonsMessage as any);
    }

    await ticket.update({ 
      lastMessage: `Botões: ${text}`, 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar botões interativos');
    throw new AppError("ERR_SENDING_BUTTONS");
  }
};

export default SendWhatsAppButtons;

