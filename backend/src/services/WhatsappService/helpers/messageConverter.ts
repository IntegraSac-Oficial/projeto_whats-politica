/**
 * Helper para converter mensagens entre formatos Baileys e IWhatsAppMessage
 */

import { proto } from "baileys";
import { IWhatsAppMessage } from "../interfaces/IWhatsAppProvider";

/**
 * Converte IWhatsAppMessage para proto.IWebMessageInfo (formato Baileys)
 */
export function convertToWAMessage(msg: IWhatsAppMessage): proto.IWebMessageInfo {
  return {
    key: {
      id: msg.key.id,
      remoteJid: msg.key.remoteJid,
      fromMe: msg.key.fromMe,
      participant: msg.key.participant
    },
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

