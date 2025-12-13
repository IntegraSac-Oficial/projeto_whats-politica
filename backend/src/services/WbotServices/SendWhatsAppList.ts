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
  title: string;
  buttonText: string;
  sections: Array<{
    title: string;
    rows: Array<{id: string; title: string; description?: string}>;
  }>;
  msdelay?: number;
}

const SendWhatsAppList = async ({
  ticket,
  text,
  footer,
  title,
  buttonText,
  sections,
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
  if (!sections || sections.length < 1) {
    throw new AppError("List must have at least 1 section");
  }

  if (sections.length > 10) {
    throw new AppError("List can have maximum 10 sections");
  }

  // Verificar total de rows
  const totalRows = sections.reduce((sum, section) => sum + (section.rows?.length || 0), 0);
  if (totalRows < 1) {
    throw new AppError("List must have at least 1 row");
  }

  if (totalRows > 10) {
    throw new AppError("List can have maximum 10 rows total");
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
        
        // Verificar se o provider suporta listas interativas
        if (provider.sendInteractiveList) {
          logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider, sectionsCount: sections.length }, '📋 Enviando lista interativa via provider');
          
          const listData = {
            text: text ? formatBody(text, ticket) : "",
            footer: footer ? formatBody(footer, ticket) : undefined,
            title: title ? formatBody(title, ticket) : "Menu",
            buttonText: buttonText ? formatBody(buttonText, ticket) : "Ver opções",
            sections: sections.map(section => ({
              title: section.title ? formatBody(section.title, ticket) : "Opções",
              rows: section.rows.map(row => ({
                id: row.id || `row_${Math.random().toString(36).substr(2, 9)}`,
                title: row.title ? formatBody(row.title, ticket) : "Opção",
                description: row.description ? formatBody(row.description, ticket) : undefined
              }))
            }))
          };

          const providerMessage = await provider.sendInteractiveList(
            whatsapp.id,
            number,
            listData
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

          logger.info({ whatsappId: whatsapp.id, messageId: sentMessage.key.id }, '✅ Lista interativa enviada via provider');
        } else {
          // Provider não suporta listas, usar Baileys como fallback
          logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não suporta listas interativas, usando Baileys como fallback');
          const wbot = await GetTicketWbot(ticket);
          const listMessage = {
            text: { text: text ? formatBody(text, ticket) : "" },
            footer: footer ? { text: formatBody(footer, ticket) } : undefined,
            title: title ? formatBody(title, ticket) : "Menu",
            buttonText: buttonText ? formatBody(buttonText, ticket) : "Ver opções",
            sections: sections.map(section => ({
              title: section.title ? formatBody(section.title, ticket) : "Opções",
              rows: section.rows.map(row => ({
                id: row.id || `row_${Math.random().toString(36).substr(2, 9)}`,
                title: row.title ? formatBody(row.title, ticket) : "Opção",
                description: row.description ? formatBody(row.description, ticket) : undefined
              }))
            }))
          };
          // Baileys typings variam por versão; em runtime funciona, então fazemos cast.
          sentMessage = await wbot.sendMessage(number, { listMessage } as any);
        }
      } catch (providerError: any) {
        // Verificar se é erro de "não implementado" (501) ou se Baileys está disponível
        const isNotImplemented = providerError?.isNotImplemented || providerError?.statusCode === 501 || providerError?.statusCode === 404;
        
        if (isNotImplemented) {
          logger.warn({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider 
          }, '⚠️ Listas interativas não suportadas pelo WhatsMeow, tentando fallback para Baileys');
        } else {
          logger.error({ 
            error: providerError, 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider 
          }, '❌ Erro ao enviar lista interativa via provider, tentando Baileys como fallback');
        }
        
        // Tentar fallback para Baileys
        try {
          const wbot = await GetTicketWbot(ticket);
          const listMessage = {
            text: { text: text ? formatBody(text, ticket) : "" },
            footer: footer ? { text: formatBody(footer, ticket) } : undefined,
            title: title ? formatBody(title, ticket) : "Menu",
            buttonText: buttonText ? formatBody(buttonText, ticket) : "Ver opções",
            sections: sections.map(section => ({
              title: section.title ? formatBody(section.title, ticket) : "Opções",
              rows: section.rows.map(row => ({
                id: row.id || `row_${Math.random().toString(36).substr(2, 9)}`,
                title: row.title ? formatBody(row.title, ticket) : "Opção",
                description: row.description ? formatBody(row.description, ticket) : undefined
              }))
            }))
          };
          sentMessage = await wbot.sendMessage(number, { listMessage } as any);
          logger.info({ whatsappId: whatsapp.id }, '✅ Lista enviada via Baileys (fallback)');
        } catch (baileysError: any) {
          // Se Baileys também falhar, verificar se é porque não está disponível
          if (baileysError?.message === "ERR_WAPP_NOT_INITIALIZED" || baileysError?.statusCode === 400) {
            logger.error({ 
              whatsappId: whatsapp.id,
              provider: whatsapp.provider,
              providerError: providerError?.message || providerError,
              baileysError: baileysError?.message 
            }, '❌ Listas interativas não disponíveis: WhatsMeow não suporta e Baileys não está inicializado');
            
            // Retornar erro mais claro
            throw new AppError("Interactive lists are not available. WhatsMeow provider does not support this feature, and Baileys is not initialized for this instance. Please use a Baileys provider instance for interactive lists.");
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
      const listMessage = {
        text: { text: text ? formatBody(text, ticket) : "" },
        footer: footer ? { text: formatBody(footer, ticket) } : undefined,
        title: title ? formatBody(title, ticket) : "Menu",
        buttonText: buttonText ? formatBody(buttonText, ticket) : "Ver opções",
        sections: sections.map(section => ({
          title: section.title ? formatBody(section.title, ticket) : "Opções",
          rows: section.rows.map(row => ({
            id: row.id || `row_${Math.random().toString(36).substr(2, 9)}`,
            title: row.title ? formatBody(row.title, ticket) : "Opção",
            description: row.description ? formatBody(row.description, ticket) : undefined
          }))
        }))
      };
      sentMessage = await wbot.sendMessage(number, { listMessage } as any);
    }

    await ticket.update({ 
      lastMessage: `Lista: ${title || "Menu"}`, 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar lista interativa');
    throw new AppError("ERR_SENDING_LIST");
  }
};

export default SendWhatsAppList;

