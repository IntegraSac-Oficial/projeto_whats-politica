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
              lastDisconnect: event.data.lastDisconnect
            };
            logger.info({ whatsappId, update }, '🔌 WhatsMeowProvider: Emitting connection event');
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

