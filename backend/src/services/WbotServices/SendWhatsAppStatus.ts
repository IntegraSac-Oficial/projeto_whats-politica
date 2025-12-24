import { WAMessage, delay } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Ticket from "../../models/Ticket";
import Whatsapp from "../../models/Whatsapp";
import formatBody from "../../helpers/Mustache";
import logger from "../../utils/logger";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";
import CreateMessageService from "../MessageServices/CreateMessageService";

interface Request {
  ticket: Ticket;
  body?: string;
  mediaUrl?: string;
  backgroundColor?: string;
  font?: number;
  msdelay?: number;
}

const SendWhatsAppStatus = async ({
  ticket,
  body,
  mediaUrl,
  backgroundColor = "#000000",
  font = 1,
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

  // Verificar se deve usar provider
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     (whatsapp?.provider === "whatsmeow" || 
                      whatsapp?.provider === "meta" || 
                      whatsapp?.provider === "metaapi" ||
                      whatsapp?.provider === "cloudapi");

  try {
    await delay(msdelay);

    let statusMessage: any = {};

    if (mediaUrl) {
      // Status com mídia
      statusMessage = {
        image: { url: mediaUrl },
        caption: body ? formatBody(body, ticket) : ""
      };
    } else if (body) {
      // Status apenas texto
      statusMessage = {
        text: formatBody(body, ticket),
        textArgb: 0xFFFFFFFF,
        backgroundArgb: parseInt(backgroundColor.replace('#', ''), 16),
        font: font
      };
    } else {
      throw new AppError("Status must have text or media");
    }

    let sentMessage: any;

    if (useProvider) {
      try {
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        
        // Verificar se o provider suporta status
        if (provider.sendStatusMessage) {
          logger.info({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '📸 Enviando status via provider');
          
          const statusData: any = {};
          
          if (mediaUrl) {
            statusData.image = { url: mediaUrl };
            statusData.caption = body ? formatBody(body, ticket) : "";
          } else if (body) {
            statusData.text = formatBody(body, ticket);
            statusData.textArgb = 0xFFFFFFFF;
            statusData.backgroundArgb = parseInt(backgroundColor.replace('#', ''), 16);
            statusData.font = font;
          }

          const providerMessage = await provider.sendStatusMessage(
            whatsapp.id,
            statusData
          );

          // Log detalhado para debug
          logger.info({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider,
            providerMessageKey: providerMessage.key,
            providerMessageId: providerMessage.key?.id,
            hasMessageId: !!providerMessage.key?.id
          }, '📸 Provider message recebido após envio de status');

          // Verificar se messageId está presente
          if (!providerMessage.key?.id) {
            logger.error({ 
              whatsappId: whatsapp.id,
              provider: whatsapp.provider,
              providerMessage: JSON.stringify(providerMessage)
            }, '❌ Status enviado via provider SEM messageId');
          }

          // Converter IWhatsAppMessage para WAMessage para compatibilidade
          sentMessage = {
            key: {
              id: providerMessage.key.id || `STATUS_${Date.now()}_${whatsapp.id}`, // Fallback se não tiver ID
              remoteJid: "status@broadcast",
              fromMe: true
            },
            message: providerMessage.message || statusMessage,
            messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
          } as WAMessage;

          logger.info({ 
            whatsappId: whatsapp.id, 
            messageId: sentMessage.key.id,
            provider: whatsapp.provider,
            hasValidId: !!sentMessage.key.id && !sentMessage.key.id.startsWith('STATUS_')
          }, '✅ Status enviado via provider');
        } else {
          // Provider não suporta status, usar Baileys como fallback
          logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não suporta status, usando Baileys como fallback');
          const wbot = await GetTicketWbot(ticket);
          sentMessage = await wbot.sendMessage("status@broadcast", statusMessage);
        }
      } catch (providerError: any) {
        logger.error({ 
          error: providerError, 
          whatsappId: whatsapp.id, 
          provider: whatsapp.provider 
        }, '❌ Erro ao enviar status via provider, usando Baileys como fallback');
        
        // Fallback para Baileys em caso de erro
        const wbot = await GetTicketWbot(ticket);
        sentMessage = await wbot.sendMessage("status@broadcast", statusMessage);
      }
    } else {
      // Usar Baileys
      const wbot = await GetTicketWbot(ticket);
      sentMessage = await wbot.sendMessage("status@broadcast", statusMessage);
    }

    // Salvar status no banco de dados para permitir referência em respostas
    try {
      const statusBody = body ? formatBody(body, ticket) : "Status enviado";
      const statusMediaType = mediaUrl ? "imageMessage" : "conversation";
      const statusTimestamp = sentMessage.messageTimestamp || Math.floor(Date.now() / 1000);
      const statusCreatedAt = new Date(Math.floor(statusTimestamp * 1000)).toISOString();

      const statusWid = sentMessage.key.id;
      
      if (!statusWid) {
        logger.error({ 
          whatsappId: whatsapp.id,
          ticketId: ticket.id,
          sentMessage: JSON.stringify(sentMessage)
        }, '❌ Status enviado sem wid - não pode ser salvo');
      } else {
        const messageData = {
          wid: statusWid,
          ticketId: ticket.id,
          contactId: undefined, // Status não tem contato específico
          body: statusBody,
          fromMe: true,
          mediaType: statusMediaType,
          mediaUrl: mediaUrl || undefined,
          read: true,
          ack: 1, // Mensagem enviada
          remoteJid: "status@broadcast", // Identificador de status
          participant: undefined,
          dataJson: JSON.stringify(sentMessage),
          createdAt: statusCreatedAt,
          ticketImported: ticket.imported,
          isForwarded: false,
          quotedMsgId: null
        };

        logger.debug({ 
          whatsappId: whatsapp.id,
          statusWid,
          statusBody: statusBody.substring(0, 50),
          statusMediaType,
          remoteJid: "status@broadcast",
          ticketId: ticket.id,
          companyId: ticket.companyId
        }, '💾 Tentando salvar status no banco...');

        const savedMessage = await CreateMessageService({
          messageData,
          companyId: ticket.companyId
        });

        logger.info({ 
          whatsappId: whatsapp.id, 
          statusId: statusWid,
          savedMessageId: savedMessage.id,
          savedMessageWid: savedMessage.wid,
          ticketId: ticket.id,
          companyId: ticket.companyId
        }, '✅ Status salvo no banco de dados com sucesso');
      }
    } catch (saveError: any) {
      // Não falhar o envio se houver erro ao salvar, mas logar o erro
      logger.error({ 
        error: saveError?.message || saveError,
        errorStack: saveError?.stack,
        whatsappId: whatsapp.id,
        statusId: sentMessage?.key?.id,
        ticketId: ticket.id
      }, '⚠️ Erro ao salvar status no banco de dados (não crítico)');
    }

    await ticket.update({ 
      lastMessage: body ? formatBody(body, ticket) : "Status enviado", 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar status');
    throw new AppError("ERR_SENDING_STATUS");
  }
};

export default SendWhatsAppStatus;

