/**
 * Helper para converter mensagens entre formatos Baileys e IWhatsAppMessage
 */

import { proto } from "baileys";
import { IWhatsAppMessage } from "../interfaces/IWhatsAppProvider";

/**
 * Converte IWhatsAppMessage para proto.IWebMessageInfo (formato Baileys)
 * Preserva campos customizados do key (senderPn, participantPn, etc.) para resolução de LID
 */
export function convertToWAMessage(msg: IWhatsAppMessage): proto.IWebMessageInfo {
  // Criar key preservando campos customizados (importante para resolução de LID)
  const key: any = {
    id: msg.key.id,
    remoteJid: msg.key.remoteJid,
    fromMe: msg.key.fromMe,
    participant: msg.key.participant
  };
  
  // Preservar campos customizados do Go service (WhatsMeow) para resolução de LID
  if (msg.key.senderPn) key.senderPn = msg.key.senderPn;
  if (msg.key.sender_pn) key.sender_pn = msg.key.sender_pn;
  if (msg.key.participantPn) key.participantPn = msg.key.participantPn;
  if (msg.key.participant_pn) key.participant_pn = msg.key.participant_pn;
  if (msg.key.peerRecipientPn) key.peerRecipientPn = msg.key.peerRecipientPn;
  if (msg.key.peer_recipient_pn) key.peer_recipient_pn = msg.key.peer_recipient_pn;
  
  // Preservar outros campos customizados
  Object.keys(msg.key).forEach(k => {
    if (!['id', 'remoteJid', 'fromMe', 'participant', 'senderPn', 'sender_pn', 'participantPn', 'participant_pn', 'peerRecipientPn', 'peer_recipient_pn'].includes(k)) {
      key[k] = (msg.key as any)[k];
    }
  });
  
  return {
    key,
    message: msg.message as any,
    messageTimestamp: msg.messageTimestamp ? Number(msg.messageTimestamp) : undefined,
    pushName: msg.pushName
  } as proto.IWebMessageInfo;
}

/**
 * Converte proto.IWebMessageInfo para IWhatsAppMessage
 */
export function convertFromWAMessage(waMsg: proto.IWebMessageInfo): IWhatsAppMessage {
  return {
    key: {
      id: waMsg.key.id,
      remoteJid: waMsg.key.remoteJid || "",
      fromMe: waMsg.key.fromMe || false,
      participant: waMsg.key.participant
    },
    message: waMsg.message || {},
    messageTimestamp: waMsg.messageTimestamp ? Number(waMsg.messageTimestamp) : undefined,
    pushName: waMsg.pushName
  };
}

