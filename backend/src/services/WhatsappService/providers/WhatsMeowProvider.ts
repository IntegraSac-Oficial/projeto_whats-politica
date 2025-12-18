/**
 * Provider WhatsMeow - Implementação da interface IWhatsAppProvider usando WhatsMeow (Go)
 * Comunica com o serviço Go via HTTP REST e WebSocket
 */

import axios, { AxiosInstance } from 'axios';
import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions,
  IGroupMetadata
} from '../interfaces/IWhatsAppProvider';
import logger from '../../../utils/logger';
import { EventEmitter } from 'events';
import WebSocket from 'ws';

export class WhatsMeowProvider implements IWhatsAppProvider {
  private apiClient: AxiosInstance;
  private eventEmitter: EventEmitter;
  private wsConnections: Map<number, WebSocket> = new Map();
  private reconnectTimers: Map<number, NodeJS.Timeout> = new Map();
  private reconnectAttempts: Map<number, number> = new Map();
  private maxReconnectAttempts: number = 10;
  private baseReconnectDelay: number = 5000; // 5 segundos
  private maxReconnectDelay: number = 300000; // 5 minutos
  private apiBaseUrl: string;
  private wsBaseUrl: string;
  private apiKey: string;

  constructor() {
    const whatsmeowConfig = require('../../../config/whatsmeow');
    this.apiBaseUrl = whatsmeowConfig.WHATSMEOW_API_URL;
    this.wsBaseUrl = whatsmeowConfig.WHATSMEOW_WS_URL;
    this.apiKey = whatsmeowConfig.WHATSMEOW_API_KEY;
    
    logger.info({ 
      apiBaseUrl: this.apiBaseUrl, 
      wsBaseUrl: this.wsBaseUrl,
      apiKey: this.apiKey ? '***' : 'undefined'
    }, '🔧 WhatsMeowProvider: Configuração inicializada');
    
    this.apiClient = axios.create({
      baseURL: this.apiBaseUrl,
      timeout: 30000,
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json'
      }
    });

    this.eventEmitter = new EventEmitter();
  }

  async startSession(whatsappId: number, companyId: number): Promise<void> {
    logger.info({ whatsappId, companyId, apiUrl: this.apiBaseUrl }, '🚀 WhatsMeowProvider: Iniciando sessão WhatsMeow');
    try {
      const url = `/api/v1/sessions/${whatsappId}/start`;
      logger.info({ whatsappId, url, apiBaseUrl: this.apiBaseUrl }, '📡 WhatsMeowProvider: Fazendo requisição POST');
      
      const response = await this.apiClient.post(url, { 
        companyId 
      });
      
      logger.info({ whatsappId, status: response.status, data: response.data }, '✅ WhatsMeowProvider: Resposta recebida');
      
      // Verificar status atual após iniciar sessão
      try {
        const currentStatus = await this.getStatus(whatsappId);
        logger.info({ whatsappId, currentStatus }, '📊 WhatsMeowProvider: Status atual após iniciar sessão');
        
        // Se já estiver conectado, emitir evento de conexão imediatamente
        if (currentStatus === 'CONNECTED') {
          logger.info({ whatsappId }, '✅ WhatsMeowProvider: Já conectado, emitindo evento de conexão');
          this.eventEmitter.emit(`connection:${whatsappId}`, {
            connection: 'open'
          });
        }
      } catch (statusError) {
        logger.warn({ error: statusError, whatsappId }, '⚠️ WhatsMeowProvider: Erro ao verificar status inicial');
      }
      
      // Conectar WebSocket para eventos
      await this.connectWebSocket(whatsappId);
      
      logger.info({ whatsappId, companyId }, 'WhatsMeow session started');
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message, 
        status: error.response?.status,
        statusText: error.response?.statusText,
        whatsappId,
        apiUrl: this.apiBaseUrl,
        apiKey: this.apiKey ? '***' : 'undefined'
      }, '❌ Failed to start WhatsMeow session');
      throw new Error(`Failed to start session: ${error.response?.data?.error || error.message}`);
    }
  }

  async stopSession(whatsappId: number, isLogout: boolean = true): Promise<void> {
    try {
      await this.apiClient.post(`/api/v1/sessions/${whatsappId}/stop`, { 
        logout: isLogout 
      });
      this.disconnectWebSocket(whatsappId);
      logger.info({ whatsappId, isLogout }, 'WhatsMeow session stopped');
    } catch (error: any) {
      // Se a sessão não existe (404), não é um erro crítico - apenas logar e continuar
      if (error.response?.status === 404 || error.response?.data?.error === 'Session not found') {
        logger.warn({ whatsappId, isLogout }, 'WhatsMeow session not found (already removed or never existed)');
        this.disconnectWebSocket(whatsappId); // Garantir que WebSocket está desconectado
        return; // Não lançar erro - sessão já foi removida ou não existe
      }
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to stop WhatsMeow session');
      throw new Error(`Failed to stop session: ${error.response?.data?.error || error.message}`);
    }
  }

  async getQRCode(whatsappId: number): Promise<string | null> {
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/qr`, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return response.data.qr || null;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to get QR code');
      return null;
    }
  }

  async getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'> {
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/status`, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      const status = response.data.status?.toUpperCase();
      
      if (status === 'CONNECTED' || status === 'DISCONNECTED' || status === 'OPENING' || status === 'QRCODE' || status === 'PENDING') {
        return status as any;
      }
      
      return 'DISCONNECTED';
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to get status');
      return 'DISCONNECTED';
    }
  }

  async pauseSession(whatsappId: number): Promise<void> {
    try {
      await this.apiClient.post(`/api/v1/sessions/${whatsappId}/pause`, {}, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to pause session');
      throw new Error(`Failed to pause session: ${error.response?.data?.error || error.message}`);
    }
  }

  async resumeSession(whatsappId: number): Promise<void> {
    try {
      await this.apiClient.post(`/api/v1/sessions/${whatsappId}/resume`, {}, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to resume session');
      throw new Error(`Failed to resume session: ${error.response?.data?.error || error.message}`);
    }
  }

  async restartSession(whatsappId: number, companyId: number): Promise<void> {
    try {
      await this.apiClient.post(`/api/v1/sessions/${whatsappId}/restart`, { 
        companyId 
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      // Reconectar WebSocket
      this.disconnectWebSocket(whatsappId);
      await this.connectWebSocket(whatsappId);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to restart session');
      throw new Error(`Failed to restart session: ${error.response?.data?.error || error.message}`);
    }
  }

  async sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, textLength: text.length }, '📤 WhatsMeowProvider: Enviando mensagem de texto via WhatsMeow');
    try {
      const payload: any = {
        to,
        message: { text },
        options: {}
      };

      if (options?.quoted) {
        payload.options.quoted = options.quoted;
      }
      if (options?.mentionedJid) {
        payload.options.mentionedJid = options.mentionedJid;
      }
      if (options?.linkPreview !== undefined) {
        payload.options.linkPreview = options.linkPreview;
      }
      if (options?.isForwarded !== undefined) {
        payload.options.isForwarded = options.isForwarded;
      }

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, to }, 'Failed to send message');
      throw new Error(`Failed to send message: ${error.response?.data?.error || error.message}`);
    }
  }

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
    try {
      const payload: any = {
        to,
        message: { media },
        options: {}
      };

      if (options?.quoted) {
        payload.options.quoted = options.quoted;
      }
      if (options?.mentionedJid) {
        payload.options.mentionedJid = options.mentionedJid;
      }

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, to }, 'Failed to send media');
      throw new Error(`Failed to send media: ${error.response?.data?.error || error.message}`);
    }
  }

  async sendStickerMessage(
    whatsappId: number,
    to: string,
    sticker: {
      url?: string;
      base64?: string;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info(
      { whatsappId, to, hasUrl: !!sticker.url, hasBase64: !!sticker.base64 },
      "🎨 WhatsMeowProvider: Enviando sticker via WhatsMeow"
    );
    try {
      const payload = {
        to,
        url: sticker.url,
        base64: sticker.base64
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-sticker`,
        payload,
        {
          headers: {
            "X-API-Key": this.apiKey
          }
        }
      );

      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error(
        { error: error.response?.data || error.message, whatsappId, to },
        "Failed to send sticker"
      );
      throw new Error(`Failed to send sticker: ${error.response?.data?.error || error.message}`);
    }
  }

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

  async sendReaction(
    whatsappId: number,
    messageKey: {
      id: string;
      remoteJid: string;
      participant?: string;
    },
    reaction: string
  ): Promise<IWhatsAppMessage> {
    try {
      const payload = {
        messageKey: {
          id: messageKey.id,
          remoteJid: messageKey.remoteJid,
          participant: messageKey.participant || ""
        },
        reaction: reaction || ""
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-reaction`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, messageKey }, 'Failed to send reaction');
      throw new Error(`Failed to send reaction: ${error.response?.data?.error || error.message}`);
    }
  }

  // ========== Mensagens Interativas e Especiais ==========

  async sendPollMessage(
    whatsappId: number,
    to: string,
    poll: {
      name: string;
      values: string[];
      selectableCount?: number;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, pollName: poll.name, optionsCount: poll.values.length }, '📊 WhatsMeowProvider: Enviando enquete via WhatsMeow');
    try {
      const payload = {
        to,
        poll: {
          name: poll.name,
          values: poll.values,
          selectableCount: poll.selectableCount || 1
        }
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-poll`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, to, poll }, 'Failed to send poll');
      throw new Error(`Failed to send poll: ${error.response?.data?.error || error.message}`);
    }
  }

  async sendInteractiveButtons(
    whatsappId: number,
    to: string,
    buttons: {
      text: string;
      footer?: string;
      buttons: Array<{id: string; displayText: string}>;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, buttonsCount: buttons.buttons.length }, '🔘 WhatsMeowProvider: Enviando botões interativos via WhatsMeow');
    try {
      const payload = {
        to,
        text: buttons.text,
        footer: buttons.footer,
        buttons: buttons.buttons.map(btn => ({
          id: btn.id,
          displayText: btn.displayText
        }))
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-buttons`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      const statusCode = error.response?.status;
      const errorMessage = error.response?.data?.error || error.message || 'Unknown error';
      
      // Se for 501 (NotImplemented), o WhatsMeow não suporta - fazer fallback
      if (statusCode === 501) {
        logger.warn({ 
          statusCode, 
          error: errorMessage, 
          whatsappId, 
          to 
        }, '⚠️ Botões interativos não suportados pelo WhatsMeow (501), será usado fallback para Baileys');
        const notImplementedError: any = new Error('Interactive buttons not implemented by WhatsMeow');
        notImplementedError.statusCode = 501;
        notImplementedError.isNotImplemented = true;
        throw notImplementedError;
      }
      
      // Se for 404, pode ser que o serviço Go não esteja rodando ou a rota não existe
      if (statusCode === 404) {
        logger.warn({ 
          statusCode, 
          error: errorMessage, 
          whatsappId, 
          to,
          apiBaseUrl: this.apiBaseUrl
        }, '⚠️ Endpoint de botões não encontrado no WhatsMeow (404), tentando fallback para Baileys');
        const notFoundError: any = new Error('Interactive buttons endpoint not found in WhatsMeow service');
        notFoundError.statusCode = 404;
        notFoundError.isNotImplemented = true;
        throw notFoundError;
      }

      // Se for 405 (Method Not Allowed), o WhatsApp rejeitou a mensagem
      // Pode ser que botões não sejam suportados para este tipo de conta
      if (statusCode === 405) {
        logger.warn({ 
          statusCode, 
          error: errorMessage, 
          whatsappId, 
          to 
        }, '⚠️ WhatsApp rejeitou botões (405), pode não ser suportado para esta conta. Tentando fallback para Baileys');
        const notAllowedError: any = new Error('WhatsApp rejected interactive buttons (405). May not be supported for this account type.');
        notAllowedError.statusCode = 405;
        notAllowedError.isNotImplemented = true;
        throw notAllowedError;
      }
      
      // Se for erro de conexão (serviço não disponível)
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message?.includes('Network Error')) {
        logger.warn({ 
          error: errorMessage, 
          errorCode: error.code,
          whatsappId, 
          to,
          apiBaseUrl: this.apiBaseUrl
        }, '⚠️ Serviço WhatsMeow não disponível, tentando fallback para Baileys');
        const serviceUnavailableError: any = new Error('WhatsMeow service is not available');
        serviceUnavailableError.statusCode = 503;
        serviceUnavailableError.isNotImplemented = true;
        throw serviceUnavailableError;
      }
      
      logger.error({ 
        statusCode,
        error: errorMessage, 
        errorCode: error.code,
        whatsappId, 
        to, 
        buttons 
      }, 'Failed to send interactive buttons');
      throw new Error(`Failed to send interactive buttons: ${errorMessage}`);
    }
  }

  async sendInteractiveList(
    whatsappId: number,
    to: string,
    list: {
      text: string;
      footer?: string;
      title: string;
      buttonText: string;
      sections: Array<{
        title: string;
        rows: Array<{id: string; title: string; description?: string}>;
      }>;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, sectionsCount: list.sections.length }, '📋 WhatsMeowProvider: Enviando lista interativa via WhatsMeow');
    try {
      const payload = {
        to,
        text: list.text,
        footer: list.footer,
        title: list.title,
        buttonText: list.buttonText,
        sections: list.sections.map(section => ({
          title: section.title,
          rows: section.rows.map(row => ({
            id: row.id,
            title: row.title,
            description: row.description
          }))
        }))
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-list`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          },
          validateStatus: (status) => {
            // Aceitar 501 (NotImplemented) como status válido para permitir fallback
            return status >= 200 && status < 500 || status === 501;
          }
        }
      );
      
      // Se retornar 501, lançar erro especial para fallback
      if (response.status === 501) {
        const notImplementedError: any = new Error('Interactive lists not implemented by WhatsMeow');
        notImplementedError.statusCode = 501;
        notImplementedError.isNotImplemented = true;
        throw notImplementedError;
      }
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      const statusCode = error.response?.status;
      const errorMessage = error.response?.data?.error || error.message || 'Unknown error';
      
      // Se for 501 (NotImplemented), o WhatsMeow não suporta - fazer fallback
      if (statusCode === 501) {
        logger.warn({ 
          statusCode, 
          error: errorMessage, 
          whatsappId, 
          to 
        }, '⚠️ Listas interativas não suportadas pelo WhatsMeow (501), será usado fallback para Baileys');
        const notImplementedError: any = new Error('Interactive lists not implemented by WhatsMeow');
        notImplementedError.statusCode = 501;
        notImplementedError.isNotImplemented = true;
        throw notImplementedError;
      }
      
      // Se for 404, pode ser que o serviço Go não esteja rodando ou a rota não existe
      if (statusCode === 404) {
        logger.warn({ 
          statusCode, 
          error: errorMessage, 
          whatsappId, 
          to,
          apiBaseUrl: this.apiBaseUrl
        }, '⚠️ Endpoint de listas não encontrado no WhatsMeow (404), tentando fallback para Baileys');
        const notFoundError: any = new Error('Interactive lists endpoint not found in WhatsMeow service');
        notFoundError.statusCode = 404;
        notFoundError.isNotImplemented = true;
        throw notFoundError;
      }
      
      // Se for erro de conexão (serviço não disponível)
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message?.includes('Network Error')) {
        logger.warn({ 
          error: errorMessage, 
          errorCode: error.code,
          whatsappId, 
          to,
          apiBaseUrl: this.apiBaseUrl
        }, '⚠️ Serviço WhatsMeow não disponível, tentando fallback para Baileys');
        const serviceUnavailableError: any = new Error('WhatsMeow service is not available');
        serviceUnavailableError.statusCode = 503;
        serviceUnavailableError.isNotImplemented = true;
        throw serviceUnavailableError;
      }
      
      logger.error({ 
        statusCode,
        error: errorMessage, 
        errorCode: error.code,
        whatsappId, 
        to, 
        list 
      }, 'Failed to send interactive list');
      throw new Error(`Failed to send interactive list: ${errorMessage}`);
    }
  }

  async sendStatusMessage(
    whatsappId: number,
    status: {
      text?: string;
      image?: { url: string };
      caption?: string;
      textArgb?: number;
      backgroundArgb?: number;
      font?: number;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, hasText: !!status.text, hasImage: !!status.image }, '📸 WhatsMeowProvider: Enviando status via WhatsMeow');
    try {
      const payload: any = {};

      if (status.image) {
        payload.image = {
          url: status.image.url,
          caption: status.caption || ""
        };
      } else if (status.text) {
        payload.text = status.text;
        if (status.textArgb !== undefined) payload.textArgb = status.textArgb;
        if (status.backgroundArgb !== undefined) payload.backgroundArgb = status.backgroundArgb;
        if (status.font !== undefined) payload.font = status.font;
      } else {
        throw new Error('Status must have text or image');
      }

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-status`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, status }, 'Failed to send status');
      throw new Error(`Failed to send status: ${error.response?.data?.error || error.message}`);
    }
  }

  async sendLocationMessage(
    whatsappId: number,
    to: string,
    location: {
      latitude: number;
      longitude: number;
      name?: string;
      address?: string;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, latitude: location.latitude, longitude: location.longitude }, '📍 WhatsMeowProvider: Enviando localização via WhatsMeow');
    try {
      const payload = {
        to,
        latitude: location.latitude,
        longitude: location.longitude,
        name: location.name,
        address: location.address
      };

      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/send-location`,
        payload,
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return this.convertToIWhatsAppMessage(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, to, location }, 'Failed to send location');
      throw new Error(`Failed to send location: ${error.response?.data?.error || error.message}`);
    }
  }

  async checkNumber(
    whatsappId: number,
    number: string
  ): Promise<{exists: boolean; jid: string}> {
    logger.info({ whatsappId, number }, '🔍 WhatsMeowProvider: Verificando número via WhatsMeow');
    try {
      const response = await this.apiClient.post(
        `/api/v1/sessions/${whatsappId}/check-number`,
        { number },
        {
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      return {
        exists: response.data.exists || false,
        jid: response.data.jid || `${number}@s.whatsapp.net`
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, number }, 'Failed to check number');
      throw new Error(`Failed to check number: ${error.response?.data?.error || error.message}`);
    }
  }

  onMessage(whatsappId: number, callback: (message: IWhatsAppMessage) => void | Promise<void>): void {
    this.eventEmitter.on(`message:${whatsappId}`, callback);
    
    // Garantir que WebSocket está conectado
    if (!this.wsConnections.has(whatsappId)) {
      this.connectWebSocket(whatsappId).catch(err => {
        logger.error({ err, whatsappId }, 'Failed to connect WebSocket for message listener');
      });
    }
  }

  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`connection:${whatsappId}`, callback);
    
    // Garantir que WebSocket está conectado
    if (!this.wsConnections.has(whatsappId)) {
      this.connectWebSocket(whatsappId).catch(err => {
        logger.error({ err, whatsappId }, 'Failed to connect WebSocket for connection listener');
      });
    }
  }

  removeAllListeners(whatsappId: number): void {
    this.eventEmitter.removeAllListeners(`message:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`connection:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`pushname:${whatsappId}`);
  }

  isSessionActive(whatsappId: number): boolean {
    return this.wsConnections.has(whatsappId);
  }

  async getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }> {
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/info`, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return {
        number: response.data.number,
        name: response.data.name,
        platform: 'whatsmeow'
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, 'Failed to get session info');
      return { platform: 'whatsmeow' };
    }
  }

  async getContactPicture(
    whatsappId: number,
    jid: string
  ): Promise<{ exists: boolean; url?: string }> {
    logger.info({ whatsappId, jid }, '📸 WhatsMeowProvider: Buscando foto de perfil');
    try {
      const response = await this.apiClient.get(
        `/api/v1/sessions/${whatsappId}/contact-picture`,
        {
          params: { jid },
          headers: {
            'X-API-Key': this.apiKey
          }
        }
      );
      
      if (response.data && response.data.exists && response.data.url) {
        logger.info({ whatsappId, jid, url: response.data.url }, '✅ Foto de perfil encontrada via WhatsMeow');
        return {
          exists: true,
          url: response.data.url
        };
      } else {
        logger.debug({ whatsappId, jid }, 'Foto de perfil não encontrada');
        return { exists: false };
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || error?.message || String(error);
      const isNotAuthorized = errorMessage?.includes("not-authorized") || errorMessage?.includes("401");
      const isGroup = jid?.includes("@g.us");
      
      // Para grupos, "not-authorized" pode ser normal (alguns grupos não permitem ver foto)
      if (isNotAuthorized && isGroup) {
        logger.debug({ 
          whatsappId, 
          jid,
          error: errorMessage
        }, '⚠️ Foto de perfil do grupo não autorizada (pode ser normal)');
        return { exists: false };
      }
      
      // Para contatos individuais ou outros erros, logar como warning
      if (isNotAuthorized) {
        logger.warn({ 
          whatsappId, 
          jid,
          error: errorMessage
        }, '⚠️ Erro de autorização ao buscar foto de perfil via WhatsMeow');
      } else {
        logger.error({ 
          error: errorMessage, 
          whatsappId, 
          jid 
        }, 'Erro ao buscar foto de perfil via WhatsMeow');
      }
      
      return { exists: false };
    }
  }

  // ========== Métodos Privados ==========

  private async connectWebSocket(whatsappId: number, isReconnect: boolean = false): Promise<void> {
    // Se já estiver conectado, não reconectar
    if (this.wsConnections.has(whatsappId)) {
      const ws = this.wsConnections.get(whatsappId);
      if (ws && ws.readyState === WebSocket.OPEN) {
        logger.debug({ whatsappId }, 'WebSocket já está conectado');
        return;
      }
      // Remover conexão antiga se não estiver aberta
      this.wsConnections.delete(whatsappId);
    }

    // Se for reconexão, verificar se a sessão ainda está ativa antes de reconectar
    if (isReconnect) {
      try {
        const status = await this.getStatus(whatsappId);
        if (status === 'DISCONNECTED' || status === 'PENDING') {
          logger.info({ whatsappId, status }, 'Sessão não está ativa, cancelando reconexão WebSocket');
          this.cancelReconnect(whatsappId);
          return;
        }
      } catch (error) {
        logger.warn({ error, whatsappId }, 'Erro ao verificar status da sessão, continuando reconexão');
      }
    }

    const wsUrl = `${this.wsBaseUrl}/api/v1/sessions/${whatsappId}/events?api_key=${this.apiKey}`;
    
    try {
      const ws = new WebSocket(wsUrl);
      
      ws.on('open', () => {
        logger.info({ whatsappId }, 'WhatsMeow WebSocket connected');
        this.wsConnections.set(whatsappId, ws);
        // Resetar tentativas de reconexão ao conectar com sucesso
        this.reconnectAttempts.delete(whatsappId);
        this.cancelReconnect(whatsappId);
        
        // Configurar heartbeat/ping
        this.setupHeartbeat(whatsappId, ws);
      });

      ws.on('message', (data: string) => {
        try {
          const event = JSON.parse(data.toString());
          logger.debug({ whatsappId, eventType: event.type, eventData: event.data }, '📨 WhatsMeowProvider: WebSocket event received');
          
          if (event.type === 'message') {
            const message = this.convertToIWhatsAppMessage(event.data);
            logger.debug({ whatsappId, messageId: message.key.id }, '📧 WhatsMeowProvider: Emitting message event');
            this.eventEmitter.emit(`message:${whatsappId}`, message);
          } else if (event.type === 'connection') {
            const update: IConnectionUpdate = {
              connection: event.data.connection || 'connecting',
              qr: event.data.qr,
              number: event.data.number, // Incluir número do telefone se disponível
              lastDisconnect: event.data.lastDisconnect
            };
            logger.info({ whatsappId, update, number: event.data.number }, '🔌 WhatsMeowProvider: Emitting connection event');
            this.eventEmitter.emit(`connection:${whatsappId}`, update);
            
            // Se conectou, cancelar reconexão
            if (update.connection === 'open') {
              this.cancelReconnect(whatsappId);
            }
          } else if (event.type === 'qrcode') {
            const update: IConnectionUpdate = {
              connection: 'connecting',
              qr: event.data.qr
            };
            logger.info({ whatsappId, qr: !!update.qr }, '📷 WhatsMeowProvider: Emitting qrcode event');
            this.eventEmitter.emit(`connection:${whatsappId}`, update);
          } else if (event.type === 'pushname') {
            // Evento PushName indica atualização de perfil (nome ou foto)
            logger.info({ 
              whatsappId, 
              jid: event.data.jid, 
              pushName: event.data.pushName 
            }, '📸 WhatsMeowProvider: PushName event received');
            
            // Emitir evento para que o backend possa buscar a foto se necessário
            this.eventEmitter.emit(`pushname:${whatsappId}`, {
              jid: event.data.jid,
              pushName: event.data.pushName,
              setAt: event.data.setAt
            });
          } else if (event.type === 'groups.update') {
            // Evento groups.update indica atualização de informações do grupo (incluindo foto)
            logger.info({ 
              whatsappId, 
              groups: event.data?.length || 0
            }, '👥 WhatsMeowProvider: groups.update event received');
            
            // Emitir evento para que o backend possa processar a atualização do grupo
            // event.data deve ser um array de GroupMetadata
            if (Array.isArray(event.data) && event.data.length > 0) {
              this.eventEmitter.emit(`groups.update:${whatsappId}`, event.data);
            }
          } else if (event.type === 'receipt') {
            // Evento Receipt indica confirmação de entrega/leitura
            logger.info({ 
              whatsappId, 
              messageId: event.data.messageId,
              ack: event.data.ack,
              receiptType: event.data.receiptType
            }, '✅ WhatsMeowProvider: Receipt event received');
            
            // Emitir evento de receipt para atualizar status da mensagem
            this.eventEmitter.emit(`receipt:${whatsappId}`, {
              messageId: event.data.messageId,
              remoteJid: event.data.remoteJid,
              ack: event.data.ack,
              receiptType: event.data.receiptType,
              timestamp: event.data.timestamp
            });
          }
        } catch (error) {
          logger.error({ error, whatsappId, data: data.toString() }, 'Failed to parse WebSocket message');
        }
      });

      ws.on('error', (error) => {
        logger.error({ error, whatsappId }, 'WhatsMeow WebSocket error');
      });

      ws.on('close', (code, reason) => {
        logger.info({ whatsappId, code, reason: reason.toString() }, 'WhatsMeow WebSocket disconnected');
        this.wsConnections.delete(whatsappId);
        this.cancelReconnect(whatsappId);
        
        // Não reconectar se foi fechado intencionalmente (código 1000)
        if (code === 1000) {
          logger.info({ whatsappId }, 'WebSocket fechado intencionalmente, não reconectando');
          return;
        }
        
        // Tentar reconectar com backoff exponencial
        this.scheduleReconnect(whatsappId);
      });

      // Aguardar conexão ser estabelecida
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          ws.close();
          reject(new Error('WebSocket connection timeout'));
        }, 10000);

        const onOpen = () => {
          clearTimeout(timeout);
          ws.removeListener('error', onError);
          resolve();
        };

        const onError = (err: Error) => {
          clearTimeout(timeout);
          ws.removeListener('open', onOpen);
          reject(err);
        };

        ws.once('open', onOpen);
        ws.once('error', onError);
      });
    } catch (error: any) {
      logger.error({ error: error.message, whatsappId }, 'Failed to connect WebSocket');
      
      // Se não for uma reconexão agendada, tentar reconectar
      if (!isReconnect) {
        this.scheduleReconnect(whatsappId);
      }
      
      throw error;
    }
  }

  private scheduleReconnect(whatsappId: number): void {
    // Cancelar reconexão anterior se existir
    this.cancelReconnect(whatsappId);

    const attempts = this.reconnectAttempts.get(whatsappId) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      logger.error({ whatsappId, attempts }, 'Máximo de tentativas de reconexão WebSocket atingido');
      this.reconnectAttempts.delete(whatsappId);
      return;
    }

    // Calcular delay com backoff exponencial
    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, attempts),
      this.maxReconnectDelay
    );

    logger.info({ 
      whatsappId, 
      attempts: attempts + 1, 
      maxAttempts: this.maxReconnectAttempts,
      delay 
    }, 'Agendando reconexão WebSocket com backoff exponencial');

    this.reconnectAttempts.set(whatsappId, attempts + 1);

    const timer = setTimeout(() => {
      this.reconnectTimers.delete(whatsappId);
      this.connectWebSocket(whatsappId, true).catch(err => {
        logger.error({ err, whatsappId }, 'Failed to reconnect WebSocket');
        // Tentar novamente se ainda não atingiu o máximo
        if ((this.reconnectAttempts.get(whatsappId) || 0) < this.maxReconnectAttempts) {
          this.scheduleReconnect(whatsappId);
        }
      });
    }, delay);

    this.reconnectTimers.set(whatsappId, timer);
  }

  private cancelReconnect(whatsappId: number): void {
    const timer = this.reconnectTimers.get(whatsappId);
    if (timer) {
      clearTimeout(timer);
      this.reconnectTimers.delete(whatsappId);
    }
    this.reconnectAttempts.delete(whatsappId);
  }

  private setupHeartbeat(whatsappId: number, ws: WebSocket): void {
    // Ping a cada 30 segundos para manter conexão viva
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.ping();
        } catch (error) {
          logger.debug({ error, whatsappId }, 'Erro ao enviar ping WebSocket');
          clearInterval(pingInterval);
        }
      } else {
        clearInterval(pingInterval);
      }
    }, 30000);

    // Limpar intervalo quando WebSocket fechar
    ws.on('close', () => {
      clearInterval(pingInterval);
    });
  }

  private disconnectWebSocket(whatsappId: number): void {
    // Cancelar reconexão agendada
    this.cancelReconnect(whatsappId);
    
    const ws = this.wsConnections.get(whatsappId);
    if (ws) {
      // Fechar com código 1000 (fechamento normal) para indicar que foi intencional
      ws.close(1000, 'Disconnected by client');
      this.wsConnections.delete(whatsappId);
    }
  }

  // ========== Gerenciamento de Grupos ==========

  async getGroupMetadata(whatsappId: number, groupId: string): Promise<IGroupMetadata> {
    logger.info({ whatsappId, groupId }, '📱 WhatsMeowProvider: Buscando metadados do grupo');
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-metadata`, {
        params: { jid: groupId },
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return this.convertGroupMetadata(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId }, '❌ Erro ao buscar metadados do grupo');
      throw new Error(`Failed to get group metadata: ${error.response?.data?.error || error.message}`);
    }
  }

  async createGroup(whatsappId: number, subject: string, participants: string[]): Promise<IGroupMetadata> {
    logger.info({ whatsappId, subject, participantsCount: participants.length }, '📱 WhatsMeowProvider: Criando grupo');
    try {
      const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/create-group`, {
        subject,
        participants,
        description: ""
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return this.convertGroupMetadata(response.data);
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, subject }, '❌ Erro ao criar grupo');
      throw new Error(`Failed to create group: ${error.response?.data?.error || error.message}`);
    }
  }

  async updateGroupParticipants(
    whatsappId: number,
    groupId: string,
    participants: string[],
    action: 'add' | 'remove' | 'promote' | 'demote'
  ): Promise<any> {
    logger.info({ whatsappId, groupId, action, participantsCount: participants.length }, '📱 WhatsMeowProvider: Atualizando participantes do grupo');
    try {
      const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/group-participants`, {
        groupId,
        action,
        participants
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId, action }, '❌ Erro ao atualizar participantes do grupo');
      throw new Error(`Failed to update group participants: ${error.response?.data?.error || error.message}`);
    }
  }

  async updateGroupSubject(whatsappId: number, groupId: string, subject: string): Promise<void> {
    logger.info({ whatsappId, groupId, subject }, '📱 WhatsMeowProvider: Atualizando nome do grupo');
    try {
      await this.apiClient.put(`/api/v1/sessions/${whatsappId}/group-subject`, {
        groupId,
        subject
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId, subject }, '❌ Erro ao atualizar nome do grupo');
      throw new Error(`Failed to update group subject: ${error.response?.data?.error || error.message}`);
    }
  }

  async updateGroupDescription(whatsappId: number, groupId: string, description: string): Promise<void> {
    logger.info({ whatsappId, groupId }, '📱 WhatsMeowProvider: Atualizando descrição do grupo');
    try {
      await this.apiClient.put(`/api/v1/sessions/${whatsappId}/group-description`, {
        groupId,
        description
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId }, '❌ Erro ao atualizar descrição do grupo');
      throw new Error(`Failed to update group description: ${error.response?.data?.error || error.message}`);
    }
  }

  async listGroups(whatsappId: number): Promise<IGroupMetadata[]> {
    logger.info({ whatsappId }, '📱 WhatsMeowProvider: Listando grupos');
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/list-groups`, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      const groups = response.data || [];
      return groups.map((group: any) => this.convertGroupMetadata(group));
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId }, '❌ Erro ao listar grupos');
      throw new Error(`Failed to list groups: ${error.response?.data?.error || error.message}`);
    }
  }

  async leaveGroup(whatsappId: number, groupId: string): Promise<void> {
    logger.info({ whatsappId, groupId }, '📱 WhatsMeowProvider: Saindo do grupo');
    try {
      await this.apiClient.post(`/api/v1/sessions/${whatsappId}/leave-group`, {
        groupId
      }, {
        headers: {
          'X-API-Key': this.apiKey
        }
      });
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId }, '❌ Erro ao sair do grupo');
      throw new Error(`Failed to leave group: ${error.response?.data?.error || error.message}`);
    }
  }

  async getGroupInviteCode(whatsappId: number, groupId: string): Promise<string> {
    logger.info({ whatsappId, groupId }, '📱 WhatsMeowProvider: Obtendo código de convite do grupo');
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-invite-code`, {
        params: { jid: groupId },
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      // Retornar apenas o código (sem a URL completa)
      return response.data.inviteCode || response.data.inviteUrl?.replace('https://chat.whatsapp.com/', '') || '';
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId }, '❌ Erro ao obter código de convite do grupo');
      throw new Error(`Failed to get group invite code: ${error.response?.data?.error || error.message}`);
    }
  }

  async revokeGroupInvite(whatsappId: number, groupId: string): Promise<string> {
    logger.info({ whatsappId, groupId }, '📱 WhatsMeowProvider: Revogando código de convite do grupo');
    try {
      const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/group-revoke-invite`, {
        groupId
      }, {
        params: { jid: groupId },
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      // Retornar apenas o código (sem a URL completa)
      return response.data.newInviteCode || response.data.newInviteUrl?.replace('https://chat.whatsapp.com/', '') || '';
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, whatsappId, groupId }, '❌ Erro ao revogar código de convite do grupo');
      throw new Error(`Failed to revoke group invite: ${error.response?.data?.error || error.message}`);
    }
  }

  async getGroupInviteInfo(whatsappId: number, inviteCode: string): Promise<IGroupMetadata> {
    logger.info({ whatsappId, inviteCode }, '📱 WhatsMeowProvider: Buscando grupo por código de convite');
    try {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-invite-info`, {
        params: { code: inviteCode },
        headers: {
          'X-API-Key': this.apiKey
        }
      });
      return this.convertGroupMetadata(response.data);
    } catch (error: any) {
      // Tratar erro 400 (bad-request) como código inválido
      if (error.response?.status === 400 || error.message?.includes('bad-request')) {
        const errorMsg = error.response?.data?.error || error.message;
        logger.warn({ whatsappId, inviteCode, error: errorMsg }, '⚠️ Código de convite inválido ou expirado');
        throw new Error(`Invalid or expired invite code: ${errorMsg}`);
      }
      logger.error({ error: error.response?.data || error.message, whatsappId, inviteCode }, '❌ Erro ao buscar grupo por código de convite');
      throw new Error(`Failed to get group invite info: ${error.response?.data?.error || error.message}`);
    }
  }

  // Helper method to convert Go service response to IGroupMetadata
  private convertGroupMetadata(data: any): IGroupMetadata {
    return {
      id: data.id || '',
      subject: data.subject || data.name || '',
      desc: data.desc || data.topic || '',
      participants: (data.participants || []).map((p: any) => ({
        id: p.id || p.jid || p,
        admin: p.admin || (p.isAdmin ? 'admin' : undefined) || (p.isSuperAdmin ? 'superadmin' : undefined)
      })),
      creation: data.creation || 0,
      owner: data.owner || '',
      size: data.size || (data.participants || []).length
    };
  }

  private convertToIWhatsAppMessage(data: any): IWhatsAppMessage {
    // Construir key preservando campos customizados do Go service (importante para resolução de LID)
    const key: any = {
      id: data.key?.id,
      remoteJid: data.key?.remoteJid || '',
      fromMe: data.key?.fromMe || false,
      participant: data.key?.participant
    };
    
    // Preservar campos customizados do Go service (WhatsMeow) para resolução de LID
    if (data.key?.senderPn) key.senderPn = data.key.senderPn;
    if (data.key?.sender_pn) key.sender_pn = data.key.sender_pn;
    if (data.key?.participantPn) key.participantPn = data.key.participantPn;
    if (data.key?.participant_pn) key.participant_pn = data.key.participant_pn;
    if (data.key?.peerRecipientPn) key.peerRecipientPn = data.key.peerRecipientPn;
    if (data.key?.peer_recipient_pn) key.peer_recipient_pn = data.key.peer_recipient_pn;
    
    // Preservar outros campos customizados do key
    if (data.key) {
      Object.keys(data.key).forEach(k => {
        if (!['id', 'remoteJid', 'fromMe', 'participant', 'senderPn', 'sender_pn', 'participantPn', 'participant_pn', 'peerRecipientPn', 'peer_recipient_pn'].includes(k)) {
          key[k] = data.key[k];
        }
      });
    }
    
    return {
      key,
      message: data.message || {},
      messageTimestamp: data.messageTimestamp,
      pushName: data.pushName
    };
  }
}

