import { WAMessage, delay, MiscMessageGenerationOptions } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import logger from "../../utils/logger";
import { isNil } from "lodash";

import formatBody from "../../helpers/Mustache";
import { buildMentionedJid } from "./buildMentionedJid";
import Contact from "../../models/Contact";
import Queue from "../../models/Queue";
import Whatsapp from "../../models/Whatsapp";
import User from "../../models/User";
import Tag from "../../models/Tag";
import buildQuotedMessage from "../../helpers/BuildQuotedMessage";
import { WhatsAppServiceFactory } from "../WhatsAppService/WhatsAppServiceFactory";
import { IWhatsAppMessage } from "../WhatsAppService/interfaces/IWhatsAppProvider";

interface Request {
  body: string;
  ticket: Ticket;
  quotedMsg?: Message;
  msdelay?: number;
  vCard?: Contact | Contact[];
  isForwarded?: boolean;
  linkPreview?: boolean;
  optimisticWid?: string;
}

const SendWhatsAppMessage = async ({
  body,
  ticket,
  quotedMsg,
  msdelay = 1000,
  vCard,
  isForwarded = false,
  linkPreview = true,
  optimisticWid
}: Request): Promise<WAMessage> => {
  let messageOptions: MiscMessageGenerationOptions | undefined;

  if (!ticket.whatsappId) {
    logger.error(`❌ Erro: Ticket ${ticket.id} não tem WhatsApp associado`);
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  // Buscar dados ATUALIZADOS do WhatsApp do banco (evitar cache)
  const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
  
  if (!whatsapp) {
    logger.error(`❌ Erro: WhatsApp ${ticket.whatsappId} não encontrado no banco`);
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  if (whatsapp.status !== "CONNECTED") {
    logger.error(
      `❌ Erro ao enviar mensagem na company ${ticket.companyId} - ticket ID: ${ticket.id}`
    );
    logger.error(
      `📋 Detalhes: status do ticket: ${ticket.status}, canal: ${ticket.channel}, whatsappId: ${ticket.whatsappId}`
    );
    logger.error(
      `📱 Status do WhatsApp (RECARREGADO DO BANCO): ${whatsapp.status}`
    );
    throw new AppError("ERR_WAPP_NOT_CONNECTED");
  }

  // Verificar se deve usar provider (somente WhatsMeow)
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     whatsapp?.provider === "whatsmeow";
  
  let wbot: any;
  let provider: any;
  
  if (useProvider) {
    const { WhatsAppServiceFactory } = await import("../WhatsAppService/WhatsAppServiceFactory");
    provider = WhatsAppServiceFactory.getProvider(whatsapp);
  } else {
    wbot = await GetTicketWbot(ticket);
  }

  const contactNumber = await Contact.findByPk(ticket.contactId);

  let number: string;

  if (
    contactNumber.remoteJid &&
    contactNumber.remoteJid !== "" &&
    contactNumber.remoteJid.includes("@")
  ) {
    number = contactNumber.remoteJid;
  } else {
    number = `${contactNumber.number}@${
      ticket.isGroup ? "g.us" : "s.whatsapp.net"
    }`;
  }

  if (quotedMsg) {
    const chatMessages = await Message.findOne({
      where: {
        id: quotedMsg.id
      }
    });

    const quotedMessage = buildQuotedMessage(chatMessages ?? quotedMsg);

    if (quotedMessage) {
      messageOptions = {
        quoted: quotedMessage
      };
    }
  }

  const updateOptimisticMessage = async (
    sentMessage: WAMessage | undefined
  ): Promise<void> => {
    if (!optimisticWid || !sentMessage) {
      return;
    }

    try {
      const realWid = sentMessage?.key?.id;
      if (!realWid) {
        return;
      }

      let createdAt = sentMessage?.messageTimestamp
        ? new Date(Number(sentMessage.messageTimestamp) * 1000)
        : new Date();

      const optimistic = await Message.findOne({
        where: { wid: optimisticWid, companyId: ticket.companyId },
        include: [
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
              { model: Queue, attributes: ["id", "name", "color"] },
              {
                model: Whatsapp,
                attributes: ["id", "name", "groupAsTicket"]
              },
              { model: User, attributes: ["id", "name"] },
              {
                model: Tag,
                as: "tags",
                attributes: ["id", "name", "color"]
              }
            ]
          },
          { model: Message, as: "quotedMsg", include: ["contact"] }
        ]
      });

      if (!optimistic) {
        return;
      }

      try {
        const { ensureMonotonicCreatedAt } = await import(
          "../../helpers/ensureMonotonicCreatedAt"
        );
        createdAt = await ensureMonotonicCreatedAt(
          optimistic.ticketId,
          createdAt
        );
      } catch {}

      await optimistic.update({
        wid: realWid,
        createdAt,
        ack: 1,
        dataJson: JSON.stringify(sentMessage)
      });

      const io = (await import("../../libs/socket")).getIO();
      io.of(String(ticket.companyId)).emit(
        `company-${ticket.companyId}-appMessage`,
        {
          action: "update",
          message: optimistic
        }
      );
    } catch (err) {
      logger.warn(
        `[WPP][SEND][optimistic] falha ao atualizar mensagem otimista: ${
          err?.message || err
        }`
      );
    }
  };

  if (!isNil(vCard)) {
    try {
      // vCard ainda não está implementado nos providers, usar Baileys diretamente
      if (useProvider && provider) {
        logger.warn({ whatsappId: whatsapp.id }, 'vCard não suportado via provider, usando Baileys diretamente');
        // Para WhatsMeow, vCard ainda não está implementado
        // Por enquanto, vamos usar o wbot se disponível
        try {
          wbot = await GetTicketWbot(ticket);
        } catch {
          throw new AppError("ERR_VCARD_NOT_SUPPORTED");
        }
      }
      
      if (Array.isArray(vCard)) {
        await delay(msdelay);

        const contactsArray = vCard.map(contact => {
          const firstName = contact.name.split(" ")[0];
          const lastName = String(contact.name)
            .replace(contact.name.split(" ")[0], "")
            .trim();

          const vcard =
            `BEGIN:VCARD\n` +
            `VERSION:3.0\n` +
            `N:${lastName};${firstName};;;\n` +
            `FN:${contact.name}\n` +
            `TEL;type=CELL;waid=${contact.number}:+${contact.number}\n` +
            `END:VCARD`;

          return { vcard };
        });

        const sentMessage = await wbot.sendMessage(
          number,
          {
            contacts: {
              displayName:
                contactsArray.length > 1 ? "Contatos" : vCard[0].name,
              contacts: contactsArray
            }
          },
          messageOptions
        );

        await updateOptimisticMessage(sentMessage);

        await ticket.update({
          lastMessage: `${contactsArray.length} contato(s)`,
          imported: null
        });

        return sentMessage;
      } else if (typeof vCard === "object") {
        const numberContact = vCard.number;
        const firstName = vCard.name.split(" ")[0];
        const lastName = String(vCard.name)
          .replace(vCard.name.split(" ")[0], "")
          .trim();

        const vcard =
          `BEGIN:VCARD\n` +
          `VERSION:3.0\n` +
          `N:${lastName};${firstName};;;\n` +
          `FN:${vCard.name}\n` +
          `TEL;type=CELL;waid=${numberContact}:+${numberContact}\n` +
          `END:VCARD`;

        await delay(msdelay);
        const sentMessage = await wbot.sendMessage(
          number,
          {
            contacts: {
              displayName: vCard.name,
              contacts: [{ vcard }]
            }
          },
          messageOptions
        );

        await updateOptimisticMessage(sentMessage);

        await ticket.update({
          lastMessage: `Contato: ${vCard.name}`,
          imported: null
        });

        return sentMessage;
      }
    } catch (err) {
      Sentry.captureException(err);
      logger.error(err);
      throw new AppError("ERR_SENDING_WAPP_MSG");
    }
  }

  try {
    await delay(msdelay);
    const isGroup = Boolean(ticket.isGroup);
    const formatted = formatBody(body, ticket);
    let mentionedJid: string[] | undefined = undefined;
    
    let sentMessage: WAMessage | IWhatsAppMessage;
    
    // Usar provider se disponível
    if (provider && useProvider) {
      if (isGroup) {
        try {
          // Para grupos, ainda precisamos do wbot para mentionedJid
          const tempWbot = await GetTicketWbot(ticket);
          mentionedJid = await buildMentionedJid(tempWbot as any, number, formatted);
        } catch {}
      }
      
      // Converter quotedMsg para formato do provider se necessário
      let quotedProviderMsg = undefined;
      if (quotedMsg) {
        const chatMessages = await Message.findOne({
          where: { id: quotedMsg.id }
        });
        if (chatMessages?.dataJson) {
          try {
            const quotedData = JSON.parse(chatMessages.dataJson);
            quotedProviderMsg = {
              key: {
                id: quotedData.key?.id,
                remoteJid: quotedData.key?.remoteJid || number,
                fromMe: quotedData.key?.fromMe || false,
                participant: quotedData.key?.participant
              },
              message: quotedData.message || {},
              messageTimestamp: quotedData.messageTimestamp
            };
          } catch {}
        }
      }
      
      const providerMessage = await provider.sendTextMessage(
        whatsapp.id,
        number,
        formatted,
        {
          quoted: quotedProviderMsg,
          mentionedJid,
          linkPreview,
          isForwarded
        }
      );
      
      // Converter IWhatsAppMessage para WAMessage para compatibilidade
      sentMessage = {
        key: {
          id: providerMessage.key.id,
          remoteJid: providerMessage.key.remoteJid,
          fromMe: providerMessage.key.fromMe,
          participant: providerMessage.key.participant
        },
        message: providerMessage.message,
        messageTimestamp: providerMessage.messageTimestamp
      } as WAMessage;
    } else {
      // Usar Baileys diretamente (comportamento original)
      if (isGroup) {
        try {
          mentionedJid = await buildMentionedJid(wbot as any, number, formatted);
        } catch {}
      }

      sentMessage = await wbot.sendMessage(
        number,
        {
          text: formatted,
          contextInfo: {
            forwardingScore: isForwarded ? 2 : 0,
            isForwarded: isForwarded ? true : false,
            ...(mentionedJid ? { mentionedJid } : {})
          },
          ...(linkPreview === false && { linkPreview: null })
        },
        messageOptions
      );
    }
    
    await updateOptimisticMessage(sentMessage as WAMessage);
    try {
      const k: any = sentMessage?.key || {};
      logger.debug(
        `[WPP][SEND][text] key extras -> senderLid=${
          k.senderLid || k.sender_lid || ""
        } senderPn=${k.senderPn || k.sender_pn || ""} participantLid=${
          k.participantLid || k.participant_lid || ""
        } participantPn=${
          k.participantPn || k.participant_pn || ""
        } peerRecipientPn=${k.peerRecipientPn || k.peer_recipient_pn || ""}`
      );
    } catch {}
    try {
      await ticket.update({ lastMessage: formatted, imported: null });
      const io = (await import("../../libs/socket")).getIO();
      io.of(String(ticket.companyId)).emit(
        `company-${ticket.companyId}-ticket`,
        {
          action: "update",
          ticket
        }
      );
    } catch {}
    return sentMessage;
  } catch (err) {
    if (err?.message === "ERR_WAPP_PAUSED") {
      throw new AppError("ERR_WAPP_PAUSED", 423);
    }
    logger.error(
      `❌ Erro ao enviar mensagem na company ${ticket.companyId} - ticket ID: ${ticket.id}`
    );
    logger.error(
      `📋 Detalhes: status do ticket: ${ticket.status}, canal: ${ticket.channel}, whatsappId: ${ticket.whatsappId}`
    );
    logger.error(
      `📱 Status do WhatsApp: ${ticket.whatsapp?.status || "desconhecido"}`
    );

    Sentry.captureException(err);
    logger.error(err);
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};

export default SendWhatsAppMessage;
