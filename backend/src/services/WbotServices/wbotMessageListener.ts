import path, { join } from "path";
import { promisify } from "util";
import { readFile, writeFile } from "fs";
import fs from "fs";
import * as Sentry from "@sentry/node";
import { isNil, isNull } from "lodash";
import {
  downloadMediaMessage,
  extractMessageContent,
  getContentType,
  GroupMetadata,
  jidNormalizedUser,
  delay,
  MessageUpsertType,
  proto,
  WAMessage,
  WAMessageStubType,
  WAMessageUpdate,
  WASocket,
  WAMessageKey,
  MessageUserReceiptUpdate
} from "baileys";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import { Mutex } from "async-mutex";
import { getIO } from "../../libs/socket";
import { getWbot } from "../../libs/wbot";
import CreateMessageService from "../MessageServices/CreateMessageService";
import logger from "../../utils/logger";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import ShowWhatsAppService from "../WhatsappService/ShowWhatsAppService";
import { debounce } from "../../helpers/Debounce";
import UpdateTicketService from "../TicketServices/UpdateTicketService";
import formatBody from "../../helpers/Mustache";
import TicketTraking from "../../models/TicketTraking";
import UserRating from "../../models/UserRating";
import SendWhatsAppMessage from "./SendWhatsAppMessage";
import sendFaceMessage from "../FacebookServices/sendFacebookMessage";
import moment from "moment";
import Queue from "../../models/Queue";
import FindOrCreateATicketTrakingService from "../TicketServices/FindOrCreateATicketTrakingService";
import VerifyCurrentSchedule from "../CompanyService/VerifyCurrentSchedule";
import CampaignShipping from "../../models/CampaignShipping";
import { Op } from "sequelize";
import { publishDelayedCampaign } from "../../rabbitmq/producers/delayedProducer";
import Campaign from "../../models/Campaign";
import { CampaignBlacklistService } from "../CampaignService/BlacklistService";
import { publishMessage } from "../../rabbitmq";
import User from "../../models/User";
import { sayChatbot } from "./ChatBotListener";
import { formatMediaLastMessage } from "../../helpers/mediaTypeHelper";
import MarkDeleteWhatsAppMessage from "./MarkDeleteWhatsAppMessage";
import ListUserQueueServices from "../UserQueueServices/ListUserQueueServices";
import cacheLayer from "../../libs/cache";
import { addLogs } from "../../helpers/addLogs";
import SendWhatsAppMedia, { getMessageOptions } from "./SendWhatsAppMedia";
import { handleFlowExecution } from "../../helpers/FlowBuilderHelper";
import DispatchBaileysWebhookService from "../WebhookService/DispatchBaileysWebhookService";

import ShowQueueIntegrationService from "../QueueIntegrationServices/ShowQueueIntegrationService";
import { createDialogflowSessionWithModel } from "../QueueIntegrationServices/CreateSessionDialogflow";
import { queryDialogFlow } from "../QueueIntegrationServices/QueryDialogflow";
import CompaniesSettings from "../../models/CompaniesSettings";
import CreateLogTicketService from "../TicketServices/CreateLogTicketService";
import Whatsapp from "../../models/Whatsapp";
import QueueIntegrations from "../../models/QueueIntegrations";
import ShowFileService from "../FileServices/ShowService";
import FindCompanySettingsService from "../CompaniesSettings/FindCompanySettingsService";
import { transcribe } from "../../controllers/TranscribeController";

import OpenAI from "openai";
import ffmpeg from "fluent-ffmpeg";
import {
  SpeechConfig,
  SpeechSynthesizer,
  AudioConfig
} from "microsoft-cognitiveservices-speech-sdk";
import typebotListener from "../TypebotServices/typebotListener";
import Tag from "../../models/Tag";
import TicketTag from "../../models/TicketTag";
import { msgDB } from "../../libs/wbot";
import CheckDiskQuotaService from "../CompanyService/CheckDiskQuotaService";
import {
  applyGroupParticipantFallbackToMessage,
  getGroupParticipantFallbackFromContact,
  sanitizeNumber,
  serializeMessageWithFallback,
  setGroupParticipantFallbackOnContact
} from "../../helpers/groupParticipantFallback";

const os = require("os");

const loggedLottieStickerMessages = new Set<string>();
const loggedAssociatedChildMessages = new Set<string>();

type AlbumChildItem = {
  id: number;
  mediaUrl: string | null;
  mediaType: string;
  fromMe: boolean;
  createdAt: string | Date;
  contact?: any;
};

type AlbumState = {
  expected: number;
  collected: AlbumChildItem[];
  headerWid?: string;
  remoteJid: string;
  fromMe: boolean;
  companyId: number;
  createdAt?: number;
  ticketId?: number;
  contactId?: number;
  forwarded?: boolean;
  timer?: NodeJS.Timeout;
};

const ongoingAlbums: Map<string, AlbumState> = new Map();

import {
  getGroupMetadataCached,
  invalidateGroupMetadata
} from "./getGroupMetadataCached";

const request = require("request");
(() => {
  try {
    let resolvedPath: string | undefined;
    try {
      const staticPath = require("ffmpeg-static");
      if (staticPath && typeof staticPath === "string") {
        resolvedPath = staticPath;
      }
    } catch {}

    if (!resolvedPath) {
      try {
        const installer = require("@ffmpeg-installer/ffmpeg");
        if (installer?.path && typeof installer.path === "string") {
          resolvedPath = installer.path;
        }
      } catch {}
    }

    if (resolvedPath) {
      ffmpeg.setFfmpegPath(resolvedPath);
    } else {
      logger.warn(
        "ffmpeg não encontrado via ffmpeg-static/@ffmpeg-installer. O sistema tentará usar o PATH do SO."
      );
    }
  } catch (e) {
    logger.warn(
      { e },
      "Falha ao configurar ffmpeg por libs; tentando PATH do SO"
    );
  }
})();

let i = 0;

setInterval(() => {
  i = 0;
}, 5000);

type Session = WASocket & {
  id?: number;
  authState?: any;
  accountLid?: string;
  accountJid?: string;
};

interface VerifyContactOptions {
  persist?: boolean;
  fallbackContact?: Contact;
}

const finalizeAlbum = async (
  albumKey: string,
  participant?: string,
  fallbackTimestamp?: number
) => {
  try {
    const album = ongoingAlbums.get(albumKey);
    if (!album || album.collected.length < 2) return;
    ongoingAlbums.delete(albumKey);

    const companyId = album.companyId;
    const io = getIO();

    let syntheticTicket: Ticket | null = null;
    if (album.ticketId) {
      syntheticTicket = await Ticket.findByPk(album.ticketId, {
        include: [
          { model: Queue, as: "queue" },
          { model: User, as: "user" },
          { model: Contact, as: "contact" },
          { model: Whatsapp, as: "whatsapp" }
        ]
      });
    } else {
      syntheticTicket = await Ticket.findOne({
        include: [
          { model: Queue, as: "queue" },
          { model: User, as: "user" },
          { model: Whatsapp, as: "whatsapp" },
          {
            model: Contact,
            as: "contact",
            where: { remoteJid: album.remoteJid, companyId }
          }
        ],
        order: [["id", "DESC"]]
      });
    }

    const groupId = `album-${album.headerWid || Date.now()}`;
    const publicBase = process.env.BACKEND_URL
      ? `${process.env.BACKEND_URL}/public/company${companyId}/`
      : `/public/company${companyId}/`;
    const normalizedItems = album.collected.map((it, idx) => ({
      id: it.id || Number(`${Date.now()}${idx}`),
      mediaUrl: it.mediaUrl
        ? it.mediaUrl.startsWith("http")
          ? it.mediaUrl
          : `${publicBase}${it.mediaUrl}`
        : null,
      mediaType: it.mediaType,
      fromMe: it.fromMe,
      createdAt: it.createdAt
    }));

    const imagesCount = normalizedItems.filter(
      it => it.mediaType === "image"
    ).length;
    const videosCount = normalizedItems.filter(
      it => it.mediaType === "video"
    ).length;
    const parts: string[] = [];
    if (imagesCount > 0)
      parts.push(`${imagesCount} ${imagesCount > 1 ? "fotos" : "foto"}`);
    if (videosCount > 0)
      parts.push(`${videosCount} ${videosCount > 1 ? "vídeos" : "vídeo"}`);
    const summary = parts.join(", ");
    const forwardedHint = album.forwarded ? "Encaminhada: " : "";

    const effectiveTicketId = album.ticketId || syntheticTicket?.id;

    try {
      if (syntheticTicket) {
        await syntheticTicket.update({
          lastMessage: `${forwardedHint}${summary}`
        });
      }
    } catch {}

    try {
      await CreateMessageService({
        messageData: {
          wid: groupId,
          ticketId: effectiveTicketId,
          body: `${forwardedHint}${summary}`,
          fromMe: album.fromMe,
          read: true,
          mediaType: "mediaGroup",
          mediaUrl: undefined,
          ack: 2,
          remoteJid: album.remoteJid,
          participant,
          dataJson: JSON.stringify({
            kind: "mediaGroup",
            albumItems: normalizedItems
          }),
          createdAt: new Date(
            (album.createdAt || fallbackTimestamp || Date.now()) * 1000
          ).toISOString(),
          ticketImported: true,
          isForwarded: !!album.forwarded,
          isPrivate: false
        },
        companyId
      });
    } catch (persistGroupErr) {
      logger.error(
        `[ALBUM][debounce] erro ao persistir mediaGroup: ${
          persistGroupErr?.message || persistGroupErr
        }`
      );
    }

    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "create",
      message: {
        id: groupId,
        wid: groupId,
        ticketId: effectiveTicketId,
        fromMe: album.fromMe,
        mediaType: "mediaGroup",
        body: `${forwardedHint}${summary}`,
        createdAt: new Date(
          (album.createdAt || fallbackTimestamp || Date.now()) * 1000
        ).toISOString(),
        albumItems: normalizedItems,
        isForwarded: !!album.forwarded,
        isPrivate: false
      },
      ticket: syntheticTicket || undefined,
      contact: syntheticTicket?.contact || undefined
    });
  } catch (e) {
    logger.error(`[ALBUM][debounce] finalizeAlbum error: ${e?.message || e}`);
  }
};

interface ImessageUpsert {
  messages: proto.IWebMessageInfo[];
  type: MessageUpsertType;
}

interface IMe {
  name: string;
  id: string;
  isGroupParticipant?: boolean;
}

interface SessionOpenAi extends OpenAI {
  id?: number;
}
const sessionsOpenAi: SessionOpenAi[] = [];

const writeFileAsync = promisify(writeFile);

const getTimestampMessage = (msgTimestamp: any): number => {
  try {
    if (msgTimestamp === null || msgTimestamp === undefined) return 0;
    if (typeof msgTimestamp === "number") return msgTimestamp;
    if (typeof msgTimestamp === "string") {
      const n = parseInt(msgTimestamp, 10);
      return Number.isFinite(n) ? n : 0;
    }
    if (typeof msgTimestamp === "object") {
      const anyTs: any = msgTimestamp as any;
      if (typeof anyTs.toNumber === "function") {
        const n = anyTs.toNumber();
        return Number.isFinite(n) ? n : 0;
      }
      if (typeof anyTs.toString === "function") {
        const n = parseInt(anyTs.toString(), 10);
        if (Number.isFinite(n)) return n;
      }
      if (anyTs.low !== undefined && anyTs.high !== undefined) {
        const lowNum = Number(anyTs.low);
        if (Number.isFinite(lowNum) && lowNum > 0) return lowNum;
      }
    }
  } catch {}
  return 0;
};

const multVecardGet = function (param: any) {
  try {
    let output = " ";
    const lines = param.split("\n").filter(line => line.trim() !== "");

    const fnLine = lines.find(line => line.startsWith("FN:"));
    let name = fnLine ? fnLine.replace("FN:", "").trim() : "";

    if (!name) {
      const nLine = lines.find(line => line.startsWith("N:"));
      if (nLine) {
        const nameParts = nLine.replace("N:", "").split(";");
        if (nameParts.length >= 2) {
          name = `${nameParts[1]} ${nameParts[0]}`.trim();
        }
      }
    }

    const telLine = lines.find(line => line.includes("TEL"));
    let number = "";

    if (telLine) {
      if (telLine.includes("waid=")) {
        const waidMatch = telLine.match(/waid=([0-9]+)/);
        number = waidMatch ? waidMatch[1] : "";
      } else {
        const telParts = telLine.split(":");
        if (telParts.length >= 2) {
          number = telParts[1].replace(/[^0-9+]/g, "");
        }
      }
    }

    if (name && number) {
      output = `${name}: 📞${number}\n`;
    } else if (name) {
      output = `${name}: 📞Número não disponível\n`;
    } else if (number) {
      output = `Contato: 📞${number}\n`;
    } else {
      output = "Contato sem informações\n";
    }

    return output;
  } catch (error) {
    logger.error("Erro ao processar vCard:", error);
    return "Erro ao processar contato\n";
  }
};

async function publishMessageToCampaignDelayed(
  campaignId: number,
  campaignShippingId: number
) {
  try {
    const campaign = await Campaign.findByPk(campaignId);
    if (!campaign) return;
    const cs = await CampaignShipping.findByPk(campaignShippingId);
    if (!cs) return;
    await publishDelayedCampaign(
      {
        type: "campaign",
        whatsappId: campaign.whatsappId,
        companyId: campaign.companyId,
        campaignId: campaign.id,
        contactId: cs.contactId,
        body: cs.message || "",
        timestamp: new Date(),
        campaignShippingId,
        stage: "main"
      } as any,
      1000
    );
  } catch (err) {
    // ignora erros
  }
}

const contactsArrayMessageGet = (msg: any) => {
  try {
    let contactsArray = msg.message?.contactsArrayMessage?.contacts;
    if (
      !contactsArray ||
      !Array.isArray(contactsArray) ||
      contactsArray.length === 0
    ) {
      return "Contatos não encontrados";
    }

    let vcardData = contactsArray.map(item => item.vcard).join("\n\n");

    let vcardMulti = contactsArray.map(item => item.vcard);

    let finalContacts = "";
    for (const vcard of vcardMulti) {
      const contactInfo = vcard.split("BEGIN:")[1];
      if (contactInfo) {
        finalContacts += multVecardGet("BEGIN:" + contactInfo);
      }
    }
    return vcardData;
  } catch (error) {
    logger.error("Erro ao processar contactsArrayMessage:", error);
    return "Erro ao processar múltiplos contatos";
  }
};

const getTypeMessage = (msg: proto.IWebMessageInfo): string | null => {
  if (!msg || !msg.message) {
    return null;
  }

  // senderKeyDistributionMessage: Em grupos, o Baileys frequentemente envia as chaves
  // de criptografia junto com a mensagem real no mesmo objeto msg.message.
  // Se a mensagem contém senderKeyDistributionMessage MAS TAMBÉM tem conteúdo real,
  // devemos ignorar o senderKeyDistributionMessage e processar o conteúdo real.
  // Caso contrário (só tem senderKeyDistributionMessage), é mensagem de sistema.
  if (msg.message?.senderKeyDistributionMessage) {
    const msgKeys = Object.keys(msg.message).filter(
      k => k !== "senderKeyDistributionMessage" && k !== "messageContextInfo"
    );
    if (msgKeys.length === 0) {
      // Só tem senderKeyDistributionMessage — mensagem de sistema pura
      return "senderKeyDistributionMessage";
    }
    // Tem conteúdo real além do senderKeyDistributionMessage — continuar para detectar o tipo real
  }
  if (msg.message?.pinInChatMessage) {
    return "pinInChatMessage";
  }

  // Verificar tipos específicos primeiro
  if (msg.message?.viewOnceMessageV2) {
    return "viewOnceMessageV2";
  }
  if (msg.message?.templateMessage) {
    return "templateMessage";
  }
  if (msg.message?.lottieStickerMessage) {
    return "lottieStickerMessage";
  }
  if (msg.message?.associatedChildMessage) {
    return "associatedChildMessage";
  }
  if ((msg.message as any)?.albumMessage) {
    return "albumMessage" as any;
  }

  // Tentar detectar tipo usando getContentType
  try {
    const msgType = getContentType(msg.message);
    if (msgType) {
      return msgType;
    }
  } catch (error) {
    logger.debug({ error, messageId: msg.key?.id }, 'Erro ao detectar tipo de mensagem com getContentType');
  }

  // Fallback: tentar detectar tipo manualmente verificando campos da mensagem
  const message = msg.message as any;
  if (message?.conversation) return "conversation";
  if (message?.extendedTextMessage) return "extendedTextMessage";
  if (message?.imageMessage) return "imageMessage";
  if (message?.videoMessage) return "videoMessage";
  if (message?.audioMessage) return "audioMessage";
  if (message?.documentMessage) return "documentMessage";
  if (message?.stickerMessage) return "stickerMessage";
  if (message?.locationMessage) return "locationMessage";
  if (message?.contactMessage) return "contactMessage";
  if (message?.buttonsMessage) return "buttonsMessage";
  if (message?.listMessage) return "listMessage";
  if (message?.reactionMessage) return "reactionMessage";
  if (message?.ephemeralMessage) return "ephemeralMessage";
  if (message?.viewOnceMessage) return "viewOnceMessage";
  if (message?.editedMessage) return "editedMessage";
  if (message?.protocolMessage) return "protocolMessage";
  if (message?.highlyStructuredMessage) return "highlyStructuredMessage";

  // Tipo não determinado
  return null;
};
const getAd = (msg: any): string => {
  if (
    msg.key.fromMe &&
    msg.message?.listResponseMessage?.contextInfo?.externalAdReply
  ) {
    let bodyMessage = `*${msg.message?.listResponseMessage?.contextInfo?.externalAdReply?.title}*`;

    bodyMessage += `\n\n${msg.message?.listResponseMessage?.contextInfo?.externalAdReply?.body}`;

    return bodyMessage;
  }
};

const getBodyButton = (msg: any): string => {
  try {
    if (
      msg?.messageType === "buttonsMessage" ||
      msg?.message?.buttonsMessage?.contentText
    ) {
      let bodyMessage = `[BUTTON]\n\n*${msg?.message?.buttonsMessage?.contentText}*\n\n`;
      // eslint-disable-next-line no-restricted-syntax
      for (const button of msg.message?.buttonsMessage?.buttons) {
        bodyMessage += `*${button.buttonId}* - ${button.buttonText.displayText}\n`;
      }

      return bodyMessage;
    }
    if (
      msg?.messageType === "listMessage" ||
      msg?.message?.listMessage?.description
    ) {
      let bodyMessage = `[LIST]\n\n*${msg?.message?.listMessage?.description}*\n\n`;
      // eslint-disable-next-line no-restricted-syntax
      for (const button of msg.message?.listMessage?.sections[0]?.rows) {
        bodyMessage += `${button.title}\n`;
      }

      return bodyMessage;
    }
  } catch (error) {
    logger.error(error);
  }
};

const getTemplateButtons = (msg: any): string => {
  try {
    if (msg.message?.templateMessage?.interactiveMessageTemplate) {
      const interactiveTemplate =
        msg.message.templateMessage.interactiveMessageTemplate;
      logger.info(
        `Template (interactive) detectado: ${JSON.stringify(
          interactiveTemplate,
          null,
          2
        )}`
      );

      let contentText = "";
      if (interactiveTemplate.body?.text) {
        contentText = interactiveTemplate.body.text;
      } else if (interactiveTemplate.caption?.text) {
        contentText = interactiveTemplate.caption.text;
      }

      const formattedContent = contentText.replace(/\\n/g, "\n");
      let bodyMessage = `Template\n\n${formattedContent}\n\n`;

      if (interactiveTemplate.footer?.text) {
        bodyMessage += `_${interactiveTemplate.footer.text}_\n\n`;
      }

      const buttons =
        interactiveTemplate.nativeFlowMessage?.buttons ||
        interactiveTemplate.buttons;
      if (buttons && Array.isArray(buttons)) {
        for (const button of buttons) {
          let buttonText = button.name;
          if (button.buttonParamsJson) {
            try {
              const params = JSON.parse(button.buttonParamsJson);
              if (params.display_text) {
                buttonText = params.display_text;
              }
            } catch (e) {
              logger.warn(
                "Erro ao parsear buttonParamsJson para template interativo:",
                e
              );
            }
          }
          bodyMessage += `🔘 ${buttonText}\n`;
        }
        if (buttons.length > 0) bodyMessage += "\n";
      }

      if (
        formattedContent.trim() === "" &&
        (!interactiveTemplate.footer ||
          interactiveTemplate.footer.text.trim() === "") &&
        (!buttons || buttons.length === 0)
      ) {
        return "[Mensagem de Template Interativo (vazio ou sem texto/rodapé/botões extraíveis)]";
      }
      return bodyMessage.trim();
    }

    const hydratedTemplate =
      msg.message?.templateMessage?.hydratedTemplate ||
      msg.message?.templateMessage?.hydratedFourRowTemplate;

    if (hydratedTemplate) {
      logger.info(
        `Template (hydrated/hydratedFourRow) detectado: ${JSON.stringify(
          hydratedTemplate,
          null,
          2
        )}`
      );
      const contentText = hydratedTemplate.hydratedContentText || "";
      const formattedContent = contentText.replace(/\\n/g, "\n");
      let bodyMessage = `Template\n\n${formattedContent}\n\n`;
      let buttonsSection = "";
      if (
        hydratedTemplate.hydratedButtons &&
        Array.isArray(hydratedTemplate.hydratedButtons)
      ) {
        for (const button of hydratedTemplate.hydratedButtons) {
          if (button.urlButton) {
            buttonsSection += `🔗 *${button.urlButton.displayText}*\n${button.urlButton.url}\n\n`;
          } else if (button.callButton) {
            buttonsSection += `📞 *${button.callButton.displayText}*\n${button.callButton.phoneNumber}\n\n`;
          } else if (button.quickReplyButton) {
            buttonsSection += `⚡ *${button.quickReplyButton.displayText}*\n\n`;
          }
        }
      }
      if (hydratedTemplate.hydratedFooterText) {
        bodyMessage += `_${hydratedTemplate.hydratedFooterText}_\n\n`;
      }
      bodyMessage += buttonsSection;

      if (
        formattedContent.trim() === "" &&
        buttonsSection.trim() === "" &&
        (!hydratedTemplate.hydratedFooterText ||
          hydratedTemplate.hydratedFooterText.trim() === "")
      ) {
        const rawContent = JSON.stringify(msg.message?.templateMessage);
        const contentMatch = rawContent.match(
          /"(hydratedContentText|text|caption|title|description)":"([^"]+)"/
        );
        if (contentMatch && contentMatch[2] && contentMatch[2].trim() !== "") {
          return `Template\n\n${contentMatch[2].replace(/\\n/g, "\n")}\n\n`;
        }
        return "[Mensagem de Template Hydrated (sem conteúdo principal, botões ou rodapé extraíveis)]";
      }
      return bodyMessage.trim();
    }

    if (msg.message?.templateMessage?.fourRowTemplate) {
      const fourRow = msg.message.templateMessage.fourRowTemplate;
      logger.info(
        `Template (fourRow) detectado: ${JSON.stringify(fourRow, null, 2)}`
      );
      let mainContent = "";
      if (fourRow.content?.text) {
        mainContent = fourRow.content.text;
      } else if (fourRow.highlyStructuredMessage?.text) {
        mainContent = fourRow.highlyStructuredMessage.text;
      }

      const formattedContent = mainContent.replace(/\\n/g, "\n");
      let bodyMessage = `Template\n\n${formattedContent}\n\n`;

      if (fourRow.footer?.text) {
        bodyMessage += `_${fourRow.footer.text.replace(/\\n/g, "\n")}_\n\n`;
      }

      if (fourRow.buttons && Array.isArray(fourRow.buttons)) {
        for (const button of fourRow.buttons) {
          if (button.urlButton) {
            bodyMessage += `🔗 *${button.urlButton.displayText}*\n${button.urlButton.url}\n\n`;
          } else if (button.callButton) {
            bodyMessage += `📞 *${button.callButton.displayText}*\n${button.callButton.phoneNumber}\n\n`;
          } else if (button.quickReplyButton) {
            bodyMessage += `⚡ *${button.quickReplyButton.displayText}*\n\n`;
          }
        }
      }

      if (
        formattedContent.trim() === "" &&
        (!fourRow.footer || fourRow.footer.text.trim() === "") &&
        (!fourRow.buttons || fourRow.buttons.length === 0)
      ) {
        return "[Mensagem de Template FourRow (sem conteúdo principal, rodapé ou botões extraíveis)]";
      }
      return bodyMessage.trim();
    }

    if (msg.message?.templateMessage?.highlyStructuredMessage) {
      const hsm = msg.message.templateMessage.highlyStructuredMessage;
      logger.info(
        `Template (highlyStructuredMessage direto) detectado: ${JSON.stringify(
          hsm,
          null,
          2
        )}`
      );
      if (hsm.text && hsm.text.trim() !== "") {
        return `Template\n\n${hsm.text.replace(/\\n/g, "\n")}\n\n`;
      }
      return "[Mensagem de Template HSM (sem texto extraível)]";
    }

    logger.warn(
      `Tipo de templateMessage não tratado explicitamente. Tentando extração genérica: ${JSON.stringify(
        msg.message?.templateMessage,
        null,
        2
      )}`
    );
    if (msg.message?.templateMessage) {
      const rawMessage = JSON.stringify(msg.message.templateMessage);
      const contentMatch = rawMessage.match(
        /"(contentText|text|caption|title|description|body|footer)":"([^"]+)"/i
      );
      if (contentMatch && contentMatch[2] && contentMatch[2].trim() !== "") {
        const content = contentMatch[2].replace(/\\n/g, "\n");
        logger.info(`Fallback genérico extraiu: ${content}`);
        return `Template\n\n${content}\n\n`;
      }
    }

    logger.error(
      `Falha total ao extrair conteúdo do templateMessage: ${JSON.stringify(
        msg.message,
        null,
        2
      )}`
    );
    return "[Mensagem de Template (tipo desconhecido ou conteúdo não extraível)]";
  } catch (error) {
    logger.error(
      `Erro crítico ao processar template: ${error}. Msg: ${JSON.stringify(
        msg.message
      )}`
    );
    return "[Erro ao processar mensagem de template]";
  }
};

const msgLocation = (image, latitude, longitude) => {
  if (image) {
    var b64 = Buffer.from(image).toString("base64");

    let data = `data:image/png;base64, ${b64} | https://maps.google.com/maps?q=${latitude}%2C${longitude}&z=17&hl=pt-BR|${latitude}, ${longitude} `;
    return data;
  }
};

export const getBodyMessage = (msg: proto.IWebMessageInfo): string | null => {
  try {
    let type = getTypeMessage(msg);

    if (type === undefined) logger.warn(JSON.stringify(msg));

    // Tipos de sistema do WhatsApp - não devem ser processados como mensagens normais
    // Retornar null silenciosamente para evitar warnings desnecessários
    if (type === "senderKeyDistributionMessage" || type === "pinInChatMessage") {
      return null;
    }

    if (type === "templateMessage") {
      return getTemplateButtons(msg);
    }

    if (type === "lottieStickerMessage") {
      const messageId = msg.key.id;
      if (messageId && !loggedLottieStickerMessages.has(messageId)) {
        loggedLottieStickerMessages.add(messageId);
        logger.debug(
          `DEBUG: Mensagem do tipo lottieStickerMessage recebida (ID: ${messageId}): ${JSON.stringify(
            msg.message.lottieStickerMessage
          )}`
        );

        if (loggedLottieStickerMessages.size > 1000) {
          loggedLottieStickerMessages.clear();
        }
      }
    }

    if (type === "associatedChildMessage") {
      const messageId = msg.key.id;
      if (messageId && !loggedAssociatedChildMessages.has(messageId)) {
        loggedAssociatedChildMessages.add(messageId);
        try {
          logger.debug(
            `DEBUG: Mensagem do tipo associatedChildMessage recebida (ID: ${messageId}): ${JSON.stringify(
              msg.message.associatedChildMessage,
              null,
              2
            )}`
          );
        } catch {}

        if (loggedAssociatedChildMessages.size > 1000) {
          loggedAssociatedChildMessages.clear();
        }
      }
    }

    if (type === "albumMessage") {
      const expectedImageCount =
        (msg as any)?.message?.albumMessage?.expectedImageCount || 0;
      const expectedVideoCount =
        (msg as any)?.message?.albumMessage?.expectedVideoCount || 0;
      return `Álbum: ${expectedImageCount} fotos, ${expectedVideoCount} vídeos`;
    }

    const types = {
      conversation: msg.message?.conversation,
      imageMessage: msg.message?.imageMessage?.caption,
      videoMessage: msg.message?.videoMessage?.caption,
      extendedTextMessage: msg?.message?.extendedTextMessage?.text,
      buttonsResponseMessage:
        msg.message?.buttonsResponseMessage?.selectedDisplayText,
      listResponseMessage:
        msg.message?.listResponseMessage?.title ||
        msg.message?.listResponseMessage?.singleSelectReply?.selectedRowId,
      templateButtonReplyMessage:
        msg.message?.templateButtonReplyMessage?.selectedId,
      messageContextInfo:
        msg.message?.buttonsResponseMessage?.selectedButtonId ||
        msg.message?.listResponseMessage?.title,
      buttonsMessage:
        getBodyButton(msg) || msg.message?.listResponseMessage?.title,
      stickerMessage: "sticker",
      contactMessage: msg.message?.contactMessage?.vcard || null,
      contactsArrayMessage:
        msg.message?.contactsArrayMessage?.contacts &&
        contactsArrayMessageGet(msg),
      locationMessage: msgLocation(
        msg.message?.locationMessage?.jpegThumbnail,
        msg.message?.locationMessage?.degreesLatitude,
        msg.message?.locationMessage?.degreesLongitude
      ),
      liveLocationMessage: `Latitude: ${msg.message?.liveLocationMessage?.degreesLatitude} - Longitude: ${msg.message?.liveLocationMessage?.degreesLongitude}`,
      documentMessage: msg.message?.documentMessage?.caption,
      audioMessage: "Áudio",
      listMessage:
        getBodyButton(msg) || msg.message?.listResponseMessage?.title,
      viewOnceMessage: getBodyButton(msg),
      reactionMessage: msg.message?.reactionMessage?.text || "reaction",
      documentWithCaptionMessage:
        msg.message?.documentWithCaptionMessage?.message?.documentMessage
          ?.caption,
      viewOnceMessageV2:
        msg.message?.viewOnceMessageV2?.message?.imageMessage?.caption,
      editedMessage:
        msg?.message?.protocolMessage?.editedMessage?.conversation ||
        msg?.message?.editedMessage?.message?.protocolMessage?.editedMessage
          ?.conversation,
      ephemeralMessage:
        msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text,
      imageWhitCaptionMessage:
        msg?.message?.ephemeralMessage?.message?.imageMessage,
      highlyStructuredMessage: msg.message?.highlyStructuredMessage,
      protocolMessage:
        msg?.message?.protocolMessage?.editedMessage?.conversation,
      advertising:
        getAd(msg) ||
        msg.message?.listResponseMessage?.contextInfo?.externalAdReply?.title,
      templateMessage: "Template",
      lottieStickerMessage: "Lottie Sticker",
      associatedChildMessage: null,
      // Tipos de sistema - retornar null silenciosamente
      senderKeyDistributionMessage: null,
      pinInChatMessage: null
    };

    const objKey = Object.keys(types).find(key => key === type);

    if (!objKey) {
      // Reduzir ruído nos logs: apenas logar tipos realmente desconhecidos
      // Tipos null ou undefined já foram tratados acima
      if (type && type !== "null") {
        logger.debug(
          `Tipo de mensagem não mapeado: ${type} (ID: ${msg.key?.id || 'unknown'})`
        );
        // Apenas enviar para Sentry se for um tipo realmente novo e não esperado
        // Tipos de sistema conhecidos não devem gerar exceções
        if (type !== "senderKeyDistributionMessage" && type !== "pinInChatMessage") {
          Sentry.setExtra("Mensagem", { BodyMsg: msg.message, msg, type });
          Sentry.captureException(
            new Error("Novo Tipo de Mensagem em getTypeMessage")
          );
        }
      }
    }
    return types[type];
  } catch (error) {
    Sentry.setExtra("Error getTypeMessage", { msg, BodyMsg: msg.message });
    Sentry.captureException(error);
    logger.error(error);
  }
};

export const getQuotedMessage = (msg: proto.IWebMessageInfo) => {
  // Validação inicial
  if (!msg || !msg.message) {
    return null;
  }

  // Extrair conteúdo da mensagem com validação
  const messageContent = extractMessageContent(msg.message);
  if (!messageContent || typeof messageContent !== 'object') {
    return null;
  }

  // Tentar obter a primeira chave do conteúdo
  const keys = Object.keys(messageContent);
  if (keys.length === 0) {
    return null;
  }

  const firstKey = keys[0];
  const body = messageContent[firstKey];

  if (!body?.contextInfo?.quotedMessage) {
    return null;
  }

  // Extrair mensagem citada
  const quotedMessageKeys = Object.keys(body.contextInfo.quotedMessage);
  if (quotedMessageKeys.length === 0) {
    return null;
  }

  const quotedFirstKey = quotedMessageKeys[0];
  const quoted = extractMessageContent(
    body.contextInfo.quotedMessage[quotedFirstKey]
  );

  return quoted;
};

export const getQuotedMessageId = (msg: proto.IWebMessageInfo) => {
  // Validação inicial
  if (!msg || !msg.message) {
    return null;
  }

  // Verificar reação primeiro (mais comum e direto)
  if (msg.message?.reactionMessage?.key?.id) {
    return msg.message.reactionMessage.key.id;
  }

  // Extrair conteúdo da mensagem com validação
  const messageContent = extractMessageContent(msg.message);
  if (!messageContent || typeof messageContent !== 'object') {
    return null;
  }

  // Tentar obter a primeira chave do conteúdo
  const keys = Object.keys(messageContent);
  if (keys.length === 0) {
    return null;
  }

  const firstKey = keys[0];
  const body = messageContent[firstKey];
  
  // Retornar stanzaId se disponível
  return body?.contextInfo?.stanzaId || null;
};

const getMeSocket = (wbot: Session): IMe => {
  return {
    id: jidNormalizedUser((wbot as WASocket).user.id),
    name: (wbot as WASocket).user.name
  };
};

const getSenderMessage = (
  msg: proto.IWebMessageInfo,
  wbot: Session
): string => {
  const me = getMeSocket(wbot);
  if (msg.key.fromMe) return me.id;

  const senderId =
    msg.participant || msg.key.participant || msg.key.remoteJid || undefined;

  return senderId && jidNormalizedUser(senderId);
};

const normalizeLid = (value?: string): string | undefined => {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (!normalized.includes("@lid")) return undefined;

  const sanitized = normalized.replace(/:\d+(?=@lid$)/, "");
  return sanitized.endsWith("@lid") ? sanitized : undefined;
};

const getOwnAccountInfo = (wbot: Session) => {
  try {
    const jidCandidate =
      wbot.accountJid ||
      ((wbot as WASocket).user?.id
        ? jidNormalizedUser((wbot as WASocket).user.id)
        : undefined);
    const authState: any = wbot.authState;
    const lidCandidate =
      wbot.accountLid ||
      (authState?.creds && authState.creds.account
        ? authState.creds.account.lid
        : undefined);
    const normalizedLid = normalizeLid(lidCandidate);
    return {
      jid: jidCandidate,
      lid: normalizedLid,
      rawLid: typeof lidCandidate === "string" ? lidCandidate : undefined
    };
  } catch {
    return { jid: undefined, lid: undefined, rawLid: undefined };
  }
};

const collectLidsFromMessage = (msg: proto.IWebMessageInfo): string[] => {
  const lids: string[] = [];
  const push = (value?: string) => {
    const normalized = normalizeLid(value);
    if (normalized && !lids.includes(normalized)) {
      lids.push(normalized);
    }
  };

  const keyAny: any = msg?.key || {};
  push(keyAny.remoteJid);
  push(keyAny.participant);
  push((msg as any).participant);
  push(keyAny.sender);
  push(keyAny.device);
  push(keyAny.deviceJid);
  push(keyAny.device_jid);
  push(keyAny.senderLid);
  push(keyAny.participantLid);
  push(keyAny.sender_lid);
  push(keyAny.participant_lid);
  push((msg as any).author);
  push((msg as any).chatId);

  const deviceSent: any =
    (msg as any)?._deviceSent || (msg as any)?.message?.deviceSentMessage;
  if (deviceSent?.deviceContext) {
    push(deviceSent.deviceContext.deviceJid);
    push(deviceSent.deviceContext.jid);
    push(deviceSent.deviceContext.userJid);
  }

  return lids;
};

const ensureOwnMessageFlags = (msg: proto.IWebMessageInfo, wbot: Session) => {
  if (!msg?.key) return;

  const deviceSent: any = (msg as any)?.message?.deviceSentMessage;
  if (deviceSent) {
    try {
      logger.debug(
        `[WPP][LID][deviceSent] id=${msg?.key?.id} destination=${deviceSent?.destinationJid} participant=${msg?.key?.participant}`
      );
    } catch {}

    (msg as any)._deviceSent = deviceSent;
    if (deviceSent.destinationJid) {
      msg.key.remoteJid = deviceSent.destinationJid;
    }
    if (deviceSent.message) {
      msg.message = deviceSent.message;
    }
    msg.key.fromMe = true;
    const { jid } = getOwnAccountInfo(wbot);
    if (jid) {
      msg.key.participant = jid;
    }
    try {
      logger.debug(
        `[WPP][LID][deviceSent] classified-fromMe id=${msg?.key?.id} remoteJid=${msg?.key?.remoteJid} participant=${msg?.key?.participant}`
      );
    } catch {}
    return;
  }

  if (msg.key.fromMe) return;

  const { lid, jid, rawLid } = getOwnAccountInfo(wbot);
  if (!lid) {
    try {
      logger.debug(
        `[WPP][LID][identity-miss] id=${msg?.key?.id} remoteJid=${
          msg?.key?.remoteJid
        } participant=${msg?.key?.participant} ownJid=${jid || "-"} ownLid=${
          rawLid || "-"
        }`
      );
    } catch {}
    return;
  }

  const lidsInMessage = collectLidsFromMessage(msg);
  try {
    logger.debug(
      `[WPP][LID][message] id=${msg?.key?.id} lids=${
        lidsInMessage.length ? lidsInMessage.join(",") : "-"
      } remoteJid=${msg?.key?.remoteJid} participant=${
        msg?.key?.participant || "-"
      } fromMe=${msg?.key?.fromMe}`
    );
  } catch {}

  if (!lidsInMessage.includes(lid)) {
    try {
      logger.debug(
        `[WPP][LID][no-match] id=${msg?.key?.id} remoteJid=${
          msg?.key?.remoteJid
        } participant=${msg?.key?.participant} ownLid=${lid} lids=${
          lidsInMessage.length ? lidsInMessage.join(",") : "-"
        }`
      );
    } catch {}
    return;
  }

  msg.key.fromMe = true;
  if (jid) {
    msg.key.participant = jid;
  }

  if (
    typeof msg.key.remoteJid === "string" &&
    normalizeLid(msg.key.remoteJid) === lid
  ) {
    const destination = (msg as any)?._deviceSent?.destinationJid;
    if (destination) {
      msg.key.remoteJid = destination;
    }
  }

  try {
    logger.debug(
      `[WPP][LID][classified] id=${msg?.key?.id} remoteJid=${
        msg?.key?.remoteJid
      } participant=${msg?.key?.participant} lids=${lidsInMessage.join(",")}`
    );
  } catch {}
};

const getContactMessage = async (msg: proto.IWebMessageInfo, wbot: Session) => {
  const isGroup = msg.key.remoteJid.includes("g.us");
  const rawNumber = msg.key.remoteJid.replace(/\D/g, "");

  const isGroupParticipant = Boolean(isGroup && msg.key.participant);

  return isGroup
    ? {
        id: getSenderMessage(msg, wbot),
        name: msg.pushName,
        isGroupParticipant
      }
    : {
        id: msg.key.remoteJid,
        name: msg.key.fromMe ? rawNumber : msg.pushName,
        isGroupParticipant: false
      };
};

function findCaption(obj) {
  if (typeof obj !== "object" || obj === null) {
    return null;
  }

  if (obj.message?.editedMessage) {
    if (obj.message.editedMessage.message === null) {
      return null;
    }

    const editedMsg = obj.message.editedMessage.message;
    if (editedMsg?.conversation) return editedMsg.conversation;
    if (editedMsg?.extendedTextMessage?.text)
      return editedMsg.extendedTextMessage.text;
  }

  for (const key in obj) {
    if (key === "caption" || key === "text" || key === "conversation") {
      return obj[key];
    }

    if (typeof obj[key] === "object" && obj[key] !== null) {
      const result = findCaption(obj[key]);
      if (result) {
        return result;
      }
    }
  }

  return null;
}

const downloadMedia = async (
  msg: proto.IWebMessageInfo,
  isImported: Date = null,
  wbot: Session
) => {
  try {
    if (msg.message?.stickerMessage) {
      const urlAnt = "https://web.whatsapp.net";
      const directPath = msg.message.stickerMessage?.directPath;
      const newUrl = "https://mmg.whatsapp.net";
      const final = newUrl + directPath;
      if (msg.message.stickerMessage.url?.includes(urlAnt)) {
        msg.message.stickerMessage.url = msg.message.stickerMessage.url.replace(
          urlAnt,
          final
        );
      }
    }

    let buffer;
    const providerName = (wbot as any)?.provider;
    const isWhatsMeowProvider = providerName === "whatsmeow";

    if (isWhatsMeowProvider) {
      const downloadFn =
        (wbot as any)?.downloadMediaFromProvider ||
        (wbot as any)?.updateMediaMessage;
      if (typeof downloadFn !== "function") {
        throw new Error("WhatsMeow provider sem método de download de mídia");
      }

      try {
        buffer = await downloadFn(msg);
      } catch (err) {
        logger.error(
          { err, whatsappId: (wbot as any)?.whatsappId || (wbot as any)?.id },
          "Erro ao baixar mídia via WhatsMeow provider"
        );
        throw err;
      }
    } else {
    try {
      buffer = await downloadMediaMessage(
        msg,
        "buffer",
        {},
        {
          logger,
          reuploadRequest: wbot.updateMediaMessage
        }
      );
    } catch (err) {
      if (isImported) {
        logger.warn(
          "Falha ao fazer o download de uma mensagem importada, provavelmente a mensagem já não está mais disponível"
        );
      } else {
        logger.error("Erro ao baixar mídia:", err);
      }
      throw err;
      }
    }

    let filename = msg.message?.documentMessage?.fileName || "";

    const mimeTypeMessage =
      msg.message?.imageMessage ||
      msg.message?.audioMessage ||
      msg.message?.videoMessage ||
      msg.message?.stickerMessage ||
      msg.message?.ephemeralMessage?.message?.stickerMessage ||
      msg.message?.documentMessage ||
      msg.message?.documentWithCaptionMessage?.message?.documentMessage ||
      msg.message?.ephemeralMessage?.message?.audioMessage ||
      msg.message?.ephemeralMessage?.message?.documentMessage ||
      msg.message?.ephemeralMessage?.message?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.imageMessage ||
      msg.message?.viewOnceMessage?.message?.imageMessage ||
      msg.message?.viewOnceMessage?.message?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.imageMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.audioMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.documentMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.imageMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.documentMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.videoMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.imageMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.documentMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.videoMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.imageMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.documentMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.videoMessage ||
      msg.message?.interactiveMessage?.header?.imageMessage ||
      msg.message?.interactiveMessage?.header?.documentMessage ||
      msg.message?.interactiveMessage?.header?.videoMessage;

    if (!mimeTypeMessage) {
      throw new Error(
        "Tipo de mídia não suportado ou não encontrado na mensagem."
      );
    }

    if (!filename) {
      const ext = mimeTypeMessage.mimetype.split("/")[1].split(";")[0];
      filename = `${new Date().getTime()}.${ext}`;
    } else {
      filename = `${new Date().getTime()}_${filename}`;
    }

    const media = {
      data: buffer,
      mimetype: mimeTypeMessage.mimetype,
      filename
    };

    return media;
  } catch (err) {
    logger.error("Erro geral ao baixar mídia:", err);
    return null;
  }
};

const profilePicCache = new Map<
  string,
  {
    url: string;
    timestamp: number;
  }
>();

const PROFILE_PIC_CACHE_TTL_MS = 10 * 60 * 1000;

const getProfilePicUrl = async (
  wbot: Session,
  jid: string,
  companyId: number
): Promise<string> => {
  const defaultPicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;

  const now = Date.now();
  const cacheKey = `${companyId}:${jid}`;

  const cached = profilePicCache.get(cacheKey);
  if (cached && now - cached.timestamp < PROFILE_PIC_CACHE_TTL_MS) {
    return cached.url;
  }

  try {
    const number = jid.replace(/\D/g, "");
    const contact = await Contact.findOne({ where: { number, companyId } });
    if (contact) {
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
      if (
        contact.lastProfilePictureAttempt &&
        contact.lastProfilePictureAttempt > twentyFourHoursAgo
      ) {
        const cachedUrl = contact.profilePicUrl || defaultPicUrl;
        profilePicCache.set(cacheKey, { url: cachedUrl, timestamp: now });
        return cachedUrl;
      }
    }

    const profileUrl = await wbot.profilePictureUrl(jid, "image");
    if (profileUrl) {
      profilePicCache.set(cacheKey, { url: profileUrl, timestamp: now });
      return profileUrl;
    }
    profilePicCache.set(cacheKey, { url: defaultPicUrl, timestamp: now });
    return defaultPicUrl;
  } catch (error) {
    const errorMessage = (error as any)?.message || String(error);
    const isNotAuthorized = errorMessage.includes("not-authorized");
    const isItemNotFound = errorMessage.includes("item-not-found");
    const isGroup = jid.includes("@g.us");
    
    if (isNotAuthorized || isItemNotFound) {
      try {
        const number = jid.replace(/\D/g, "");
        const contactToUpdate = await Contact.findOne({
          where: { number, companyId }
        });
        if (contactToUpdate) {
          await contactToUpdate.update({
            lastProfilePictureAttempt: new Date()
          });
        }
      } catch (updateError) {
        // Silenciar erro de atualização
      }
      
      // Para grupos, "not-authorized" ou "item-not-found" pode ser normal
      if (isGroup && (isNotAuthorized || isItemNotFound)) {
        logger.debug(
          `Foto de perfil do grupo ${jid} não disponível (${errorMessage}) - usando padrão`
        );
      } else if (isNotAuthorized || isItemNotFound) {
        // Para contatos individuais, reduzir log level para debug (é comportamento normal do WhatsApp)
        logger.debug(
          `Foto de perfil não disponível para ${jid}: ${errorMessage}. Usando imagem padrão.`
        );
      }
      
      profilePicCache.set(cacheKey, { url: defaultPicUrl, timestamp: now });
      return defaultPicUrl;
    }
    
    // Para outros erros, logar como warning (não error)
    try {
      logger.warn(
        `Falha ao buscar foto de perfil para ${jid}: ${errorMessage}. Usando imagem padrão.`
      );
    } catch {}
    profilePicCache.set(cacheKey, { url: defaultPicUrl, timestamp: now });
    return defaultPicUrl;
  }
};

const verifyContact = async (
  msgContact: IMe,
  wbot: Session,
  companyId: number,
  isGroupParticipant: boolean = false,
  rawMsg?: proto.IWebMessageInfo,
  options: VerifyContactOptions = {}
): Promise<Contact> => {
  try {
    const keyAny: any = rawMsg?.key || {};
    logger.debug(
      `[WPP][CONTACT][verifyContact] in -> ${JSON.stringify({
        msgContact,
        companyId,
        isGroupParticipant,
        senderLid: keyAny.senderLid || keyAny.sender_lid,
        senderPn: keyAny.senderPn || keyAny.sender_pn,
        participantLid: keyAny.participantLid || keyAny.participant_lid,
        peerRecipientPn:
          keyAny.peerRecipientPn || keyAny.peer_recipient_pn || undefined
      })}`
    );
  } catch {}
  let profilePicUrl: string = "";

  // JID (@s.whatsapp.net) para chavear contato e salvar LID em coluna própria
  let resolvedJid = msgContact.id;
  
  // Verificar se é grupo antes de tentar buscar foto (depois de declarar resolvedJid)
  const isGroup = msgContact.id?.includes("@g.us") || resolvedJid?.includes("@g.us");

  // Buscar foto de perfil - agora suporta grupos também (especialmente com WhatsMeow)
  try {
    // Verificar se usa WhatsMeow provider
    const Whatsapp = (await import("../../models/Whatsapp")).default;
    const whatsapp = await Whatsapp.findOne({
      where: { id: wbot.id, companyId }
    });
    
    const useProvider = whatsapp?.channel === "whatsapp" && 
                       (whatsapp?.provider === "whatsmeow");
    
    if (useProvider && whatsapp?.id) {
      // Usar GetProfilePicUrl do serviço que tem suporte a WhatsMeow (incluindo grupos)
      const GetProfilePicUrl = (await import("./GetProfilePicUrl")).default;
      let number = msgContact.id.replace(/@.*$/, '').replace(/\D/g, '');
      
      // IMPORTANTE: Se for @lid, resolver para o número real ANTES de buscar foto
      // LIDs não são números de telefone reais e a busca de foto falhará
      const isLid = msgContact.id?.endsWith("@lid");
      if (isLid && rawMsg?.key) {
        const keyAny: any = rawMsg.key;
        const senderPn: string | undefined = keyAny.senderPn || keyAny.sender_pn;
        const participantPn: string | undefined = keyAny.participantPn || keyAny.participant_pn;
        const peerRecipientPn: string | undefined = keyAny.peerRecipientPn || keyAny.peer_recipient_pn;
        
        // Procurar por um JID real (@s.whatsapp.net)
        const realJid = [senderPn, participantPn, peerRecipientPn].find(
          v => typeof v === "string" && /@s\.whatsapp\.net$/.test(v)
        );
        
        if (realJid) {
          number = realJid.replace(/\D/g, "");
          logger.info({ 
            originalId: msgContact.id, 
            resolvedNumber: number,
            realJid,
            senderPn,
            participantPn,
            peerRecipientPn
          }, '🔄 LID detectado em verifyContact - usando número real para buscar foto');
        } else {
          logger.warn({ 
            originalId: msgContact.id,
            senderPn,
            participantPn,
            peerRecipientPn
          }, '⚠️ LID detectado mas não foi possível resolver número real para foto');
        }
      }
      
      // Para grupos, passar o remoteJid completo para GetProfilePicUrl
      if (isGroup) {
        const Contact = (await import("../../models/Contact")).default;
        const contact = await Contact.findOne({
          where: { remoteJid: msgContact.id, companyId }
        });
        profilePicUrl = await GetProfilePicUrl(number, companyId, contact || undefined);
      } else {
        // Buscar contato existente para passar para GetProfilePicUrl (ajuda na resolução de LID)
        const Contact = (await import("../../models/Contact")).default;
        const existingContact = await Contact.findOne({
          where: { number, companyId }
        });
        profilePicUrl = await GetProfilePicUrl(number, companyId, existingContact || undefined);
      }
    } else if (isGroup) {
      // Para Baileys, grupos ainda não têm suporte completo para foto
      // Mas vamos tentar buscar mesmo assim
      try {
        profilePicUrl = await getProfilePicUrl(wbot, msgContact.id, companyId);
      } catch (e) {
        // Se falhar, usar foto padrão
        profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
      }
    } else {
      // Usar função local para Baileys (contatos individuais)
      profilePicUrl = await getProfilePicUrl(wbot, msgContact.id, companyId);
    }
  } catch (e) {
    Sentry.captureException(e);
    profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
  }
  let resolvedNumber = msgContact.id.replace(/\D/g, "");
  let lid: string | undefined;

  try {
    const keyAny: any = rawMsg?.key || {};
    const contentAny: any = rawMsg?.message
      ? extractMessageContent(rawMsg.message)
      : undefined;
    const ctx: any =
      contentAny?.contextInfo || contentAny?.quotedMessage?.contextInfo || {};

    const lidCandidates: (string | undefined)[] = [
      keyAny.senderLid,
      keyAny.participantLid,
      ctx?.participantLid,
      ctx?.senderLid,
      keyAny.sender_lid,
      keyAny.participant_lid,
      ctx?.participant_lid,
      ctx?.sender_lid,
      (keyAny.senderPn || keyAny.sender_pn)?.endsWith("@lid")
        ? keyAny.senderPn || keyAny.sender_pn
        : undefined,
      (keyAny.participantPn || keyAny.participant_pn)?.endsWith("@lid")
        ? keyAny.participantPn || keyAny.participant_pn
        : undefined,
      (keyAny.peerRecipientPn || keyAny.peer_recipient_pn)?.endsWith("@lid")
        ? keyAny.peerRecipientPn || keyAny.peer_recipient_pn
        : undefined
    ];
    for (const cand of lidCandidates) {
      if (cand && typeof cand === "string" && cand.includes("@lid")) {
        lid = cand;
        break;
      }
    }
  } catch {}

  // Se vier @lid, priorize senderPn/participantPn/peerRecipientPn
  if (resolvedJid?.endsWith("@lid")) {
    const keyAny: any = rawMsg?.key || {};
    const senderPn: string | undefined = keyAny.senderPn || keyAny.sender_pn;
    const participantPn: string | undefined =
      keyAny.participantPn || keyAny.participant_pn;
    const peerRecipientPn: string | undefined =
      keyAny.peerRecipientPn || keyAny.peer_recipient_pn;

    try {
      logger.debug(
        `[WPP][CONTACT][verifyContact] @lid detectado; candidatos Pn -> senderPn=${senderPn} participantPn=${participantPn} peerRecipientPn=${peerRecipientPn}`
      );
    } catch {}

    const prefer = [senderPn, participantPn, peerRecipientPn].find(
      v => typeof v === "string" && /@s\.whatsapp\.net$/.test(v)
    );

    if (prefer) {
      resolvedJid = prefer;
      resolvedNumber = prefer.replace(/\D/g, "");
      try {
        logger.debug(
          `[WPP][CONTACT][verifyContact] resolved @lid via *Pn -> JID ${resolvedJid} (number=${resolvedNumber})`
        );
      } catch {}
    } else {
      try {
        logger.warn(
          `[WPP][CONTACT][verifyContact] @lid sem senderPn/participantPn válido. Mantendo id original: ${resolvedJid}`
        );
      } catch {}
    }
  } else if (
    resolvedJid &&
    !resolvedJid.endsWith("@s.whatsapp.net") &&
    !resolvedJid.endsWith("@g.us")
  ) {
    const keyAny: any = rawMsg?.key || {};
    const senderPn: string | undefined = keyAny.senderPn || keyAny.sender_pn;
    const participantPn: string | undefined =
      keyAny.participantPn || keyAny.participant_pn;
    const peerRecipientPn: string | undefined =
      keyAny.peerRecipientPn || keyAny.peer_recipient_pn;
    const prefer = [senderPn, participantPn, peerRecipientPn].find(
      v => typeof v === "string" && /@s\.whatsapp\.net$/.test(v)
    );
    if (prefer) {
      resolvedJid = prefer;
      resolvedNumber = prefer.replace(/\D/g, "");
      try {
        logger.debug(
          `[WPP][CONTACT][verifyContact] normalized non-std id via *Pn -> JID ${resolvedJid} (number=${resolvedNumber})`
        );
      } catch {}
    }
  }

  try {
    const {
      jid: ownJid,
      lid: ownLid,
      rawLid: ownRawLid
    } = getOwnAccountInfo(wbot);
    const resolvedAsLid = normalizeLid(resolvedJid);
    if (ownJid && ownLid && resolvedAsLid === ownLid) {
      resolvedJid = ownJid;
      resolvedNumber = ownJid.replace(/\D/g, "");
      lid = ownRawLid || ownLid;
      try {
        logger.debug(
          `[WPP][CONTACT][verifyContact] resolved próprio LID -> ${resolvedJid}`
        );
      } catch {}
    }
  } catch {}

  const contactData: any = {
    name: msgContact.name || resolvedNumber,
    number: resolvedNumber,
    profilePicUrl,
    isGroup: resolvedJid.includes("g.us"),
    companyId,
    remoteJid: resolvedJid,
    whatsappId: wbot.id,
    wbot,
    ...(lid ? { lid } : {})
  };

  try {
    logger.debug(
      `[WPP][CONTACT][verifyContact] contactData -> ${JSON.stringify(
        contactData
      )}`
    );
  } catch {}

  if (contactData.isGroup) {
    contactData.number = resolvedJid.replace("@g.us", "");
  }

  const { persist = true, fallbackContact } = options;

  if (!persist) {
    try {
      const existingContact = await Contact.findOne({
        where: { number: contactData.number, companyId }
      });

      if (existingContact) {
        const updates: any = {};

        if (
          contactData.name &&
          existingContact.name === existingContact.number &&
          contactData.name !== existingContact.name
        ) {
          updates.name = contactData.name;
        }

        // Atualizar remoteJid se:
        // 1. Não tiver remoteJid ainda, OU
        // 2. O remoteJid atual for um @lid e o novo for um JID válido (resolvido via senderPn)
        const currentRemoteJid = existingContact.remoteJid || "";
        const newRemoteJid = contactData.remoteJid || "";
        const shouldUpdateRemoteJid = 
          (!existingContact.remoteJid) ||
          (currentRemoteJid.includes("@lid") && newRemoteJid.includes("@s.whatsapp.net")) ||
          (currentRemoteJid.includes("@lid") && newRemoteJid.includes("@g.us"));
        
        if (contactData.remoteJid && shouldUpdateRemoteJid) {
          updates.remoteJid = contactData.remoteJid;
          try {
            logger.debug(
              `[WPP][CONTACT][verifyContact] Atualizando remoteJid de ${currentRemoteJid} para ${newRemoteJid} (LID resolvido)`
            );
          } catch {}
        }

        if (
          contactData.profilePicUrl &&
          contactData.profilePicUrl !== existingContact.profilePicUrl
        ) {
          updates.profilePicUrl = contactData.profilePicUrl;
        }

        if (contactData.lid && !existingContact.lid) {
          updates.lid = contactData.lid;
        }

        if (Object.keys(updates).length > 0) {
          await existingContact.update(updates);
        }

        return existingContact;
      }
    } catch (lookupError) {
      try {
        logger.warn(
          `[WPP][CONTACT][verifyContact] Falha ao buscar contato existente para participante de grupo: ${
            (lookupError as Error)?.message || lookupError
          }`
        );
      } catch {}
    }

    if (fallbackContact) {
      return fallbackContact;
    }
  }

  const contact = await CreateOrUpdateContactService(contactData);

  try {
    logger.debug(
      `[WPP][CONTACT][verifyContact] persisted -> id=${contact?.id} number=${contact?.number}`
    );
  } catch {}

  return contact;
};

/**
 * Baixa mídia de status citado usando o provider correto (Baileys ou WhatsMeow).
 * Retorna o Buffer da mídia ou null se falhar.
 */
const downloadStatusMediaBuffer = async (
  messageObj: any,
  whatsappId: number
): Promise<Buffer | null> => {
  try {
    const wbot = getWbot(whatsappId);
    const providerName = (wbot as any)?.provider;
    const isWhatsMeowProvider = providerName === "whatsmeow";

    if (isWhatsMeowProvider) {
      // WhatsMeow: usar downloadMediaFromProvider
      const downloadFn =
        (wbot as any)?.downloadMediaFromProvider ||
        (wbot as any)?.updateMediaMessage;
      if (typeof downloadFn === "function") {
        const buffer = await downloadFn({ message: messageObj });
        if (buffer && Buffer.isBuffer(buffer) && buffer.length > 0) {
          return buffer;
        }
      }
      // Fallback: tentar via API WhatsMeow HTTP
      try {
        const axios = (await import("axios")).default;
        const { WHATSMEOW_API_URL, WHATSMEOW_API_KEY } = await import("../../config/whatsmeow");
        const response = await axios.post(
          `${WHATSMEOW_API_URL}/api/v1/sessions/${whatsappId}/download-media`,
          { message: messageObj },
          {
            headers: { "X-API-Key": WHATSMEOW_API_KEY },
            timeout: 15000,
            responseType: "arraybuffer"
          }
        );
        if (response.data) {
          const buf = Buffer.isBuffer(response.data)
            ? response.data
            : Buffer.from(response.data);
          if (buf.length > 0) return buf;
        }
      } catch (apiErr: any) {
        logger.warn({ error: apiErr?.message }, '⚠️ Falha download via WhatsMeow API HTTP');
      }
    } else {
      // Baileys: usar downloadMediaMessage nativo
      const buffer = await downloadMediaMessage(
        // @ts-expect-error Baileys aceita esse formato
        { message: messageObj },
        "buffer",
        {},
        {
          logger,
          reuploadRequest: wbot.updateMediaMessage
        }
      );
      if (buffer && Buffer.isBuffer(buffer) && buffer.length > 0) {
        return buffer;
      }
    }
  } catch (err: any) {
    logger.warn({ error: err?.message }, '⚠️ downloadStatusMediaBuffer falhou');
  }
  return null;
};

/**
 * Extrai o primeiro frame de um vídeo como JPEG usando ffmpeg.
 * Salva o vídeo temporariamente, extrai frame, retorna base64 do JPEG.
 */
const extractVideoFrameAsJpeg = async (
  videoBuffer: Buffer,
  companyId: number
): Promise<string | null> => {
  const tmpDir = path.resolve(__dirname, "..", "..", "..", "public", `company${companyId}`);
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
    fs.chmodSync(tmpDir, 0o777);
  }
  const tmpVideo = join(tmpDir, `tmp_vid_${Date.now()}.mp4`);
  const tmpFrame = join(tmpDir, `tmp_frame_${Date.now()}.jpg`);

  try {
    await writeFileAsync(tmpVideo, new Uint8Array(videoBuffer), "binary" as any);

    await new Promise<void>((resolve, reject) => {
      ffmpeg(tmpVideo)
        .frames(1)
        .seekInput(0.5)
        .outputOptions(["-vf", "scale=320:-1"])
        .output(tmpFrame)
        .on("end", () => resolve())
        .on("error", (err: any) => reject(err))
        .run();
    });

    if (fs.existsSync(tmpFrame)) {
      const frameData = fs.readFileSync(tmpFrame);
      return `data:image/jpeg;base64,${frameData.toString("base64")}`;
    }
  } catch (err: any) {
    logger.warn({ error: err?.message }, '⚠️ Falha ao extrair frame de vídeo via ffmpeg');
  } finally {
    // Limpar arquivos temporários
    try { if (fs.existsSync(tmpVideo)) fs.unlinkSync(tmpVideo); } catch {}
    try { if (fs.existsSync(tmpFrame)) fs.unlinkSync(tmpFrame); } catch {}
  }
  return null;
};

const verifyQuotedMessage = async (
  msg: proto.IWebMessageInfo,
  ticket?: Ticket,
  companyId?: number
): Promise<Message | null> => {
  if (!msg) return null;
  const quoted = getQuotedMessageId(msg);

  if (!quoted) return null;

  let quotedMsg = await Message.findOne({
    where: { wid: quoted }
  });

  // Verificar se é placeholder de status sem thumbnail que precisa ser atualizado
  const needsUpdateThumbnail = quotedMsg && 
    quotedMsg.remoteJid === "status@broadcast" && 
    !quotedMsg.mediaUrl;

  if (!quotedMsg || needsUpdateThumbnail) {
    // Tentar extrair informações do contextInfo para verificar se é resposta a status
    try {
      const messageContent = extractMessageContent(msg.message);
      const firstKey = Object.keys(messageContent || {})[0];
      const body = messageContent?.[firstKey];
      const contextInfo = body?.contextInfo || {};
      
      // WhatsMeow usa "remoteJID" (maiúsculo), Baileys usa "remoteJid" (camelCase)
      const contextInfoRemoteJid = contextInfo.remoteJid || contextInfo.remoteJID || null;
      const contextInfoParticipant = contextInfo.participant || null;
      
      // Verificar se é resposta a status de múltiplas formas
      const isStatusReply = contextInfoParticipant === "status@broadcast" || 
                           contextInfoRemoteJid === "status@broadcast" ||
                           (contextInfoParticipant && contextInfoParticipant.includes("status")) ||
                           (contextInfoRemoteJid && contextInfoRemoteJid.includes("status"));
      
      logger.info({
        stanzaId: quoted,
        participant: contextInfoParticipant,
        remoteJid: contextInfoRemoteJid,
        remoteJidValue: contextInfoRemoteJid || "não encontrado",
        remoteJIDValue: contextInfo.remoteJID || "não encontrado",
        isStatusReply,
        contextInfoKeys: Object.keys(contextInfo || {}),
        hasQuotedMessage: !!contextInfo.quotedMessage,
        contextInfoFull: JSON.stringify(contextInfo).substring(0, 500)
      }, '🔍 Verificando se é resposta a status');
      
      if (isStatusReply && ticket && companyId) {
        // É resposta a status não salvo - criar placeholder para o status
        logger.info({ 
          stanzaId: quoted,
          remoteJid: msg.key.remoteJid,
          messageId: msg.key.id,
          ticketId: ticket.id,
          companyId
        }, '📸 Criando placeholder para status não salvo (postado pelo celular)');

        // Extrair conteúdo do status citado do contextInfo (se disponível)
        let statusBody = "Status";
        let statusMediaType = "conversation";
        let statusMediaUrl: string | undefined = undefined;
        let statusThumbnail: string | undefined = undefined;

        // O quotedMessage no contextInfo contém informações do status original
        if (contextInfo.quotedMessage) {
          const quotedContent = contextInfo.quotedMessage;
          
          // LOG: ver todas as chaves do quotedMessage para entender o formato
          logger.info({
            stanzaId: quoted,
            quotedMessageKeys: Object.keys(quotedContent),
            quotedMessageKeysStr: JSON.stringify(Object.keys(quotedContent)),
          }, '🔍 DIAGNÓSTICO: Chaves do contextInfo.quotedMessage');
          
          if (quotedContent.conversation) {
            statusBody = quotedContent.conversation;
          } else if (quotedContent.extendedTextMessage?.text) {
            statusBody = quotedContent.extendedTextMessage.text;
          } else if (quotedContent.imageMessage) {
            statusBody = quotedContent.imageMessage.caption || "Status com foto";
            statusMediaType = "image";
            
            // LOG DETALHADO: ver exatamente o que chega no imageMessage do status
            logger.info({
              stanzaId: quoted,
              imageMessageKeys: Object.keys(quotedContent.imageMessage),
              hasJpegThumbnail: !!quotedContent.imageMessage.jpegThumbnail,
              hasJPEGThumbnail: !!(quotedContent.imageMessage as any).JPEGThumbnail,
              jpegThumbnailType: quotedContent.imageMessage.jpegThumbnail ? typeof quotedContent.imageMessage.jpegThumbnail : 'undefined',
              jpegThumbnailLength: quotedContent.imageMessage.jpegThumbnail ? 
                (Buffer.isBuffer(quotedContent.imageMessage.jpegThumbnail) ? quotedContent.imageMessage.jpegThumbnail.length :
                 quotedContent.imageMessage.jpegThumbnail instanceof Uint8Array ? quotedContent.imageMessage.jpegThumbnail.length :
                 typeof quotedContent.imageMessage.jpegThumbnail === 'string' ? quotedContent.imageMessage.jpegThumbnail.length : 'unknown') : 0,
              hasThumbnailDirectPath: !!quotedContent.imageMessage.thumbnailDirectPath,
              hasDirectPath: !!quotedContent.imageMessage.directPath,
              hasURL: !!(quotedContent.imageMessage as any).URL,
              hasUrl: !!(quotedContent.imageMessage as any).url,
              hasMediaKey: !!quotedContent.imageMessage.mediaKey,
              hasFileSha256: !!quotedContent.imageMessage.fileSha256,
              hasFileEncSha256: !!quotedContent.imageMessage.fileEncSha256,
              mimetype: quotedContent.imageMessage.mimetype,
              caption: quotedContent.imageMessage.caption,
            }, '🔍📸 DIAGNÓSTICO: Campos do imageMessage no status citado');
            
            // Tentar extrair thumbnail da imagem
            // WhatsMeow pode usar JPEGThumbnail (com P maiúsculo) ou jpegThumbnail (com j minúsculo)
            const imgThumb = quotedContent.imageMessage.jpegThumbnail || quotedContent.imageMessage.JPEGThumbnail;
            const thumbnailDirectPath = quotedContent.imageMessage.thumbnailDirectPath;
            const directPath = quotedContent.imageMessage.directPath;
            const imageUrl = quotedContent.imageMessage.URL; // URL completa da imagem
            
            // Tentar usar jpegThumbnail/JPEGThumbnail se disponível
            if (imgThumb) {
              try {
                if (Buffer.isBuffer(imgThumb)) {
                  statusThumbnail = `data:image/jpeg;base64,${imgThumb.toString('base64')}`;
                } else if (imgThumb instanceof Uint8Array) {
                  statusThumbnail = `data:image/jpeg;base64,${Buffer.from(imgThumb).toString('base64')}`;
                } else if (typeof imgThumb === 'string') {
                  // Pode ser base64 direto ou data URI
                  if (imgThumb.startsWith('data:')) {
                    statusThumbnail = imgThumb;
                  } else {
                    // Tentar decodificar base64 e verificar se é JPEG
                    try {
                      const decoded = Buffer.from(imgThumb, 'base64');
                      const isJPEG = decoded.length >= 3 && decoded[0] === 0xFF && decoded[1] === 0xD8 && decoded[2] === 0xFF;
                      if (isJPEG) {
                        statusThumbnail = `data:image/jpeg;base64,${imgThumb}`;
                      }
                    } catch (decodeErr) {
                      // Ignorar erro silenciosamente
                    }
                  }
                } else if (imgThumb && typeof imgThumb === 'object') {
                  const data = (imgThumb as any).data || (imgThumb as any).buffer || imgThumb;
                  if (data) {
                    statusThumbnail = `data:image/jpeg;base64,${Buffer.from(data).toString('base64')}`;
                  }
                }
              } catch (thumbErr) {
                // Ignorar erro silenciosamente
              }
            }
            
            // Se não tem jpegThumbnail, tentar baixar a imagem completa via provider (Baileys ou WhatsMeow)
            if (!statusThumbnail && ticket?.whatsappId && quotedContent.imageMessage) {
              try {
                const buffer = await downloadStatusMediaBuffer(
                  { imageMessage: quotedContent.imageMessage },
                  ticket.whatsappId
                );
                if (buffer) {
                  statusThumbnail = `data:image/jpeg;base64,${buffer.toString('base64')}`;
                  logger.info({ stanzaId: quoted, bufferSize: buffer.length }, '📸 Imagem de status baixada via provider');
                }
              } catch (dlErr: any) {
                logger.warn({ error: dlErr?.message, stanzaId: quoted }, '⚠️ Falha ao baixar imagem de status');
              }
            }
          } else if (quotedContent.videoMessage) {
            statusBody = quotedContent.videoMessage.caption || "Status com vídeo";
            statusMediaType = "video"; // Usar "video" para compatibilidade com frontend
            
            // Tentar extrair thumbnail do vídeo
            const vidThumb = quotedContent.videoMessage.jpegThumbnail;
            const thumbnailDirectPath = quotedContent.videoMessage.thumbnailDirectPath;
            
            if (vidThumb) {
              try {
                if (Buffer.isBuffer(vidThumb)) {
                  statusThumbnail = `data:image/jpeg;base64,${vidThumb.toString('base64')}`;
                } else if (vidThumb instanceof Uint8Array) {
                  statusThumbnail = `data:image/jpeg;base64,${Buffer.from(vidThumb).toString('base64')}`;
                } else if (typeof vidThumb === 'string') {
                  statusThumbnail = vidThumb.startsWith('data:') ? vidThumb : `data:image/jpeg;base64,${vidThumb}`;
                } else if (vidThumb && typeof vidThumb === 'object') {
                  const data = (vidThumb as any).data || (vidThumb as any).buffer || vidThumb;
                  if (data) {
                    statusThumbnail = `data:image/jpeg;base64,${Buffer.from(data).toString('base64')}`;
                  }
                }
              } catch (thumbErr) {
                logger.warn({ error: thumbErr }, '⚠️ Erro ao converter thumbnail de vídeo');
              }
            }
            
            // Se não tem jpegThumbnail, baixar vídeo e extrair frame via ffmpeg
            if (!statusThumbnail && ticket?.whatsappId && quotedContent.videoMessage) {
              try {
                const buffer = await downloadStatusMediaBuffer(
                  { videoMessage: quotedContent.videoMessage },
                  ticket.whatsappId
                );
                if (buffer && companyId) {
                  const frameThumbnail = await extractVideoFrameAsJpeg(buffer, companyId);
                  if (frameThumbnail) {
                    statusThumbnail = frameThumbnail;
                    logger.info({ stanzaId: quoted, bufferSize: buffer.length }, '📸 Frame de vídeo extraído via ffmpeg');
                  } else {
                    // ffmpeg falhou — salvar o vídeo inteiro no disco para que o frontend gere thumbnail
                    try {
                      const folder = path.resolve(__dirname, "..", "..", "..", "public", `company${companyId}`);
                      if (!fs.existsSync(folder)) {
                        fs.mkdirSync(folder, { recursive: true });
                        fs.chmodSync(folder, 0o777);
                      }
                      const videoFilename = `status_vid_${quoted.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.mp4`;
                      await writeFileAsync(join(folder, videoFilename), new Uint8Array(buffer), "binary" as any);
                      // Usar mediaUrl com vídeo real — frontend vai gerar thumbnail
                      statusMediaUrl = videoFilename;
                      logger.info({ stanzaId: quoted, videoFilename, bufferSize: buffer.length }, '📸 Vídeo de status salvo no disco (ffmpeg indisponível)');
                    } catch (saveErr: any) {
                      logger.warn({ error: saveErr?.message }, '⚠️ Falha ao salvar vídeo de status no disco');
                    }
                  }
                }
              } catch (dlErr: any) {
                logger.warn({ error: dlErr?.message, stanzaId: quoted }, '⚠️ Falha ao baixar/extrair frame de vídeo de status');
              }
            }
          } else if (quotedContent.audioMessage) {
            // Status de áudio
            const audioDuration = quotedContent.audioMessage.seconds || 0;
            const isPtt = quotedContent.audioMessage.ptt || false;
            
            statusBody = isPtt 
              ? `🎤 Áudio de voz (${audioDuration}s)` 
              : `🎵 Áudio (${audioDuration}s)`;
            statusMediaType = "audio";
          } else {
            // Tentar extrair de viewOnceMessage / viewOnceMessageV2 / ephemeralMessage
            // Status do WhatsApp frequentemente vêm encapsulados nesses tipos
            const innerMessage = 
              (quotedContent as any).viewOnceMessage?.message ||
              (quotedContent as any).viewOnceMessageV2?.message ||
              (quotedContent as any).ephemeralMessage?.message ||
              null;
            
            if (innerMessage) {
              logger.info({
                stanzaId: quoted,
                innerMessageKeys: Object.keys(innerMessage),
              }, '🔍 DIAGNÓSTICO: Status encapsulado em viewOnce/ephemeral');
              
              if (innerMessage.imageMessage) {
                statusBody = innerMessage.imageMessage.caption || "Status com foto";
                statusMediaType = "image";
                const imgThumb = innerMessage.imageMessage.jpegThumbnail || (innerMessage.imageMessage as any).JPEGThumbnail;
                if (imgThumb) {
                  try {
                    if (Buffer.isBuffer(imgThumb)) {
                      statusThumbnail = `data:image/jpeg;base64,${imgThumb.toString('base64')}`;
                    } else if (imgThumb instanceof Uint8Array) {
                      statusThumbnail = `data:image/jpeg;base64,${Buffer.from(imgThumb).toString('base64')}`;
                    } else if (typeof imgThumb === 'string') {
                      statusThumbnail = imgThumb.startsWith('data:') ? imgThumb : `data:image/jpeg;base64,${imgThumb}`;
                    }
                  } catch (e) {
                    logger.warn({ error: (e as any)?.message }, '⚠️ Erro ao converter thumbnail de viewOnce');
                  }
                }
                // Fallback: baixar via provider se jpegThumbnail não veio
                if (!statusThumbnail && ticket?.whatsappId) {
                  try {
                    const buffer = await downloadStatusMediaBuffer(
                      { imageMessage: innerMessage.imageMessage },
                      ticket.whatsappId
                    );
                    if (buffer) {
                      statusThumbnail = `data:image/jpeg;base64,${buffer.toString('base64')}`;
                      logger.info({ stanzaId: quoted, bufferSize: buffer.length }, '📸 Thumbnail viewOnce baixado via provider');
                    }
                  } catch (dlErr: any) {
                    logger.warn({ error: (dlErr as any)?.message }, '⚠️ Falha ao baixar viewOnce via provider');
                  }
                }
              } else if (innerMessage.videoMessage) {
                statusBody = innerMessage.videoMessage.caption || "Status com vídeo";
                statusMediaType = "video";
                const vidThumb = innerMessage.videoMessage.jpegThumbnail || (innerMessage.videoMessage as any).JPEGThumbnail;
                if (vidThumb) {
                  try {
                    if (Buffer.isBuffer(vidThumb)) {
                      statusThumbnail = `data:image/jpeg;base64,${vidThumb.toString('base64')}`;
                    } else if (vidThumb instanceof Uint8Array) {
                      statusThumbnail = `data:image/jpeg;base64,${Buffer.from(vidThumb).toString('base64')}`;
                    } else if (typeof vidThumb === 'string') {
                      statusThumbnail = vidThumb.startsWith('data:') ? vidThumb : `data:image/jpeg;base64,${vidThumb}`;
                    }
                  } catch (e) {
                    logger.warn({ error: (e as any)?.message }, '⚠️ Erro ao converter thumbnail de vídeo viewOnce');
                  }
                }
                // Fallback: baixar vídeo viewOnce e extrair frame via ffmpeg
                if (!statusThumbnail && ticket?.whatsappId && companyId) {
                  try {
                    const buffer = await downloadStatusMediaBuffer(
                      { videoMessage: innerMessage.videoMessage },
                      ticket.whatsappId
                    );
                    if (buffer) {
                      const frameThumbnail = await extractVideoFrameAsJpeg(buffer, companyId);
                      if (frameThumbnail) {
                        statusThumbnail = frameThumbnail;
                        logger.info({ stanzaId: quoted, bufferSize: buffer.length }, '📸 Frame de vídeo viewOnce extraído via ffmpeg');
                      } else {
                        // ffmpeg falhou — salvar vídeo viewOnce no disco
                        try {
                          const folder = path.resolve(__dirname, "..", "..", "..", "public", `company${companyId}`);
                          if (!fs.existsSync(folder)) {
                            fs.mkdirSync(folder, { recursive: true });
                            fs.chmodSync(folder, 0o777);
                          }
                          const videoFilename = `status_vid_${quoted.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.mp4`;
                          await writeFileAsync(join(folder, videoFilename), new Uint8Array(buffer), "binary" as any);
                          statusMediaUrl = videoFilename;
                          logger.info({ stanzaId: quoted, videoFilename, bufferSize: buffer.length }, '📸 Vídeo viewOnce salvo no disco (ffmpeg indisponível)');
                        } catch (saveErr: any) {
                          logger.warn({ error: saveErr?.message }, '⚠️ Falha ao salvar vídeo viewOnce no disco');
                        }
                      }
                    }
                  } catch (dlErr: any) {
                    logger.warn({ error: (dlErr as any)?.message }, '⚠️ Falha ao baixar/extrair frame de vídeo viewOnce');
                  }
                }
              }
            }
          }
        }
        
        // LOG RESUMO: resultado da extração de thumbnail
        logger.info({
          stanzaId: quoted,
          statusMediaType,
          statusBody: statusBody?.substring(0, 50),
          hasThumbnail: !!statusThumbnail,
          hasMediaUrl: !!statusMediaUrl,
          thumbnailLength: statusThumbnail ? statusThumbnail.length : 0,
          thumbnailPrefix: statusThumbnail ? statusThumbnail.substring(0, 30) : 'null',
          statusMediaUrl: statusMediaUrl || 'null',
        }, '📸 RESUMO: Resultado da extração de thumbnail do status');

        try {
          // Salvar thumbnail como arquivo no disco (mesmo padrão de verifyMediaMessage)
          let savedFilename: string | undefined = undefined;
          if (statusThumbnail) {
            try {
              const folder = path.resolve(
                __dirname, "..", "..", "..", "public", `company${companyId}`
              );
              if (!fs.existsSync(folder)) {
                fs.mkdirSync(folder, { recursive: true });
                fs.chmodSync(folder, 0o777);
              }
              // Extrair base64 puro (remover prefixo data:image/jpeg;base64,)
              const base64Data = statusThumbnail.replace(/^data:image\/\w+;base64,/, "");
              savedFilename = `status_thumb_${quoted.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.jpg`;
              await writeFileAsync(
                join(folder, savedFilename),
                base64Data,
                "base64"
              );
              logger.info({ savedFilename, companyId, stanzaId: quoted }, '📸 Thumbnail de status salvo no disco');
            } catch (saveErr: any) {
              logger.warn({ error: saveErr?.message }, '⚠️ Falha ao salvar thumbnail no disco, usando dataJson como fallback');
              savedFilename = undefined;
            }
          }

          const dataJsonObj = { 
            key: { id: quoted, remoteJid: "status@broadcast", fromMe: true },
            statusThumbnail: savedFilename ? undefined : statusThumbnail, // Só guarda base64 se não salvou no disco
            _placeholder: true 
          };

          // Se já existe placeholder sem thumbnail, atualizar
          if (needsUpdateThumbnail && quotedMsg && (savedFilename || statusThumbnail || statusMediaUrl)) {
            await quotedMsg.update({
              mediaType: statusMediaType,
              body: statusBody !== "Status" ? statusBody : quotedMsg.body,
              mediaUrl: savedFilename || statusMediaUrl || undefined,
              dataJson: JSON.stringify(dataJsonObj)
            });
          } else if (!quotedMsg) {
            // Criar novo placeholder
            const messageData = {
              wid: quoted,
              ticketId: ticket.id,
              contactId: undefined,
              body: statusBody,
              fromMe: true,
              mediaType: statusMediaType,
              mediaUrl: savedFilename || statusMediaUrl || undefined, // Filename no disco (getter do modelo prepende BACKEND_URL)
              read: true,
              ack: 1,
              remoteJid: "status@broadcast",
              participant: undefined,
              dataJson: JSON.stringify(dataJsonObj),
              createdAt: new Date().toISOString(),
              ticketImported: null,
              isForwarded: false,
              quotedMsgId: null
            };

            quotedMsg = await CreateMessageService({
              messageData,
              companyId
            });
          }

        } catch (createErr: any) {
          logger.error({ 
            error: createErr?.message || createErr,
            stanzaId: quoted 
          }, '⚠️ Erro ao criar/atualizar placeholder de status');
          return needsUpdateThumbnail ? quotedMsg : null;
        }
      } else if (isStatusReply) {
        // É resposta a status mas não temos ticket/companyId para criar placeholder
        logger.warn({ 
          stanzaId: quoted,
          remoteJid: msg.key.remoteJid,
          messageId: msg.key.id,
          hasTicket: !!ticket,
          hasCompanyId: !!companyId
        }, '⚠️ Status citado não encontrado - sem ticket para criar placeholder');
        return null;
      } else {
        // Não é resposta a status, apenas mensagem normal não encontrada
        return null;
      }
    } catch (err) {
      // Ignorar erros de parsing
      return null;
    }
  }

  // Log quando encontrar quotedMsg (especialmente para status)
  if (quotedMsg && quotedMsg.remoteJid === "status@broadcast") {
    logger.info({ 
      quotedMsgId: quotedMsg.id,
      quotedMsgWid: quotedMsg.wid,
      quotedMsgRemoteJid: quotedMsg.remoteJid,
      quotedMsgBody: quotedMsg.body?.substring(0, 50),
      messageId: msg.key.id
    }, '✅ Status encontrado como quotedMsg');
  }

  return quotedMsg;
};

export const verifyMediaMessage = async (
  msg: proto.IWebMessageInfo,
  ticket: Ticket,
  contact: Contact,
  ticketTraking: TicketTraking,
  isForwarded: boolean = false,
  isPrivate: boolean = false,
  wbot: Session
): Promise<Message> => {
  const t = getTypeMessage(msg);
  const io = getIO();
  const companyId = ticket.companyId;
  const quotedMsg = await verifyQuotedMessage(msg, ticket, companyId);
  const fallbackParticipant = getGroupParticipantFallbackFromContact(contact);
  try {
    try {
      const mimeTypeMessage =
        msg.message?.imageMessage ||
        msg.message?.audioMessage ||
        msg.message?.videoMessage ||
        msg.message?.stickerMessage ||
        msg.message?.documentMessage ||
        msg.message?.documentWithCaptionMessage?.message?.documentMessage ||
        msg.message?.ephemeralMessage?.message?.audioMessage ||
        msg.message?.ephemeralMessage?.message?.documentMessage ||
        msg.message?.ephemeralMessage?.message?.videoMessage ||
        msg.message?.ephemeralMessage?.message?.imageMessage ||
        msg.message?.viewOnceMessage?.message?.imageMessage ||
        msg.message?.viewOnceMessage?.message?.videoMessage;

      if (msg?.key?.fromMe) {
        logger.debug(
          `[WPP][MSG][send][media][whatsappId=${ticket?.whatsappId}] id=${
            msg?.key?.id
          } type=${getTypeMessage(msg)} mime=${
            (mimeTypeMessage as any)?.mimetype || ""
          } body=${getBodyMessage(msg) || ""} raw=${JSON.stringify(msg)} `
        );
      } else {
        logger.debug(
          `[WPP][MSG][recv][media][whatsappId=${ticket?.whatsappId}] id=${
            msg?.key?.id
          } type=${getTypeMessage(msg)} mime=${
            (mimeTypeMessage as any)?.mimetype || ""
          } body=${getBodyMessage(msg) || ""} raw=${JSON.stringify(msg)} `
        );
      }
    } catch {}
    const k: any = msg?.key || {};
    logger.debug(
      `[WPP][MSG][verifyMediaMessage] key extras -> senderLid=${
        k.senderLid || k.sender_lid || ""
      } senderPn=${k.senderPn || k.sender_pn || ""} participantLid=${
        k.participantLid || k.participant_lid || ""
      } participantPn=${k.participantPn || k.participant_pn || ""}`
    );
  } catch {}

  try {
    const media = await downloadMedia(msg, ticket?.imported, wbot);

    if (!media && ticket.imported) {
      const body =
        "*System:* \nFalha no download da mídia verifique no dispositivo";
      const messageData = {
        wid: msg.key.id,
        ticketId: ticket.id,
        contactId: msg.key.fromMe ? undefined : ticket.contactId,
        body,
        reactionMessage: msg.message?.reactionMessage,
        fromMe: msg.key.fromMe,
        mediaType: getTypeMessage(msg),
        read: msg.key.fromMe,
        // Mensagens de reação NÃO devem ter quotedMsgId
        // Se for reação, não atribuir quotedMsgId (será processada por handleReactionMessage)
        quotedMsgId: getTypeMessage(msg) === "reactionMessage" ? null : (quotedMsg?.id || null),
        ack: msg.status,
        companyId: companyId,
        remoteJid: msg.key.remoteJid,
        participant: msg.key.participant,
        timestamp: getTimestampMessage(msg.messageTimestamp),
        createdAt: new Date(
          Math.floor(getTimestampMessage(msg.messageTimestamp) * 1000)
        ).toISOString(),
        dataJson: serializeMessageWithFallback(msg, fallbackParticipant),
        ticketImported: ticket.imported,
        isForwarded,
        isPrivate
      };

      await ticket.update({
        lastMessage: body
      });
      logger.error(Error("ERR_WAPP_DOWNLOAD_MEDIA"));
      const failedMediaMessage = await CreateMessageService({
        messageData,
        companyId: companyId
      });
      applyGroupParticipantFallbackToMessage(
        failedMediaMessage,
        fallbackParticipant
      );
      return failedMediaMessage;
    }

    if (!media) {
      throw new Error("ERR_WAPP_DOWNLOAD_MEDIA");
    }

    if (media.data && media.data.length > 0) {
      const quotaExceeded = await CheckDiskQuotaService({
        companyId,
        incomingFileSizeInBytes: media.data.length
      });
      if (quotaExceeded) {
        logger.warn(
          `Upload de mídia bloqueado para companyId ${companyId} devido à quota de disco excedida. Arquivo: ${
            media.filename || "desconhecido"
          }`
        );
        const quotaAlertBody = `A mídia (${
          media.filename || "desconhecido"
        }) não pôde ser salva pois o limite de armazenamento da empresa foi atingido.`;
        const messageDataQuota = {
          wid: `quota_alert_${Date.now()}_${ticket.id}`,
          ticketId: ticket.id,
          body: quotaAlertBody,
          fromMe: true,
          mediaType: "chat",
          read: true,
          ack: 3,
          companyId: companyId,
          remoteJid: ticket.contact.remoteJid,
          timestamp: Math.floor(Date.now() / 1000),
          isPrivate: true
        };
        try {
          await CreateMessageService({
            messageData: messageDataQuota,
            companyId
          });
        } catch (e) {
          logger.error(
            `Erro ao criar msg de alerta de quota (nota interna) para ticket ${ticket.id}: ${e.message}`
          );
        }
        return;
      }
    }

    if (!media.filename) {
      const ext = media.mimetype.split("/")[1].split(";")[0];
      media.filename = `${new Date().getTime()}.${ext}`;
    } else {
      const ext = media.filename.split(".").pop();
      const name = media.filename
        .split(".")
        .slice(0, -1)
        .join(".")
        .replace(/\s/g, "_")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      media.filename = `${name.trim()}_${new Date().getTime()}.${ext}`;
    }

    try {
      const folder = path.resolve(
        __dirname,
        "..",
        "..",
        "..",
        "public",
        `company${companyId}`
      );

      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        fs.chmodSync(folder, 0o777);
      }

      await writeFileAsync(
        join(folder, media.filename),
        media.data.toString("base64"),
        "base64"
      ).then(() => {
        if (media.mimetype.includes("audio")) {
          const inputFile = path.join(folder, media.filename);
          let outputFile: string;

          if (inputFile.endsWith(".mpeg")) {
            outputFile = inputFile.replace(".mpeg", ".mp3");
          } else if (inputFile.endsWith(".ogg")) {
            outputFile = inputFile.replace(".ogg", ".mp3");
          } else {
            return;
          }

          return new Promise<void>((resolve, reject) => {
            ffmpeg(inputFile)
              .toFormat("mp3")
              .save(outputFile)
              .on("end", () => {
                resolve();
              })
              .on("error", (err: any) => {
                reject(err);
              });
          });
        }
      });
    } catch (err) {
      Sentry.setExtra("Erro media", {
        companyId: companyId,
        ticket,
        contact,
        media,
        quotedMsg
      });
      Sentry.captureException(err);
      logger.error(err);
    }

    const body = getBodyMessage(msg);
    const formattedLastMessage = formatMediaLastMessage(
      media.mimetype,
      media.filename,
      body
    );

    const messageData = {
      wid: msg.key.id,
      ticketId: ticket.id,
      contactId: msg.key.fromMe ? undefined : contact.id,
      body: body || media.filename,
      fromMe: msg.key.fromMe,
      read: msg.key.fromMe,
      mediaUrl: media.filename,
      mediaType: media.mimetype.split("/")[0],
      quotedMsgId: quotedMsg?.id,
      ack:
        Number(
          String(msg.status).replace("PENDING", "2").replace("NaN", "1")
        ) || 2,
      remoteJid: msg.key.remoteJid,
      participant: msg.key.participant,
      dataJson: serializeMessageWithFallback(msg, fallbackParticipant),
      ticketTrakingId: ticketTraking?.id,
      createdAt: new Date(
        Math.floor(getTimestampMessage(msg.messageTimestamp) * 1000)
      ).toISOString(),
      ticketImported: ticket.imported,
      isForwarded,
      isPrivate
    };

    const tType = getTypeMessage(msg);
    const preview =
      tType === "contactMessage" || tType === "contactsArrayMessage"
        ? "Contato"
        : formattedLastMessage;

    await ticket.update({
      lastMessage: preview
    });

    let newMessage: Message;
    try {
      newMessage = await CreateMessageService({
        messageData,
        companyId: companyId
      });
      applyGroupParticipantFallbackToMessage(newMessage, fallbackParticipant);
      try {
        logger.debug(
          `[WPP][MSG][persist][media] ok ticketId=${ticket?.id} msgId=${newMessage?.id} wid=${messageData.wid} fromMe=${messageData.fromMe} isGroup=${ticket?.isGroup}`
        );
      } catch {}
    } catch (persistErr) {
      logger.error(
        `[WPP][MSG][persist][media] fail ticketId=${ticket?.id} wid=${
          messageData.wid
        }: ${persistErr?.message || persistErr}`
      );
      throw persistErr;
    }

    try {
      await publishMessage("maintenance", {
        companyId: companyId,
        type: "maintenance",
        maintenanceType: "invalidateDiskUsageCache",
        body: `Media ${media.filename} saved for company ${companyId}`,
        timestamp: new Date(),
        whatsappId: 0
      });
    } catch (rabbitError) {
      logger.error(
        `Erro ao publicar mensagem de invalidação de cache para companyId ${companyId} após salvar mídia: ${rabbitError.message}`
      );
      Sentry.captureException(rabbitError);
    }

    // Recarregar ticket para ter dados atualizados (incluindo unreadMessages)
    await ticket.reload({
      attributes: [
        "id",
        "uuid",
        "queueId",
        "isGroup",
        "channel",
        "status",
        "contactId",
        "useIntegration",
        "lastMessage",
        "updatedAt",
        "unreadMessages",
        "companyId",
        "whatsappId",
        "imported",
        "lgpdAcceptedAt",
        "amountUsedBotQueues",
        "useIntegration",
        "integrationId",
        "userId",
        "amountUsedBotQueuesNPS",
        "lgpdSendMessageAt",
        "isBot",
        "flowStopped"
      ],
      include: [
        { model: Queue, as: "queue" },
        { model: User, as: "user" },
        { model: Contact, as: "contact", include: ["tags", "extraInfo"] },
        { model: Whatsapp, as: "whatsapp" },
        { model: Tag, as: "tags" }
      ]
    });

    // Se ticket estava fechado e mensagem não é do sistema, reabrir
    if (!msg.key.fromMe && ticket.status === "closed") {
      await ticket.update({ status: "pending" });
      await ticket.reload({
        attributes: [
          "id",
          "uuid",
          "queueId",
          "isGroup",
          "channel",
          "status",
          "contactId",
          "useIntegration",
          "lastMessage",
          "updatedAt",
          "unreadMessages",
          "companyId",
          "whatsappId",
          "imported",
          "lgpdAcceptedAt",
          "amountUsedBotQueues",
          "useIntegration",
          "integrationId",
          "userId",
          "amountUsedBotQueuesNPS",
          "lgpdSendMessageAt",
          "isBot",
          "flowStopped"
        ],
        include: [
          { model: Queue, as: "queue" },
          { model: User, as: "user" },
          { model: Contact, as: "contact", include: ["tags", "extraInfo"] },
          { model: Whatsapp, as: "whatsapp" },
          { model: Tag, as: "tags" }
        ]
      });

      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "delete",
        ticket,
        ticketId: ticket.id
      });
    }

    // Emitir evento ticket sempre após criar mensagem (para atualizar unreadMessages no frontend)
    if (!ticket.imported) {
      // Garantir que unreadMessages está presente no objeto emitido
      const ticketData = {
        ...ticket.toJSON(),
        unreadMessages: ticket.unreadMessages ?? 0
      };
      
      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "update",
        ticket: ticketData,
        ticketId: ticket.id
      });
    }

    return newMessage;
  } catch (error) {
    logger.error(error);
    logger.warn("Erro ao baixar media: ", JSON.stringify(msg));
  }
};

export const verifyMessage = async (
  msg: proto.IWebMessageInfo,
  ticket: Ticket,
  contact: Contact,
  ticketTraking?: TicketTraking,
  isPrivate?: boolean,
  isForwarded: boolean = false
) => {
  const io = getIO();
  const companyId = ticket.companyId;
  const quotedMsg = await verifyQuotedMessage(msg, ticket, companyId);
  let body = getBodyMessage(msg);
  try {
    const msgType = getTypeMessage(msg);
    if (
      (!body || body === null || body === undefined || body === "null") &&
      (msgType === "contactMessage" || msgType === "contactsArrayMessage")
    ) {
      let extractedNames: string[] = [];
      try {
        const raw =
          (msg as any)?.message?.contactMessage ||
          (msg as any)?.message?.contactsArrayMessage;
        if (raw?.displayName) {
          extractedNames.push(raw.displayName);
        }
        if (raw?.contacts) {
          for (const c of raw.contacts) {
            if (c?.displayName) extractedNames.push(c.displayName);
            else if (c?.vcard) {
              const lines = String(c.vcard).split(/\r?\n/);
              const fnLine =
                lines.find(l => l.toUpperCase().startsWith("FN:")) ||
                lines.find(l => l.toUpperCase().startsWith("N:"));
              if (fnLine) {
                const name = fnLine.split(":").slice(1).join(":").trim();
                if (name) extractedNames.push(name);
              }
            }
          }
        }
        if (raw?.vcard && extractedNames.length === 0) {
          const lines = String(raw.vcard).split(/\r?\n/);
          const fnLine =
            lines.find(l => l.toUpperCase().startsWith("FN:")) ||
            lines.find(l => l.toUpperCase().startsWith("N:"));
          if (fnLine) {
            const name = fnLine.split(":").slice(1).join(":").trim();
            if (name) extractedNames.push(name);
          }
        }
      } catch {}
      if (extractedNames.length > 0) {
        body = extractedNames.join(", ");
      } else {
        body = "Contato";
      }
    }
  } catch {}
  const fallbackParticipant = getGroupParticipantFallbackFromContact(contact);

  try {
    const k: any = msg?.key || {};
    logger.debug(
      `[WPP][MSG][verifyMessage] key extras -> senderLid=${
        k.senderLid || k.sender_lid || ""
      } senderPn=${k.senderPn || k.sender_pn || ""} participantLid=${
        k.participantLid || k.participant_lid || ""
      } participantPn=${k.participantPn || k.participant_pn || ""}`
    );
  } catch {}

  try {
    if (msg?.key?.fromMe) {
      logger.debug(
        `[WPP][MSG][send][text][whatsappId=${ticket?.whatsappId}] id=${
          msg?.key?.id
        } type=${getTypeMessage(msg)} body=${body || ""} raw=${JSON.stringify(
          msg
        )} `
      );
    } else {
      logger.debug(
        `[WPP][MSG][recv][text][whatsappId=${ticket?.whatsappId}] id=${
          msg?.key?.id
        } type=${getTypeMessage(msg)} body=${body || ""} raw=${JSON.stringify(
          msg
        )} `
      );
    }
  } catch {}

  const tsSeconds = getTimestampMessage(msg.messageTimestamp);
  let createdAtISO: string;
  try {
    const ms = Math.floor(tsSeconds * 1000);
    const d = new Date(Number.isFinite(ms) && ms > 0 ? ms : Date.now());
    createdAtISO = d.toISOString();
  } catch (e) {
    createdAtISO = new Date().toISOString();
  }

  // Mensagens de reação NÃO devem ter quotedMsgId
  // Reações são processadas por handleReactionMessage e não devem ser salvas como mensagens normais
  const msgType = getTypeMessage(msg);
  const isReactionMsg = msgType === "reactionMessage";
  
  const messageData = {
    wid: msg.key.id,
    ticketId: ticket.id,
    contactId: msg.key.fromMe ? undefined : contact.id,
    body,
    fromMe: msg.key.fromMe,
    mediaType: msgType,
    read: msg.key.fromMe,
    // Mensagens de reação NÃO devem ter quotedMsgId
    quotedMsgId: isReactionMsg ? null : quotedMsg?.id,
    ack:
      Number(String(msg.status).replace("PENDING", "2").replace("NaN", "1")) ||
      2,
    remoteJid: msg.key.remoteJid,
    participant: msg.key.participant,
    dataJson: serializeMessageWithFallback(msg, fallbackParticipant),
    ticketTrakingId: ticketTraking?.id,
    isPrivate,
    createdAt: createdAtISO,
    ticketImported: ticket.imported,
    isForwarded
  };

  const msgTypeForPreview = getTypeMessage(msg);
  const lastPreview =
    msgTypeForPreview === "contactMessage" ||
    msgTypeForPreview === "contactsArrayMessage"
      ? "Contato"
      : body;

  await ticket.update({
    lastMessage: lastPreview
  });

  try {
    const persisted = await CreateMessageService({
      messageData,
      companyId: companyId
    });
    applyGroupParticipantFallbackToMessage(persisted, fallbackParticipant);
    try {
      logger.debug(
        `[WPP][MSG][persist][text] ok ticketId=${ticket?.id} msgId=${persisted?.id} wid=${messageData.wid} fromMe=${messageData.fromMe} isGroup=${ticket?.isGroup}`
      );
    } catch {}
  } catch (persistErr) {
    logger.error(
      `[WPP][MSG][persist][text] fail ticketId=${ticket?.id} wid=${
        messageData.wid
      }: ${persistErr?.message || persistErr}`
    );
    throw persistErr;
  }

  // Recarregar ticket para ter dados atualizados (incluindo unreadMessages)
  await ticket.reload({
    attributes: [
      "id",
      "uuid",
      "queueId",
      "isGroup",
      "channel",
      "status",
      "contactId",
      "useIntegration",
      "lastMessage",
      "updatedAt",
      "unreadMessages",
      "companyId",
      "whatsappId",
      "imported",
      "lgpdAcceptedAt",
      "amountUsedBotQueues",
      "integrationId",
      "userId",
      "amountUsedBotQueuesNPS",
      "lgpdSendMessageAt",
      "isBot",
      "flowStopped"
    ],
    include: [
      { model: Queue, as: "queue" },
      { model: User, as: "user" },
      { model: Contact, as: "contact", include: ["tags", "extraInfo"] },
      { model: Whatsapp, as: "whatsapp" },
      { model: Tag, as: "tags" }
    ]
  });

  // Se ticket estava fechado e mensagem não é do sistema, reabrir
  if (!msg.key.fromMe && ticket.status === "closed") {
    await ticket.update({ status: "pending" });
    await ticket.reload({
      attributes: [
        "id",
        "uuid",
        "queueId",
        "isGroup",
        "channel",
        "status",
        "contactId",
        "useIntegration",
        "lastMessage",
        "updatedAt",
        "unreadMessages",
        "companyId",
        "whatsappId",
        "imported",
        "lgpdAcceptedAt",
        "amountUsedBotQueues",
        "integrationId",
        "userId",
        "amountUsedBotQueuesNPS",
        "lgpdSendMessageAt",
        "isBot",
        "flowStopped"
      ],
      include: [
        { model: Queue, as: "queue" },
        { model: User, as: "user" },
        { model: Contact, as: "contact", include: ["tags", "extraInfo"] },
        { model: Whatsapp, as: "whatsapp" },
        { model: Tag, as: "tags" }
      ]
    });
  }

  // Emitir evento ticket sempre após criar mensagem (para atualizar unreadMessages no frontend)
  if (!ticket.imported) {
    // Garantir que unreadMessages está presente no objeto emitido
    const ticketData = {
      ...ticket.toJSON(),
      unreadMessages: ticket.unreadMessages ?? 0
    };
    
    io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
      action: "update",
      ticket: ticketData,
      ticketId: ticket.id
    });
  }
};

const handleReactionMessage = async (
  msg: proto.IWebMessageInfo,
  wbot: Session,
  companyId: number
): Promise<boolean> => {
  if (
    getTypeMessage(msg) !== "reactionMessage" ||
    !msg.message?.reactionMessage
  ) {
    return false;
  }

  try {
    const originalMessageId = msg.message.reactionMessage.key.id;
    const reaction = msg.message.reactionMessage.text || "";

    logger.debug({
      originalMessageId,
      reaction,
      reactionMessageKey: msg.message.reactionMessage.key,
      fromMe: msg.key.fromMe
    }, '❤️ Processando mensagem de reação');

    if (originalMessageId) {
      // Buscar mensagem original pelo wid (WhatsApp ID)
      // A mensagem pode ter quotedMsgId, mas isso não afeta a busca
      let originalMessage = await Message.findOne({
        where: { wid: originalMessageId },
        include: [
          {
            model: Ticket,
            as: "ticket",
            where: { companyId: companyId },
            include: ["contact"]
          }
        ]
      });

      // Se não encontrou, tentar busca mais ampla (pode ser mensagem antiga ou com ID diferente)
      if (!originalMessage) {
        logger.debug({
          originalMessageId,
          companyId
        }, '⚠️ Mensagem original não encontrada na primeira busca, tentando busca ampla');
        
        // Estratégia 1: Tentar buscar sem filtro de companyId (caso seja mensagem compartilhada)
        originalMessage = await Message.findOne({
          where: { wid: originalMessageId },
          include: [
            {
              model: Ticket,
              as: "ticket",
              include: ["contact"]
            }
          ]
        });

        // Estratégia 2: Se ainda não encontrou, tentar buscar por remoteJid + timestamp aproximado
        if (!originalMessage && msg.message.reactionMessage.key.remoteJid) {
          const remoteJid = msg.message.reactionMessage.key.remoteJid;
          const reactionTimestamp = msg.messageTimestamp ? Number(msg.messageTimestamp) * 1000 : null;
          
          // Buscar mensagens próximas ao timestamp da reação (dentro de 1 hora antes ou depois)
          if (reactionTimestamp) {
            const oneHourBefore = new Date(reactionTimestamp - 3600000);
            const oneHourAfter = new Date(reactionTimestamp + 3600000);
            
            originalMessage = await Message.findOne({
              where: {
                [Op.and]: [
                  { companyId: companyId },
                  { remoteJid: remoteJid },
                  { createdAt: { [Op.gte]: oneHourBefore, [Op.lte]: oneHourAfter } }
                ]
              },
              include: [
                {
                  model: Ticket,
                  as: "ticket",
                  where: { companyId: companyId },
                  include: ["contact"]
                }
              ],
              order: [["createdAt", "DESC"]]
            });
          }
        }
      }

      if (originalMessage) {
        logger.debug({
          originalMessageId,
          messageId: originalMessage.id,
          reaction,
          hasQuotedMsg: !!originalMessage.quotedMsgId,
          quotedMsgLoaded: !!originalMessage.quotedMsg
        }, '✅ Mensagem original encontrada, atualizando reação');

        await originalMessage.update({
          reaction: reaction
        });

        // Recarregar mensagem com todos os relacionamentos para enviar ao frontend
        await originalMessage.reload({
          include: [
            "contact",
            {
              model: Ticket,
              as: "ticket",
              include: ["contact"]
            },
            {
              model: Message,
              as: "quotedMsg",
              include: ["contact"]
            }
          ]
        });

        const io = getIO();
        const ticket = originalMessage.ticket;

        io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
          action: "update",
          message: {
            ...originalMessage.toJSON(),
            reaction
          }
        });

        io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
          action: "update",
          ticket
        });

        logger.debug({
          originalMessageId,
          messageId: originalMessage.id,
          reaction
        }, '✅ Reação processada e emitida com sucesso');

        return true;
      } else {
        // Reduzir log level para debug - é situação esperada em alguns casos
        logger.debug({
          originalMessageId,
          companyId,
          remoteJid: msg.message.reactionMessage.key.remoteJid
        }, '⚠️ Mensagem original não encontrada para reação após todas as tentativas');
      }
    } else {
      logger.warn({
        reactionMessage: msg.message.reactionMessage
      }, '⚠️ Reação sem originalMessageId');
    }
  } catch (err) {
    logger.error({
      error: err.message,
      stack: err.stack,
      originalMessageId: msg.message?.reactionMessage?.key?.id
    }, '❌ Erro ao processar mensagem de reação');
    Sentry.captureException(err);
  }

  return false;
};

const isValidMsg = (msg: proto.IWebMessageInfo): boolean => {
  if (!msg || !msg.key) {
    return false;
  }

  if (msg.key.remoteJid === "status@broadcast") return false;
  
  try {
    const msgType = getTypeMessage(msg);
    if (!msgType) {
      // Log apenas uma vez por tipo de mensagem desconhecido para evitar spam
      const msgKey = msg.key?.id || 'unknown';
      logger.debug(
        {
          messageId: msgKey,
          remoteJid: msg.key?.remoteJid,
          hasMessage: !!msg.message,
          messageKeys: msg.message ? Object.keys(msg.message) : []
        },
        'isValidMsg: Tipo de mensagem não determinado - mensagem pode ser de tipo não suportado ou estrutura incompatível'
      );
      return false;
    }

    // Tipos de sistema do WhatsApp - não devem ser processados
    // Retornar false silenciosamente para evitar warnings
    if (msgType === "senderKeyDistributionMessage" || 
        msgType === "pinInChatMessage") {
      return false;
    }

    if (msgType === "associatedChildMessage") {
      try {
        logger.debug(
          `[WPP][MSG][skip][associatedChild] id=${msg?.key?.id} remoteJid=${msg?.key?.remoteJid}`
        );
      } catch {}
      return false;
    }

    const ifType =
      msgType === "conversation" ||
      msgType === "extendedTextMessage" ||
      msgType === "audioMessage" ||
      msgType === "videoMessage" ||
      msgType === "imageMessage" ||
      msgType === "documentMessage" ||
      msgType === "stickerMessage" ||
      msgType === "lottieStickerMessage" ||
      msgType === "associatedChildMessage" ||
      (msgType as any) === "albumMessage" ||
      msgType === "buttonsResponseMessage" ||
      msgType === "buttonsMessage" ||
      msgType === "messageContextInfo" ||
      msgType === "locationMessage" ||
      msgType === "liveLocationMessage" ||
      msgType === "contactMessage" ||
      msgType === "voiceMessage" ||
      msgType === "mediaMessage" ||
      msgType === "contactsArrayMessage" ||
      msgType === "reactionMessage" ||
      msgType === "ephemeralMessage" ||
      msgType === "protocolMessage" ||
      msgType === "listResponseMessage" ||
      msgType === "listMessage" ||
      msgType === "viewOnceMessage" ||
      msgType === "documentWithCaptionMessage" ||
      msgType === "viewOnceMessageV2" ||
      msgType === "editedMessage" ||
      msgType === "advertisingMessage" ||
      msgType === "templateMessage" ||
      msgType === "highlyStructuredMessage";

    if (!ifType) {
      // Reduzir ruído nos logs: apenas logar tipos realmente desconhecidos
      // Tipos de sistema conhecidos não devem gerar warnings
      if (msgType && 
          msgType !== "null" && 
          msgType !== "senderKeyDistributionMessage" && 
          msgType !== "pinInChatMessage") {
        logger.debug(
          `Tipo de mensagem não suportado em isValidMsg: ${msgType} (ID: ${msg.key?.id || 'unknown'})`
        );
        Sentry.setExtra("Mensagem", { BodyMsg: msg.message, msg, msgType });
        Sentry.captureException(new Error("Novo Tipo de Mensagem em isValidMsg"));
      }
    }

    return !!ifType;
  } catch (error) {
    Sentry.setExtra("Error isValidMsg", { msg });
    Sentry.captureException(error);
  }
};

const sendDialogflowAwswer = async (
  wbot: Session,
  ticket: Ticket,
  msg: WAMessage,
  contact: Contact,
  inputAudio: string | undefined,
  companyId: number,
  queueIntegration: QueueIntegrations
) => {
  const session = await createDialogflowSessionWithModel(queueIntegration);

  if (session === undefined) {
    return;
  }

  wbot.presenceSubscribe(contact.remoteJid);
  await delay(500);

  let dialogFlowReply = await queryDialogFlow(
    session,
    queueIntegration.projectName,
    contact.remoteJid,
    getBodyMessage(msg),
    queueIntegration.language,
    inputAudio
  );

  if (!dialogFlowReply) {
    wbot.sendPresenceUpdate("composing", contact.remoteJid);

    const bodyDuvida = formatBody(
      `\u200e*${queueIntegration?.name}:* Não consegui entender sua dúvida.`
    );

    await delay(1000);

    await wbot.sendPresenceUpdate("paused", contact.remoteJid);

    const sentMessage = await wbot.sendMessage(`${contact.number}@c.us`, {
      text: bodyDuvida
    });

    await verifyMessage(sentMessage, ticket, contact);
    return;
  }

  if (dialogFlowReply.endConversation) {
    await ticket.update({
      contactId: ticket.contact.id,
      useIntegration: false
    });
  }

  const image = dialogFlowReply.parameters.image?.stringValue ?? undefined;

  const react = dialogFlowReply.parameters.react?.stringValue ?? undefined;

  const audio = dialogFlowReply.encodedAudio.toString("base64") ?? undefined;

  wbot.sendPresenceUpdate("composing", contact.remoteJid);
  await delay(500);

  let lastMessage;

  for (let message of dialogFlowReply.responses) {
    lastMessage = message.text.text[0] ? message.text.text[0] : lastMessage;
  }
  for (let message of dialogFlowReply.responses) {
    if (message.text) {
      await sendDelayedMessages(
        wbot,
        ticket,
        contact,
        message.text.text[0],
        lastMessage,
        audio,
        queueIntegration
      );
    }
  }
};

async function sendDelayedMessages(
  wbot: Session,
  ticket: Ticket,
  contact: Contact,
  message: string,
  lastMessage: string,
  audio: string | undefined,
  queueIntegration: QueueIntegrations
) {
  const companyId = ticket.companyId;
  const whatsapp = await ShowWhatsAppService(wbot.id!, companyId);
  const farewellMessage = whatsapp.farewellMessage.replace(/[_*]/g, "");

  const sentMessage = await wbot.sendMessage(`${contact.number}@c.us`, {
    text: `\u200e*${queueIntegration?.name}:* ` + message
  });

  await verifyMessage(sentMessage, ticket, contact);
  if (message != lastMessage) {
    await delay(500);
    wbot.sendPresenceUpdate("composing", contact.remoteJid);
  } else if (audio) {
    wbot.sendPresenceUpdate("recording", contact.remoteJid);
    await delay(500);

    if (farewellMessage && message.includes(farewellMessage)) {
      await delay(1000);
      setTimeout(async () => {
        await ticket.update({
          contactId: ticket.contact.id,
          useIntegration: true
        });
        await UpdateTicketService({
          ticketId: ticket.id,
          ticketData: { status: "closed" },
          companyId: companyId
        });
      }, 3000);
    }
  }
}

const verifyQueue = async (
  wbot: Session,
  msg: proto.IWebMessageInfo,
  ticket: Ticket,
  contact: Contact,
  settings?: any,
  ticketTraking?: TicketTraking
) => {
  const companyId = ticket.companyId;
  const {
    queues,
    greetingMessage,
    maxUseBotQueues,
    timeUseBotQueues,
    complationMessage
  } = await ShowWhatsAppService(wbot.id!, companyId);

  let chatbot = false;

  if (queues.length === 1) {
    chatbot = queues[0]?.chatbots.length > 1;
  }

  const enableQueuePosition = settings?.sendQueuePosition === "enabled";

  if (queues.length === 1 && !chatbot) {
    const sendGreetingMessageOneQueues =
      settings?.sendGreetingMessageOneQueues === "enabled" || false;

    if (!msg.key.fromMe && !ticket.isGroup && queues[0].integrationId) {
      const integrations = await ShowQueueIntegrationService(
        queues[0].integrationId,
        companyId
      );

      await handleMessageIntegration(
        msg,
        wbot,
        companyId,
        integrations,
        ticket
      );

      if (msg.key.fromMe) {
        await ticket.update({
          typebotSessionTime: moment().toDate(),
          useIntegration: true,
          integrationId: integrations.id
        });
      } else {
        await ticket.update({
          useIntegration: true,
          integrationId: integrations.id
        });
      }

      // return;
    }

    if (greetingMessage.length > 1 && sendGreetingMessageOneQueues) {
      const body = formatBody(`${greetingMessage}`, ticket);

      if (ticket.whatsapp.greetingMediaAttachment !== null) {
        const filePath = path.resolve(
          "public",
          `company${companyId}`,
          ticket.whatsapp.greetingMediaAttachment
        );

        const fileExists = fs.existsSync(filePath);

        if (fileExists) {
          const messagePath = ticket.whatsapp.greetingMediaAttachment;
          const optionsMsg = await getMessageOptions(
            messagePath,
            filePath,
            String(companyId),
            body
          );
          const debouncedSentgreetingMediaAttachment = debounce(
            async () => {
              const sentMessage = await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                { ...optionsMsg }
              );

              await verifyMediaMessage(
                sentMessage,
                ticket,
                contact,
                ticketTraking,
                false,
                false,
                wbot
              );
            },
            1000,
            ticket.id
          );
          debouncedSentgreetingMediaAttachment();
        } else {
          await wbot.sendMessage(
            `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,
            {
              text: body
            }
          );
        }
      } else {
        await wbot.sendMessage(
          `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,
          {
            text: body
          }
        );
      }
    }

    if (!isNil(queues[0].fileListId)) {
      try {
        const publicFolder = path.resolve(
          __dirname,
          "..",
          "..",
          "..",
          "public"
        );

        const files = await ShowFileService(
          queues[0].fileListId,
          ticket.companyId
        );

        const folder = path.resolve(
          publicFolder,
          `company${ticket.companyId}`,
          "fileList",
          String(files.id)
        );

        for (const [index, file] of files.options.entries()) {
          const mediaSrc = {
            fieldname: "medias",
            originalname: file.path,
            encoding: "7bit",
            mimetype: file.mediaType,
            filename: file.path,
            path: path.resolve(folder, file.path)
          } as Express.Multer.File;

          await SendWhatsAppMedia({
            media: mediaSrc,
            ticket,
            body: file.name,
            isPrivate: false,
            isForwarded: false
          });
        }
      } catch (error) {
        logger.info(error);
      }
    }

    if (queues[0].closeTicket) {
      await UpdateTicketService({
        ticketData: {
          status: "closed",
          queueId: queues[0].id,
          sendFarewellMessage: false
        },
        ticketId: ticket.id,
        companyId
      });

      return;
    } else {
      await UpdateTicketService({
        ticketData: {
          queueId: queues[0].id,
          status: ticket.status === "lgpd" ? "pending" : ticket.status
        },
        ticketId: ticket.id,
        companyId
      });
    }

    const count = await Ticket.findAndCountAll({
      where: {
        userId: null,
        status: "pending",
        companyId,
        queueId: queues[0].id,
        isGroup: false
      }
    });

    if (enableQueuePosition) {
      const qtd = count.count === 0 ? 1 : count.count;
      const msgFila = `${settings?.sendQueuePositionMessage || ""} *${qtd}*`;
      const bodyFila = formatBody(`${msgFila}`, ticket);
      const debouncedSentMessagePosicao = debounce(
        async () => {
          await wbot.sendMessage(
            `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,
            {
              text: bodyFila
            }
          );
        },
        3000,
        ticket.id
      );
      debouncedSentMessagePosicao();
    }

    return;
  }

  if (contact.disableBot) {
    return;
  }

  let selectedOption = "";

  if (ticket.status !== "lgpd") {
    selectedOption =
      msg?.message?.buttonsResponseMessage?.selectedButtonId ||
      msg?.message?.listResponseMessage?.singleSelectReply.selectedRowId ||
      getBodyMessage(msg);
  } else {
    if (!isNil(ticket.lgpdAcceptedAt))
      await ticket.update({
        status: "pending"
      });

    await ticket.reload();
  }

  if (String(selectedOption).toLocaleLowerCase() == "sair") {
    const ticketData = {
      isBot: false,
      status: "closed",
      maxUseBotQueues: 0
    };

    await ticket.update(ticketData);

    if (complationMessage) {
      await SendWhatsAppMessage({ body: complationMessage, ticket });
    }

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
      action: "delete",
      ticketId: ticket.id
    });
    return;
  }

  let choosenQueue =
    chatbot && queues.length === 1
      ? queues[+selectedOption]
      : queues[+selectedOption - 1];

  const typeBot = settings?.chatBotType || "text";

  let randomUserId;

  if (choosenQueue) {
    try {
      const userQueue = await ListUserQueueServices(choosenQueue.id);

      if (userQueue.userId > -1) {
        randomUserId = userQueue.userId;
      }
    } catch (error) {
      logger.error(error);
    }
  }

  const botText = async () => {
    if (choosenQueue || (queues.length === 1 && chatbot)) {
      if (queues.length === 1) choosenQueue = queues[0];
      const queue = await Queue.findByPk(choosenQueue.id);

      if (ticket.isOutOfHour === false && ticketTraking.chatbotAt !== null) {
        await ticketTraking.update({
          chatbotAt: null
        });
        await ticket.update({
          amountUsedBotQueues: 0
        });
      }

      let currentSchedule;

      if (settings?.scheduleType === "queue") {
        currentSchedule = await VerifyCurrentSchedule(companyId, queue.id, 0);
      }

      if (
        settings?.scheduleType === "queue" &&
        ticket.status !== "open" &&
        !isNil(currentSchedule) &&
        (ticket.amountUsedBotQueues < maxUseBotQueues ||
          maxUseBotQueues === 0) &&
        (!currentSchedule || currentSchedule.inActivity === false) &&
        (!ticket.isGroup || ticket.whatsapp?.groupAsTicket === "enabled")
      ) {
        if (timeUseBotQueues !== "0") {
          let dataLimite = new Date();
          let Agora = new Date();

          if (ticketTraking.chatbotAt !== null) {
            dataLimite.setMinutes(
              ticketTraking.chatbotAt.getMinutes() + Number(timeUseBotQueues)
            );

            if (
              ticketTraking.chatbotAt !== null &&
              Agora < dataLimite &&
              timeUseBotQueues !== "0" &&
              ticket.amountUsedBotQueues !== 0
            ) {
              return;
            }
          }
          await ticketTraking.update({
            chatbotAt: null
          });
        }

        const outOfHoursMessage = queue.outOfHoursMessage;

        if (outOfHoursMessage !== "") {
          const body = formatBody(`${outOfHoursMessage}`, ticket);

          const debouncedSentMessage = debounce(
            async () => {
              await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                {
                  text: body
                }
              );
            },
            1000,
            ticket.id
          );
          debouncedSentMessage();
        }
        await ticket.update({
          queueId: queue.id,
          isOutOfHour: true,
          amountUsedBotQueues: ticket.amountUsedBotQueues + 1
        });
        return;
      }

      await UpdateTicketService({
        ticketData: { amountUsedBotQueues: 0, queueId: choosenQueue.id },
        ticketId: ticket.id,
        companyId
      });

      if (choosenQueue.chatbots.length > 0 && !ticket.isGroup) {
        let options = "";
        choosenQueue.chatbots.forEach((chatbot, index) => {
          options += `*[ ${index + 1} ]* - ${chatbot.name}\n`;
        });

        const body = formatBody(
          `\u200e${choosenQueue.greetingMessage}\n\n${options}\n*[ # ]* Voltar para o menu principal\n*[ Sair ]* Encerrar atendimento`,
          ticket
        );

        const sentMessage = await wbot.sendMessage(
          `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,

          {
            text: body
          }
        );

        await verifyMessage(sentMessage, ticket, contact, ticketTraking);

        if (settings?.settingsUserRandom === "enabled") {
          await UpdateTicketService({
            ticketData: { userId: randomUserId },
            ticketId: ticket.id,
            companyId
          });
        }
      }

      if (
        !choosenQueue.chatbots.length &&
        choosenQueue.greetingMessage.length !== 0
      ) {
        const body = formatBody(
          `\u200e${choosenQueue.greetingMessage}`,
          ticket
        );
        const sentMessage = await wbot.sendMessage(
          `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,
          {
            text: body
          }
        );

        await verifyMessage(sentMessage, ticket, contact, ticketTraking);
      }

      if (!msg.key.fromMe && !ticket.isGroup && choosenQueue?.integrationId) {
        const integrations = await ShowQueueIntegrationService(
          choosenQueue.integrationId,
          companyId
        );

        await handleMessageIntegration(
          msg,
          wbot,
          companyId,
          integrations,
          ticket
        );

        if (msg.key.fromMe) {
          await ticket.update({
            typebotSessionTime: moment().toDate(),
            useIntegration: true,
            integrationId: integrations.id
          });
        } else {
          await ticket.update({
            useIntegration: true,
            integrationId: integrations.id
          });
        }
      }

      if (!isNil(choosenQueue.fileListId)) {
        try {
          const publicFolder = path.resolve(
            __dirname,
            "..",
            "..",
            "..",
            "public"
          );

          const files = await ShowFileService(
            choosenQueue.fileListId,
            ticket.companyId
          );

          const folder = path.resolve(
            publicFolder,
            `company${ticket.companyId}`,
            "fileList",
            String(files.id)
          );

          for (const [index, file] of files.options.entries()) {
            const mediaSrc = {
              fieldname: "medias",
              originalname: file.path,
              encoding: "7bit",
              mimetype: file.mediaType,
              filename: file.path,
              path: path.resolve(folder, file.path)
            } as Express.Multer.File;

            const sentMessage = await SendWhatsAppMedia({
              media: mediaSrc,
              ticket,
              body: `\u200e${file.name}`,
              isPrivate: false,
              isForwarded: false
            });

            await verifyMediaMessage(
              sentMessage,
              ticket,
              ticket.contact,
              ticketTraking,
              false,
              false,
              wbot
            );
          }
        } catch (error) {
          logger.info(error);
        }
      }

      await delay(4000);

      if (choosenQueue.closeTicket) {
        try {
          await UpdateTicketService({
            ticketData: {
              status: "closed",
              queueId: choosenQueue.id,
              sendFarewellMessage: false
            },
            ticketId: ticket.id,
            companyId
          });
        } catch (error) {
          logger.info(error);
        }

        return;
      }

      await CreateLogTicketService({
        ticketId: ticket.id,
        type: "queue",
        queueId: choosenQueue.id
      });
    } else {
      if (ticket.isGroup) return;

      if (
        maxUseBotQueues &&
        maxUseBotQueues !== 0 &&
        ticket.amountUsedBotQueues >= maxUseBotQueues
      ) {
        return;
      }

      if (timeUseBotQueues !== "0") {
        let dataLimite = new Date();
        let Agora = new Date();

        if (ticketTraking.chatbotAt !== null) {
          dataLimite.setMinutes(
            ticketTraking.chatbotAt.getMinutes() + Number(timeUseBotQueues)
          );

          if (
            ticketTraking.chatbotAt !== null &&
            Agora < dataLimite &&
            timeUseBotQueues !== "0" &&
            ticket.amountUsedBotQueues !== 0
          ) {
            return;
          }
        }
        await ticketTraking.update({
          chatbotAt: null
        });
      }

      wbot.presenceSubscribe(contact.remoteJid);

      let options = "";

      wbot.sendPresenceUpdate("composing", contact.remoteJid);

      queues.forEach((queue, index) => {
        options += `*[ ${index + 1} ]* - ${queue.name}\n`;
      });
      options += `\n*[ Sair ]* - Encerrar atendimento`;

      const body = formatBody(`\u200e${greetingMessage}\n\n${options}`, ticket);

      await CreateLogTicketService({
        ticketId: ticket.id,
        type: "chatBot"
      });

      await delay(1000);

      await wbot.sendPresenceUpdate("paused", contact.remoteJid);

      if (ticket.whatsapp.greetingMediaAttachment !== null) {
        const filePath = path.resolve(
          "public",
          `company${companyId}`,
          ticket.whatsapp.greetingMediaAttachment
        );

        const fileExists = fs.existsSync(filePath);
        if (fileExists) {
          const messagePath = ticket.whatsapp.greetingMediaAttachment;
          const optionsMsg = await getMessageOptions(
            messagePath,
            filePath,
            String(companyId),
            body
          );

          const debouncedSentgreetingMediaAttachment = debounce(
            async () => {
              let sentMessage = await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                { ...optionsMsg }
              );

              await verifyMediaMessage(
                sentMessage,
                ticket,
                contact,
                ticketTraking,
                false,
                false,
                wbot
              );
            },
            1000,
            ticket.id
          );
          debouncedSentgreetingMediaAttachment();
        } else {
          const debouncedSentMessage = debounce(
            async () => {
              const sentMessage = await wbot.sendMessage(
                `${contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                {
                  text: body
                }
              );

              await verifyMessage(sentMessage, ticket, contact, ticketTraking);
            },
            1000,
            ticket.id
          );
          debouncedSentMessage();
        }
        await UpdateTicketService({
          ticketData: { amountUsedBotQueues: ticket.amountUsedBotQueues + 1 },
          ticketId: ticket.id,
          companyId
        });

        return;
      } else {
        const debouncedSentMessage = debounce(
          async () => {
            const sentMessage = await wbot.sendMessage(
              `${contact.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`,
              {
                text: body
              }
            );

            await verifyMessage(sentMessage, ticket, contact, ticketTraking);
          },
          1000,
          ticket.id
        );

        await UpdateTicketService({
          ticketData: { amountUsedBotQueues: ticket.amountUsedBotQueues + 1 },
          ticketId: ticket.id,
          companyId
        });

        debouncedSentMessage();
      }
    }
  };

  if (typeBot === "text") {
    return botText();
  }

  if (typeBot === "button" && queues.length > 3) {
    return botText();
  }
};

export const verifyRating = (ticketTraking: TicketTraking) => {
  if (
    ticketTraking &&
    ticketTraking.finishedAt === null &&
    ticketTraking.closedAt !== null &&
    ticketTraking.userId !== null &&
    ticketTraking.ratingAt === null
  ) {
    return true;
  }
  return false;
};

export const handleRating = async (
  rate: number,
  ticket: Ticket,
  ticketTraking: TicketTraking
) => {
  const io = getIO();
  const companyId = ticket.companyId;

  const { complationMessage } = await ShowWhatsAppService(
    ticket.whatsappId,

    companyId
  );

  let finalRate = rate;

  if (rate < 0) {
    finalRate = 0;
  }
  if (rate > 10) {
    finalRate = 10;
  }

  await UserRating.create({
    ticketId: ticketTraking.ticketId,
    companyId: ticketTraking.companyId,
    userId: ticketTraking.userId,
    rate: finalRate
  });

  if (
    !isNil(complationMessage) &&
    complationMessage !== "" &&
    !ticket.isGroup
  ) {
    const body = formatBody(`\u200e${complationMessage}`, ticket);
    if (ticket.channel === "whatsapp") {
      const msg = await SendWhatsAppMessage({ body, ticket });

      await verifyMessage(msg, ticket, ticket.contact, ticketTraking);
    }

    if (["facebook", "instagram"].includes(ticket.channel)) {
      await sendFaceMessage({ body, ticket });
    }
  }

  await ticket.update({
    isBot: false,
    status: "closed",
    amountUsedBotQueuesNPS: 0
  });

  await CreateLogTicketService({
    userId: ticket.userId,
    queueId: ticket.queueId,
    ticketId: ticket.id,
    type: "closed"
  });

  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "delete",
    ticket,
    ticketId: ticket.id
  });

  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "update",
    ticket,
    ticketId: ticket.id
  });
};

const sanitizeName = (name: string): string => {
  let sanitized = name.split(" ")[0];
  sanitized = sanitized.replace(/[^a-zA-Z0-9]/g, "");
  return sanitized.substring(0, 60);
};

const deleteFileSync = (path: string): void => {
  try {
    fs.unlinkSync(path);
  } catch (error) {
    logger.error("Erro ao deletar o arquivo:", error);
  }
};

const convertTextToSpeechAndSaveToFile = (
  text: string,
  filename: string,
  subscriptionKey: string,
  serviceRegion: string,
  voice: string = "pt-BR-FabioNeural",
  audioToFormat: string = "mp3"
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const speechConfig = SpeechConfig.fromSubscription(
      subscriptionKey,
      serviceRegion
    );
    speechConfig.speechSynthesisVoiceName = voice;
    const audioConfig = AudioConfig.fromAudioFileOutput(`${filename}.wav`);
    const synthesizer = new SpeechSynthesizer(speechConfig, audioConfig);
    synthesizer.speakTextAsync(
      text,
      result => {
        if (result) {
          convertWavToAnotherFormat(
            `${filename}.wav`,
            `${filename}.${audioToFormat}`,
            audioToFormat
          )
            .then(output => {
              resolve();
            })
            .catch(error => {
              logger.error(error);
              reject(error);
            });
        } else {
          reject(new Error("No result from synthesizer"));
        }
        synthesizer.close();
      },
      error => {
        logger.error(`Error: ${error}`);
        synthesizer.close();
        reject(error);
      }
    );
  });
};

const convertWavToAnotherFormat = (
  inputPath: string,
  outputPath: string,
  toFormat: string
) => {
  return new Promise((resolve, reject) => {
    ffmpeg()
      .input(inputPath)
      .toFormat(toFormat)
      .on("end", () => resolve(outputPath))
      .on("error", (err: { message: any }) =>
        reject(new Error(`Error converting file: ${err.message}`))
      )
      .save(outputPath);
  });
};

const keepOnlySpecifiedChars = (str: string) => {
  return str.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚâêîôûÂÊÎÔÛãõÃÕçÇ!?.,;:\s]/g, "");
};

const handleOpenAi = async (
  msg: proto.IWebMessageInfo,
  wbot: Session,
  ticket: Ticket,
  contact: Contact,
  mediaSent: Message | undefined,
  ticketTraking: TicketTraking
): Promise<void> => {
  if (contact.disableBot) {
    return;
  }
  const bodyMessage = getBodyMessage(msg);
  if (!bodyMessage) return;
  const { prompt } = await ShowWhatsAppService(wbot.id, ticket.companyId);

  if (!prompt) return;

  if (msg.messageStubType) return;

  const publicFolder: string = path.resolve(
    __dirname,
    "..",
    "..",
    "..",
    "public",
    `company${ticket.companyId}`
  );

  let openai: OpenAI | any;
  const openAiIndex = sessionsOpenAi.findIndex(s => s.id === ticket.id);

  if (openAiIndex === -1) {
    openai = new OpenAI({ apiKey: prompt.apiKey });
    openai.id = ticket.id;
    sessionsOpenAi.push(openai);
  } else {
    openai = sessionsOpenAi[openAiIndex];
  }

  const messages = await Message.findAll({
    where: { ticketId: ticket.id },
    order: [["createdAt", "ASC"]],
    limit: prompt.maxMessages
  });

  const promptSystem = `Nas respostas utilize o nome ${sanitizeName(
    contact.name || "Amigo(a)"
  )} para identificar o cliente.\nSua resposta deve usar no máximo ${
    prompt.maxTokens
  } tokens e cuide para não truncar o final.\nSempre que possível, mencione o nome dele para ser mais personalizado o atendimento e mais educado. Quando a resposta requer uma transferência para o setor de atendimento, comece sua resposta com 'Ação: Transferir para o setor de atendimento'.\n
  ${prompt.prompt}\n`;

  let messagesOpenAi = [];

  if (msg.message?.conversation || msg.message?.extendedTextMessage?.text) {
    messagesOpenAi = [];
    messagesOpenAi.push({ role: "system", content: promptSystem });
    for (let i = 0; i < Math.min(prompt.maxMessages, messages.length); i++) {
      const message = messages[i];
      if (
        message.mediaType === "conversation" ||
        message.mediaType === "extendedTextMessage"
      ) {
        if (message.fromMe) {
          messagesOpenAi.push({ role: "assistant", content: message.body });
        } else {
          messagesOpenAi.push({ role: "user", content: message.body });
        }
      }
    }
    messagesOpenAi.push({ role: "user", content: bodyMessage! });

    const chat = await openai.chat.completions.create({
      model: "gpt-3.5-turbo-1106",
      messages: messagesOpenAi,
      max_tokens: prompt.maxTokens,
      temperature: prompt.temperature
    });

    let response = chat.choices[0].message?.content;

    if (response?.includes("Ação: Transferir para o setor de atendimento")) {
      await transferQueue(prompt.queueId, ticket, contact);
      response = response
        .replace("Ação: Transferir para o setor de atendimento", "")
        .trim();
    }

    if (prompt.voice === "texto") {
      const sentMessage = await wbot.sendMessage(msg.key.remoteJid!, {
        text: `\u200e${response!}`
      });
      await verifyMessage(sentMessage!, ticket, contact);
    } else {
      const fileNameWithOutExtension = `${ticket.id}_${Date.now()}`;
      convertTextToSpeechAndSaveToFile(
        keepOnlySpecifiedChars(response!),
        `${publicFolder}/${fileNameWithOutExtension}`,
        prompt.voiceKey,
        prompt.voiceRegion,
        prompt.voice,
        "mp3"
      ).then(async () => {
        try {
          const sendMessage = await wbot.sendMessage(msg.key.remoteJid!, {
            audio: { url: `${publicFolder}/${fileNameWithOutExtension}.mp3` },
            mimetype: "audio/mpeg",
            ptt: true
          });
          await verifyMediaMessage(
            sendMessage!,
            ticket,
            contact,
            ticketTraking,
            false,
            false,
            wbot
          );
          deleteFileSync(`${publicFolder}/${fileNameWithOutExtension}.mp3`);
          deleteFileSync(`${publicFolder}/${fileNameWithOutExtension}.wav`);
        } catch (error) {
          logger.error(`Erro para responder com audio: ${error}`);
        }
      });
    }
  } else if (msg.message?.audioMessage) {
    const mediaUrl = mediaSent!.mediaUrl!.split("/").pop();
    const file = fs.createReadStream(`${publicFolder}/${mediaUrl}`) as any;

    const transcription = await openai.audio.transcriptions.create({
      model: "whisper-1",
      file: file
    });

    messagesOpenAi = [];
    messagesOpenAi.push({ role: "system", content: promptSystem });
    for (let i = 0; i < Math.min(prompt.maxMessages, messages.length); i++) {
      const message = messages[i];
      if (
        message.mediaType === "conversation" ||
        message.mediaType === "extendedTextMessage"
      ) {
        if (message.fromMe) {
          messagesOpenAi.push({ role: "assistant", content: message.body });
        } else {
          messagesOpenAi.push({ role: "user", content: message.body });
        }
      }
    }
    messagesOpenAi.push({ role: "user", content: transcription.text });
    const chat = await openai.chat.completions.create({
      model: "gpt-3.5-turbo-1106",
      messages: messagesOpenAi,
      max_tokens: prompt.maxTokens,
      temperature: prompt.temperature
    });
    let response = chat.choices[0].message?.content;

    if (response?.includes("Ação: Transferir para o setor de atendimento")) {
      await transferQueue(prompt.queueId, ticket, contact);
      response = response
        .replace("Ação: Transferir para o setor de atendimento", "")
        .trim();
    }
    if (prompt.voice === "texto") {
      const sentMessage = await wbot.sendMessage(msg.key.remoteJid!, {
        text: `\u200e${response!}`
      });
      await verifyMessage(sentMessage!, ticket, contact);
    } else {
      const fileNameWithOutExtension = `${ticket.id}_${Date.now()}`;
      convertTextToSpeechAndSaveToFile(
        keepOnlySpecifiedChars(response!),
        `${publicFolder}/${fileNameWithOutExtension}`,
        prompt.voiceKey,
        prompt.voiceRegion,
        prompt.voice,
        "mp3"
      ).then(async () => {
        try {
          const sendMessage = await wbot.sendMessage(msg.key.remoteJid!, {
            audio: { url: `${publicFolder}/${fileNameWithOutExtension}.mp3` },
            mimetype: "audio/mpeg",
            ptt: true
          });
          await verifyMediaMessage(
            sendMessage!,
            ticket,
            contact,
            ticketTraking,
            false,
            false,
            wbot
          );
          deleteFileSync(`${publicFolder}/${fileNameWithOutExtension}.mp3`);
          deleteFileSync(`${publicFolder}/${fileNameWithOutExtension}.wav`);
        } catch (error) {
          logger.error(`Erro para responder com audio: ${error}`);
        }
      });
    }
  }
  messagesOpenAi = [];
};

const transferQueue = async (
  queueId: number,
  ticket: Ticket,
  contact: Contact
): Promise<void> => {
  await UpdateTicketService({
    ticketData: { queueId: queueId },
    ticketId: ticket.id,
    companyId: ticket.companyId
  });
};

export const handleMessageIntegration = async (
  msg: proto.IWebMessageInfo,
  wbot: Session,
  companyId: number,
  queueIntegration: QueueIntegrations,
  ticket: Ticket
): Promise<void> => {
  const msgType = getTypeMessage(msg);

  if (ticket?.contact?.disableBot) {
    return;
  }

  if (queueIntegration.type === "n8n" || queueIntegration.type === "webhook") {
    if (queueIntegration?.urlN8N) {
      const options = {
        method: "POST",
        url: queueIntegration?.urlN8N,
        headers: {
          "Content-Type": "application/json"
        },
        json: msg
      };
      try {
        request(options, function (error, response) {
          if (error) {
            throw new Error(error);
          } else {
            logger.info(response.body);
          }
        });
      } catch (error) {
        throw new Error(error);
      }
    }
  } else if (queueIntegration.type === "dialogflow") {
    let inputAudio: string | undefined;

    if (msgType === "audioMessage") {
      let filename = `${msg.messageTimestamp}.ogg`;
      readFile(
        join(
          __dirname,
          "..",
          "..",
          "..",
          "public",
          `company${companyId}`,
          filename
        ),
        "base64",
        (err, data) => {
          inputAudio = data;
          if (err) {
            logger.error(err);
          }
        }
      );
    } else {
      inputAudio = undefined;
    }

    const debouncedSentMessage = debounce(
      async () => {
        await sendDialogflowAwswer(
          wbot,
          ticket,
          msg,
          ticket.contact,
          inputAudio,
          companyId,
          queueIntegration
        );
      },
      500,
      ticket.id
    );
    debouncedSentMessage();
  } else if (queueIntegration.type === "typebot") {
    await typebotListener({ ticket, msg, wbot, typebot: queueIntegration });
  }
};

const getGroupMetadata = async (
  wbot: Session,
  jid: string
): Promise<GroupMetadata> => getGroupMetadataCached(wbot as any, jid);

export const handleMessage = async (
  msg: proto.IWebMessageInfo,
  wbot: Session,
  companyId: number,
  isImported: boolean = false
): Promise<void> => {
  const messageId = msg?.key?.id || "UNKNOWN";
  const remoteJid = msg?.key?.remoteJid || "";
  const isGroup = remoteJid?.endsWith("@g.us");
  
  logger.debug({ 
    messageId,
    remoteJid,
    fromMe: msg?.key?.fromMe,
    isGroup,
    whatsappId: wbot?.id,
    companyId,
    hasMessage: !!msg?.message,
    messageType: Object.keys(msg?.message || {})
  }, '📨 handleMessage START');
  
  if (!msg || !msg.key) {
    logger.error({ 
      messageId,
      remoteJid,
      whatsappId: wbot?.id,
      companyId,
      msg: JSON.stringify(msg)
    }, '❌ Mensagem inválida recebida - sem key');
    return;
  }
  
  if (!msg.key.id) {
    logger.error({ 
      remoteJid,
      whatsappId: wbot?.id,
      companyId,
      key: JSON.stringify(msg.key)
    }, '❌ Mensagem inválida recebida - sem key.id');
    return;
  }

  // Ignorar mensagens de broadcast/newsletter/status
  // NOTA: Status enviados pelo celular NÃO geram eventos no Baileys
  // Status enviados pelo sistema são salvos diretamente em SendWhatsAppStatus
  // Respostas a status têm remoteJid do cliente (não status@broadcast) e são processadas normalmente
  // Quando uma resposta a status chega, verifyQuotedMessage cria um placeholder se necessário
  if (
    remoteJid === "status@broadcast" ||
    remoteJid.endsWith("@newsletter") ||
    remoteJid.endsWith("@broadcast")
  ) {
    logger.debug({ 
      messageId: msg.key.id,
      remoteJid,
      fromMe: msg.key.fromMe
    }, '⏭️ Ignoring broadcast/newsletter/status message in handleMessage');
    return;
  }

  ensureOwnMessageFlags(msg, wbot);

  const fromQueue = (msg as any)._fromQueue === true;

  if (getTypeMessage(msg) === ("albumMessage" as any)) {
    try {
      const expectedImageCount =
        (msg as any)?.message?.albumMessage?.expectedImageCount || 0;
      const expectedVideoCount =
        (msg as any)?.message?.albumMessage?.expectedVideoCount || 0;
      const expectedTotal =
        Number(expectedImageCount || 0) + Number(expectedVideoCount || 0);
      const remoteJid = msg?.key?.remoteJid;
      const key = `${companyId}:${remoteJid}`;
      const ctx =
        (msg as any)?.message?.extendedTextMessage?.contextInfo ||
        (msg as any)?.message?.contextInfo ||
        {};
      const forwardedFlag = !!(
        ctx?.isForwarded ||
        ctx?.forwardingScore > 0 ||
        ctx?.forwardedNewsletterMessageInfo ||
        (msg as any)?.message?.forwardedMessageInfo
      );

      const initialState: AlbumState = {
        expected: expectedTotal > 0 ? expectedTotal : 0,
        collected: [],
        headerWid: msg?.key?.id,
        remoteJid,
        fromMe: !!msg?.key?.fromMe,
        companyId,
        createdAt: getTimestampMessage(msg.messageTimestamp),
        forwarded: forwardedFlag
      };
      ongoingAlbums.set(key, initialState);
      logger.debug(
        `AlbumMessage iniciado para ${key} -> esperado=${expectedTotal} (img=${expectedImageCount}, vid=${expectedVideoCount})`
      );
      if (expectedTotal === 0) {
        const alb = ongoingAlbums.get(key);
        if (alb?.timer) clearTimeout(alb.timer);
        alb.timer = setTimeout(
          () =>
            finalizeAlbum(
              key,
              msg.key.participant,
              getTimestampMessage(msg.messageTimestamp)
            ),
          2000
        );
        ongoingAlbums.set(key, alb);
      }
    } catch (e) {
      logger.error(`Falha ao iniciar albumMessage: ${e?.message || e}`);
    }
    return;
  }

  if (isImported) {
    addLogs({
      fileName: `processImportMessagesWppId${wbot.id}.txt`,
      text: `Importando Mensagem: ${JSON.stringify(
        msg,
        null,
        2
      )}>>>>>>>>>>>>>>>>>>>`
    });

    let wid = msg.key.id;
    let existMessage = await Message.findOne({
      where: { wid }
    });
    if (existMessage) {
      await new Promise(r => setTimeout(r, 150));
      return;
    } else {
      await new Promise(r =>
        setTimeout(r, parseInt(process.env.TIMEOUT_TO_IMPORT_MESSAGE) || 330)
      );
    }
  }

  if (!isValidMsg(msg)) {
    try {
      logger.debug(
        `[WPP][MSG][skip][invalid] id=${msg?.key?.id} type=${getTypeMessage(
          msg
        )} remoteJid=${msg?.key?.remoteJid}`
      );
    } catch {}
    return;
  }

  const isReaction = await handleReactionMessage(msg, wbot, companyId);
  if (isReaction) {
    try {
      logger.debug(
        `[WPP][MSG][skip][reaction] id=${msg?.key?.id} remoteJid=${msg?.key?.remoteJid}`
      );
    } catch {}
    return;
  }

  try {
    let msgContact: IMe;
    let groupContact: Contact | undefined;
    let queueId: number = null;
    let tagsId: number = null;
    let userId: number = null;

    const msgType = getTypeMessage(msg);
    const bodyMessage = getBodyMessage(msg);

    if (!msg.key.fromMe) {
      try {
        const msgId = msg.key.id;
        const messageExists = await Message.findOne({
          where: { wid: msgId }
        });

        if (messageExists) {
        } else {
          const msgType = getTypeMessage(msg);
          const hasMedia = [
            "imageMessage",
            "videoMessage",
            "audioMessage",
            "documentMessage",
            "stickerMessage",
            "documentWithCaptionMessage",
            "viewOnceMessage",
            "viewOnceMessageV2"
          ].includes(msgType);

          let mediaUrl = undefined;

          if (hasMedia) {
            try {
              const mediaInfo = await downloadMedia(msg, null, wbot);
              if (mediaInfo) {
                mediaUrl = mediaInfo.filename;
              }
            } catch (mediaError) {
              logger.error(`Erro ao baixar mídia: ${mediaError}`);
            }
          }

          const sender = getSenderMessage(msg, wbot);
          let contactId = null;
          let number = null;

          if (sender) {
            number = sender.split("@")[0];
            const contact = await Contact.findOne({
              where: { number, companyId }
            });

            if (contact) {
              contactId = contact.id;
            }
          }

          const isGroup = msg.key.remoteJid?.endsWith("@g.us");

          let groupContact = null;
          if (isGroup) {
            try {
              const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
              const msgGroupContact = {
                id: grupoMeta.id,
                name: grupoMeta.subject
              };
              groupContact = await verifyContact(
                msgGroupContact,
                wbot,
                companyId,
                false,
                msg
              );
            } catch (groupError) {
              logger.error(
                `Não foi possível obter metadados do grupo após várias tentativas: ${groupError.message}`
              );
              const groupId = msg.key.remoteJid;
              const msgGroupContact = {
                id: groupId,
                name: groupId.split("@")[0]
              };
              groupContact = await verifyContact(
                msgGroupContact,
                wbot,
                companyId,
                false,
                msg
              );
            }
          }

          let ticketId = null;
          if (contactId) {
            const whatsapp = await Whatsapp.findByPk(wbot.id as number);

            if (
              !isGroup ||
              (isGroup && whatsapp?.groupAsTicket === "enabled")
            ) {
              const ticket = await Ticket.findOne({
                where: {
                  status: {
                    [Op.or]: ["open", "pending", "group", "nps", "lgpd"]
                  },
                  contactId: groupContact ? groupContact.id : contactId,
                  companyId,
                  whatsappId: whatsapp.id
                },
                order: [["id", "DESC"]]
              });

              if (ticket) {
                ticketId = ticket.id;
              }
            } else {
            }
          }

          if (!fromQueue) {
            const msgForQueue = {
              ...msg,
              _fromQueue: true
            };

            try {
              const published = await publishMessage("incoming", {
                whatsappId: wbot.id as number,
                companyId,
                contactId,
                type: "incoming",
                body: bodyMessage || "",
                mediaUrl,
                timestamp: new Date(),
                messageId: msg.key.id,
                ticketId,
                isGroup,
                groupContact,
                originalMessage: msgForQueue
              });
              
              if (!published) {
                logger.error(
                  `❌ Falha ao publicar mensagem incoming no RabbitMQ. MessageId: ${msg.key.id}, WhatsappId: ${wbot.id}, CompanyId: ${companyId}, TicketId: ${ticketId}`
                );
                Sentry.captureMessage("Falha ao publicar mensagem incoming no RabbitMQ", {
                  level: "error" as any,
                  extra: { 
                    messageId: msg.key.id, 
                    whatsappId: wbot.id, 
                    companyId, 
                    ticketId,
                    remoteJid: msg.key.remoteJid
                  }
                });
                // Não lançar erro para não quebrar o fluxo, mas logar para investigação
              }
              
              try {
                logger.debug(
                  `[RabbitMQ][incoming] published ok id=${
                    msg?.key?.id
                  } group=${isGroup} contactId=${contactId || "-"} ticketId=${
                    ticketId || "-"
                  }`
                );
              } catch {}
              return;
            } catch (e) {
              try {
                logger.error(
                  `[RabbitMQ][incoming] falha ao publicar, processando localmente: ${
                    e?.message || e
                  }`
                );
              } catch {}
              (msg as any)._fromQueue = true;
            }
          }
        }
      } catch (error) {}
    }

    const hasMedia =
      msg.message?.imageMessage ||
      msg.message?.audioMessage ||
      msg.message?.videoMessage ||
      msg.message?.stickerMessage ||
      msg.message?.documentMessage ||
      msg.message?.documentWithCaptionMessage?.message?.documentMessage ||
      msg.message?.ephemeralMessage?.message?.audioMessage ||
      msg.message?.ephemeralMessage?.message?.documentMessage ||
      msg.message?.ephemeralMessage?.message?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.stickerMessage ||
      msg.message?.ephemeralMessage?.message?.imageMessage ||
      msg.message?.viewOnceMessage?.message?.imageMessage ||
      msg.message?.viewOnceMessage?.message?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.imageMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.videoMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.audioMessage ||
      msg.message?.ephemeralMessage?.message?.viewOnceMessage?.message
        ?.documentMessage ||
      msg.message?.documentWithCaptionMessage?.message?.documentMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.imageMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.documentMessage ||
      msg.message?.templateMessage?.hydratedTemplate?.videoMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.imageMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.documentMessage ||
      msg.message?.templateMessage?.hydratedFourRowTemplate?.videoMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.imageMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.documentMessage ||
      msg.message?.templateMessage?.fourRowTemplate?.videoMessage ||
      msg.message?.interactiveMessage?.header?.imageMessage ||
      msg.message?.interactiveMessage?.header?.documentMessage ||
      msg.message?.interactiveMessage?.header?.videoMessage ||
      msg.message?.highlyStructuredMessage?.hydratedHsm?.hydratedTemplate
        ?.documentMessage ||
      msg.message?.highlyStructuredMessage?.hydratedHsm?.hydratedTemplate
        ?.videoMessage ||
      msg.message?.highlyStructuredMessage?.hydratedHsm?.hydratedTemplate
        ?.imageMessage ||
      msg.message?.highlyStructuredMessage?.hydratedHsm?.hydratedTemplate
        ?.locationMessage;

    const albumKey = `${companyId}:${msg?.key?.remoteJid}`;
    let album = ongoingAlbums.get(albumKey);
    const msgTypeForAlbum = getTypeMessage(msg);
    const isAlbumMedia =
      msgTypeForAlbum === "imageMessage" || msgTypeForAlbum === "videoMessage";

    try {
      if (!album && isAlbumMedia) {
        const assoc: any = (msg as any)?.message?.messageContextInfo
          ?.messageAssociation;
        if (assoc?.associationType === "MEDIA_ALBUM") {
          const parentId = assoc?.parentMessageKey?.id;
          const ctxInfo: any =
            (msg as any)?.message?.imageMessage?.contextInfo ||
            (msg as any)?.message?.videoMessage?.contextInfo ||
            {};
          const forwardedFlag = !!(
            ctxInfo?.isForwarded ||
            (Number(ctxInfo?.forwardingScore) || 0) > 0 ||
            (msg as any)?.message?.forwardedMessageInfo
          );

          const initialState: AlbumState = {
            expected: 0,
            collected: [],
            headerWid: parentId,
            remoteJid: msg.key.remoteJid,
            fromMe: !!msg.key.fromMe,
            companyId,
            createdAt: getTimestampMessage(msg.messageTimestamp),
            forwarded: forwardedFlag
          };
          ongoingAlbums.set(albumKey, initialState);
          album = initialState;
          try {
            logger.debug(
              `[ALBUM][bootstrap] iniciado via child association parentWid=${parentId} key=${albumKey}`
            );
          } catch {}
          if (initialState.expected === 0) {
            if (initialState.timer) clearTimeout(initialState.timer);
            initialState.timer = setTimeout(
              () =>
                finalizeAlbum(
                  albumKey,
                  msg.key.participant,
                  getTimestampMessage(msg.messageTimestamp)
                ),
              4000
            );
            ongoingAlbums.set(albumKey, initialState);
          }
        }
      }
    } catch {}
    if (album && isAlbumMedia) {
      try {
        let mediaUrl: string | null = null;
        try {
          let mediaInfo: any = null;
          let attempt = 0;
          let lastErr: any = null;
          while (attempt < 3 && !mediaInfo) {
            try {
              mediaInfo = await downloadMedia(msg, null, wbot);
              if (!mediaInfo || !mediaInfo.data || !mediaInfo.filename) {
                mediaInfo = null;
                throw new Error("download vazio");
              }
            } catch (err) {
              lastErr = err;
              attempt++;
              if (attempt < 3) {
                await delay(350);
              }
            }
          }

          if (mediaInfo) {
            try {
              const folder = path.resolve(
                __dirname,
                "..",
                "..",
                "..",
                "public",
                `company${companyId}`
              );

              if (!fs.existsSync(folder)) {
                fs.mkdirSync(folder, { recursive: true });
                fs.chmodSync(folder, 0o777);
              }

              await writeFileAsync(
                join(folder, mediaInfo.filename),
                mediaInfo.data.toString("base64"),
                "base64"
              );
              mediaUrl = mediaInfo.filename;
            } catch (saveErr) {
              logger.error(
                `[ALBUM] erro ao salvar arquivo do álbum: ${
                  saveErr?.message || saveErr
                }`
              );
            }
          } else {
            logger.warn(
              `[ALBUM] download falhou após retries: ${
                lastErr?.message || lastErr
              }`
            );
          }
        } catch (e) {
          logger.error(`Erro ao baixar mídia para álbum: ${e?.message || e}`);
        }

        album.collected.push({
          id: Date.now(),
          mediaUrl,
          mediaType: msgTypeForAlbum === "imageMessage" ? "image" : "video",
          fromMe: !!msg.key.fromMe,
          createdAt: new Date(
            Math.floor(getTimestampMessage(msg.messageTimestamp) * 1000)
          ).toISOString()
        });
        try {
          logger.debug(
            `[ALBUM][collect] childWid=${
              msg.key.id
            } type=${msgTypeForAlbum} saved=${mediaUrl ? "yes" : "no"} count=${
              album.collected.length
            }/${album.expected || "?"}`
          );
        } catch {}

        try {
          const participantContactData = await getContactMessage(msg, wbot);

          let groupContactForTicket: Contact | undefined = undefined;
          
          // CORREÇÃO: Só tentar buscar metadados se for realmente um grupo
          const isGroup = msg.key.remoteJid?.includes("@g.us");
          
          if (isGroup) {
            try {
              const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
              const msgGroupContact = {
                id: grupoMeta.id,
                name: grupoMeta.subject
              };
              groupContactForTicket = await verifyContact(
                msgGroupContact,
                wbot,
                companyId,
                false,
                msg
              );
            } catch (groupErr) {
              logger.error(
                `Álbum: falha ao obter metadados do grupo; usando fallback. Err: ${
                  groupErr?.message || groupErr
                }`
              );
              const groupId = msg.key.remoteJid;
              const msgGroupContact = {
                id: groupId,
                name: groupId.split("@")[0]
              };
              groupContactForTicket = await verifyContact(
                msgGroupContact,
                wbot,
                companyId,
                false,
                msg
              );
            }
          }

          const skipPersistParticipant = Boolean(
            participantContactData.isGroupParticipant && groupContactForTicket
          );

          const contactForTicket = await verifyContact(
            participantContactData,
            wbot,
            companyId,
            participantContactData.isGroupParticipant || false,
            msg,
            skipPersistParticipant
              ? { persist: false, fallbackContact: groupContactForTicket }
              : undefined
          );

          const ticketForMsg = await FindOrCreateTicketService(
            contactForTicket,
            await ShowWhatsAppService(wbot.id!, companyId),
            0,
            companyId,
            null,
            null,
            groupContactForTicket,
            "whatsapp",
            false,
            true,
            await CompaniesSettings.findOne({ where: { companyId } })
          );
          if (!album.ticketId) {
            album.ticketId = ticketForMsg.id;
          }
          try {
            if (contactForTicket?.remoteJid) {
              album.remoteJid = contactForTicket.remoteJid;
            }
          } catch {}
          const groupId = `album-${album.headerWid || Date.now()}`;
          let syntheticTicket: Ticket | null = null;
          if (album.ticketId) {
            syntheticTicket = await Ticket.findByPk(album.ticketId, {
              include: [
                { model: Queue, as: "queue" },
                { model: User, as: "user" },
                { model: Contact, as: "contact" },
                { model: Whatsapp, as: "whatsapp" }
              ]
            });
          } else {
            syntheticTicket = await Ticket.findOne({
              include: [
                { model: Queue, as: "queue" },
                { model: User, as: "user" },
                { model: Whatsapp, as: "whatsapp" },
                {
                  model: Contact,
                  as: "contact",
                  where: { remoteJid: album.remoteJid, companyId }
                }
              ],
              order: [["id", "DESC"]]
            });
          }

          const fallbackParticipantForAlbum =
            getGroupParticipantFallbackFromContact(contactForTicket);

          const albumMessage = await CreateMessageService({
            messageData: {
              wid: msg.key.id,
              ticketId: ticketForMsg.id,
              contactId: msg.key.fromMe ? undefined : contactForTicket.id,
              body: getBodyMessage(msg) || mediaUrl || "",
              fromMe: msg.key.fromMe,
              read: msg.key.fromMe,
              mediaUrl: mediaUrl || undefined,
              mediaType: msgTypeForAlbum === "imageMessage" ? "image" : "video",
              ack:
                Number(
                  String(msg.status).replace("PENDING", "2").replace("NaN", "1")
                ) || 2,
              remoteJid: msg.key.remoteJid,
              participant: msg.key.participant,
              dataJson: serializeMessageWithFallback(
                msg,
                fallbackParticipantForAlbum
              ),
              createdAt: new Date(
                Math.floor(getTimestampMessage(msg.messageTimestamp) * 1000)
              ).toISOString(),
              ticketImported: true,
              isForwarded: false,
              isPrivate: true
            },
            companyId
          });
          applyGroupParticipantFallbackToMessage(
            albumMessage,
            fallbackParticipantForAlbum
          );
        } catch (persistErr) {
          logger.error(
            `Falha ao persistir item do álbum: ${
              persistErr?.message || persistErr
            }`
          );
        }

        const reached =
          album.expected > 0 && album.collected.length >= album.expected;
        if (album.expected === 0) {
          if (album.timer) clearTimeout(album.timer);
          album.timer = setTimeout(
            () =>
              finalizeAlbum(
                albumKey,
                msg.key.participant,
                getTimestampMessage(msg.messageTimestamp)
              ),
            4000
          );
          ongoingAlbums.set(albumKey, album);
          return;
        }

        if (reached || album.collected.length >= 50) {
          ongoingAlbums.delete(albumKey);

          const io = getIO();
          const groupId = `album-${album.headerWid || Date.now()}`;
          let syntheticTicket: Ticket | null = null;
          if (album.ticketId) {
            syntheticTicket = await Ticket.findByPk(album.ticketId, {
              include: [
                { model: Queue, as: "queue" },
                { model: User, as: "user" },
                { model: Contact, as: "contact" },
                { model: Whatsapp, as: "whatsapp" }
              ]
            });
          } else {
            syntheticTicket = await Ticket.findOne({
              include: [
                { model: Queue, as: "queue" },
                { model: User, as: "user" },
                { model: Whatsapp, as: "whatsapp" },
                {
                  model: Contact,
                  as: "contact",
                  where: { remoteJid: album.remoteJid, companyId }
                }
              ],
              order: [["id", "DESC"]]
            });
          }

          const publicBase = process.env.BACKEND_URL
            ? `${process.env.BACKEND_URL}/public/company${companyId}/`
            : `/public/company${companyId}/`;
          const normalizedItems = album.collected.map((it, idx) => ({
            id: it.id || Number(`${Date.now()}${idx}`),
            mediaUrl: it.mediaUrl
              ? it.mediaUrl.startsWith("http")
                ? it.mediaUrl
                : `${publicBase}${it.mediaUrl}`
              : null,
            mediaType: it.mediaType,
            fromMe: it.fromMe,
            createdAt: it.createdAt
          }));

          const effectiveTicketId = album.ticketId || syntheticTicket?.id;

          const imagesCount = normalizedItems.filter(
            it => it.mediaType === "image"
          ).length;
          const videosCount = normalizedItems.filter(
            it => it.mediaType === "video"
          ).length;
          const parts: string[] = [];
          if (imagesCount > 0)
            parts.push(`${imagesCount} ${imagesCount > 1 ? "fotos" : "foto"}`);
          if (videosCount > 0)
            parts.push(
              `${videosCount} ${videosCount > 1 ? "vídeos" : "vídeo"}`
            );
          const summary = parts.join(", ");
          const forwardedHint = album.forwarded ? "Encaminhada: " : "";

          try {
            if (syntheticTicket) {
              await syntheticTicket.update({
                lastMessage: `${forwardedHint}${summary}`
              });
            }
          } catch {}

          try {
            await CreateMessageService({
              messageData: {
                wid: groupId,
                ticketId: effectiveTicketId,
                body: `${forwardedHint}${summary}`,
                fromMe: album.fromMe,
                read: true,
                mediaType: "mediaGroup",
                mediaUrl: undefined,
                ack: 2,
                remoteJid: album.remoteJid,
                participant: msg.key.participant,
                dataJson: JSON.stringify({
                  kind: "mediaGroup",
                  albumItems: normalizedItems
                }),
                createdAt: new Date(
                  (album.createdAt ||
                    getTimestampMessage(msg.messageTimestamp)) * 1000
                ).toISOString(),
                ticketImported: true,
                isForwarded: !!album.forwarded,
                isPrivate: false
              },
              companyId
            });
          } catch (persistGroupErr) {
            logger.error(
              `[ALBUM] erro ao persistir mediaGroup: ${
                persistGroupErr?.message || persistGroupErr
              }`
            );
          }

          io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
            action: "create",
            message: {
              id: groupId,
              wid: groupId,
              ticketId: effectiveTicketId,
              fromMe: album.fromMe,
              mediaType: "mediaGroup",
              body: `${forwardedHint}${summary}`,
              createdAt: new Date(
                (album.createdAt || getTimestampMessage(msg.messageTimestamp)) *
                  1000
              ).toISOString(),
              albumItems: normalizedItems,
              isForwarded: !!album.forwarded,
              isPrivate: false
            },
            ticket: syntheticTicket || undefined,
            contact: syntheticTicket?.contact || undefined
          });
          return;
        } else {
          return;
        }
      } catch (aggregateErr) {
        logger.error(
          `Erro no agrupamento albumMessage: ${
            aggregateErr?.message || aggregateErr
          }`
        );
      }
    }

    if (msg.key.fromMe) {
      if (/\u200e/.test(bodyMessage)) return;

      if (
        !hasMedia &&
        msgType !== "conversation" &&
        msgType !== "vcardMulti" &&
        msgType !== "vCard" &&
        msgType !== "contactsArrayMessage" &&
        msgType !== "extendedTextMessage" &&
        msgType !== "contactMessage" &&
        msgType !== "reactionMessage" &&
        msgType !== "ephemeralMessage" &&
        msgType !== "protocolMessage" &&
        msgType !== "viewOnceMessage" &&
        msgType !== "editedMessage" &&
        msgType !== "hydratedContentText"
      )
        return;
      msgContact = await getContactMessage(msg, wbot);
    } else {
      msgContact = await getContactMessage(msg, wbot);
    }

    const isGroup = msg.key.remoteJid?.endsWith("@g.us");

    const whatsapp = await ShowWhatsAppService(wbot.id!, companyId);
    
    // Validação crítica: whatsapp deve existir
    if (!whatsapp || !whatsapp.id) {
      logger.error({ 
        wbotId: wbot.id,
        companyId,
        messageId: msg.key.id,
        remoteJid: msg.key.remoteJid
      }, '❌ ERRO CRÍTICO: whatsapp não encontrado - não é possível processar mensagem');
      throw new Error(`WhatsApp não encontrado para wbot.id=${wbot.id} e companyId=${companyId}`);
    }
    
    logger.debug({ 
      whatsappId: whatsapp.id,
      whatsappName: whatsapp.name,
      allowGroup: whatsapp.allowGroup,
      groupAsTicket: whatsapp.groupAsTicket,
      isGroup,
      remoteJid: msg.key.remoteJid
    }, '✅ WhatsApp encontrado');

    try {
      logger.debug(
        `[WPP][MSG][group-flags] id=${msg?.key?.id} fromMe=${
          msg?.key?.fromMe
        } isGroup=${isGroup} allowGroup=${String(
          whatsapp?.allowGroup
        )} groupAsTicket=${String(whatsapp?.groupAsTicket)} whatsappId=${
          whatsapp?.id
        }`
      );
    } catch {}

    if (isGroup && !whatsapp.allowGroup) {
      const groupAsTicketEnabled = whatsapp?.groupAsTicket === "enabled";
      if (!groupAsTicketEnabled) {
        try {
          logger.debug(
            `[WPP][MSG][skip][group] Dropping message because allowGroup=false and groupAsTicket!=enabled. id=${msg?.key?.id} fromMe=${msg?.key?.fromMe}`
          );
        } catch {}
        return;
      }
    }

    if (isGroup) {
      try {
        logger.debug({ 
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid 
        }, '🔍 Buscando metadados do grupo...');
        
        // Tentar buscar metadados com timeout para não travar
        const grupoMetaPromise = getGroupMetadata(wbot, msg.key.remoteJid);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout ao buscar metadados do grupo')), 10000)
        );
        
        const grupoMeta = await Promise.race([grupoMetaPromise, timeoutPromise]) as any;
        
        logger.debug({ 
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid,
          groupId: grupoMeta?.id,
          subject: grupoMeta?.subject
        }, '✅ Metadados do grupo obtidos com sucesso');
        
        const msgGroupContact = {
          id: grupoMeta.id,
          name: grupoMeta.subject
        };
        groupContact = await verifyContact(
          msgGroupContact,
          wbot,
          companyId,
          false,
          msg
        );
      } catch (groupError: any) {
        // Não logar como erro crítico - apenas aviso
        logger.warn({ 
          error: groupError?.message || groupError,
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid
        }, '⚠️ Não foi possível obter metadados do grupo, usando fallback (não crítico)');
        
        // Fallback: criar contato do grupo sem metadados
        // IMPORTANTE: Continuar processamento mesmo sem metadados
        const groupId = msg.key.remoteJid;
        const msgGroupContact = {
          id: groupId,
          name: groupId.split("@")[0]
        };
        try {
          groupContact = await verifyContact(
            msgGroupContact,
            wbot,
            companyId,
            false,
            msg
          );
        } catch (verifyError: any) {
          logger.warn({ 
            error: verifyError?.message || verifyError,
            whatsappId: wbot.id,
            remoteJid: msg.key.remoteJid
          }, '⚠️ Erro ao verificar contato do grupo no fallback, continuando sem groupContact');
          // Continuar mesmo sem groupContact - o ticket será criado com o contato individual
        }
      }
    }

    const skipPersistForParticipant = Boolean(
      msgContact.isGroupParticipant && groupContact
    );

    const contact = await verifyContact(
      msgContact,
      wbot,
      companyId,
      msgContact.isGroupParticipant || false,
      msg,
      skipPersistForParticipant
        ? { persist: false, fallbackContact: groupContact }
        : undefined
    );

    // Validação crítica: contact deve existir
    if (!contact || !contact.id) {
      logger.error({ 
        whatsappId: wbot.id,
        companyId,
        messageId: msg.key.id,
        remoteJid: msg.key.remoteJid,
        isGroup,
        msgContactId: msgContact.id,
        msgContactName: msgContact.name
      }, '❌ ERRO CRÍTICO: verifyContact retornou null/undefined - não é possível criar ticket');
      throw new Error(`verifyContact retornou null/undefined para msgContact.id=${msgContact.id}`);
    }

    logger.debug({ 
      whatsappId: wbot.id,
      companyId,
      contactId: contact.id,
      contactNumber: contact.number,
      contactName: contact.name,
      isGroup,
      groupContactId: groupContact?.id
    }, '✅ Contact verificado com sucesso');

    // IMPORTANTE: Se for grupo e não temos groupContact, criar agora
    // Isso garante que o ticket será criado corretamente para grupos
    if (isGroup && !groupContact) {
      try {
        logger.warn({ 
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid
        }, '⚠️ Grupo sem groupContact, tentando criar contato do grupo novamente');
        
        const groupId = msg.key.remoteJid;
        const msgGroupContact = {
          id: groupId,
          name: groupId.split("@")[0]
        };
        groupContact = await verifyContact(
          msgGroupContact,
          wbot,
          companyId,
          false,
          msg
        );
        
        logger.debug({ 
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid,
          groupContactId: groupContact?.id
        }, '✅ Contato do grupo criado com sucesso no fallback final');
      } catch (finalError: any) {
        logger.error({ 
          error: finalError?.message || finalError,
          whatsappId: wbot.id,
          remoteJid: msg.key.remoteJid
        }, '❌ Erro crítico: Não foi possível criar contato do grupo - ticket pode não ser criado corretamente');
        // Continuar mesmo assim - o ticket será criado com o contato individual
      }
    }

    if (skipPersistForParticipant && msgContact.isGroupParticipant) {
      const fallbackNumber =
        sanitizeNumber(String(msgContact.id || "")) ||
        (groupContact ? groupContact.number : "");
      const fallbackName =
        msgContact.name ||
        fallbackNumber ||
        (groupContact ? groupContact.name : String(msgContact.id || ""));

      setGroupParticipantFallbackOnContact(contact, {
        name: fallbackName,
        number: fallbackNumber,
        jid: String(msgContact.id || "")
      });
    }

    let unreadMessages = 0;

    if (msg.key.fromMe) {
      await cacheLayer.set(`contacts:${contact.id}:unreads`, "0");
    } else {
      // Incrementar unreadMessages de forma atômica usando Redis INCR
      // Isso evita race conditions quando múltiplas mensagens chegam simultaneamente
      const cacheKey = `contacts:${contact.id}:unreads`;
      const redis = cacheLayer.getRedisInstance();
      
      try {
        // INCR é atômico no Redis - incrementa e retorna o novo valor
        unreadMessages = await redis.incr(cacheKey);
      } catch (incrError) {
        // Fallback para o método antigo se INCR falhar
        logger.warn(`Fallback para método não-atômico de unreadMessages: ${incrError?.message || incrError}`);
        const unreads = await cacheLayer.get(cacheKey);
        unreadMessages = (parseInt(unreads, 10) || 0) + 1;
        await cacheLayer.set(cacheKey, `${unreadMessages}`);
      }
    }

    const settings = await CompaniesSettings.findOne({
      where: { companyId }
    });
    
    const enableLGPD = settings?.enableLGPD === "enabled";

    const contactLocks =
      (global as any).__wbotContactLocks || new Map<string, Mutex>();
    (global as any).__wbotContactLocks = contactLocks;
    const lockKey = `${companyId}:${
      groupContact ? groupContact.id : contact.id
    }`;
    if (!contactLocks.has(lockKey)) contactLocks.set(lockKey, new Mutex());
    const mutex = contactLocks.get(lockKey);

    // Validação crítica antes de criar ticket
    if (!contact || !contact.id) {
      logger.error({ 
        whatsappId: wbot.id,
        companyId,
        messageId: msg.key.id,
        remoteJid: msg.key.remoteJid
      }, '❌ ERRO CRÍTICO: contact é null/undefined antes de criar ticket');
      throw new Error('contact é obrigatório para criar ticket');
    }

    if (!whatsapp || !whatsapp.id) {
      logger.error({ 
        whatsappId: wbot.id,
        companyId,
        messageId: msg.key.id
      }, '❌ ERRO CRÍTICO: whatsapp é null/undefined antes de criar ticket');
      throw new Error('whatsapp é obrigatório para criar ticket');
    }

    logger.debug({ 
      whatsappId: whatsapp.id,
      companyId,
      contactId: contact.id,
      contactNumber: contact.number,
      isGroup,
      groupContactId: groupContact?.id,
      groupAsTicket: whatsapp.groupAsTicket,
      allowGroup: whatsapp.allowGroup
    }, '🎫 Iniciando criação/busca de ticket');

    const ticket = await mutex.runExclusive(async () => {
      try {
        logger.debug(
          `[WPP][TICKET][create] start contactId=${contact.id} number=${
            contact.number
          } isGroup=${isGroup} groupContactId=${
            groupContact?.id || "-"
          } whatsappId=${whatsapp.id} fromMe=${msg?.key?.fromMe}`
        );
      } catch {}
      
      try {
        const result = await FindOrCreateTicketService(
          contact,
          whatsapp,
          unreadMessages,
          companyId,
          queueId,
          userId,
          groupContact, // Pode ser null/undefined, mas o serviço deve lidar com isso
          "whatsapp",
          isImported,
          false,
          settings || {} // Garantir que settings nunca seja null
        );
        
        if (!result || !result.id) {
          logger.error({ 
            whatsappId: whatsapp.id,
            companyId,
            contactId: contact.id,
            isGroup
          }, '❌ ERRO CRÍTICO: FindOrCreateTicketService retornou null/undefined');
          throw new Error('FindOrCreateTicketService retornou null/undefined');
        }
        
        logger.debug(
          `[WPP][TICKET][create] ✅ SUCESSO ticketId=${result.id} isGroup=${
            result.isGroup
          } queueId=${result.queueId || "-"} userId=${result.userId || "-"} status=${result.status}`
        );
        return result;
      } catch (ticketError: any) {
        logger.error({ 
          error: ticketError?.message || ticketError,
          stack: ticketError?.stack,
          errorName: ticketError?.name,
          errorCode: ticketError?.code,
          whatsappId: whatsapp?.id,
          companyId,
          isGroup,
          contactId: contact?.id,
          groupContactId: groupContact?.id,
          settingsExists: !!settings
        }, '❌ Erro crítico ao criar/encontrar ticket - mensagem não será processada');
        throw ticketError; // Re-lançar - sem ticket não podemos processar a mensagem
      }
    });

    const hasMediaBeforeDownload =
      msg.message?.imageMessage ||
      msg.message?.audioMessage ||
      msg.message?.videoMessage ||
      msg.message?.documentMessage ||
      msg.message?.stickerMessage;

    if (hasMediaBeforeDownload && !msg.key.fromMe && !isImported) {
      let estimatedSize = 0;
      if (msg.message?.imageMessage?.fileLength) {
        estimatedSize = Number(msg.message.imageMessage.fileLength);
      } else if (msg.message?.videoMessage?.fileLength) {
        estimatedSize = Number(msg.message.videoMessage.fileLength);
      } else if (msg.message?.documentMessage?.fileLength) {
        estimatedSize = Number(msg.message.documentMessage.fileLength);
      } else if (msg.message?.audioMessage?.fileLength) {
        estimatedSize = Number(msg.message.audioMessage.fileLength);
      } else if (msg.message?.stickerMessage?.fileLength) {
        estimatedSize = Number(msg.message.stickerMessage.fileLength);
      }

      if (estimatedSize > 0) {
        const quotaExceeded = await CheckDiskQuotaService({
          companyId,
          incomingFileSizeInBytes: estimatedSize
        });

        if (quotaExceeded) {
          logger.warn(
            `Pré-bloqueio de mídia para companyId ${companyId} (ticket: ${
              ticket.id
            }) devido à quota excedida (tamanho estimado: ${estimatedSize}). Arquivo: ${
              getBodyMessage(msg) || "desconhecido"
            }`
          );
          const quotaAlertBody = `A mídia (${
            getBodyMessage(msg) || "desconhecido"
          }) não pôde ser processada/salva pois o limite de armazenamento da empresa foi atingido.`;

          const messageDataQuota = {
            wid: `quota_alert_pre_${Date.now()}_${ticket.id}`,
            ticketId: ticket.id,
            body: quotaAlertBody,
            fromMe: true,
            mediaType: "chat",
            read: true,
            ack: 3,
            companyId: companyId,
            remoteJid: ticket.contact.remoteJid,
            isPrivate: true
          };
          try {
            await CreateMessageService({
              messageData: messageDataQuota,
              companyId
            });
            logger.info(
              `Nota interna de pré-alerta de quota criada para ticket ${ticket.id}`
            );

            const io = getIO();
            io.of(String(companyId))
              .to(String(ticket.id))
              .emit(`company-${companyId}-mediaQuotaBlock`, {
                action: "receivedMediaBlockedByQuota",
                ticketId: ticket.id,
                messageText: `Mídia (${
                  getBodyMessage(msg) || "desconhecido"
                }) bloqueada por quota. Nota interna criada.`,
                originalMessageId: msg.key.id
              });
            logger.info(
              `Evento de socket company-${companyId}-mediaQuotaBlock emitido para ticket ${ticket.id}`
            );
          } catch (e) {
            logger.error(
              `Erro ao criar msg de pré-alerta de quota (nota interna) ou emitir socket: ${e.message}`
            );
          }
          return;
        }
      }
    }

    let bodyRollbackTag = "";
    let bodyNextTag = "";
    let rollbackTag;
    let nextTag;
    let ticketTag = undefined;
    if (ticket?.company?.plan?.useKanban) {
      ticketTag = await TicketTag.findOne({
        where: {
          ticketId: ticket.id
        }
      });

      if (ticketTag) {
        const tag = await Tag.findByPk(ticketTag.tagId);

        if (tag.nextLaneId) {
          nextTag = await Tag.findByPk(tag.nextLaneId);

          bodyNextTag = nextTag.greetingMessageLane;
        }
        if (tag.rollbackLaneId) {
          rollbackTag = await Tag.findByPk(tag.rollbackLaneId);

          bodyRollbackTag = rollbackTag.greetingMessageLane;
        }
      }
    }
    if (
      ticket.status === "closed" ||
      (unreadMessages === 0 &&
        whatsapp.complationMessage &&
        formatBody(whatsapp.complationMessage, ticket) === bodyMessage)
    ) {
      return;
    }

    if (
      rollbackTag &&
      formatBody(bodyNextTag, ticket) !== bodyMessage &&
      formatBody(bodyRollbackTag, ticket) !== bodyMessage
    ) {
      await TicketTag.destroy({
        where: { ticketId: ticket.id, tagId: ticketTag.tagId }
      });
      await TicketTag.create({ ticketId: ticket.id, tagId: rollbackTag.id });
    }

    if (isImported) {
      await ticket.update({
        queueId: whatsapp.queueIdImportMessages
      });
    }
    if (msgType === "editedMessage" || msgType === "protocolMessage") {
      const msgKeyIdEdited =
        msgType === "editedMessage"
          ? msg.message?.editedMessage?.message?.protocolMessage?.key?.id ||
            null
          : msg.message?.protocolMessage?.key?.id || null;

      if (!msgKeyIdEdited) {
        return;
      }

      let bodyEdited = findCaption(msg.message);
      if (!bodyEdited) {
        return;
      }

      const io = getIO();
      try {
        const messageToUpdate = await Message.findOne({
          where: {
            wid: msgKeyIdEdited,
            companyId,
            ticketId: ticket.id
          }
        });

        if (!messageToUpdate) {
          return;
        }

        await messageToUpdate.update({ isEdited: true, body: bodyEdited });

        await ticket.update({ lastMessage: bodyEdited });

        io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
          action: "update",
          message: messageToUpdate
        });

        io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
          action: "update",
          ticket
        });
      } catch (err) {
        Sentry.captureException(err);
        logger.error(
          `❌ Erro ao processar edição de mensagem: ${err.message}`,
          err
        );
      }
      return;
    }

    const ticketTraking = await FindOrCreateATicketTrakingService({
      ticketId: ticket.id,
      companyId,
      userId,
      whatsappId: whatsapp?.id
    });

    let useLGPD = false;

    try {
      if (!msg.key.fromMe) {
        if (
          !isNil(whatsapp.collectiveVacationMessage) &&
          whatsapp.collectiveVacationMessage !== "" &&
          !isGroup
        ) {
          const currentDate = moment();

          if (
            currentDate.isBetween(
              moment(whatsapp.collectiveVacationStart),
              moment(whatsapp.collectiveVacationEnd)
            )
          ) {
            if (hasMedia) {
              await verifyMediaMessage(
                msg,
                ticket,
                contact,
                ticketTraking,
                false,
                false,
                wbot
              );
            } else {
              await verifyMessage(msg, ticket, contact, ticketTraking);
            }

            wbot.sendMessage(contact.remoteJid, {
              text: whatsapp.collectiveVacationMessage
            });

            return;
          }
        }

        if (
          ticket.status === "nps" &&
          ticketTraking !== null &&
          verifyRating(ticketTraking)
        ) {
          if (hasMedia) {
            await verifyMediaMessage(
              msg,
              ticket,
              contact,
              ticketTraking,
              false,
              false,
              wbot
            );
          } else {
            await verifyMessage(msg, ticket, contact, ticketTraking);
          }

          if (!isNaN(parseFloat(bodyMessage))) {
            handleRating(parseFloat(bodyMessage), ticket, ticketTraking);

            await ticketTraking.update({
              ratingAt: moment().toDate(),
              finishedAt: moment().toDate(),
              rated: true
            });

            return;
          } else {
            if (ticket.amountUsedBotQueuesNPS < whatsapp.maxUseBotQueuesNPS) {
              let bodyErrorRating = `\u200eOpção inválida, digite um número entre 0 e 10!\n`;
              const sentMessage = await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                { text: bodyErrorRating }
              );
              await verifyMessage(sentMessage, ticket, contact, ticketTraking);

              await delay(1000);

              let bodyRatingMessage = `\u200e${whatsapp.ratingMessage}\n`;
              const ratingMsg = await SendWhatsAppMessage({
                body: bodyRatingMessage,
                ticket
              });
              await verifyMessage(ratingMsg, ticket, ticket.contact);

              await ticket.update({
                amountUsedBotQueuesNPS: ticket.amountUsedBotQueuesNPS + 1
              });

              return;
            }

            const { complationMessage } = await ShowWhatsAppService(
              ticket.whatsappId,
              companyId
            );
            const io = getIO();

            if (
              !isNil(complationMessage) &&
              complationMessage !== "" &&
              !ticket.isGroup
            ) {
              const body = formatBody(`\u200e${complationMessage}`, ticket);
              if (ticket.channel === "whatsapp") {
                const finalMsg = await SendWhatsAppMessage({ body, ticket });
                await verifyMessage(
                  finalMsg,
                  ticket,
                  ticket.contact,
                  ticketTraking
                );
              } else if (["facebook", "instagram"].includes(ticket.channel)) {
                await sendFaceMessage({ body, ticket });
              }
            }

            await ticket.update({
              status: "closed",
              amountUsedBotQueuesNPS: 0
            });

            await ticketTraking.update({
              finishedAt: moment().toDate()
            });

            await CreateLogTicketService({
              userId: ticket.userId,
              queueId: ticket.queueId,
              ticketId: ticket.id,
              type: "closed"
            });

            io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
              action: "delete",
              ticket,
              ticketId: ticket.id
            });

            io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
              action: "update",
              ticket,
              ticketId: ticket.id
            });

            return;
          }
        }

        if (
          enableLGPD &&
          ticket.status === "lgpd" &&
          !isImported &&
          !msg.key.fromMe
        ) {
          if (hasMedia) {
            await verifyMediaMessage(
              msg,
              ticket,
              contact,
              ticketTraking,
              false,
              false,
              wbot
            );
          } else {
            await verifyMessage(msg, ticket, contact, ticketTraking);
          }

          useLGPD = true;

          if (
            isNil(ticket.lgpdAcceptedAt) &&
            !isNil(ticket.lgpdSendMessageAt)
          ) {
            let choosenOption = parseFloat(bodyMessage);

            if (
              !Number.isNaN(choosenOption) &&
              Number.isInteger(choosenOption) &&
              !isNull(choosenOption) &&
              choosenOption > 0
            ) {
              if (choosenOption === 1) {
                await contact.update({
                  lgpdAcceptedAt: moment().toDate()
                });
                await ticket.update({
                  lgpdAcceptedAt: moment().toDate(),
                  amountUsedBotQueues: 0,
                  isBot: true
                });
              } else if (choosenOption === 2) {
                if (
                  whatsapp.complationMessage !== "" &&
                  whatsapp.complationMessage !== undefined
                ) {
                  const sentMessage = await wbot.sendMessage(
                    `${ticket.contact.number}@${
                      ticket.isGroup ? "g.us" : "s.whatsapp.net"
                    }`,
                    {
                      text: `\u200e${whatsapp.complationMessage}`
                    }
                  );

                  await verifyMessage(
                    sentMessage,
                    ticket,
                    contact,
                    ticketTraking
                  );
                }

                await ticket.update({
                  status: "closed",
                  amountUsedBotQueues: 0
                });

                await ticketTraking.destroy;

                return;
              } else {
                if (
                  ticket.amountUsedBotQueues < whatsapp.maxUseBotQueues &&
                  whatsapp.maxUseBotQueues > 0
                ) {
                  await ticket.update({
                    amountUsedBotQueues: ticket.amountUsedBotQueues + 1,
                    lgpdSendMessageAt: null
                  });
                }
              }
            } else {
              if (
                (ticket.amountUsedBotQueues < whatsapp.maxUseBotQueues &&
                  whatsapp.maxUseBotQueues > 0) ||
                whatsapp.maxUseBotQueues === 0
              ) {
                await ticket.update({
                  amountUsedBotQueues: ticket.amountUsedBotQueues + 1,
                  lgpdSendMessageAt: null
                });
              }
            }
          }

          if (
            (contact.lgpdAcceptedAt === null ||
              settings?.lgpdConsent === "enabled") &&
            !contact.isGroup &&
            isNil(ticket.lgpdSendMessageAt) &&
            (whatsapp.maxUseBotQueues === 0 ||
              ticket.amountUsedBotQueues <= whatsapp.maxUseBotQueues) &&
            !isNil(settings?.lgpdMessage)
          ) {
            if (!isNil(settings?.lgpdMessage) && settings?.lgpdMessage !== "") {
              const bodyMessageLGPD = formatBody(
                `\u200e${settings?.lgpdMessage}`,
                ticket
              );

              const sentMessage = await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                {
                  text: bodyMessageLGPD
                }
              );

              await verifyMessage(sentMessage, ticket, contact, ticketTraking);
            }
            await delay(1000);

            if (!isNil(settings?.lgpdLink) && settings?.lgpdLink !== "") {
              const bodyLink = formatBody(
                `\u200e${settings?.lgpdLink}`,
                ticket
              );
              const sentMessage = await wbot.sendMessage(
                `${ticket.contact.number}@${
                  ticket.isGroup ? "g.us" : "s.whatsapp.net"
                }`,
                {
                  text: bodyLink
                }
              );

              await verifyMessage(sentMessage, ticket, contact, ticketTraking);
            }

            await delay(1000);

            const bodyBot = formatBody(
              `\u200eEstou ciente sobre o tratamento dos meus dados pessoais. \n\n*[1]* Sim\n*[2]* Não`,
              ticket
            );

            const sentMessageBot = await wbot.sendMessage(
              `${ticket.contact.number}@${
                ticket.isGroup ? "g.us" : "s.whatsapp.net"
              }`,
              {
                text: bodyBot
              }
            );

            await verifyMessage(sentMessageBot, ticket, contact, ticketTraking);

            await ticket.update({
              lgpdSendMessageAt: moment().toDate(),
              amountUsedBotQueues: ticket.amountUsedBotQueues + 1
            });

            await ticket.reload();

            return;
          }

          if (!isNil(ticket.lgpdSendMessageAt) && isNil(ticket.lgpdAcceptedAt))
            return;
        }
      }
    } catch (e) {
      Sentry.captureException(e);
      logger.error(e);
    }
    const isMsgForwarded =
      msg.message?.extendedTextMessage?.contextInfo?.isForwarded ||
      msg.message?.imageMessage?.contextInfo?.isForwarded ||
      msg.message?.audioMessage?.contextInfo?.isForwarded ||
      msg.message?.videoMessage?.contextInfo?.isForwarded ||
      msg.message?.documentMessage?.contextInfo?.isForwarded;

    let mediaSent: Message | undefined;

    if (!useLGPD) {
      try {
        logger.debug(
          `[WPP][FLOW] decide persist: hasMedia=${!!hasMedia} fromMe=${
            msg?.key?.fromMe
          } isGroup=${isGroup}`
        );
      } catch {}
      if (hasMedia) {
        mediaSent = await verifyMediaMessage(
          msg,
          ticket,
          contact,
          ticketTraking,
          isMsgForwarded,
          false,
          wbot
        );

        // Auto transcribe audio messages
        if (mediaSent && !msg.key.fromMe) {
          const msgType = getTypeMessage(msg);
          const isAudio = msgType === "audioMessage" || msgType === "audio";
          
          if (isAudio && mediaSent.mediaType === "audio" || mediaSent.mediaType === "audioMessage") {
            try {
              const companiesSettings = await FindCompanySettingsService({ companyId });
              const isTranscribeEnabled =
                companiesSettings?.useAiTranscriber === "enabled";

              if (isTranscribeEnabled) {
                const isGroupTicket = ticket.isGroup;

                const autoTranscribe = isGroupTicket
                  ? companiesSettings.aiTranscriptionExecutionMethodOnGroupTickets === "auto"
                  : companiesSettings.aiTranscriptionExecutionMethodOnNormalTickets === "auto";

                if (autoTranscribe) {
                  logger.info(`Auto transcribe: messageId=${mediaSent.id}, ticketId=${ticket.id}`);
                  // Execute transcription asynchronously to not block message processing
                  transcribe({ companyId, messageId: mediaSent.id }).catch(err => {
                    logger.error(`Error on auto transcribe: ${JSON.stringify(err)}`);
                  });
                }
              }
            } catch (error) {
              logger.error(`Error checking auto transcribe: ${JSON.stringify(error)}`);
            }
          }
        }
      } else {
        await verifyMessage(
          msg,
          ticket,
          contact,
          ticketTraking,
          false,
          isMsgForwarded
        );
      }
    }

    try {
      await ticket.update({
        fromMe: msg.key.fromMe
      });
    } catch (e) {
      Sentry.captureException(e);
      logger.error(e);
    }

    let currentSchedule;

    if (settings?.scheduleType === "company") {
      currentSchedule = await VerifyCurrentSchedule(companyId, 0, 0);
    } else if (settings?.scheduleType === "connection") {
      currentSchedule = await VerifyCurrentSchedule(companyId, 0, whatsapp.id);
    }

    try {
      if (
        !msg.key.fromMe &&
        settings?.scheduleType &&
        (!ticket.isGroup || whatsapp.groupAsTicket === "enabled") &&
        !["open", "group"].includes(ticket.status)
      ) {
        if (
          (settings?.scheduleType === "company" ||
            settings?.scheduleType === "connection") &&
          !isNil(currentSchedule) &&
          (!currentSchedule || currentSchedule.inActivity === false)
        ) {
          if (
            whatsapp.maxUseBotQueues &&
            whatsapp.maxUseBotQueues !== 0 &&
            ticket.amountUsedBotQueues >= whatsapp.maxUseBotQueues
          ) {
            logger.info({
              ticketId: ticket.id,
              companyId,
              whatsappId: whatsapp.id,
              amountUsedBotQueues: ticket.amountUsedBotQueues,
              maxUseBotQueues: whatsapp.maxUseBotQueues,
              reason: "maxUseBotQueues_limit_reached"
            }, `[FLOW_GATE] Ticket ${ticket.id} - Blocked: maxUseBotQueues limit reached`);
            return;
          }

          if (whatsapp.timeUseBotQueues !== "0") {
            if (
              ticket.isOutOfHour === false &&
              ticketTraking.chatbotAt !== null
            ) {
              await ticketTraking.update({
                chatbotAt: null
              });
              await ticket.update({
                amountUsedBotQueues: 0
              });
            }

            let dataLimite = new Date();
            let Agora = new Date();

            if (ticketTraking.chatbotAt !== null) {
              dataLimite.setMinutes(
                ticketTraking.chatbotAt.getMinutes() +
                  Number(whatsapp.timeUseBotQueues)
              );

              if (
                ticketTraking.chatbotAt !== null &&
                Agora < dataLimite &&
                whatsapp.timeUseBotQueues !== "0" &&
                ticket.amountUsedBotQueues !== 0
              ) {
                logger.info({
                  ticketId: ticket.id,
                  companyId,
                  whatsappId: whatsapp.id,
                  timeUseBotQueues: whatsapp.timeUseBotQueues,
                  chatbotAt: ticketTraking.chatbotAt,
                  dataLimite: dataLimite.toISOString(),
                  agora: Agora.toISOString(),
                  reason: "timeUseBotQueues_limit_not_expired_schedule"
                }, `[FLOW_GATE] Ticket ${ticket.id} - Blocked: timeUseBotQueues limit not expired (schedule check)`);
                return;
              }
            }

            await ticketTraking.update({
              chatbotAt: null
            });
          }

          if (whatsapp.outOfHoursMessage !== "" && !ticket.imported) {
            const body = formatBody(`${whatsapp.outOfHoursMessage}`, ticket);

            const debouncedSentMessage = debounce(
              async () => {
                await wbot.sendMessage(
                  `${ticket.contact.number}@${
                    ticket.isGroup ? "g.us" : "s.whatsapp.net"
                  }`,
                  {
                    text: body
                  }
                );
              },
              1000,
              ticket.id
            );
            debouncedSentMessage();
          }

          await ticket.update({
            isOutOfHour: true,
            amountUsedBotQueues: ticket.amountUsedBotQueues + 1
          });

          logger.info({
            ticketId: ticket.id,
            companyId,
            whatsappId: whatsapp.id,
            isOutOfHour: true,
            reason: "out_of_hours"
          }, `[FLOW_GATE] Ticket ${ticket.id} - Blocked: out of hours`);
          return;
        }
      }
    } catch (e) {
      Sentry.captureException(e);
      logger.error(e);
    }

    // ========== INTEGRAÇÕES E CHATBOT ANTIGO (apenas se FlowBuilder não executou) ==========
    
    if (
      !ticket.imported &&
      !ticket.queue &&
      !isGroup &&
      !msg.key.fromMe &&
      !ticket.userId &&
      !isNil(whatsapp.promptId)
    ) {
      logger.info({
        ticketId: ticket.id,
        companyId,
        whatsappId: whatsapp.id,
        reason: "openai_integration"
      }, `[INTEGRATION] Executando OpenAI integration para ticket ${ticket.id}`);
      await handleOpenAi(msg, wbot, ticket, contact, mediaSent, ticketTraking);
    }

    if (
      !ticket.imported &&
      !msg.key.fromMe &&
      !ticket.isGroup &&
      !ticket.queue &&
      !ticket.user &&
      !isNil(whatsapp.integrationId) &&
      !ticket.useIntegration
    ) {
      logger.info({
        ticketId: ticket.id,
        companyId,
        whatsappId: whatsapp.id,
        integrationId: whatsapp.integrationId,
        isBot: ticket.isBot,
        reason: "whatsapp_integration"
      }, `[INTEGRATION] Executando WhatsApp integration para ticket ${ticket.id}`);

      // Garantir que isBot esteja true para a integração funcionar nas mensagens seguintes
      if (!ticket.isBot) {
        await ticket.update({ isBot: true });
      }
      
      const integrations = await ShowQueueIntegrationService(
        whatsapp.integrationId,
        companyId
      );

      await handleMessageIntegration(
        msg,
        wbot,
        companyId,
        integrations,
        ticket
      );

      return;
    }

    if (
      !ticket.imported &&
      !msg.key.fromMe &&
      !ticket.isGroup &&
      !ticket.userId &&
      ticket.integrationId &&
      ticket.useIntegration
    ) {
      logger.info({
        ticketId: ticket.id,
        companyId,
        integrationId: ticket.integrationId,
        reason: "ticket_integration"
      }, `[INTEGRATION] Executando ticket integration para ticket ${ticket.id}`);
      
      const integrations = await ShowQueueIntegrationService(
        ticket.integrationId,
        companyId
      );

      await handleMessageIntegration(
        msg,
        wbot,
        companyId,
        integrations,
        ticket
      );
      if (msg.key.fromMe) {
        await ticket.update({
          typebotSessionTime: moment().toDate()
        });
      }
    }

    if (
      !ticket.imported &&
      !ticket.queue &&
      (!ticket.isGroup || whatsapp.groupAsTicket === "enabled") &&
      !msg.key.fromMe &&
      !ticket.userId &&
      whatsapp.queues.length >= 1 &&
      !ticket.useIntegration
    ) {
      await verifyQueue(wbot, msg, ticket, contact, settings, ticketTraking);

      if (ticketTraking.chatbotAt === null) {
        await ticketTraking.update({
          chatbotAt: moment().toDate()
        });
      }
    }

    if (ticket.queueId > 0) {
      await ticketTraking.update({
        queueId: ticket.queueId
      });
    }

    if (
      getTypeMessage(msg) === "audioMessage" &&
      !msg.key.fromMe &&
      (!ticket.isGroup || whatsapp.groupAsTicket === "enabled") &&
      (!contact?.acceptAudioMessage ||
        settings?.acceptAudioMessageContact === "disabled")
    ) {
      const sentMessage = await wbot.sendMessage(
        `${contact.number}@c.us`,
        {
          text: `\u200e*Assistente Virtual*:\nInfelizmente não conseguimos escutar nem enviar áudios por este canal de atendimento, por favor, envie uma mensagem de *texto*.`
        },
        {
          quoted: {
            key: msg.key,
            message: {
              extendedTextMessage: msg.message.extendedTextMessage
            }
          }
        }
      );
      await verifyMessage(sentMessage, ticket, contact, ticketTraking);
    }

    try {
      if (
        !msg.key.fromMe &&
        settings?.scheduleType &&
        ticket.queueId !== null &&
        (!ticket.isGroup || whatsapp.groupAsTicket === "enabled") &&
        ticket.status !== "open"
      ) {
        const queue = await Queue.findByPk(ticket.queueId);

        if (settings?.scheduleType === "queue") {
          currentSchedule = await VerifyCurrentSchedule(companyId, queue.id, 0);
        }

        if (
          settings?.scheduleType === "queue" &&
          !isNil(currentSchedule) &&
          ticket.amountUsedBotQueues < whatsapp.maxUseBotQueues &&
          (!currentSchedule || currentSchedule.inActivity === false) &&
          !ticket.imported
        ) {
          if (Number(whatsapp.timeUseBotQueues) > 0) {
            if (
              ticket.isOutOfHour === false &&
              ticketTraking.chatbotAt !== null
            ) {
              await ticketTraking.update({
                chatbotAt: null
              });
              await ticket.update({
                amountUsedBotQueues: 0
              });
            }

            let dataLimite = new Date();
            let Agora = new Date();

            if (ticketTraking.chatbotAt !== null) {
              dataLimite.setMinutes(
                ticketTraking.chatbotAt.getMinutes() +
                  Number(whatsapp.timeUseBotQueues)
              );

              if (
                ticketTraking.chatbotAt !== null &&
                Agora < dataLimite &&
                whatsapp.timeUseBotQueues !== "0" &&
                ticket.amountUsedBotQueues !== 0
              ) {
                logger.info({
                  ticketId: ticket.id,
                  companyId,
                  whatsappId: whatsapp.id,
                  timeUseBotQueues: whatsapp.timeUseBotQueues,
                  chatbotAt: ticketTraking.chatbotAt,
                  dataLimite: dataLimite.toISOString(),
                  agora: Agora.toISOString(),
                  reason: "timeUseBotQueues_limit_not_expired_schedule"
                }, `[FLOW_GATE] Ticket ${ticket.id} - Blocked: timeUseBotQueues limit not expired (schedule check)`);
                return;
              }
            }

            await ticketTraking.update({
              chatbotAt: null
            });
          }

          const outOfHoursMessage = queue.outOfHoursMessage;

          if (outOfHoursMessage !== "") {
            const body = formatBody(`${outOfHoursMessage}`, ticket);

            const debouncedSentMessage = debounce(
              async () => {
                await wbot.sendMessage(
                  `${ticket.contact.number}@${
                    ticket.isGroup ? "g.us" : "s.whatsapp.net"
                  }`,
                  {
                    text: body
                  }
                );
              },
              1000,
              ticket.id
            );
            debouncedSentMessage();
          }
          await ticket.update({
            isOutOfHour: true,
            amountUsedBotQueues: ticket.amountUsedBotQueues + 1
          });
          logger.info({
            ticketId: ticket.id,
            companyId,
            whatsappId: whatsapp.id,
            isOutOfHour: true,
            reason: "out_of_hours_schedule"
          }, `[FLOW_GATE] Ticket ${ticket.id} - Blocked: out of hours (schedule check)`);
          return;
        }
      }
    } catch (e) {
      Sentry.captureException(e);
      logger.info(e);
    }

    // ========== FLOWBUILDER - PRIORIDADE MÁXIMA ==========
    // Tentar executar FlowBuilder ANTES de qualquer outra integração
    // Isso garante que fluxos configurados tenham prioridade sobre chatbot antigo e integrações
    if (!msg.key.fromMe && !ticket.imported) {
      // Calcular isFirstMessage baseado em TODAS as mensagens do contato (não apenas do ticket atual)
      // Isso garante que mesmo em tickets novos, se o contato já enviou mensagem antes, não será primeira mensagem
      // Buscar todos os tickets do contato nesta conexão/empresa
      const contactTickets = await Ticket.findAll({
        where: {
          contactId: contact.id,
          companyId: companyId,
          whatsappId: whatsapp.id
        },
        attributes: ['id']
      });
      
      const ticketIds = contactTickets.map(t => t.id);
      
      // Contar todas as mensagens do contato em todos os seus tickets
      const messageCount = ticketIds.length > 0 
        ? await Message.count({
            where: { 
              ticketId: { [Op.in]: ticketIds },
              fromMe: false 
            }
          })
        : 0;
      
      const isFirstMessage = messageCount <= 1;

      logger.debug({
        ticketId: ticket.id,
        companyId,
        whatsappId: whatsapp.id,
        messageCount,
        isFirstMessage,
        amountUsedBotQueues: ticket.amountUsedBotQueues,
        ticketStatus: ticket.status,
        useIntegration: ticket.useIntegration,
        integrationId: ticket.integrationId
      }, `[FLOWBUILDER] Tentando executar FlowBuilder para ticket ${ticket.id}`);

      const flowExecuted = await handleFlowExecution({
        ticket,
        contact,
        message: bodyMessage,
        companyId,
        whatsappId: whatsapp.id,
        isFirstMessage
      });

      if (flowExecuted) {
        logger.debug({
          ticketId: ticket.id,
          companyId,
          whatsappId: whatsapp.id,
          success: true
        }, `[FLOWBUILDER] FlowBuilder executado com sucesso para ticket ${ticket.id} - pulando outras integrações`);
        
        await ticket.update({
          sendInactiveMessage: false
        });
        
        // Se FlowBuilder executou, não tentar outras integrações
        await ticket.reload();
        return;
      } else {
        logger.debug({
          ticketId: ticket.id,
          companyId,
          whatsappId: whatsapp.id,
          reason: "no_flow_executed"
        }, `[FLOWBUILDER] Nenhum fluxo executado para ticket ${ticket.id} - continuando com outras integrações`);
      }

      await ticket.update({
        sendInactiveMessage: false
      });
    }

    // ========== INTEGRAÇÕES E CHATBOT ANTIGO (apenas se FlowBuilder não executou) ==========
    
    // Fallback para chatbot antigo apenas se FlowBuilder não executou e tem queue
    if (!msg.key.fromMe && ticket.queueId && !ticket.user && !ticket.useIntegration && !ticket.integrationId) {
      logger.debug({
        ticketId: ticket.id,
        companyId,
        queueId: ticket.queueId,
        reason: "fallback_chatbot"
      }, `[CHATBOT] Executando chatbot antigo como fallback para ticket ${ticket.id}`);
      
      await sayChatbot(
        ticket.queueId,
        wbot,
        ticket,
        contact,
        msg,
        ticketTraking
      );
    }

    await ticket.reload();
  } catch (error: any) {
    Sentry.captureException(error);
    logger.error({ 
      error: error?.message || error,
      stack: error?.stack,
      errorName: error?.name,
      errorCode: error?.code,
      messageId: msg?.key?.id,
      remoteJid: msg?.key?.remoteJid,
      fromMe: msg?.key?.fromMe,
      isGroup: msg?.key?.remoteJid?.endsWith("@g.us"),
      whatsappId: wbot?.id,
      companyId
    }, "❌ Erro ao processar mensagem do WhatsApp");
  }
};

const handleMsgAck = async (
  msg: { key: WAMessageKey },
  chat: number | null | undefined,
  companyId: number
) => {
  await new Promise(r => setTimeout(r, 500));
  const io = getIO();

  if (!msg || !msg.key || !msg.key.id) {
    logger.error(`Mensagem de ACK inválida recebida: ${JSON.stringify(msg)}`);
    return;
  }

  try {
    const messageToUpdate = await Message.findOne({
      where: {
        wid: msg.key.id
      },
      include: [
        "contact",
        {
          model: Ticket,
          as: "ticket",
          include: [
            {
              model: Contact,
              attributes: [
                "id",
                "name",
                "number",
                "email",
                "profilePicUrl",
                "acceptAudioMessage",
                "active",
                "urlPicture",
                "companyId"
              ],
              include: ["extraInfo", "tags"]
            },
            {
              model: Queue,
              attributes: ["id", "name", "color"]
            },
            {
              model: Whatsapp,
              attributes: ["id", "name", "groupAsTicket", "tagColor"]
            },
            {
              model: User,
              attributes: ["id", "name"]
            },
            {
              model: Tag,
              as: "tags",
              attributes: ["id", "name", "color"]
            }
          ]
        },
        {
          model: Message,
          as: "quotedMsg",
          include: ["contact"]
        }
      ]
    });
    if (!messageToUpdate || messageToUpdate.ack >= chat) return;

    await messageToUpdate.update({ ack: chat });

    io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
      action: "update",
      message: messageToUpdate
    });

    if (chat >= 3 && !messageToUpdate.fromMe && messageToUpdate.ticket) {
      const ticket = messageToUpdate.ticket;
      if (ticket.unreadMessages > 0) {
        await ticket.update({ unreadMessages: 0 });
        await ticket.reload({
          include: [
            { model: Queue, as: "queue" },
            { model: User, as: "user" },
            { model: Contact, as: "contact", include: ["tags", "extraInfo"] },
            { model: Whatsapp, as: "whatsapp" },
            { model: Tag, as: "tags" }
          ]
        });

        io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
          action: "update",
          ticket: ticket
        });
      }
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`Error handling message ack. Err: ${err}`);
  }
};

const verifyRecentCampaign = async (
  message: proto.IWebMessageInfo,
  companyId: number
) => {
  if (!isValidMsg(message)) {
    return;
  }
  if (!message.key.fromMe) {
    const number = message.key.remoteJid.replace(/\D/g, "");
    const body = await getBodyMessage(message);
    const normalized = (body || "")
      .toString()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
    // Expandir palavras de confirmação aceitas
    const acceptedKeywords = [
      "sim",
      "s",
      "1",
      "ok",
      "quero",
      "aceito",
      "confirmo",
      "yes",
      "y",
      "confirmado",
      "aceitar"
    ];
    
    const accepted = acceptedKeywords.some(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, "i");
      return regex.test(normalized.replace(/[^\p{L}\p{N}\s]/gu, " "));
    });

    const campaigns = await Campaign.findAll({
      where: { companyId, status: "EM_ANDAMENTO", confirmation: true }
    });
    if (campaigns) {
      const ids = campaigns.map(c => c.id);
      let campaignShipping = await CampaignShipping.findOne({
        where: {
          campaignId: { [Op.in]: ids },
          number,
          confirmation: null,
          confirmationRequestedAt: { [Op.ne]: null },
          notConfirmedAt: { [Op.is]: null }
        }
      });

      if (!campaignShipping) {
        await new Promise(r => setTimeout(r, 500));
        campaignShipping = await CampaignShipping.findOne({
          where: {
            campaignId: { [Op.in]: ids },
            number,
            confirmation: null,
            confirmationRequestedAt: { [Op.ne]: null },
            notConfirmedAt: { [Op.is]: null }
          }
        });
      }

      if (campaignShipping) {
        if (accepted) {
          await campaignShipping.update({
            confirmedAt: moment(),
            confirmation: true
          });
          if (!campaignShipping.deliveredAt) {
            await publishMessageToCampaignDelayed(
              campaignShipping.campaignId,
              campaignShipping.id
            );
          }
        } else {
          // aguardando até timeout
        }
      }
    }
  }
};

const verifyOptOutRequest = async (
  message: proto.IWebMessageInfo,
  companyId: number
) => {
  if (!isValidMsg(message)) {
    return;
  }
  
  if (message.key.fromMe) {
    return; // Apenas mensagens recebidas
  }

  try {
    const number = message.key.remoteJid.replace(/\D/g, "");
    const body = await getBodyMessage(message);

    if (CampaignBlacklistService.containsOptOutKeywords(body)) {
      await CampaignBlacklistService.addToBlacklist(
        number,
        companyId,
        `Opt-out detectado automaticamente: "${body.substring(0, 100)}"`
      );

      logger.info(
        `🚫 Opt-out detectado e número ${number} adicionado à blacklist da empresa ${companyId}`
      );
    }
  } catch (error) {
    logger.error(`Erro ao verificar opt-out: ${error.message}`);
  }
};

const verifyCampaignMessageAndCloseTicket = async (
  message: proto.IWebMessageInfo,
  companyId: number,
  wbot: Session
) => {
  if (!isValidMsg(message)) {
    return;
  }

  const io = getIO();
  const body = await getBodyMessage(message);
  const isCampaign = /\u200c/.test(body);

  if (message.key.fromMe && isCampaign) {
    let msgContact: IMe;
    msgContact = await getContactMessage(message, wbot);
    const contact = await verifyContact(
      msgContact,
      wbot,
      companyId,
      msgContact.isGroupParticipant || false
    );

    const messageRecord = await Message.findOne({
      where: { wid: message.key.id!, companyId }
    });

    if (!isNull(messageRecord) && !isNil(messageRecord)) {
      const ticket = await Ticket.findByPk(messageRecord.ticketId);
      if (!ticket) return;

      if (ticket.status === "open" || ticket.userId || ticket.queueId) {
        logger.info(
          `[CAMPAIGN][SKIP_CLOSE] Mantendo ticket ${ticket.id} aberto (status=${ticket.status}, userId=${ticket.userId}, queueId=${ticket.queueId})`
        );
        return;
      }

      await ticket.update({ status: "closed", amountUsedBotQueues: 0 });

      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "delete",
        ticket,
        ticketId: ticket.id
      });

      io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
        action: "update",
        ticket,
        ticketId: ticket.id
      });
    }
  }
};

const filterMessages = (msg: WAMessage): boolean => {
  msgDB.save(msg);

  let __type: string | undefined = undefined;
  try {
    __type = getTypeMessage(msg as any) as any;
  } catch {}

  // Status enviados pelo celular NÃO geram eventos no Baileys
  // Status enviados pelo sistema são salvos em SendWhatsAppStatus
  // Respostas a status são processadas normalmente (remoteJid é do cliente, não status@broadcast)
  if (msg.key.remoteJid === "status@broadcast") {
    try {
      logger.debug(
        `[UP][filter][drop] reason=status@broadcast id=${msg?.key?.id} type=${__type} remoteJid=${msg?.key?.remoteJid} fromMe=${msg?.key?.fromMe}`
      );
    } catch {}
    return false;
  }

  if (msg.message?.protocolMessage?.editedMessage) return true;
  if (msg.message?.protocolMessage) {
    try {
      logger.debug(
        `[UP][filter][drop] reason=protocolMessage id=${msg?.key?.id} type=${__type} remoteJid=${msg?.key?.remoteJid}`
      );
    } catch {}
    return false;
  }

  if (msg.messageStubType) {
    const ignoredMessageTypes = [
      WAMessageStubType.REVOKE,
      WAMessageStubType.E2E_DEVICE_CHANGED,
      WAMessageStubType.E2E_IDENTITY_CHANGED,
      WAMessageStubType.CIPHERTEXT,
      WAMessageStubType.GROUP_PARTICIPANT_LEAVE,
      WAMessageStubType.GROUP_PARTICIPANT_ADD,
      WAMessageStubType.GROUP_PARTICIPANT_ADD_REQUEST_JOIN,
      WAMessageStubType.GROUP_CHANGE_DESCRIPTION,
      WAMessageStubType.GROUP_CHANGE_SUBJECT,
      WAMessageStubType.GROUP_CHANGE_ICON,
      WAMessageStubType.GROUP_PARTICIPANT_DEMOTE,
      WAMessageStubType.GROUP_PARTICIPANT_INVITE,
      WAMessageStubType.GROUP_PARTICIPANT_PROMOTE,
      WAMessageStubType.GROUP_PARTICIPANT_REMOVE
    ];

    if (
      typeof msg.messageStubType !== "undefined" &&
      ignoredMessageTypes.includes(Number(msg.messageStubType))
    ) {
      try {
        logger.debug(
          `[UP][filter][drop] reason=stubType(${Number(
            msg.messageStubType
          )}) id=${msg?.key?.id} remoteJid=${msg?.key?.remoteJid}`
        );
      } catch {}
      return false;
    }
  }

  if (msg.broadcast) {
    try {
      logger.debug(
        `[UP][filter][drop] reason=broadcast id=${msg?.key?.id} type=${__type} remoteJid=${msg?.key?.remoteJid}`
      );
    } catch {}
    return false;
  }

  return true;
};

const wbotMessageListener = (wbot: Session, companyId: number): void => {
  wbot.ev.on("messages.upsert", async (messageUpsert: ImessageUpsert) => {
    if ((wbot as any).__paused) {
      return;
    }
    
    // Verificar se conexão está fechada antes de processar mensagens
    try {
      if (wbot.ws && (wbot.ws.readyState === 2 || wbot.ws.readyState === 3)) {
        // Conexão está fechando (2) ou fechada (3)
        logger.debug('⏭️ Ignorando mensagens - conexão está fechada ou fechando');
        return;
      }
    } catch (e) {
      // Se não conseguir verificar, continuar (pode ser que ws não esteja disponível)
    }
    try {
      messageUpsert?.messages?.forEach(m => {
        let t: any = "unknown";
        try {
          t = getTypeMessage(m as any);
        } catch {}
        try {
          logger.debug(
            `[UP][raw] id=${m?.key?.id} type=${t} upsert=${messageUpsert?.type} fromMe=${m?.key?.fromMe} remoteJid=${m?.key?.remoteJid}`
          );
        } catch {}
      });
    } catch {}
    const messages = messageUpsert.messages
      .filter(filterMessages)
      .map(msg => msg);

    try {
      logger.debug(
        `[UP] after-filter count=${messages?.length || 0}/$${
          messageUpsert?.messages?.length || 0
        } type=${messageUpsert?.type}`
      );
    } catch {}

    if (!messages) return;

    messages.forEach(async (message: proto.IWebMessageInfo) => {
      ensureOwnMessageFlags(message, wbot);

      const t = getTypeMessage(message);
      if (
        message?.messageStubParameters?.length &&
        message.messageStubParameters[0].includes("absent")
      ) {
        const msg = {
          companyId: companyId,
          whatsappId: wbot.id,
          message: message
        };
        logger.warn("MENSAGEM PERDIDA", JSON.stringify(msg));
      }
      const messageExists = await Message.count({
        where: { wid: message.key.id!, companyId }
      });

      if (!messageExists) {
        let isCampaign = false;
        let body = await getBodyMessage(message);
        const fromMe = message?.key?.fromMe;
        if (fromMe) {
          isCampaign = /\u200c/.test(body);
        } else {
          if (/\u200c/.test(body)) body = body.replace(/\u200c/, "");
          if (body) {
            logger.debug("Validacao de mensagem: " + body);
          }
        }

        if (!isCampaign) {
          try {
            await handleMessage(message, wbot, companyId);
          } catch (err) {
            try {
              Sentry.captureException(err);
            } catch {}
            try {
              logger.error(
                `[UPsert][fallback] erro em handleMessage: ${
                  err?.message || err
                }`
              );
            } catch {}
          }
        }

        try {
          await verifyRecentCampaign(message, companyId);
          await verifyCampaignMessageAndCloseTicket(message, companyId, wbot);
          await verifyOptOutRequest(message, companyId);
        } catch (e) {
          try {
            logger.warn(
              `[UPsert] pós-processamento de campanha falhou: ${
                e?.message || e
              }`
            );
          } catch {}
        }

        // Dispatch webhook externo para messages.upsert
        try {
          DispatchBaileysWebhookService({
            eventType: "messages.upsert",
            companyId,
            whatsappId: wbot.id as number,
            data: { messages: [message], type: messageUpsert?.type }
          }).catch(() => {});
        } catch (e) {}
      }

      if (message.key.remoteJid?.endsWith("@g.us")) {
        try {
          // Verificar se conexão ainda está aberta antes de enviar ACK
          if (wbot.ws && wbot.ws.readyState === 1) {
            handleMsgAck(message, 2, companyId);
          } else {
            logger.debug('⏭️ Pulando ACK - conexão não está aberta');
          }
        } catch (err) {
          // Ignorar erros de ACK se conexão estiver fechada
          if (err?.message?.includes('Connection Closed') || err?.message?.includes('428')) {
            logger.debug('⏭️ Erro ao enviar ACK - conexão fechada (ignorando)');
          } else {
            logger.error(`Erro ao enviar ACK: ${err?.message || err}`);
          }
        }
      }
    });
  });

  wbot.ev.on("messages.update", (messageUpdate: WAMessageUpdate[]) => {
    if ((wbot as any).__paused) return;
    if (messageUpdate.length === 0) return;
    messageUpdate.forEach(async (message: WAMessageUpdate) => {
      if (!message || !message.key) {
        return;
      }

      if (message.update?.message?.editedMessage?.message === null) {
        return;
      }

      // Só marcar como lida mensagens RECEBIDAS (não fromMe) que têm conteúdo novo
      // NÃO chamar readMessages para updates de status/ACK — isso causa loop de feedback
      if (!message.key.fromMe && message.update?.message) {
        (wbot as WASocket)!.readMessages([message.key]);
      }

      const msgUp = { ...messageUpdate };

      if (
        msgUp["0"]?.update.messageStubType === 1 &&
        msgUp["0"]?.key.remoteJid !== "status@broadcast"
      ) {
        MarkDeleteWhatsAppMessage(
          msgUp["0"]?.key.remoteJid,
          null,
          msgUp["0"]?.key.id,
          companyId
        );
      }

      // Só publicar ACK se houver status definido
      const status = message.update.status;
      if (status === undefined || status === null) {
        return;
      }

      let ack;
      if (status === 3 && message?.key?.fromMe) {
        ack = 2;
      } else {
        ack = status;
      }

      // Ignorar ACK 0 (status desconhecido)
      if (!ack || ack < 1) {
        return;
      }

      try {
        await publishMessage("ack", {
          whatsappId: wbot.id as number,
          companyId,
          type: "ack",
          body: "",
          timestamp: new Date(),
          messageId: message.key.id,
          ack: ack
        });
      } catch (error) {
        logger.error("Erro ao publicar ACK no RabbitMQ:", error);
        handleMsgAck(message, ack, companyId);
      }

      try {
        const hasContentUpdate = !!message.update?.message;
        if (hasContentUpdate) {
          const rebuilt: any = {
            key: message.key,
            message: message.update.message,
            messageTimestamp:
              (message as any).messageTimestamp ||
              Math.floor(Date.now() / 1000),
            pushName: (message as any).pushName,
            status: message.update.status
          } as proto.IWebMessageInfo;

          let t: any = "unknown";
          try {
            t = getTypeMessage(rebuilt as any);
          } catch {}
          try {
            logger.debug(
              `[UPD][raw-content] id=${message?.key?.id} type=${t} fromMe=${message?.key?.fromMe} remoteJid=${message?.key?.remoteJid}`
            );
          } catch {}

          try {
            const exists = await Message.count({
              where: { wid: message.key.id!, companyId }
            });
            if (!exists) {
              try {
                await handleMessage(rebuilt as any, wbot, companyId);
                try {
                  logger.debug(
                    `[UPD][processed] id=${message?.key?.id} type=${t} remoteJid=${message?.key?.remoteJid}`
                  );
                } catch {}
              } catch (procErr) {
                try {
                  Sentry.captureException(procErr);
                } catch {}
                logger.error(
                  `Erro ao processar conteúdo via messages.update: ${
                    procErr?.message || procErr
                  }`
                );
              }
            } else {
              try {
                logger.debug(
                  `[UPD][skip-exists] id=${message?.key?.id} já persistida`
                );
              } catch {}
            }
          } catch {}
        }
      } catch (updErr) {
        logger.error(
          `Falha ao tratar conteúdo em messages.update: ${
            updErr?.message || updErr
          }`
        );
      }

      // Dispatch webhook externo para messages.update
      try {
        DispatchBaileysWebhookService({
          eventType: "messages.update",
          companyId,
          whatsappId: wbot.id as number,
          data: { key: message.key, update: message.update }
        }).catch(() => {});
      } catch (e) {}
    });
  });

  wbot.ev.on("contacts.update", (contacts: any) => {
    if ((wbot as any).__paused) return;
    contacts.forEach(async (contact: any) => {
      if (!contact?.id) return;

      if (typeof contact.imgUrl !== "undefined") {
        const isGroupParticipant = contact.id.includes("@g.us")
          ? false
          : contact.id.includes("@s.whatsapp.net") && contact.participant
          ? true
          : false;

        let newUrl = "";
        if (isGroupParticipant) {
          newUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
        } else {
          if (contact.imgUrl === "") {
            return;
          }

          newUrl = await getProfilePicUrl(wbot, contact.id, companyId);
        }

        const existingContact = await Contact.findOne({
          where: {
            number: contact.id.replace(/\D/g, ""),
            companyId: companyId
          }
        });

        if (
          existingContact &&
          existingContact.urlPicture &&
          !existingContact.urlPicture.includes("nopicture.png")
        ) {
          const existingUrlBase = existingContact.profilePicUrl?.split("?")[0];
          const newUrlBase = newUrl?.split("?")[0];

          if (existingUrlBase === newUrlBase) {
            return;
          }
        }

        const contactData = {
          name: contact.id.replace(/\D/g, ""),
          number: contact.id.replace(/\D/g, ""),
          isGroup: contact.id.includes("@g.us") ? true : false,
          companyId: companyId,
          remoteJid: contact.id,
          profilePicUrl: newUrl,
          whatsappId: wbot.id,
          wbot: wbot
        };

        await CreateOrUpdateContactService(contactData);
      }
    });

    // Dispatch webhook externo para contacts.update
    try {
      DispatchBaileysWebhookService({
        eventType: "contacts.update",
        companyId,
        whatsappId: wbot.id as number,
        data: { contacts }
      }).catch(() => {});
    } catch (e) {}
  });
  wbot.ev.on("groups.update", (groupUpdate: GroupMetadata[]) => {
    if ((wbot as any).__paused) return;
    if (!groupUpdate[0]?.id) return;
    if (groupUpdate.length === 0) return;
    groupUpdate.forEach(async (group: GroupMetadata) => {
      const number = group.id.replace(/\D/g, "");
      const nameGroup = group.subject || number;

      let profilePicUrl: string = "";

      try {
        profilePicUrl = await getProfilePicUrl(wbot, group.id, companyId);
      } catch (e) {
        Sentry.captureException(e);
        profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
      }

      const contactData = {
        name: nameGroup,
        number: number,
        isGroup: true,
        companyId: companyId,
        remoteJid: group.id,
        profilePicUrl,
        whatsappId: wbot.id,
        wbot: wbot
      };

      await CreateOrUpdateContactService(contactData);

      try {
        await invalidateGroupMetadata(wbot.id, group.id);
      } catch (e) {
        logger.warn?.(
          `Falha ao invalidar cache de metadados para ${group.id}: ${
            e?.message || e
          }`
        );
      }
    });

    // Dispatch webhook externo para groups.update
    try {
      DispatchBaileysWebhookService({
        eventType: "groups.update",
        companyId,
        whatsappId: wbot.id as number,
        data: { groups: groupUpdate }
      }).catch(() => {});
    } catch (e) {}
  });

  wbot.ev.on(
    "message-receipt.update",
    async (receiptUpdate: MessageUserReceiptUpdate[]) => {
      if ((wbot as any).__paused) return;
      const io = getIO();

      for (const { key, receipt } of receiptUpdate) {
        if (receipt.readTimestamp) {
          try {
            const messageToUpdate = await Message.findOne({
              where: {
                wid: key.id,
                companyId: companyId
              },
              include: [
                {
                  model: Ticket,
                  as: "ticket",
                  where: { companyId: companyId },
                  required: true,
                  include: [
                    { model: Queue, as: "queue" },
                    { model: User, as: "user" },
                    {
                      model: Contact,
                      as: "contact",
                      include: ["tags", "extraInfo"]
                    },
                    { model: Whatsapp, as: "whatsapp" },
                    { model: Tag, as: "tags" }
                  ]
                }
              ]
            });

            if (messageToUpdate && !messageToUpdate.fromMe) {
              if (messageToUpdate.ack < 3) {
                await messageToUpdate.update({ ack: 3 });
                io.of(String(companyId)).emit(
                  `company-${companyId}-appMessage`,
                  {
                    action: "update",
                    message: messageToUpdate
                  }
                );
              }
            }
          } catch (err) {
            if (!err.message?.includes("Message.findOne")) {
              Sentry.captureException(err);
              logger.error(
                `Erro ao processar message-receipt.update: ${err.message}`
              );
            }
          }
        }
      }
    }
  );
};

export {
  wbotMessageListener,
  isValidMsg,
  getTypeMessage,
  handleMsgAck
};
