/**
 * Provider Baileys - Implementação da interface IWhatsAppProvider usando Baileys
 * Este é um wrapper que encapsula o código Baileys existente
 */

import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions,
  IGroupMetadata
} from '../interfaces/IWhatsAppProvider';
import {
  getWbot,
  removeWbot,
  restartWbot,
  pauseWbot,
  resumeWbot
} from '../../../libs/wbot';
import { StartWhatsAppSession } from '../../WbotServices/StartWhatsAppSession';
import SendWhatsAppMessage from '../../WbotServices/SendWhatsAppMessage';
import SendWhatsAppMedia from '../../WbotServices/SendWhatsAppMedia';
import Whatsapp from '../../../models/Whatsapp';
import { WAMessage, WASocket } from 'baileys';
import logger from '../../../utils/logger';

// Session type from wbot.ts
type Session = WASocket & {
  id?: number;
  store?: any;
  authState?: any;
  accountLid?: string;
  accountJid?: string;
};

export class BaileysProvider implements IWhatsAppProvider {
  private messageListeners: Map<number, Set<(msg: IWhatsAppMessage) => void>> = new Map();
  private connectionListeners: Map<number, Set<(update: IConnectionUpdate) => void>> = new Map();

  async startSession(whatsappId: number, companyId: number): Promise<void> {
    // Para Baileys, a sessão é iniciada diretamente via initWASocket no StartWhatsAppSession
    // Este método não deve ser chamado para Baileys - apenas para compatibilidade com a interface
    // Se for chamado, verificar se já existe sessão ativa
    try {
      const wbot = getWbot(whatsappId);
      // Sessão já existe, apenas configurar listeners se necessário
      this.setupEventListeners(whatsappId, wbot);
      logger.debug({ whatsappId }, 'Baileys session already exists, listeners configured');
    } catch (err) {
      // Sessão não existe - isso é normal, pois Baileys é iniciado via initWASocket
      logger.debug({ whatsappId }, 'Baileys session will be started via initWASocket, not through provider');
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

  async getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      return 'DISCONNECTED';
    }
    
    const status = whatsapp.status?.toUpperCase();
    if (status === 'CONNECTED' || status === 'DISCONNECTED' || status === 'OPENING' || status === 'QRCODE' || status === 'PENDING') {
      return status as any;
    }
    
    // Verificar se há sessão ativa
    try {
      getWbot(whatsappId);
      return 'CONNECTED';
    } catch {
      return 'DISCONNECTED';
    }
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
    
    // Criar um ticket mock para usar SendWhatsAppMessage
    // Nota: Isso é temporário até adaptarmos SendWhatsAppMessage para usar o provider
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    // Por enquanto, vamos usar diretamente o wbot.sendMessage
    // TODO: Adaptar SendWhatsAppMessage para usar provider
    const messageOptions: any = {};
    if (options?.quoted) {
      messageOptions.quoted = this.convertToWAMessage(options.quoted);
    }
    if (options?.mentionedJid) {
      messageOptions.contextInfo = {
        mentionedJid: options.mentionedJid,
        forwardingScore: options.isForwarded ? 2 : 0,
        isForwarded: options.isForwarded || false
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
    // TODO: Implementar envio de mídia usando SendWhatsAppMedia
    // Por enquanto, lançar erro indicando que precisa ser implementado
    throw new Error('sendMediaMessage not fully implemented yet - needs SendWhatsAppMedia adaptation');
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
    
    // Se a sessão já estiver ativa, configurar listener imediatamente
    try {
      const wbot = getWbot(whatsappId);
      this.setupMessageListener(whatsappId, wbot);
    } catch {
      // Sessão não está pronta ainda, será configurado quando conectar
    }
  }

  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    if (!this.connectionListeners.has(whatsappId)) {
      this.connectionListeners.set(whatsappId, new Set());
    }
    this.connectionListeners.get(whatsappId)!.add(callback);
    
    // Se a sessão já estiver ativa, configurar listener imediatamente
    try {
      const wbot = getWbot(whatsappId);
      this.setupConnectionListener(whatsappId, wbot);
    } catch {
      // Sessão não está pronta ainda, será configurado quando conectar
    }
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

  private setupEventListeners(whatsappId: number, wbot: Session): void {
    this.setupMessageListener(whatsappId, wbot);
    this.setupConnectionListener(whatsappId, wbot);
  }

  private setupMessageListener(whatsappId: number, wbot: Session): void {
    // Remover listener anterior se existir
    wbot.ev.off('messages.upsert', this.createMessageHandler(whatsappId));
    
    // Adicionar novo listener
    wbot.ev.on('messages.upsert', this.createMessageHandler(whatsappId));
  }

  private createMessageHandler(whatsappId: number) {
    return async ({ messages, type }: { messages: WAMessage[]; type: string }) => {
      if (type !== 'notify') return;
      
      const listeners = this.messageListeners.get(whatsappId);
      if (!listeners || listeners.size === 0) return;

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
    };
  }

  private setupConnectionListener(whatsappId: number, wbot: Session): void {
    // Remover listener anterior se existir
    wbot.ev.off('connection.update', this.createConnectionHandler(whatsappId));
    
    // Adicionar novo listener
    wbot.ev.on('connection.update', this.createConnectionHandler(whatsappId));
  }

  private createConnectionHandler(whatsappId: number) {
    return async (update: any) => {
      const listeners = this.connectionListeners.get(whatsappId);
      if (!listeners || listeners.size === 0) return;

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
    };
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
      messageTimestamp: waMessage.messageTimestamp ? Number(waMessage.messageTimestamp) : undefined,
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

  async getContactPicture(
    whatsappId: number,
    jid: string
  ): Promise<{ exists: boolean; url?: string }> {
    // Baileys usa profilePictureUrl diretamente do wbot
    try {
      const wbot = getWbot(whatsappId);
      if (wbot && wbot.profilePictureUrl) {
        const url = await wbot.profilePictureUrl(jid, "image");
        return {
          exists: !!url,
          url: url || undefined
        };
      }
      return { exists: false };
    } catch (error: any) {
      logger.error({ error, whatsappId, jid }, 'Erro ao buscar foto de perfil via Baileys');
      return { exists: false };
    }
  }

  // ========== Gerenciamento de Grupos ==========

  async getGroupMetadata(whatsappId: number, groupId: string): Promise<IGroupMetadata> {
    const wbot = getWbot(whatsappId);
    const metadata = await wbot.groupMetadata(groupId);
    return {
      id: metadata.id,
      subject: metadata.subject || "",
      desc: metadata.desc,
      participants: (metadata.participants || []).map(p => ({
        id: p.id,
        admin: p.admin as 'admin' | 'superadmin' | undefined
      })),
      creation: metadata.creation,
      owner: metadata.owner,
      size: metadata.size
    };
  }

  async createGroup(whatsappId: number, subject: string, participants: string[]): Promise<IGroupMetadata> {
    const wbot = getWbot(whatsappId);
    const metadata = await wbot.groupCreate(subject, participants);
    return {
      id: metadata.id,
      subject: metadata.subject || "",
      desc: metadata.desc,
      participants: (metadata.participants || []).map(p => ({
        id: p.id,
        admin: p.admin as 'admin' | 'superadmin' | undefined
      })),
      creation: metadata.creation,
      owner: metadata.owner,
      size: metadata.size
    };
  }

  async updateGroupParticipants(
    whatsappId: number,
    groupId: string,
    participants: string[],
    action: 'add' | 'remove' | 'promote' | 'demote'
  ): Promise<any> {
    const wbot = getWbot(whatsappId);
    return await wbot.groupParticipantsUpdate(groupId, participants, action as any);
  }

  async updateGroupSubject(whatsappId: number, groupId: string, subject: string): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.groupUpdateSubject(groupId, subject);
  }

  async updateGroupDescription(whatsappId: number, groupId: string, description: string): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.groupUpdateDescription(groupId, description);
  }

  async listGroups(whatsappId: number): Promise<IGroupMetadata[]> {
    const wbot = getWbot(whatsappId);
    const groups = await wbot.groupFetchAllParticipating();
    const groupsList = Object.values(groups);
    return groupsList.map(metadata => ({
      id: metadata.id,
      subject: metadata.subject || "",
      desc: metadata.desc,
      participants: (metadata.participants || []).map(p => ({
        id: p.id,
        admin: p.admin as 'admin' | 'superadmin' | undefined
      })),
      creation: metadata.creation,
      owner: metadata.owner,
      size: metadata.size
    }));
  }

  async leaveGroup(whatsappId: number, groupId: string): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.groupLeave(groupId);
  }

  async getGroupInviteCode(whatsappId: number, groupId: string): Promise<string> {
    const wbot = getWbot(whatsappId);
    return await wbot.groupInviteCode(groupId);
  }

  async revokeGroupInvite(whatsappId: number, groupId: string): Promise<string> {
    const wbot = getWbot(whatsappId);
    return await wbot.groupRevokeInvite(groupId);
  }

  async getGroupInviteInfo(whatsappId: number, inviteCode: string): Promise<IGroupMetadata> {
    const wbot = getWbot(whatsappId);
    const metadata = await wbot.groupGetInviteInfo(inviteCode);
    return {
      id: metadata.id,
      subject: metadata.subject || "",
      desc: metadata.desc,
      participants: (metadata.participants || []).map(p => ({
        id: p.id,
        admin: p.admin as 'admin' | 'superadmin' | undefined
      })),
      creation: metadata.creation,
      owner: metadata.owner,
      size: metadata.size
    };
  }

  async updateGroupPicture(whatsappId: number, groupId: string, imageBuffer: Buffer): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.updateProfilePicture(groupId, imageBuffer);
  }

  async updateGroupSettings(whatsappId: number, groupId: string, setting: string): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.groupSettingUpdate(groupId, setting as any);
  }

  async toggleGroupEphemeral(whatsappId: number, groupId: string, duration: number): Promise<void> {
    const wbot = getWbot(whatsappId);
    await wbot.groupToggleEphemeral(groupId, duration);
  }
}

