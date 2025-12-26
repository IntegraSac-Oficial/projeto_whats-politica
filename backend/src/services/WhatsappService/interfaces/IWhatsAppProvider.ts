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
    // Campos customizados adicionados pelo Go service (WhatsMeow) para resolução de LID
    senderPn?: string;
    sender_pn?: string;
    participantPn?: string;
    participant_pn?: string;
    peerRecipientPn?: string;
    peer_recipient_pn?: string;
    [key: string]: any; // Permitir outros campos customizados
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
 * Interface para metadados de grupo
 */
export interface IGroupMetadata {
  id: string; // JID completo (ex: 120363404845642390@g.us)
  subject: string; // Nome do grupo
  desc?: string; // Descrição do grupo
  participants: Array<{
    id: string; // JID do participante
    admin?: 'admin' | 'superadmin'; // Tipo de admin (se aplicável)
  }>;
  creation?: number; // Timestamp de criação
  owner?: string; // JID do dono do grupo
  size?: number; // Número de participantes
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
   * Envia sticker (quando suportado pelo provider).
   * - Para WhatsMeow, usa endpoint dedicado (/send-sticker).
   */
  sendStickerMessage?(
    whatsappId: number,
    to: string,
    sticker: {
      url?: string;
      base64?: string;
    }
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

  // ========== Mensagens Interativas e Especiais ==========

  /**
   * Envia uma enquete (poll)
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param poll Dados da enquete
   * @returns Mensagem enviada
   */
  sendPollMessage?(
    whatsappId: number,
    to: string,
    poll: {
      name: string;
      values: string[];
      selectableCount?: number;
    }
  ): Promise<IWhatsAppMessage>;

  /**
   * Envia mensagem com botões interativos
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param buttons Dados dos botões
   * @returns Mensagem enviada
   */
  sendInteractiveButtons?(
    whatsappId: number,
    to: string,
    buttons: {
      text: string;
      footer?: string;
      buttons: Array<{id: string; displayText: string}>;
    }
  ): Promise<IWhatsAppMessage>;

  /**
   * Envia mensagem com lista interativa
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param list Dados da lista
   * @returns Mensagem enviada
   */
  sendInteractiveList?(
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
  ): Promise<IWhatsAppMessage>;

  /**
   * Envia mensagem de status/stories
   * @param whatsappId ID da instância WhatsApp
   * @param status Dados do status
   * @returns Mensagem enviada
   */
  sendStatusMessage?(
    whatsappId: number,
    status: {
      text?: string;
      image?: { url: string };
      caption?: string;
      textArgb?: number;
      backgroundArgb?: number;
      font?: number;
    }
  ): Promise<IWhatsAppMessage>;

  /**
   * Envia mensagem de localização
   * @param whatsappId ID da instância WhatsApp
   * @param to JID do destinatário
   * @param location Dados da localização
   * @returns Mensagem enviada
   */
  sendLocationMessage?(
    whatsappId: number,
    to: string,
    location: {
      latitude: number;
      longitude: number;
      name?: string;
      address?: string;
    }
  ): Promise<IWhatsAppMessage>;

  /**
   * Verifica se um número está no WhatsApp
   * @param whatsappId ID da instância WhatsApp
   * @param number Número a verificar (sem @s.whatsapp.net)
   * @returns Informações sobre o número
   */
  checkNumber?(
    whatsappId: number,
    number: string
  ): Promise<{exists: boolean; jid: string}>;

  // ========== Gerenciamento de Grupos ==========

  /**
   * Obtém metadados de um grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo (ex: 120363404845642390@g.us)
   * @returns Metadados do grupo
   */
  getGroupMetadata?(
    whatsappId: number,
    groupId: string
  ): Promise<IGroupMetadata>;

  /**
   * Cria um novo grupo
   * @param whatsappId ID da instância WhatsApp
   * @param subject Nome do grupo
   * @param participants Array de JIDs dos participantes (ex: ["5585999999999@s.whatsapp.net"])
   * @returns Metadados do grupo criado
   */
  createGroup?(
    whatsappId: number,
    subject: string,
    participants: string[]
  ): Promise<IGroupMetadata>;

  /**
   * Atualiza participantes do grupo (adicionar, remover, promover, rebaixar)
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param participants Array de JIDs dos participantes
   * @param action Ação a executar: 'add', 'remove', 'promote', 'demote'
   * @returns Resultado da operação
   */
  updateGroupParticipants?(
    whatsappId: number,
    groupId: string,
    participants: string[],
    action: 'add' | 'remove' | 'promote' | 'demote'
  ): Promise<any>;

  /**
   * Atualiza o nome do grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param subject Novo nome do grupo
   */
  updateGroupSubject?(
    whatsappId: number,
    groupId: string,
    subject: string
  ): Promise<void>;

  /**
   * Atualiza a descrição do grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param description Nova descrição (pode ser vazia para remover)
   */
  updateGroupDescription?(
    whatsappId: number,
    groupId: string,
    description: string
  ): Promise<void>;

  /**
   * Lista todos os grupos dos quais o usuário participa
   * @param whatsappId ID da instância WhatsApp
   * @returns Array de metadados dos grupos
   */
  listGroups?(
    whatsappId: number
  ): Promise<IGroupMetadata[]>;

  /**
   * Sai de um grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   */
  leaveGroup?(
    whatsappId: number,
    groupId: string
  ): Promise<void>;

  /**
   * Obtém o código de convite do grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @returns Código de convite
   */
  getGroupInviteCode?(
    whatsappId: number,
    groupId: string
  ): Promise<string>;

  /**
   * Revoga o código de convite atual e gera um novo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @returns Novo código de convite
   */
  revokeGroupInvite?(
    whatsappId: number,
    groupId: string
  ): Promise<string>;

  /**
   * Obtém informações de um grupo através do código de convite
   * @param whatsappId ID da instância WhatsApp
   * @param inviteCode Código de convite do grupo
   * @returns Metadados do grupo
   */
  getGroupInviteInfo?(
    whatsappId: number,
    inviteCode: string
  ): Promise<IGroupMetadata>;

  /**
   * Atualiza foto de perfil do grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param imageBuffer Buffer da imagem
   */
  updateGroupPicture?(
    whatsappId: number,
    groupId: string,
    imageBuffer: Buffer
  ): Promise<void>;

  /**
   * Atualiza configurações do grupo (anúncios, bloqueio)
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param setting Configuração: 'announcement', 'not_announcement', 'locked', 'unlocked'
   */
  updateGroupSettings?(
    whatsappId: number,
    groupId: string,
    setting: string
  ): Promise<void>;

  /**
   * Ativa/desativa mensagens temporárias no grupo
   * @param whatsappId ID da instância WhatsApp
   * @param groupId JID do grupo
   * @param duration Duração em segundos (0 = desabilitar, 86400 = 1 dia, 604800 = 7 dias, 7776000 = 90 dias)
   */
  toggleGroupEphemeral?(
    whatsappId: number,
    groupId: string,
    duration: number
  ): Promise<void>;

  /**
   * Emite evento de status de mensagem (para webhooks e outros sistemas externos)
   * Usado principalmente pela Meta API para notificar status de mensagens enviadas
   * @param whatsappId ID da instância WhatsApp
   * @param status Status da mensagem (messageId, status, ack, timestamp)
   */
  emitMessageStatus?(
    whatsappId: number,
    status: {
      messageId: string;
      status: string;
      ack: number;
      timestamp: string;
    }
  ): void;
}

