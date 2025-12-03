/**
 * Interface de abstração para providers de WhatsApp
 * Permite usar diferentes bibliotecas (Baileys, WhatsMeow, etc.) de forma transparente
 */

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
    stickerMessage?: any;
    locationMessage?: any;
    contactMessage?: any;
    // ... outros tipos de mensagem
    [key: string]: any;
  };
  messageTimestamp?: number;
  pushName?: string;
}

export interface IConnectionUpdate {
  connection: 'connecting' | 'open' | 'close';
  qr?: string;
  number?: string; // Número do telefone quando a conexão é estabelecida
  lastDisconnect?: {
    error?: any;
    date?: Date;
  };
}

export interface ISendMessageOptions {
  quoted?: IWhatsAppMessage;
  mentionedJid?: string[];
  linkPreview?: boolean;
  isForwarded?: boolean;
}

/**
 * Interface principal para providers de WhatsApp
 * Todos os providers (Baileys, WhatsMeow, etc.) devem implementar esta interface
 */
export interface IWhatsAppProvider {
  // ========== Gerenciamento de Sessão ==========
  
  /**
   * Inicia uma sessão WhatsApp
   * @param whatsappId ID da instância WhatsApp
   * @param companyId ID da empresa
   */
  startSession(whatsappId: number, companyId: number): Promise<void>;
  
  /**
   * Para uma sessão WhatsApp
   * @param whatsappId ID da instância WhatsApp
   * @param isLogout Se true, faz logout (remove sessão). Se false, apenas desconecta
   */
  stopSession(whatsappId: number, isLogout?: boolean): Promise<void>;
  
  /**
   * Obtém o QR Code para autenticação
   * @param whatsappId ID da instância WhatsApp
   * @returns QR Code em string ou null se não disponível
   */
  getQRCode(whatsappId: number): Promise<string | null>;
  
  /**
   * Obtém o status da conexão
   * @param whatsappId ID da instância WhatsApp
   * @returns Status da conexão
   */
  getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'>;
  
  /**
   * Pausa a sessão (não desconecta)
   * @param whatsappId ID da instância WhatsApp
   */
  pauseSession(whatsappId: number): Promise<void>;
  
  /**
   * Retoma a sessão pausada
   * @param whatsappId ID da instância WhatsApp
   */
  resumeSession(whatsappId: number): Promise<void>;
  
  /**
   * Reinicia a sessão
   * @param whatsappId ID da instância WhatsApp
   * @param companyId ID da empresa
   */
  restartSession(whatsappId: number, companyId: number): Promise<void>;
  
  // ========== Envio de Mensagens ==========
  
  /**
   * Envia mensagem de texto
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário (ex: 5511999999999@s.whatsapp.net)
   * @param text Texto da mensagem
   * @param options Opções adicionais (quoted, mentionedJid, linkPreview, etc.)
   * @returns Mensagem enviada
   */
  sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage>;
  
  /**
   * Envia mídia (imagem, vídeo, áudio, documento)
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param media Dados da mídia
   * @param options Opções adicionais
   * @returns Mensagem enviada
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
   * Envia mensagem genérica (wrapper que escolhe entre texto ou mídia)
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param message Dados da mensagem (text ou media)
   * @param options Opções adicionais
   * @returns Mensagem enviada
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
   * @param whatsappId ID da instância WhatsApp
   * @param callback Função callback que será chamada quando uma mensagem for recebida
   */
  onMessage(
    whatsappId: number,
    callback: (message: IWhatsAppMessage) => void | Promise<void>
  ): void;
  
  /**
   * Registra listener para atualizações de conexão
   * @param whatsappId ID da instância WhatsApp
   * @param callback Função callback que será chamada quando houver atualização de conexão
   */
  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void;
  
  /**
   * Remove todos os listeners de uma sessão
   * @param whatsappId ID da instância WhatsApp
   */
  removeAllListeners(whatsappId: number): void;
  
  // ========== Utilitários ==========
  
  /**
   * Verifica se a sessão está ativa
   * @param whatsappId ID da instância WhatsApp
   * @returns true se a sessão está ativa, false caso contrário
   */
  isSessionActive(whatsappId: number): boolean;
  
  /**
   * Obtém informações da sessão
   * @param whatsappId ID da instância WhatsApp
   * @returns Informações da sessão (número, nome, plataforma)
   */
  getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }>;
  
  /**
   * Obtém a foto de perfil de um contato
   * @param whatsappId ID da instância WhatsApp
   * @param jid JID do contato (ex: 5511999999999@s.whatsapp.net)
   * @returns Informações da foto de perfil (exists, url)
   */
  getContactPicture(whatsappId: number, jid: string): Promise<{
    exists: boolean;
    url?: string;
  }>;
  
  /**
   * Envia uma reação a uma mensagem
   * @param whatsappId ID da instância WhatsApp
   * @param messageKey Chave da mensagem (id, remoteJid, participant)
   * @param reaction Emoji da reação (ex: "👍") ou string vazia para remover
   * @returns Mensagem de reação enviada
   */
  sendReaction?(
    whatsappId: number,
    messageKey: {
      id?: string;
      remoteJid: string;
      participant?: string;
    },
    reaction: string
  ): Promise<IWhatsAppMessage>;
}

