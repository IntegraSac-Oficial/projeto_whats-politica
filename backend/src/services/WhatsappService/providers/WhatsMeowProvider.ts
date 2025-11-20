/**
 * Provider WhatsMeow - Implementação da interface IWhatsAppProvider usando WhatsMeow (Go)
 * Comunica com o serviço Go via HTTP REST e WebSocket
 */

import axios, { AxiosInstance } from 'axios';
import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions
} from '../interfaces/IWhatsAppProvider';
import logger from '../../../utils/logger';
import { EventEmitter } from 'events';
import WebSocket from 'ws';

export class WhatsMeowProvider implements IWhatsAppProvider {
  private apiClient: AxiosInstance;
  private eventEmitter: EventEmitter;
  private wsConnections: Map<number, WebSocket> = new Map();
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

  // ========== Métodos Privados ==========

  private async connectWebSocket(whatsappId: number): Promise<void> {
    // Se já estiver conectado, não reconectar
    if (this.wsConnections.has(whatsappId)) {
      const ws = this.wsConnections.get(whatsappId);
      if (ws && ws.readyState === WebSocket.OPEN) {
        return;
      }
    }

    const wsUrl = `${this.wsBaseUrl}/api/v1/sessions/${whatsappId}/events?api_key=${this.apiKey}`;
    
    try {
      const ws = new WebSocket(wsUrl);
      
      ws.on('open', () => {
        logger.info({ whatsappId }, 'WhatsMeow WebSocket connected');
        this.wsConnections.set(whatsappId, ws);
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
              lastDisconnect: event.data.lastDisconnect
            };
            logger.info({ whatsappId, update }, '🔌 WhatsMeowProvider: Emitting connection event');
            this.eventEmitter.emit(`connection:${whatsappId}`, update);
          } else if (event.type === 'qrcode') {
            const update: IConnectionUpdate = {
              connection: 'connecting',
              qr: event.data.qr
            };
            logger.info({ whatsappId, qr: !!update.qr }, '📷 WhatsMeowProvider: Emitting qrcode event');
            this.eventEmitter.emit(`connection:${whatsappId}`, update);
          }
        } catch (error) {
          logger.error({ error, whatsappId, data: data.toString() }, 'Failed to parse WebSocket message');
        }
      });

      ws.on('error', (error) => {
        logger.error({ error, whatsappId }, 'WhatsMeow WebSocket error');
      });

      ws.on('close', () => {
        logger.info({ whatsappId }, 'WhatsMeow WebSocket disconnected');
        this.wsConnections.delete(whatsappId);
        
        // Tentar reconectar após 5 segundos
        setTimeout(() => {
          if (!this.wsConnections.has(whatsappId)) {
            this.connectWebSocket(whatsappId).catch(err => {
              logger.error({ err, whatsappId }, 'Failed to reconnect WebSocket');
            });
          }
        }, 5000);
      });

      // Aguardar conexão ser estabelecida
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('WebSocket connection timeout'));
        }, 10000);

        ws.on('open', () => {
          clearTimeout(timeout);
          resolve();
        });

        ws.on('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });
    } catch (error: any) {
      logger.error({ error: error.message, whatsappId }, 'Failed to connect WebSocket');
      throw error;
    }
  }

  private disconnectWebSocket(whatsappId: number): void {
    const ws = this.wsConnections.get(whatsappId);
    if (ws) {
      ws.close();
      this.wsConnections.delete(whatsappId);
    }
  }

  private convertToIWhatsAppMessage(data: any): IWhatsAppMessage {
    return {
      key: {
        id: data.key?.id,
        remoteJid: data.key?.remoteJid || '',
        fromMe: data.key?.fromMe || false,
        participant: data.key?.participant
      },
      message: data.message || {},
      messageTimestamp: data.messageTimestamp,
      pushName: data.pushName
    };
  }
}

