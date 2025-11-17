# 💻 EXEMPLOS DE CÓDIGO - INTEGRAÇÃO WHATSMEOW

## 📋 ÍNDICE
1. [Interface de Abstração Completa](#1-interface-de-abstração-completa)
2. [Provider Baileys Refatorado](#2-provider-baileys-refatorado)
3. [Provider WhatsMeow](#3-provider-whatsmeow)
4. [API Go - Handlers](#4-api-go---handlers)
5. [Adaptação dos Serviços Existentes](#5-adaptação-dos-serviços-existentes)
6. [Docker Compose](#6-docker-compose)

---

## 1. INTERFACE DE ABSTRAÇÃO COMPLETA

```typescript
// backend/src/services/WhatsAppService/interfaces/IWhatsAppProvider.ts

export interface IWhatsAppMessage {
  key: {
    id?: string;
    remoteJid: string;
    fromMe: boolean;
    participant?: string;
  };
  message: {
    conversation?: string;
    extendedTextMessage?: any;
    imageMessage?: any;
    videoMessage?: any;
    audioMessage?: any;
    documentMessage?: any;
    // ... outros tipos
  };
  messageTimestamp?: number;
  pushName?: string;
}

export interface IConnectionUpdate {
  connection: 'connecting' | 'open' | 'close';
  qr?: string;
  lastDisconnect?: {
    error?: any;
    date?: Date;
  };
}

export interface ISendMessageOptions {
  quoted?: IWhatsAppMessage;
  mentionedJid?: string[];
  linkPreview?: boolean;
}

export interface IWhatsAppProvider {
  // ========== Gerenciamento de Sessão ==========
  
  /**
   * Inicia uma sessão WhatsApp
   */
  startSession(whatsappId: number, companyId: number): Promise<void>;
  
  /**
   * Para uma sessão WhatsApp
   */
  stopSession(whatsappId: number, isLogout?: boolean): Promise<void>;
  
  /**
   * Obtém o QR Code para autenticação
   */
  getQRCode(whatsappId: number): Promise<string | null>;
  
  /**
   * Obtém o status da conexão
   */
  getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'>;
  
  /**
   * Pausa a sessão (não desconecta)
   */
  pauseSession(whatsappId: number): Promise<void>;
  
  /**
   * Retoma a sessão pausada
   */
  resumeSession(whatsappId: number): Promise<void>;
  
  /**
   * Reinicia a sessão
   */
  restartSession(whatsappId: number, companyId: number): Promise<void>;
  
  // ========== Envio de Mensagens ==========
  
  /**
   * Envia mensagem de texto
   */
  sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage>;
  
  /**
   * Envia mídia (imagem, vídeo, áudio, documento)
   */
  sendMediaMessage(
    whatsappId: number,
    to: string,
    media: {
      url: string;
      mimetype: string;
      filename?: string;
      caption?: string;
    },
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage>;
  
  /**
   * Envia mensagem genérica (wrapper)
   */
  sendMessage(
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
  ): Promise<IWhatsAppMessage>;
  
  // ========== Eventos ==========
  
  /**
   * Registra listener para mensagens recebidas
   */
  onMessage(
    whatsappId: number,
    callback: (message: IWhatsAppMessage) => void | Promise<void>
  ): void;
  
  /**
   * Registra listener para atualizações de conexão
   */
  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void;
  
  /**
   * Remove todos os listeners
   */
  removeAllListeners(whatsappId: number): void;
  
  // ========== Utilitários ==========
  
  /**
   * Verifica se a sessão está ativa
   */
  isSessionActive(whatsappId: number): boolean;
  
  /**
   * Obtém informações da sessão
   */
  getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }>;
}
```

---

## 2. PROVIDER BAILEYS REFATORADO

```typescript
// backend/src/services/WhatsAppService/providers/BaileysProvider.ts

import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions
} from '../interfaces/IWhatsAppProvider';
import {
  initWASocket,
  getWbot,
  removeWbot,
  restartWbot,
  pauseWbot,
  resumeWbot
} from '../../../libs/wbot';
import { StartWhatsAppSession } from '../../WbotServices/StartWhatsAppSession';
import { wbotMessageListener } from '../../WbotServices/wbotMessageListener';
import Whatsapp from '../../../models/Whatsapp';
import { WAMessage, WASocket } from 'baileys';
import logger from '../../../utils/logger';

export class BaileysProvider implements IWhatsAppProvider {
  private messageListeners: Map<number, Set<(msg: IWhatsAppMessage) => void>> = new Map();
  private connectionListeners: Map<number, Set<(update: IConnectionUpdate) => void>> = new Map();

  async startSession(whatsappId: number, companyId: number): Promise<void> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }
    
    await StartWhatsAppSession(whatsapp, companyId);
    
    // Registrar listeners após iniciar
    try {
      const wbot = getWbot(whatsappId);
      this.setupEventListeners(whatsappId, wbot);
    } catch (err) {
      // Sessão ainda não está pronta, listeners serão registrados quando conectar
    }
  }

  async stopSession(whatsappId: number, isLogout: boolean = true): Promise<void> {
    await removeWbot(whatsappId, isLogout);
    this.messageListeners.delete(whatsappId);
    this.connectionListeners.delete(whatsappId);
  }

  async getQRCode(whatsappId: number): Promise<string | null> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    return whatsapp?.qrcode || null;
  }

  async getStatus(whatsappId: number): Promise<string> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    return whatsapp?.status || 'DISCONNECTED';
  }

  async pauseSession(whatsappId: number): Promise<void> {
    await pauseWbot(whatsappId);
  }

  async resumeSession(whatsappId: number): Promise<void> {
    await resumeWbot(whatsappId);
  }

  async restartSession(whatsappId: number, companyId: number): Promise<void> {
    await restartWbot(companyId, whatsappId);
  }

  async sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    const wbot = getWbot(whatsappId);
    
    const messageOptions: any = {};
    if (options?.quoted) {
      messageOptions.quoted = this.convertToWAMessage(options.quoted);
    }
    if (options?.mentionedJid) {
      messageOptions.contextInfo = {
        mentionedJid: options.mentionedJid
      };
    }

    const sentMessage = await wbot.sendMessage(
      to,
      {
        text,
        ...(options?.linkPreview === false && { linkPreview: null })
      },
      messageOptions
    );

    return this.convertFromWAMessage(sentMessage);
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
    const wbot = getWbot(whatsappId);
    // Implementação de envio de mídia usando Baileys
    // ... código similar ao SendWhatsAppMedia.ts
    throw new Error('Not implemented yet');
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
    if (!this.messageListeners.has(whatsappId)) {
      this.messageListeners.set(whatsappId, new Set());
    }
    this.messageListeners.get(whatsappId)!.add(callback);
  }

  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    if (!this.connectionListeners.has(whatsappId)) {
      this.connectionListeners.set(whatsappId, new Set());
    }
    this.connectionListeners.get(whatsappId)!.add(callback);
  }

  removeAllListeners(whatsappId: number): void {
    this.messageListeners.delete(whatsappId);
    this.connectionListeners.delete(whatsappId);
  }

  isSessionActive(whatsappId: number): boolean {
    try {
      getWbot(whatsappId);
      return true;
    } catch {
      return false;
    }
  }

  async getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    return {
      number: whatsapp?.number,
      name: whatsapp?.name,
      platform: 'baileys'
    };
  }

  // ========== Métodos Privados ==========

  private setupEventListeners(whatsappId: number, wbot: WASocket): void {
    // Listener de mensagens
    wbot.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      
      const listeners = this.messageListeners.get(whatsappId);
      if (!listeners) return;

      for (const msg of messages) {
        const converted = this.convertFromWAMessage(msg);
        for (const callback of listeners) {
          try {
            await callback(converted);
          } catch (err) {
            logger.error({ err, whatsappId }, 'Error in message listener');
          }
        }
      }
    });

    // Listener de conexão
    wbot.ev.on('connection.update', async (update) => {
      const listeners = this.connectionListeners.get(whatsappId);
      if (!listeners) return;

      const converted: IConnectionUpdate = {
        connection: update.connection || 'connecting',
        qr: update.qr,
        lastDisconnect: update.lastDisconnect
      };

      for (const callback of listeners) {
        try {
          await callback(converted);
        } catch (err) {
          logger.error({ err, whatsappId }, 'Error in connection listener');
        }
      }
    });
  }

  private convertFromWAMessage(waMessage: WAMessage): IWhatsAppMessage {
    return {
      key: {
        id: waMessage.key.id,
        remoteJid: waMessage.key.remoteJid || '',
        fromMe: waMessage.key.fromMe || false,
        participant: waMessage.key.participant
      },
      message: waMessage.message || {},
      messageTimestamp: waMessage.messageTimestamp,
      pushName: waMessage.pushName
    };
  }

  private convertToWAMessage(msg: IWhatsAppMessage): WAMessage {
    return {
      key: {
        id: msg.key.id,
        remoteJid: msg.key.remoteJid,
        fromMe: msg.key.fromMe,
        participant: msg.key.participant
      },
      message: msg.message,
      messageTimestamp: msg.messageTimestamp,
      pushName: msg.pushName
    } as WAMessage;
  }
}
```

---

## 3. PROVIDER WHATSMEOW

```typescript
// backend/src/services/WhatsAppService/providers/WhatsMeowProvider.ts

import axios, { AxiosInstance } from 'axios';
import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions
} from '../interfaces/IWhatsAppProvider';
import logger from '../../../utils/logger';
import { EventEmitter } from 'events';

export class WhatsMeowProvider implements IWhatsAppProvider {
  private apiClient: AxiosInstance;
  private eventEmitter: EventEmitter;
  private wsConnections: Map<number, WebSocket> = new Map();

  constructor() {
    const baseURL = process.env.WHATSMEOW_API_URL || 'http://whatsmeow-service:8080';
    
    this.apiClient = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'X-API-Key': process.env.WHATSMEOW_API_KEY || ''
      }
    });

    this.eventEmitter = new EventEmitter();
  }

  async startSession(whatsappId: number, companyId: number): Promise<void> {
    try {
      await this.apiClient.post(`/sessions/${whatsappId}/start`, { companyId });
      // Conectar WebSocket para eventos
      await this.connectWebSocket(whatsappId);
    } catch (error: any) {
      logger.error({ error, whatsappId }, 'Failed to start WhatsMeow session');
      throw new Error(`Failed to start session: ${error.message}`);
    }
  }

  async stopSession(whatsappId: number, isLogout: boolean = true): Promise<void> {
    try {
      await this.apiClient.post(`/sessions/${whatsappId}/stop`, { logout: isLogout });
      this.disconnectWebSocket(whatsappId);
    } catch (error: any) {
      logger.error({ error, whatsappId }, 'Failed to stop WhatsMeow session');
      throw new Error(`Failed to stop session: ${error.message}`);
    }
  }

  async getQRCode(whatsappId: number): Promise<string | null> {
    try {
      const response = await this.apiClient.get(`/sessions/${whatsappId}/qr`);
      return response.data.qr || null;
    } catch (error: any) {
      logger.error({ error, whatsappId }, 'Failed to get QR code');
      return null;
    }
  }

  async getStatus(whatsappId: number): Promise<string> {
    try {
      const response = await this.apiClient.get(`/sessions/${whatsappId}/status`);
      return response.data.status || 'DISCONNECTED';
    } catch (error: any) {
      logger.error({ error, whatsappId }, 'Failed to get status');
      return 'DISCONNECTED';
    }
  }

  async pauseSession(whatsappId: number): Promise<void> {
    await this.apiClient.post(`/sessions/${whatsappId}/pause`);
  }

  async resumeSession(whatsappId: number): Promise<void> {
    await this.apiClient.post(`/sessions/${whatsappId}/resume`);
  }

  async restartSession(whatsappId: number, companyId: number): Promise<void> {
    await this.stopSession(whatsappId, false);
    await new Promise(resolve => setTimeout(resolve, 2000));
    await this.startSession(whatsappId, companyId);
  }

  async sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    try {
      const response = await this.apiClient.post(`/sessions/${whatsappId}/send`, {
        to,
        message: { text },
        options
      });
      return response.data;
    } catch (error: any) {
      logger.error({ error, whatsappId, to }, 'Failed to send message');
      throw new Error(`Failed to send message: ${error.message}`);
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
      const response = await this.apiClient.post(`/sessions/${whatsappId}/send`, {
        to,
        message: { media },
        options
      });
      return response.data;
    } catch (error: any) {
      logger.error({ error, whatsappId, to }, 'Failed to send media');
      throw new Error(`Failed to send media: ${error.message}`);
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
  }

  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`connection:${whatsappId}`, callback);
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
      const response = await this.apiClient.get(`/sessions/${whatsappId}/info`);
      return response.data;
    } catch (error: any) {
      logger.error({ error, whatsappId }, 'Failed to get session info');
      return { platform: 'whatsmeow' };
    }
  }

  // ========== Métodos Privados ==========

  private async connectWebSocket(whatsappId: number): Promise<void> {
    const wsUrl = process.env.WHATSMEOW_WS_URL || 
      `ws://whatsmeow-service:8080/sessions/${whatsappId}/events`;
    
    const ws = new WebSocket(wsUrl);
    
    ws.on('open', () => {
      logger.info({ whatsappId }, 'WhatsMeow WebSocket connected');
      this.wsConnections.set(whatsappId, ws);
    });

    ws.on('message', (data: string) => {
      try {
        const event = JSON.parse(data);
        
        if (event.type === 'message') {
          this.eventEmitter.emit(`message:${whatsappId}`, event.data);
        } else if (event.type === 'connection') {
          this.eventEmitter.emit(`connection:${whatsappId}`, event.data);
        }
      } catch (error) {
        logger.error({ error, whatsappId }, 'Failed to parse WebSocket message');
      }
    });

    ws.on('error', (error) => {
      logger.error({ error, whatsappId }, 'WhatsMeow WebSocket error');
    });

    ws.on('close', () => {
      logger.info({ whatsappId }, 'WhatsMeow WebSocket disconnected');
      this.wsConnections.delete(whatsappId);
    });
  }

  private disconnectWebSocket(whatsappId: number): void {
    const ws = this.wsConnections.get(whatsappId);
    if (ws) {
      ws.close();
      this.wsConnections.delete(whatsappId);
    }
  }
}
```

---

## 4. API GO - HANDLERS

```go
// whatsmeow-service/internal/api/handlers.go

package api

import (
    "encoding/json"
    "net/http"
    "strconv"
    
    "github.com/gin-gonic/gin"
    "github.com/tulir/whatsmeow"
    "github.com/tulir/whatsmeow/types"
    "go.mau.fi/util/dbutil"
)

type SessionHandler struct {
    clients map[int]*whatsmeow.Client
    db      *dbutil.Database
}

type StartSessionRequest struct {
    CompanyID int `json:"companyId"`
}

type SendMessageRequest struct {
    To      string                 `json:"to"`
    Message map[string]interface{} `json:"message"`
    Options map[string]interface{} `json:"options"`
}

func (h *SessionHandler) StartSession(c *gin.Context) {
    whatsappID, err := strconv.Atoi(c.Param("id"))
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
        return
    }

    var req StartSessionRequest
    if err := c.BindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Inicializar cliente WhatsMeow
    client, err := h.initClient(whatsappID)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    h.clients[whatsappID] = client

    // Conectar
    if client.Store.ID == nil {
        // Gerar QR Code
        qrChan, _ := client.GetQRChannel(c.Request.Context())
        err = client.Connect()
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
            return
        }

        evt := <-qrChan
        if evt.Event == "code" {
            c.JSON(http.StatusOK, gin.H{
                "status": "qrcode",
                "qr":    evt.Code,
            })
            return
        }
    } else {
        err = client.Connect()
        if err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
            return
        }
    }

    c.JSON(http.StatusOK, gin.H{"status": "connected"})
}

func (h *SessionHandler) GetQRCode(c *gin.Context) {
    whatsappID, _ := strconv.Atoi(c.Param("id"))
    client, exists := h.clients[whatsappID]
    if !exists {
        c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
        return
    }

    if client.Store.ID == nil {
        c.JSON(http.StatusOK, gin.H{"qr": ""})
        return
    }

    c.JSON(http.StatusOK, gin.H{"qr": ""})
}

func (h *SessionHandler) GetStatus(c *gin.Context) {
    whatsappID, _ := strconv.Atoi(c.Param("id"))
    client, exists := h.clients[whatsappID]
    if !exists {
        c.JSON(http.StatusOK, gin.H{"status": "DISCONNECTED"})
        return
    }

    if client.IsConnected() {
        c.JSON(http.StatusOK, gin.H{"status": "CONNECTED"})
    } else {
        c.JSON(http.StatusOK, gin.H{"status": "DISCONNECTED"})
    }
}

func (h *SessionHandler) SendMessage(c *gin.Context) {
    whatsappID, _ := strconv.Atoi(c.Param("id"))
    client, exists := h.clients[whatsappID]
    if !exists {
        c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
        return
    }

    var req SendMessageRequest
    if err := c.BindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    jid, err := types.ParseJID(req.To)
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
        return
    }

    // Construir mensagem baseado no tipo
    var msg *waProto.Message
    
    if text, ok := req.Message["text"].(string); ok {
        msg = &waProto.Message{
            Conversation: &text,
        }
    } else if media, ok := req.Message["media"].(map[string]interface{}); ok {
        // Implementar envio de mídia
        c.JSON(http.StatusNotImplemented, gin.H{"error": "Media not implemented yet"})
        return
    }

    resp, err := client.SendMessage(c.Request.Context(), jid, msg)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusOK, gin.H{
        "key": gin.H{
            "id":         resp.ID,
            "remoteJid":   resp.To.String(),
            "fromMe":     true,
        },
        "messageTimestamp": resp.Timestamp.Unix(),
    })
}

func (h *SessionHandler) StopSession(c *gin.Context) {
    whatsappID, _ := strconv.Atoi(c.Param("id"))
    client, exists := h.clients[whatsappID]
    if !exists {
        c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
        return
    }

    var req struct {
        Logout bool `json:"logout"`
    }
    c.BindJSON(&req)

    if req.Logout {
        client.Logout()
    }
    client.Disconnect()
    delete(h.clients, whatsappID)

    c.JSON(http.StatusOK, gin.H{"status": "stopped"})
}

func (h *SessionHandler) initClient(whatsappID int) (*whatsmeow.Client, error) {
    // Implementar inicialização do cliente WhatsMeow
    // com persistência no banco de dados
    return nil, nil
}
```

---

## 5. ADAPTAÇÃO DOS SERVIÇOS EXISTENTES

```typescript
// backend/src/services/WbotServices/SendWhatsAppMessage.ts
// (Adaptado para usar provider)

import { IWhatsAppMessage } from '../WhatsAppService/interfaces/IWhatsAppProvider';
import { WhatsAppServiceFactory } from '../WhatsAppService/WhatsAppServiceFactory';
import Whatsapp from '../../models/Whatsapp';
// ... outros imports

const SendWhatsAppMessage = async ({
  body,
  ticket,
  quotedMsg,
  // ... outros parâmetros
}: Request): Promise<IWhatsAppMessage> => {
  const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
  if (!whatsapp) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  const provider = WhatsAppServiceFactory.getProvider(whatsapp);
  
  const contactNumber = await Contact.findByPk(ticket.contactId);
  let number: string;
  
  if (contactNumber.remoteJid && contactNumber.remoteJid.includes("@")) {
    number = contactNumber.remoteJid;
  } else {
    number = `${contactNumber.number}@${
      ticket.isGroup ? "g.us" : "s.whatsapp.net"
    }`;
  }

  const sentMessage = await provider.sendTextMessage(
    whatsapp.id,
    number,
    body,
    {
      quoted: quotedMsg ? convertToProviderMessage(quotedMsg) : undefined,
      mentionedJid: isGroup ? await buildMentionedJid(...) : undefined,
      linkPreview: linkPreview !== false
    }
  );

  // ... resto do código
};
```

---

## 6. DOCKER COMPOSE

```yaml
# services-dev.yml (adição)

services:
  # ... serviços existentes ...

  whatsmeow-service:
    build:
      context: ./whatsmeow-service
      dockerfile: Dockerfile
    container_name: whatsmeow-service
    environment:
      - DATABASE_URL=postgres://onticket:123456@onticket-postgres:5432/onticket
      - API_KEY=${WHATSMEOW_API_KEY:-changeme}
      - LOG_LEVEL=info
    ports:
      - "8081:8080"
    depends_on:
      onticket-postgres:
        condition: service_healthy
    volumes:
      - whatsmeow_sessions:/app/sessions
    networks:
      - default
    logging: *default-logging

volumes:
  # ... volumes existentes ...
  whatsmeow_sessions:
```

---

**Fim do documento de exemplos**

