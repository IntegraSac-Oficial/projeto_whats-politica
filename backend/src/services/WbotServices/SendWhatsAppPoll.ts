import { WAMessage, delay, proto, generateWAMessageFromContent } from "baileys";
import * as Sentry from "@sentry/node";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Whatsapp from "../../models/Whatsapp";
import formatBody from "../../helpers/Mustache";
import logger from "../../utils/logger";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";
import CreateMessageService from "../MessageServices/CreateMessageService";
import { randomBytes } from "crypto";

interface Request {
  ticket: Ticket;
  name: string;
  options: string[];
  selectableCount?: number;
  msdelay?: number;
}

const buildPollTextBody = (pollName: string, pollOptions: string[]) =>
  `📊 Enquete: ${pollName}\n${pollOptions.map((v, i) => `${i + 1}. ${v}`).join("\n")}`;

/**
 * canove/whaileys (v6.4.3) não suporta o atalho `{ poll: ... }` no sendMessage.
 * Ao enviar `{ poll: ... }`, a lib cai em `prepareWAMessageMedia` e lança Boom 400 "Invalid media type".
 *
 * Aqui nós construímos o proto `pollCreationMessage` e enviamos via `relayMessage`,
 * incluindo `messageContextInfo.messageSecret` para melhorar compatibilidade com versões novas do WhatsApp.
 */
const sendPollViaBaileysRelay = async ({
  wbot,
  jid,
  pollName,
  pollOptions,
  selectableCount
}: {
  wbot: any;
  jid: string;
  pollName: string;
  pollOptions: string[];
  selectableCount: number;
}): Promise<WAMessage> => {
  const userJid: string | undefined =
    wbot?.user?.id || wbot?.authState?.creds?.me?.id || undefined;

  const encKey = randomBytes(32);
  const messageSecret = randomBytes(32);

  const pollCreation = proto.Message.PollCreationMessage.fromObject({
    encKey,
    name: pollName,
    options: pollOptions.map(optionName => ({ optionName })),
    selectableOptionsCount: selectableCount,
    pollContentType: proto.Message.PollContentType.TEXT,
    pollType: proto.Message.PollType.POLL
  });

  const content = {
    pollCreationMessage: pollCreation,
    messageContextInfo: proto.MessageContextInfo.fromObject({ messageSecret })
  };

  const fullMsg = generateWAMessageFromContent(jid, content as any, {
    userJid
  } as any) as unknown as WAMessage;

  await wbot.relayMessage(jid, (fullMsg as any).message, {
    messageId: (fullMsg as any).key?.id
  });

  return fullMsg;
};

const SendWhatsAppPoll = async ({
  ticket,
  name,
  options,
  selectableCount = 1,
  msdelay = 0
}: Request): Promise<WAMessage> => {
  if (!ticket.whatsappId) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
  if (!whatsapp) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  if (whatsapp.status !== "CONNECTED") {
    throw new AppError("ERR_WAPP_NOT_CONNECTED");
  }

  const contactNumber = await Contact.findByPk(ticket.contactId);
  if (!contactNumber) {
    throw new AppError("Contact not found");
  }

  let number: string;
  if (contactNumber.remoteJid && contactNumber.remoteJid !== "" && contactNumber.remoteJid.includes("@")) {
    number = contactNumber.remoteJid;
  } else {
    number = `${contactNumber.number}@${ticket.isGroup ? "g.us" : "s.whatsapp.net"}`;
  }

  if (!options || options.length < 2) {
    throw new AppError("Poll must have at least 2 options");
  }

  if (options.length > 12) {
    throw new AppError("Poll can have maximum 12 options");
  }

  // Verificar se deve usar provider
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     (whatsapp?.provider === "whatsmeow" || 
                      whatsapp?.provider === "meta" || 
                      whatsapp?.provider === "metaapi" ||
                      whatsapp?.provider === "cloudapi");

  try {
    await delay(msdelay);

    let sentMessage: any;
    let sentViaBaileysRelay = false;

    const pollNameFormatted = formatBody(name, ticket);
    const pollOptionsFormatted = options.map(option => formatBody(option, ticket));
    const selectable =
      Number.isFinite(Number(selectableCount)) && Number(selectableCount) > 0
        ? Number(selectableCount)
        : 1;

    if (useProvider) {
      try {
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        
        // Verificar se o provider suporta polls
        if (provider.sendPollMessage) {
          logger.info({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider,
            to: number,
            pollName: name,
            optionsCount: options.length,
            contactId: ticket.contactId,
            ticketId: ticket.id
          }, '📊 Enviando enquete via provider');
          
          const pollData = {
            name: pollNameFormatted,
            values: pollOptionsFormatted,
            selectableCount: selectable
          };

          logger.info({ 
            whatsappId: whatsapp.id,
            to: number,
            pollData: {
              name: pollData.name,
              valuesCount: pollData.values.length,
              selectableCount: pollData.selectableCount
            }
          }, '📊 Dados da enquete antes do envio');

          const providerMessage = await provider.sendPollMessage(
            whatsapp.id,
            number,
            pollData
          );

          logger.info({ 
            whatsappId: whatsapp.id,
            messageId: providerMessage.key.id,
            remoteJid: providerMessage.key.remoteJid,
            timestamp: providerMessage.messageTimestamp
          }, '✅ Enquete enviada via provider com sucesso');

          // Converter IWhatsAppMessage para WAMessage para compatibilidade
          sentMessage = {
            key: {
              id: providerMessage.key.id,
              remoteJid: number,
              fromMe: true,
              participant: providerMessage.key.participant
            },
            message: providerMessage.message || { poll: pollData },
            messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
          } as WAMessage;

          logger.info({ whatsappId: whatsapp.id, messageId: sentMessage.key.id }, '✅ Enquete enviada via provider');
          
          // Salvar mensagem no banco de dados
          try {
            logger.info({ 
              whatsappId: whatsapp.id,
              messageId: providerMessage.key.id,
              ticketId: ticket.id,
              companyId: ticket.companyId
            }, '💾 Iniciando salvamento da enquete no banco de dados');
            
            const msgBody = `📊 Enquete: ${pollData.name}\n${pollData.values.map((v, i) => `${i + 1}. ${v}`).join('\n')}`;
            const tsSeconds = providerMessage.messageTimestamp || Math.floor(Date.now() / 1000);
            const createdAtISO = new Date(Math.floor(tsSeconds * 1000)).toISOString();
            
            const messageData = {
              wid: providerMessage.key.id,
              ticketId: ticket.id,
              contactId: undefined, // Mensagens enviadas não têm contactId
              body: msgBody,
              fromMe: true,
              mediaType: 'pollCreationMessage',
              read: true,
              ack: 1, // Mensagem enviada
              remoteJid: providerMessage.key.remoteJid || number,
              participant: providerMessage.key.participant,
              dataJson: JSON.stringify({
                key: providerMessage.key,
                message: providerMessage.message || { pollCreationMessage: pollData },
                messageTimestamp: tsSeconds
              }),
              createdAt: createdAtISO,
              ticketImported: ticket.imported,
              isForwarded: false,
              quotedMsgId: undefined
            };
            
            logger.info({ 
              whatsappId: whatsapp.id,
              messageData: {
                wid: messageData.wid,
                ticketId: messageData.ticketId,
                body: messageData.body.substring(0, 50) + '...',
                mediaType: messageData.mediaType,
                fromMe: messageData.fromMe
              }
            }, '💾 Dados da mensagem preparados para salvamento');
            
            const savedMessage = await CreateMessageService({
              messageData,
              companyId: ticket.companyId
            });
            
            logger.info({ 
              whatsappId: whatsapp.id, 
              messageId: savedMessage.id, 
              wid: providerMessage.key.id,
              ticketId: ticket.id
            }, '✅ Enquete salva no banco de dados com sucesso');
          } catch (saveError: any) {
            // Não falhar o envio se houver erro ao salvar, mas logar o erro completo
            logger.error({ 
              error: saveError?.message || saveError,
              errorStack: saveError?.stack,
              errorCode: saveError?.code,
              whatsappId: whatsapp.id,
              messageId: providerMessage.key.id,
              ticketId: ticket.id,
              companyId: ticket.companyId,
              fullError: saveError
            }, '❌ Erro ao salvar enquete no banco de dados');
          }
        } else {
          // Provider não suporta polls, usar Baileys como fallback
          logger.warn({ whatsappId: whatsapp.id, provider: whatsapp.provider }, '⚠️ Provider não suporta enquetes, usando Baileys como fallback');
          const wbot = await GetTicketWbot(ticket);
          sentMessage = await sendPollViaBaileysRelay({
            wbot,
            jid: number,
            pollName: pollNameFormatted,
            pollOptions: pollOptionsFormatted,
            selectableCount: selectable
          });
          sentViaBaileysRelay = true;
        }
      } catch (providerError: any) {
        const statusCode = providerError?.response?.status || providerError?.statusCode;
        const errorMessage = providerError?.response?.data?.error || providerError?.message || providerError;
        
        logger.error({ 
          error: errorMessage,
          statusCode,
          errorCode: providerError?.code,
          whatsappId: whatsapp.id, 
          provider: whatsapp.provider,
          fullError: providerError
        }, '❌ Erro ao enviar enquete via provider');
        
        // Se for 404 (Session not found), não tentar fallback para Baileys
        // pois significa que a sessão WhatsMeow não está disponível
        if (statusCode === 404) {
          logger.error({ 
            whatsappId: whatsapp.id,
            provider: whatsapp.provider,
            error: errorMessage
          }, '❌ Sessão WhatsMeow não encontrada (404), não é possível fazer fallback');
          throw new AppError(`Sessão WhatsMeow não encontrada para WhatsApp ID ${whatsapp.id}. Certifique-se de que a sessão foi iniciada e está conectada.`);
        }
        
        // Para outros erros, tentar fallback para Baileys
        logger.warn({ 
          whatsappId: whatsapp.id,
          provider: whatsapp.provider 
        }, '⚠️ Tentando fallback para Baileys após erro no provider');
        
        try {
          const wbot = await GetTicketWbot(ticket);
          sentMessage = await sendPollViaBaileysRelay({
            wbot,
            jid: number,
            pollName: pollNameFormatted,
            pollOptions: pollOptionsFormatted,
            selectableCount: selectable
          });
          sentViaBaileysRelay = true;
          logger.info({ whatsappId: whatsapp.id }, '✅ Enquete enviada via Baileys (fallback)');
        } catch (baileysError: any) {
          logger.error({ 
            baileysError,
            providerError: errorMessage,
            whatsappId: whatsapp.id 
          }, '❌ Erro no fallback para Baileys');
          throw providerError; // Lançar erro original do provider
        }
      }
    } else {
      // Usar Baileys
      const wbot = await GetTicketWbot(ticket);
      sentMessage = await sendPollViaBaileysRelay({
        wbot,
        jid: number,
        pollName: pollNameFormatted,
        pollOptions: pollOptionsFormatted,
        selectableCount: selectable
      });
      sentViaBaileysRelay = true;
    }

    // Persistir enquete enviada via Baileys-relay no banco (pois não passa pelo fluxo padrão do sendMessage)
    if (sentViaBaileysRelay) {
      try {
        const wid = (sentMessage as any)?.key?.id;
        if (wid) {
          const msgBody = buildPollTextBody(pollNameFormatted, pollOptionsFormatted);
          const tsSeconds =
            (sentMessage as any)?.messageTimestamp || Math.floor(Date.now() / 1000);
          const createdAtISO = new Date(Math.floor(tsSeconds * 1000)).toISOString();

          await CreateMessageService({
            messageData: {
              wid,
              ticketId: ticket.id,
              contactId: undefined,
              body: msgBody,
              fromMe: true,
              mediaType: "pollCreationMessage",
              read: true,
              ack: 1,
              remoteJid: number,
              participant: (sentMessage as any)?.key?.participant,
              dataJson: JSON.stringify(sentMessage),
              createdAt: createdAtISO,
              ticketImported: ticket.imported,
              isForwarded: false,
              quotedMsgId: undefined
            } as any,
            companyId: ticket.companyId
          });
        }
      } catch (saveError: any) {
        logger.error(
          {
            error: saveError?.message || saveError,
            stack: saveError?.stack,
            ticketId: ticket.id,
            whatsappId: whatsapp.id
          },
          "❌ Erro ao salvar enquete (Baileys) no banco de dados"
        );
      }
    }

    await ticket.update({ 
      lastMessage: `Enquete: ${name}`, 
      imported: null 
    });

    return sentMessage;
  } catch (err) {
    Sentry.captureException(err);
    logger.error({ error: err, ticketId: ticket.id }, '❌ Erro ao enviar enquete');
    throw new AppError("ERR_SENDING_POLL");
  }
};

export default SendWhatsAppPoll;

