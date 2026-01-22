/**
 * Provider Meta API - Implementação da interface IWhatsAppProvider
 * Comunica com WhatsApp Cloud API oficial via HTTP REST
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { EventEmitter } from 'events';
import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions
} from '../interfaces/IWhatsAppProvider';
import Whatsapp from '../../../models/Whatsapp';
import logger from '../../../utils/logger';
import metaApiConfig, { buildGraphApiUrl } from '../../../config/metaApi';

export class MetaAPIProvider implements IWhatsAppProvider {
  private eventEmitter: EventEmitter;
  private activeSessions: Map<number, { 
    status: string; 
    phoneNumberId: string;
    accessToken: string;
  }> = new Map();

  constructor() {
    this.eventEmitter = new EventEmitter();
    this.eventEmitter.setMaxListeners(100);
    logger.info('🔧 MetaAPIProvider: Inicializado');
  }

  /**
   * Cria cliente HTTP configurado para uma instância específica
   */
  private async createApiClient(whatsappId: number): Promise<AxiosInstance> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    if (!whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
      throw new Error('Meta API credentials not configured');
    }

    return axios.create({
      baseURL: metaApiConfig.GRAPH_API_BASE_URL,
      timeout: metaApiConfig.REQUEST_TIMEOUT,
      headers: {
        'Authorization': `Bearer ${whatsapp.metaAccessToken}`,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Inicia uma sessão Meta API
   * Diferente de Baileys/WhatsMeow, não há conexão persistente
   * Apenas valida as credenciais e marca como conectado
   */
  async startSession(whatsappId: number, companyId: number): Promise<void> {
    logger.info({ whatsappId, companyId }, '🚀 MetaAPIProvider: Iniciando sessão');
    
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp) {
        throw new Error(`WhatsApp ${whatsappId} not found`);
      }

      // Verificar se credenciais estão configuradas
      if (!whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
        logger.warn({ whatsappId }, '⚠️ MetaAPIProvider: Credenciais não configuradas');
        this.emitConnectionUpdate(whatsappId, { connection: 'close' });
        return;
      }

      // Validar token fazendo uma requisição de teste
      const apiClient = await this.createApiClient(whatsappId);
      const response = await apiClient.get(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}`
      );

      if (response.data && response.data.id) {
        // Token válido, marcar como conectado
        this.activeSessions.set(whatsappId, {
          status: 'CONNECTED',
          phoneNumberId: whatsapp.metaPhoneNumberId,
          accessToken: whatsapp.metaAccessToken
        });

        // Atualizar número do WhatsApp com dados da Meta
        const phoneNumber = response.data.display_phone_number?.replace(/\D/g, '') || whatsapp.number;
        
        await whatsapp.update({ 
          status: 'CONNECTED',
          number: phoneNumber,
          qrcode: '' // Meta não usa QR code
        });

        this.emitConnectionUpdate(whatsappId, { 
          connection: 'open',
          number: phoneNumber
        });

        logger.info({ whatsappId, phoneNumber }, '✅ MetaAPIProvider: Sessão iniciada com sucesso');
      }
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message, 
        whatsappId 
      }, '❌ MetaAPIProvider: Erro ao iniciar sessão');
      
      this.emitConnectionUpdate(whatsappId, { 
        connection: 'close',
        lastDisconnect: { error, date: new Date() }
      });
      
      throw error;
    }
  }

  /**
   * Para uma sessão Meta API
   */
  async stopSession(whatsappId: number, isLogout: boolean = true): Promise<void> {
    logger.info({ whatsappId, isLogout }, '🛑 MetaAPIProvider: Parando sessão');
    
    this.activeSessions.delete(whatsappId);
    this.removeAllListeners(whatsappId);
    
    if (isLogout) {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (whatsapp) {
        await whatsapp.update({ 
          status: 'DISCONNECTED',
          // Não limpar credenciais no logout, apenas desconectar
        });
      }
    }
    
    this.emitConnectionUpdate(whatsappId, { connection: 'close' });
  }

  /**
   * Meta API não usa QR Code
   */
  async getQRCode(whatsappId: number): Promise<string | null> {
    // Meta API usa OAuth, não QR Code
    return null;
  }

  /**
   * Obtém status da conexão
   */
  async getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'> {
    const session = this.activeSessions.get(whatsappId);
    if (session?.status === 'CONNECTED') {
      // Verificar se token ainda é válido
      try {
        const apiClient = await this.createApiClient(whatsappId);
        const whatsapp = await Whatsapp.findByPk(whatsappId);
        await apiClient.get(`/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp?.metaPhoneNumberId}`);
        return 'CONNECTED';
      } catch {
        this.activeSessions.delete(whatsappId);
        return 'DISCONNECTED';
      }
    }
    
    // Verificar no banco
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    const status = whatsapp?.status?.toUpperCase();
    
    if (status === 'CONNECTED' || status === 'DISCONNECTED' || status === 'OPENING' || status === 'PENDING') {
      return status as any;
    }
    
    return 'DISCONNECTED';
  }

  /**
   * Pausa sessão (marca internamente, não desconecta)
   */
  async pauseSession(whatsappId: number): Promise<void> {
    const session = this.activeSessions.get(whatsappId);
    if (session) {
      session.status = 'PAUSED';
    }
  }

  /**
   * Retoma sessão pausada
   */
  async resumeSession(whatsappId: number): Promise<void> {
    const session = this.activeSessions.get(whatsappId);
    if (session) {
      session.status = 'CONNECTED';
    }
  }

  /**
   * Reinicia sessão
   */
  async restartSession(whatsappId: number, companyId: number): Promise<void> {
    await this.stopSession(whatsappId, false);
    await this.startSession(whatsappId, companyId);
  }

  /**
   * Envia mensagem de texto
   */
  async sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, textLength: text.length }, '📤 MetaAPIProvider: Enviando texto');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    
    // Formatar número (remover @s.whatsapp.net se presente)
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    // Payload da Meta API
    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'text',
      text: {
        preview_url: options?.linkPreview !== false,
        body: text
      }
    };

    // Adicionar contexto se for resposta
    if (options?.quoted?.key?.id) {
      payload.context = {
        message_id: options.quoted.key.id
      };
    }

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          conversation: text
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      logger.info({ 
        whatsappId, 
        messageId: sentMessage.key.id 
      }, '✅ MetaAPIProvider: Mensagem enviada');
      
      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId,
        to
      }, '❌ MetaAPIProvider: Erro ao enviar mensagem');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia mensagem de mídia
   */
  async sendMediaMessage(
    whatsappId: number,
    to: string,
    media: {
      url: string;
      mimetype: string;
      filename?: string;
      caption?: string;
    },
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, mimetype: media.mimetype }, '📤 MetaAPIProvider: Enviando mídia');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    // Determinar tipo de mídia
    const mediaType = this.getMediaType(media.mimetype);
    
    // Payload base
    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: mediaType
    };

    // Adicionar dados da mídia conforme tipo
    // Meta API aceita tanto 'id' (mediaId) quanto 'link' (URL pública)
    // Se a URL não começar com http/https, assumir que é um mediaId
    const isMediaId = !media.url.startsWith('http://') && !media.url.startsWith('https://') && !media.url.startsWith('data:');
    
    payload[mediaType] = isMediaId 
      ? { id: media.url }  // Usar mediaId (upload direto)
      : { link: media.url }; // Usar URL pública

    if (media.caption && ['image', 'video', 'document'].includes(mediaType)) {
      payload[mediaType].caption = media.caption;
    }

    if (media.filename && mediaType === 'document') {
      payload[mediaType].filename = media.filename;
    }

    // Contexto para resposta
    if (options?.quoted?.key?.id) {
      payload.context = {
        message_id: options.quoted.key.id
      };
    }

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          [`${mediaType}Message`]: {
            url: media.url,
            mimetype: media.mimetype,
            caption: media.caption
          }
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      logger.info({ 
        whatsappId, 
        messageId: sentMessage.key.id,
        mediaType
      }, '✅ MetaAPIProvider: Mídia enviada');
      
      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId,
        to,
        mediaType
      }, '❌ MetaAPIProvider: Erro ao enviar mídia');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia mensagem (wrapper)
   */
  async sendMessage(
    whatsappId: number,
    to: string,
    message: {
      text?: string;
      media?: {
        url: string;
        mimetype: string;
        filename?: string;
        caption?: string;
      };
    },
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    if (message.text) {
      return this.sendTextMessage(whatsappId, to, message.text, options);
    } else if (message.media) {
      return this.sendMediaMessage(whatsappId, to, message.media, options);
    }
    throw new Error('Message must have text or media');
  }

  // ========== EVENTOS ==========

  /**
   * Registra listener para mensagens
   * Nota: Mensagens chegam via webhook, não via evento direto
   */
  onMessage(
    whatsappId: number,
    callback: (message: IWhatsAppMessage) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`message:${whatsappId}`, callback);
  }

  /**
   * Registra listener para atualizações de conexão
   */
  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`connection:${whatsappId}`, callback);
  }

  /**
   * Remove todos os listeners
   */
  removeAllListeners(whatsappId: number): void {
    this.eventEmitter.removeAllListeners(`message:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`connection:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`status:${whatsappId}`);
  }

  /**
   * Emite evento de mensagem (chamado pelo webhook)
   */
  emitMessage(whatsappId: number, message: IWhatsAppMessage): void {
    this.eventEmitter.emit(`message:${whatsappId}`, message);
  }

  /**
   * Emite evento de atualização de conexão
   */
  private emitConnectionUpdate(whatsappId: number, update: IConnectionUpdate): void {
    this.eventEmitter.emit(`connection:${whatsappId}`, update);
  }

  /**
   * Emite evento de status de mensagem (chamado pelo webhook)
   */
  emitMessageStatus(whatsappId: number, status: any): void {
    this.eventEmitter.emit(`status:${whatsappId}`, status);
  }

  // ========== UTILITÁRIOS ==========

  /**
   * Verifica se sessão está ativa
   */
  isSessionActive(whatsappId: number): boolean {
    const session = this.activeSessions.get(whatsappId);
    return session?.status === 'CONNECTED';
  }

  /**
   * Obtém informações da sessão
   */
  async getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaPhoneNumberId) {
        return {};
      }

      const apiClient = await this.createApiClient(whatsappId);
      const response = await apiClient.get(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}`
      );

      return {
        number: response.data.display_phone_number?.replace(/\D/g, ''),
        name: response.data.verified_name || whatsapp.name,
        platform: 'meta'
      };
    } catch (error) {
      logger.error({ error, whatsappId }, 'Erro ao obter informações da sessão Meta');
      return {};
    }
  }

  /**
   * Obtém foto de perfil (não suportado diretamente pela Meta API)
   */
  async getContactPicture(whatsappId: number, jid: string): Promise<{
    exists: boolean;
    url?: string;
  }> {
    // Meta API não fornece acesso direto a fotos de perfil
    // Seria necessário usar a API de contatos se disponível
    return { exists: false };
  }

  /**
   * Envia reação a uma mensagem
   */
  async sendReaction(
    whatsappId: number,
    messageKey: { id?: string; remoteJid: string; participant?: string; },
    reaction: string
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, messageId: messageKey.id, reaction }, '📤 MetaAPIProvider: Enviando reação');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = messageKey.remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'reaction',
      reaction: {
        message_id: messageKey.id,
        emoji: reaction || '' // String vazia remove reação
      }
    };

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      return {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: messageKey.remoteJid,
          fromMe: true
        },
        message: {
          reactionMessage: {
            key: messageKey,
            text: reaction
          }
        },
        messageTimestamp: Math.floor(Date.now() / 1000)
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, '❌ MetaAPIProvider: Erro ao enviar reação');
      throw this.handleApiError(error);
    }
  }

  // ========== HELPERS PRIVADOS ==========

  /**
   * Determina tipo de mídia pelo mimetype
   */
  private getMediaType(mimetype: string): 'image' | 'video' | 'audio' | 'document' | 'sticker' {
    if (mimetype.startsWith('image/webp')) return 'sticker';
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    if (mimetype.startsWith('audio/')) return 'audio';
    return 'document';
  }

  /**
   * Trata erros da API Meta
   */
  private handleApiError(error: AxiosError): Error {
    const data = error.response?.data as any;
    
    if (data?.error) {
      const metaError = data.error;
      const code = metaError.code;
      const message = metaError.message || metaError.error_user_msg;
      
      // Mapear códigos de erro comuns
      switch (code) {
        case 190:
          return new Error(metaApiConfig.ERROR_MESSAGES.INVALID_TOKEN);
        case 4:
        case 17:
        case 80007:
          return new Error(metaApiConfig.ERROR_MESSAGES.RATE_LIMITED);
        case 131030:
          // Erro 131030: Número não está na lista de permissões (modo de teste)
          return new Error(metaApiConfig.ERROR_MESSAGES.NUMBER_NOT_ALLOWED);
        case 131026:
          return new Error(metaApiConfig.ERROR_MESSAGES.INVALID_PHONE);
        case 131047:
          // Erro 131047: Mensagem fora da janela de 24 horas
          return new Error(metaApiConfig.ERROR_MESSAGES.OUTSIDE_WINDOW);
        default:
          return new Error(`Meta API Error (${code}): ${message}`);
      }
    }
    
    return new Error(error.message || 'Unknown Meta API error');
  }
}
