/**
 * Helper para converter mensagens entre formato Meta API e IWhatsAppMessage
 */

import { IWhatsAppMessage } from "../interfaces/IWhatsAppProvider";

/**
 * Interface para mensagem recebida do webhook Meta
 */
export interface MetaWebhookMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type: string; sha256: string; caption?: string };
  video?: { id: string; mime_type: string; sha256: string; caption?: string };
  audio?: { id: string; mime_type: string; sha256: string };
  document?: { id: string; mime_type: string; sha256: string; filename?: string; caption?: string };
  sticker?: { id: string; mime_type: string; sha256: string };
  location?: { latitude: number; longitude: number; name?: string; address?: string };
  contacts?: any[];
  interactive?: { type: string; button_reply?: any; list_reply?: any };
  button?: { text: string; payload: string };
  context?: { from: string; id: string };
  reaction?: { message_id: string; emoji: string };
}

/**
 * Converte mensagem do formato Meta webhook para IWhatsAppMessage
 */
export function convertMetaToWAMessage(
  metaMessage: MetaWebhookMessage,
  metaContact?: { profile?: { name?: string }; wa_id?: string }
): IWhatsAppMessage {
  const message: IWhatsAppMessage = {
    key: {
      id: metaMessage.id,
      remoteJid: `${metaMessage.from}@s.whatsapp.net`,
      fromMe: false
    },
    message: {},
    messageTimestamp: parseInt(metaMessage.timestamp),
    pushName: metaContact?.profile?.name || metaMessage.from
  };

  // Mapear tipo de mensagem
  switch (metaMessage.type) {
    case "text":
      message.message.conversation = metaMessage.text?.body;
      break;

    case "image":
      message.message.imageMessage = {
        url: metaMessage.image?.id,
        mimetype: metaMessage.image?.mime_type,
        caption: metaMessage.image?.caption,
        fileSha256: metaMessage.image?.sha256
      };
      break;

    case "video":
      message.message.videoMessage = {
        url: metaMessage.video?.id,
        mimetype: metaMessage.video?.mime_type,
        caption: metaMessage.video?.caption,
        fileSha256: metaMessage.video?.sha256
      };
      break;

    case "audio":
      message.message.audioMessage = {
        url: metaMessage.audio?.id,
        mimetype: metaMessage.audio?.mime_type,
        fileSha256: metaMessage.audio?.sha256
      };
      break;

    case "document":
      message.message.documentMessage = {
        url: metaMessage.document?.id,
        mimetype: metaMessage.document?.mime_type,
        fileName: metaMessage.document?.filename,
        caption: metaMessage.document?.caption,
        fileSha256: metaMessage.document?.sha256
      };
      break;

    case "sticker":
      message.message.stickerMessage = {
        url: metaMessage.sticker?.id,
        mimetype: metaMessage.sticker?.mime_type,
        fileSha256: metaMessage.sticker?.sha256
      };
      break;

    case "location":
      message.message.locationMessage = {
        degreesLatitude: metaMessage.location?.latitude,
        degreesLongitude: metaMessage.location?.longitude,
        name: metaMessage.location?.name,
        address: metaMessage.location?.address
      };
      break;

    case "contacts":
      message.message.contactMessage = {
        displayName: metaMessage.contacts?.[0]?.name?.formatted_name || "Contato",
        vcard: metaMessage.contacts?.[0]?.vcard || ""
      };
      break;

    case "interactive":
      if (metaMessage.interactive?.button_reply) {
        message.message.conversation = metaMessage.interactive.button_reply.title;
      } else if (metaMessage.interactive?.list_reply) {
        message.message.conversation = metaMessage.interactive.list_reply.title;
      }
      break;

    case "button":
      message.message.conversation = metaMessage.button?.text || metaMessage.button?.payload;
      break;

    case "reaction":
      message.message.reactionMessage = {
        key: {
          id: metaMessage.reaction?.message_id,
          remoteJid: `${metaMessage.from}@s.whatsapp.net`,
          fromMe: false
        },
        text: metaMessage.reaction?.emoji
      };
      break;

    default:
      message.message.conversation = `[${metaMessage.type}]`;
  }

  return message;
}

/**
 * Converte IWhatsAppMessage para formato Meta API (para envio)
 */
export function convertWAMessageToMeta(
  waMessage: IWhatsAppMessage
): any {
  // Esta função é principalmente para referência
  // O envio é feito diretamente no MetaAPIProvider com payload específico
  // Mas pode ser útil para templates ou casos especiais
  
  const formattedNumber = waMessage.key.remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');
  
  const basePayload: any = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: formattedNumber
  };

  // Determinar tipo e conteúdo
  if (waMessage.message.conversation) {
    basePayload.type = 'text';
    basePayload.text = {
      body: waMessage.message.conversation
    };
  } else if (waMessage.message.imageMessage) {
    basePayload.type = 'image';
    basePayload.image = {
      link: waMessage.message.imageMessage.url,
      caption: waMessage.message.imageMessage.caption
    };
  } else if (waMessage.message.videoMessage) {
    basePayload.type = 'video';
    basePayload.video = {
      link: waMessage.message.videoMessage.url,
      caption: waMessage.message.videoMessage.caption
    };
  } else if (waMessage.message.audioMessage) {
    basePayload.type = 'audio';
    basePayload.audio = {
      link: waMessage.message.audioMessage.url
    };
  } else if (waMessage.message.documentMessage) {
    basePayload.type = 'document';
    basePayload.document = {
      link: waMessage.message.documentMessage.url,
      filename: waMessage.message.documentMessage.fileName,
      caption: waMessage.message.documentMessage.caption
    };
  }

  return basePayload;
}
