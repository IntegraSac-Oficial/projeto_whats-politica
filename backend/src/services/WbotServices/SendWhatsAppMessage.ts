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
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";
import { IWhatsAppMessage } from "../WhatsappService/interfaces/IWhatsAppProvider";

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

  // Verificar se deve usar provider (WhatsMeow ou Meta API)
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     (whatsapp?.provider === "whatsmeow" || whatsapp?.provider === "meta");
  
  let wbot: any;
  let provider: any;
  
  if (useProvider) {
    const { WhatsAppServiceFactory } = await import("../WhatsappService/WhatsAppServiceFactory");
    provider = WhatsAppServiceFactory.getProvider(whatsapp);
  } else {
    wbot = await GetTicketWbot(ticket);
  }

  const contactNumber = await Contact.findByPk(ticket.contactId);

  // Verificar consentimento (opt-in/opt-out) para Meta API
  if (useProvider && whatsapp?.provider === "meta" && !ticket.isGroup) {
    try {
      const ContactConsentService = (await import("../ContactServices/ContactConsentService")).default;
      const hasOptIn = await ContactConsentService.hasOptIn(contactNumber.id, ticket.companyId);
      
      if (!hasOptIn) {
        logger.warn({ 
          contactId: contactNumber.id, 
          companyId: ticket.companyId,
          ticketId: ticket.id
        }, "⚠️ Tentativa de envio para contato sem opt-in");
        throw new AppError("Contato optou por não receber mensagens. É necessário opt-in para enviar.", 403);
      }
    } catch (error: any) {
      if (error instanceof AppError && error.message === "ERR_CONTACT_OPT_OUT") {
        throw error;
      }
      logger.error({ error, contactId: contactNumber.id }, "Erro ao verificar consentimento");
      // Em caso de erro na verificação, continuar (não bloquear mensagens legítimas)
    }
  }

  const buildDefaultJid = (): string =>
    `${contactNumber.number}@${
      ticket.isGroup ? "g.us" : "s.whatsapp.net"
    }`;

  let number: string;

  if (
    contactNumber.remoteJid &&
    contactNumber.remoteJid !== "" &&
    contactNumber.remoteJid.includes("@") &&
    !contactNumber.remoteJid.includes("@lid")
  ) {
    number = contactNumber.remoteJid;
  } else {
    number = buildDefaultJid();

    // Opcional: atualizar contato para usar o JID normalizado, evitando @lid futuros
    try {
      if (
        contactNumber.remoteJid === null ||
        contactNumber.remoteJid?.includes("@lid")
      ) {
        await contactNumber.update({ remoteJid: number });
      }
    } catch (updateError) {
      logger.debug(
        { contactId: contactNumber.id, error: updateError?.message },
        "[SendWhatsAppMessage] Falha ao atualizar remoteJid normalizado (não crítico)"
      );
    }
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
    let templateSent = false; // Flag para indicar se mensagem foi enviada via template
    
    // Usar provider se disponível
    if (provider && useProvider) {
      if (isGroup) {
        try {
          // Para grupos, ainda precisamos do wbot para mentionedJid
          const tempWbot = await GetTicketWbot(ticket);
          mentionedJid = await buildMentionedJid(tempWbot as any, number, formatted);
        } catch {}
      }
      
      // Para Meta API: Verificar se precisa usar template (fora da janela de 24h)
      if (whatsapp.provider === "meta" && !ticket.isGroup) {
        try {
          const MetaTemplateService = (await import("../MetaAPIServices/MetaTemplateService")).default;
          const WhatsappTemplate = (await import("../../models/WhatsappTemplate")).default;
          
          const needsTemplate = await MetaTemplateService.needsTemplate(
            whatsapp.id,
            contactNumber.number
          );
          
          if (needsTemplate) {
            logger.info({ 
              whatsappId: whatsapp.id, 
              contact: contactNumber.number,
              ticketId: ticket.id
            }, "📋 Meta: Mensagem fora da janela de 24h - buscando template padrão");
            
            // Buscar template padrão aprovado (prioridade: UTILITY > MARKETING > AUTHENTICATION)
            // Primeiro tentar UTILITY
            let defaultTemplate = await WhatsappTemplate.findOne({
              where: { 
                whatsappId: whatsapp.id,
                status: "APPROVED",
                category: "UTILITY"
              },
              order: [["createdAt", "DESC"]]
            });
            
            // Se não encontrar UTILITY, tentar MARKETING
            if (!defaultTemplate) {
              defaultTemplate = await WhatsappTemplate.findOne({
                where: { 
                  whatsappId: whatsapp.id,
                  status: "APPROVED",
                  category: "MARKETING"
                },
                order: [["createdAt", "DESC"]]
              });
            }
            
            // Se não encontrar MARKETING, tentar AUTHENTICATION
            if (!defaultTemplate) {
              defaultTemplate = await WhatsappTemplate.findOne({
                where: { 
                  whatsappId: whatsapp.id,
                  status: "APPROVED",
                  category: "AUTHENTICATION"
                },
                order: [["createdAt", "DESC"]]
              });
            }
            
            // Se ainda não encontrar, pegar qualquer template aprovado
            if (!defaultTemplate) {
              defaultTemplate = await WhatsappTemplate.findOne({
                where: { 
                  whatsappId: whatsapp.id,
                  status: "APPROVED"
                },
                order: [["createdAt", "DESC"]]
              });
            }

            if (defaultTemplate) {
              logger.info({ 
                whatsappId: whatsapp.id,
                templateName: defaultTemplate.name,
                templateCategory: defaultTemplate.category,
                contact: contactNumber.number
              }, "✅ Meta: Usando template padrão para mensagem fora da janela de 24h");
              
              // Preparar componentes do template (se o template tiver variáveis, usar o texto da mensagem)
              let templateComponents: any[] = [];
              
              // Se o template tiver body com variáveis, tentar preencher com o texto da mensagem
              if (defaultTemplate.components) {
                const components = defaultTemplate.components as any[];
                const bodyComponent = components.find((c: any) => c.type === "BODY");
                
                if (bodyComponent && bodyComponent.text) {
                  // Contar variáveis no template ({{1}}, {{2}}, etc.)
                  const variableMatches = bodyComponent.text.match(/\{\{\d+\}\}/g);
                  if (variableMatches && variableMatches.length > 0) {
                    // Se houver variáveis, usar o texto da mensagem como primeira variável
                    templateComponents = [{
                      type: "BODY",
                      parameters: [
                        { type: "text", text: formatted.substring(0, 100) } // Limitar a 100 caracteres
                      ]
                    }];
                  }
                }
              }
              
              // Enviar usando template
              const templateResponse = await MetaTemplateService.sendTemplateMessage(
                whatsapp.id,
                number,
                defaultTemplate.name,
                defaultTemplate.language || "pt_BR",
                templateComponents.length > 0 ? templateComponents : undefined
              );
              
              // Converter resposta do template para formato WAMessage
              sentMessage = {
                key: {
                  id: templateResponse.messages?.[0]?.id || `template_${Date.now()}`,
                  remoteJid: number,
                  fromMe: true
                },
                message: {
                  templateMessage: {
                    name: defaultTemplate.name,
                    language: defaultTemplate.language || "pt_BR"
                  }
                },
                messageTimestamp: Math.floor(Date.now() / 1000)
              } as WAMessage;
              
              logger.info({ 
                whatsappId: whatsapp.id,
                templateName: defaultTemplate.name,
                messageId: sentMessage.key.id
              }, "✅ Meta: Template enviado com sucesso");
              
              // Marcar que template foi enviado para pular envio normal
              templateSent = true;
            } else {
              logger.warn({ 
                whatsappId: whatsapp.id, 
                contact: contactNumber.number,
                ticketId: ticket.id
              }, "⚠️ Meta: Mensagem fora da janela de 24h mas nenhum template aprovado encontrado - tentando enviar normalmente");
              
              // Se não houver template, tentar enviar normalmente
              // A Meta API retornará erro 131047 se realmente precisar de template
            }
          }
        } catch (error: any) {
          logger.error({ 
            error: error.message || error, 
            whatsappId: whatsapp.id,
            contact: contactNumber.number 
          }, "❌ Erro ao verificar/usar template");
          
          // Se o erro for relacionado a template, relançar
          if (error.message?.includes("template") || error.message?.includes("TEMPLATE")) {
            throw new AppError("Não foi possível enviar mensagem. É necessário um template aprovado para contatos fora da janela de 24 horas.", 400);
          }
          
          // Em caso de outro erro, continuar com envio normal
        }
      }
      
      // Se já enviamos via template, pular o envio normal
      if (!templateSent) {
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
      // Garantir que fromMe seja true para mensagens enviadas
      // Se a mensagem não tiver estrutura, construir baseado no texto enviado
      let messageStructure = providerMessage.message;
      
      if (!messageStructure || Object.keys(messageStructure).length === 0) {
        // Construir estrutura da mensagem se não vier do provider
        messageStructure = {
          conversation: formatted
        };
        logger.debug({ 
          whatsappId: whatsapp.id,
          formatted
        }, 'Construindo estrutura de mensagem (não veio do provider)');
      }
      
      // IMPORTANTE: Garantir que remoteJid seja o número normalizado (não @lid)
      // O número já foi normalizado acima, usar ele diretamente
      const normalizedRemoteJid = number; // number já está no formato correto (ex: 120363404845642390@g.us)
      
      sentMessage = {
        key: {
          id: providerMessage.key.id,
          remoteJid: normalizedRemoteJid, // Usar o número normalizado, não o que vem do provider
          fromMe: true, // Sempre true para mensagens enviadas
          participant: providerMessage.key.participant
        },
        message: messageStructure,
        messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
      } as WAMessage;
      
      logger.info({ 
        whatsappId: whatsapp.id,
        providerRemoteJid: providerMessage.key.remoteJid,
        normalizedRemoteJid: normalizedRemoteJid,
        number: number,
        messageId: sentMessage.key.id,
        sentMessageKey: sentMessage.key
      }, '📤 Mensagem convertida - remoteJid normalizado para salvar');
      
      // Nos envios via provider, garantir que remoteJid use o número que estamos enviando
      // (principalmente para grupos, onde o provider pode retornar @lid)
      if (number) {
        sentMessage.key.remoteJid = number;
      }
      
      logger.debug({ 
        whatsappId: whatsapp.id,
        sentMessage: {
          key: sentMessage.key,
          hasMessage: !!sentMessage.message,
          messageKeys: sentMessage.message ? Object.keys(sentMessage.message) : [],
          messageStructure: sentMessage.message,
          messageTimestamp: sentMessage.messageTimestamp
        }
      }, 'Mensagem convertida do WhatsMeow para WAMessage');
      } // Fim do if (!templateSent)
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
    
    // Para WhatsMeow, salvar mensagem enviada diretamente no banco
    // (Baileys faz isso via eventos, mas WhatsMeow não emite eventos para mensagens enviadas)
    if (useProvider && provider && sentMessage) {
      try {
        const waMessage = sentMessage as WAMessage;
        
        // Função local para calcular timestamp (getTimestampMessage não é exportada)
        const getTimestamp = (msgTimestamp: any): number => {
          try {
            if (msgTimestamp === null || msgTimestamp === undefined) return Math.floor(Date.now() / 1000);
            if (typeof msgTimestamp === "number") return msgTimestamp;
            if (typeof msgTimestamp === "string") {
              const n = parseInt(msgTimestamp, 10);
              return Number.isFinite(n) ? n : Math.floor(Date.now() / 1000);
            }
            return Math.floor(Date.now() / 1000);
          } catch {
            return Math.floor(Date.now() / 1000);
          }
        };
        
        // Verificar se mensagem já existe
        const messageExists = await Message.count({
          where: { wid: waMessage.key.id, companyId: ticket.companyId }
        });
        
        if (!messageExists && waMessage.key.id) {
          let msgBody: string | null = null;
          let msgType: string | null = null;
          
          // Tentar importar funções (podem não estar exportadas)
          try {
            const wbotListener = await import("./wbotMessageListener");
            if (wbotListener.getBodyMessage) {
              msgBody = wbotListener.getBodyMessage(waMessage as any);
            }
            if (wbotListener.getTypeMessage) {
              msgType = wbotListener.getTypeMessage(waMessage as any);
            }
          } catch (typeError) {
            logger.debug({ 
              error: typeError, 
              message: waMessage,
              whatsappId: whatsapp.id 
            }, 'Erro ao importar funções do wbotMessageListener, usando fallback');
          }
          
          // Fallback: se não conseguir detectar, usar valores padrão
          if (!msgBody) {
            // Tentar extrair texto diretamente da mensagem
            const msg = waMessage.message as any;
            if (msg?.conversation) {
              msgBody = msg.conversation;
            } else if (msg?.extendedTextMessage?.text) {
              msgBody = msg.extendedTextMessage.text;
            } else {
              msgBody = formatted; // Usar o texto original que foi enviado
            }
          }
          
          if (!msgType) {
            // Tentar detectar tipo manualmente
            const msg = waMessage.message as any;
            if (msg?.conversation) {
              msgType = "conversation";
            } else if (msg?.extendedTextMessage) {
              msgType = "extendedTextMessage";
            } else if (msg?.imageMessage) {
              msgType = "imageMessage";
            } else if (msg?.videoMessage) {
              msgType = "videoMessage";
            } else if (msg?.audioMessage) {
              msgType = "audioMessage";
            } else if (msg?.documentMessage) {
              msgType = "documentMessage";
            } else {
              msgType = "conversation"; // Tipo padrão
            }
          }
          
          const tsSeconds = getTimestamp(waMessage.messageTimestamp);
          const createdAtISO = new Date(Math.floor(tsSeconds * 1000)).toISOString();
          
          const messageData = {
            wid: waMessage.key.id,
            ticketId: ticket.id,
            contactId: undefined, // Mensagens enviadas não têm contactId
            body: msgBody || formatted,
            fromMe: true,
            mediaType: msgType || "conversation",
            read: true,
            ack: 1, // Mensagem enviada
            remoteJid: waMessage.key.remoteJid,
            participant: waMessage.key.participant,
            dataJson: JSON.stringify(waMessage),
            createdAt: createdAtISO,
            ticketImported: ticket.imported,
            isForwarded: isForwarded || false
          };
          
          logger.debug({ 
            whatsappId: whatsapp.id,
            wid: waMessage.key.id,
            widLength: waMessage.key.id?.length,
            widType: typeof waMessage.key.id,
            remoteJid: waMessage.key.remoteJid,
            msgBody,
            msgType,
            hasMessage: !!waMessage.message,
            messageKeys: waMessage.message ? Object.keys(waMessage.message) : [],
            messageData
          }, 'Tentando salvar mensagem enviada via WhatsMeow');
          
          const { default: CreateMessageService } = await import("../MessageServices/CreateMessageService");
          
          try {
            const savedMessage = await CreateMessageService({
              messageData,
              companyId: ticket.companyId
            });
            
          logger.info({ 
            whatsappId: whatsapp.id, 
            messageId: savedMessage.id, 
            wid: waMessage.key.id,
            widInDb: savedMessage.wid,
            remoteJid: waMessage.key.remoteJid,
            remoteJidInDb: savedMessage.remoteJid,
            fromMe: savedMessage.fromMe,
            body: savedMessage.body,
            mediaType: savedMessage.mediaType,
            ticketId: savedMessage.ticketId
          }, '✅ Mensagem enviada via WhatsMeow salva no banco - VERIFICAR wid e remoteJid');
          } catch (createError: any) {
            // Log detalhado do erro
            logger.error({ 
              error: createError?.message || createError,
              errorStack: createError?.stack,
              errorName: createError?.name,
              errorCode: createError?.code,
              errorDetails: JSON.stringify(createError),
              whatsappId: whatsapp.id,
              messageId: waMessage.key.id,
              messageData: JSON.stringify(messageData)
            }, '❌ Erro ao criar mensagem via CreateMessageService');
            throw createError; // Re-lançar para o catch externo
          }
        } else {
          logger.debug({ 
            whatsappId: whatsapp.id,
            wid: waMessage.key.id,
            messageExists
          }, 'Mensagem já existe no banco, não salvando novamente');
        }
      } catch (saveError: any) {
        // Não falhar o envio se houver erro ao salvar, mas logar detalhes completos
        const errorDetails = {
          message: saveError?.message || String(saveError),
          stack: saveError?.stack,
          name: saveError?.name,
          code: saveError?.code,
          errors: saveError?.errors,
          originalError: saveError
        };
        
        logger.error({ 
          ...errorDetails,
          whatsappId: whatsapp.id,
          messageId: (sentMessage as WAMessage)?.key?.id,
          sentMessageKey: (sentMessage as WAMessage)?.key,
          hasSentMessage: !!sentMessage,
          sentMessageType: typeof sentMessage
        }, '⚠️ Erro ao salvar mensagem enviada via WhatsMeow (não crítico)');
      }
    }
    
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
