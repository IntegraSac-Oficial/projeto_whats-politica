/**
 * Serviço para processar webhooks da Meta WhatsApp Cloud API
 */

import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import CreateMessageService from "../MessageServices/CreateMessageService";
import { getIO } from "../../libs/socket";
import { convertMetaToWAMessage, MetaWebhookMessage } from "../WhatsappService/helpers/metaMessageConverter";
import { IWhatsAppMessage } from "../WhatsappService/interfaces/IWhatsAppProvider";
import MetaMediaService from "./MetaMediaService";

interface MetaStatus {
  id: string;
  status: "sent" | "delivered" | "read" | "failed";
  timestamp: string;
  recipient_id: string;
  errors?: any[];
}

class MetaWebhookService {
  /**
   * Processa uma entry do webhook
   */
  async processEntry(entry: any): Promise<void> {
    const wabaId = entry.id;
    
    logger.info({ wabaId, hasChanges: !!entry.changes }, "📥 Meta Webhook: Processando entry");
    
    if (!entry.changes || !Array.isArray(entry.changes)) {
      logger.warn({ wabaId }, "⚠️ Meta Webhook: Entry sem changes");
      return;
    }

    logger.info({ wabaId, changesCount: entry.changes.length }, "📥 Meta Webhook: Changes encontrados");

    for (const change of entry.changes) {
      logger.info({ 
        wabaId, 
        field: change.field,
        hasValue: !!change.value,
        hasMetadata: !!change.value?.metadata,
        phoneNumberId: change.value?.metadata?.phone_number_id
      }, "📥 Meta Webhook: Processando change");

      if (change.field !== "messages") {
        logger.debug({ wabaId, field: change.field }, "📥 Meta Webhook: Change não é 'messages', ignorando");
        continue;
      }

      const value = change.value;
      const phoneNumberId = value.metadata?.phone_number_id;
      
      if (!phoneNumberId) {
        logger.warn({ wabaId, value: JSON.stringify(value).substring(0, 200) }, "⚠️ Meta Webhook: phone_number_id não encontrado no metadata");
        continue;
      }

      logger.info({ phoneNumberId }, "📥 Meta Webhook: Buscando WhatsApp por phoneNumberId");

      // Encontrar WhatsApp correspondente
      const whatsapp = await Whatsapp.findOne({
        where: { metaPhoneNumberId: phoneNumberId }
      });

      if (!whatsapp) {
        logger.warn({ phoneNumberId }, "⚠️ Meta Webhook: WhatsApp não encontrado para phone_number_id");
        // Log todos os WhatsApps com metaPhoneNumberId para debug
        const allWhatsapps = await Whatsapp.findAll({ 
          where: { provider: 'meta' },
          attributes: ['id', 'name', 'metaPhoneNumberId', 'metaWabaId']
        });
        logger.info({ whatsapps: allWhatsapps }, "📋 Meta Webhook: WhatsApps Meta disponíveis");
        continue;
      }

      logger.info({ whatsappId: whatsapp.id, phoneNumberId }, "✅ Meta Webhook: WhatsApp encontrado");

      // Processar mensagens
      if (value.messages && Array.isArray(value.messages)) {
        logger.info({ 
          whatsappId: whatsapp.id, 
          messageCount: value.messages.length 
        }, "📥 Meta Webhook: Processando mensagens");
        for (const message of value.messages) {
          await this.processMessage(whatsapp, message, value.contacts);
        }
      } else {
        logger.debug({ whatsappId: whatsapp.id }, "📥 Meta Webhook: Nenhuma mensagem no evento");
      }

      // Processar status de mensagens
      if (value.statuses && Array.isArray(value.statuses)) {
        logger.info({ 
          whatsappId: whatsapp.id, 
          statusCount: value.statuses.length 
        }, "📥 Meta Webhook: Processando statuses");
        for (const status of value.statuses) {
          await this.processStatus(whatsapp, status);
        }
      }
    }
  }

  /**
   * Processa uma mensagem recebida
   */
  private async processMessage(
    whatsapp: Whatsapp,
    metaMessage: MetaWebhookMessage,
    contacts?: any[]
  ): Promise<void> {
    try {
      logger.info({ 
        whatsappId: whatsapp.id, 
        messageId: metaMessage.id,
        from: metaMessage.from,
        type: metaMessage.type
      }, "📥 Meta Webhook: Processando mensagem");

      // Extrair informações do contato
      const contactInfo = contacts?.find(c => c.wa_id === metaMessage.from);
      // Usar o número exato que a Meta API envia (sem normalização)
      // A Meta API envia o número como está registrado no WhatsApp do usuário
      const contactNumber = metaMessage.from;
      
      const contactName = contactInfo?.profile?.name || contactNumber;

      // Criar ou atualizar contato
      const contact = await CreateOrUpdateContactService({
        name: contactName,
        number: contactNumber,
        isGroup: false,
        companyId: whatsapp.companyId,
        channel: "whatsapp",
        whatsappId: whatsapp.id
      });

      // Criar ou encontrar ticket
      const ticket = await FindOrCreateTicketService(
        contact,
        whatsapp,
        0, // unreadMessages será incrementado
        whatsapp.companyId,
        undefined, // queueId
        undefined, // userId
        undefined, // groupContact
        "whatsapp", // channel
        undefined, // isImported
        undefined, // isForward
        undefined, // settings
        undefined, // isTransfered
        false // isCampaign
      );

      // Converter mensagem para formato interno
      const message = await this.convertMetaMessage(whatsapp, metaMessage, contact, ticket);

      // Salvar mensagem no banco
      await CreateMessageService({
        messageData: message,
        companyId: whatsapp.companyId
      });

      // Emitir evento via provider
      const provider = WhatsAppServiceFactory.getMetaProvider();
      const waMessage = convertMetaToWAMessage(metaMessage, contactInfo);
      provider.emitMessage(whatsapp.id, waMessage);

      // Emitir via socket para frontend
      const io = getIO();
      io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-ticket`, {
        action: "update",
        ticket
      });

      logger.info({ 
        whatsappId: whatsapp.id, 
        messageId: metaMessage.id,
        ticketId: ticket.id
      }, "✅ Meta Webhook: Mensagem processada");

    } catch (error) {
      logger.error({ 
        error, 
        messageId: metaMessage.id 
      }, "❌ Meta Webhook: Erro ao processar mensagem");
    }
  }

  /**
   * Processa status de mensagem
   */
  private async processStatus(
    whatsapp: Whatsapp,
    status: MetaStatus
  ): Promise<void> {
    try {
      logger.debug({ 
        whatsappId: whatsapp.id,
        messageId: status.id,
        status: status.status
      }, "📊 Meta Webhook: Processando status");

      // Encontrar mensagem pelo ID
      const message = await Message.findOne({
        where: { wid: status.id }
      });

      if (!message) {
        logger.debug({ messageId: status.id }, "📊 Meta Webhook: Mensagem não encontrada para atualizar status");
        return;
      }

      // Mapear status da Meta para status interno
      let ack: number;
      switch (status.status) {
        case "sent":
          ack = 1;
          break;
        case "delivered":
          ack = 2;
          break;
        case "read":
          ack = 3;
          break;
        case "failed":
          ack = -1;
          break;
        default:
          ack = 0;
      }

      // Atualizar ACK da mensagem
      await message.update({ ack });

      // Emitir evento de status (se provider suportar)
      const provider = WhatsAppServiceFactory.getMetaProvider();
      if (provider.emitMessageStatus) {
        provider.emitMessageStatus(whatsapp.id, {
          messageId: status.id,
          status: status.status,
          ack,
          timestamp: status.timestamp
        });
      }

      // Emitir via socket
      const io = getIO();
      io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-appMessage`, {
        action: "update",
        message
      });

    } catch (error) {
      logger.error({ error, statusId: status.id }, "❌ Meta Webhook: Erro ao processar status");
    }
  }

  /**
   * Converte mensagem Meta para formato do banco
   */
  private async convertMetaMessage(
    whatsapp: Whatsapp,
    metaMessage: MetaWebhookMessage,
    contact: Contact,
    ticket: Ticket
  ): Promise<any> {
    const baseMessage: any = {
      wid: metaMessage.id,
      ticketId: ticket.id,
      contactId: contact.id,
      companyId: whatsapp.companyId,
      fromMe: false,
      read: false,
      ack: 0,
      isDeleted: false,
      createdAt: new Date(parseInt(metaMessage.timestamp) * 1000)
    };

    // Processar por tipo de mensagem
    switch (metaMessage.type) {
      case "text":
        baseMessage.body = metaMessage.text?.body || "";
        baseMessage.mediaType = "chat";
        break;

      case "image":
      case "video":
      case "audio":
      case "document":
      case "sticker":
        const mediaData = metaMessage[metaMessage.type as keyof MetaWebhookMessage] as any;
        if (mediaData?.id) {
          try {
            // Fazer download da mídia
            const mediaUrl = await MetaMediaService.downloadMedia(whatsapp.id, mediaData.id);
            baseMessage.mediaUrl = mediaUrl;
            baseMessage.mediaType = metaMessage.type;
            baseMessage.body = mediaData.caption || "";
            if (mediaData.filename) {
              baseMessage.body = mediaData.filename;
            }
          } catch (error) {
            logger.error({ error, mediaId: mediaData.id }, "❌ Erro ao baixar mídia, salvando ID");
            // Em caso de erro, salvar o ID para download posterior
            baseMessage.mediaUrl = `meta:${mediaData.id}`;
            baseMessage.mediaType = metaMessage.type;
            baseMessage.body = mediaData.caption || "";
          }
        }
        break;

      case "location":
        baseMessage.body = `📍 Localização: ${metaMessage.location?.name || ""}\n${metaMessage.location?.address || ""}\nLat: ${metaMessage.location?.latitude}, Lng: ${metaMessage.location?.longitude}`;
        baseMessage.mediaType = "location";
        break;

      case "contacts":
        baseMessage.body = "📇 Contato compartilhado";
        baseMessage.mediaType = "contactMessage";
        break;

      case "interactive":
        if (metaMessage.interactive?.button_reply) {
          baseMessage.body = metaMessage.interactive.button_reply.title;
        } else if (metaMessage.interactive?.list_reply) {
          baseMessage.body = metaMessage.interactive.list_reply.title;
        }
        baseMessage.mediaType = "chat";
        break;

      case "button":
        baseMessage.body = metaMessage.button?.text || metaMessage.button?.payload;
        baseMessage.mediaType = "chat";
        break;

      case "reaction":
        baseMessage.body = metaMessage.reaction?.emoji || "";
        baseMessage.mediaType = "reactionMessage";
        break;

      default:
        baseMessage.body = `[${metaMessage.type}]`;
        baseMessage.mediaType = "chat";
    }

    // Se for resposta a outra mensagem
    if (metaMessage.context?.id) {
      const quotedMessage = await Message.findOne({
        where: { wid: metaMessage.context.id }
      });
      if (quotedMessage) {
        baseMessage.quotedMsgId = quotedMessage.id;
      }
    }

    return baseMessage;
  }
}

export default new MetaWebhookService();



















