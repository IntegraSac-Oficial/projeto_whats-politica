import { Request, Response } from "express";
import * as Yup from "yup";
import axios from "axios";
import fs from "fs";
import AppError from "../errors/AppError";
import GetDefaultWhatsApp from "../helpers/GetDefaultWhatsApp";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import Message from "../models/Message";
import Whatsapp from "../models/Whatsapp";
import CreateOrUpdateContactService from "../services/ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../services/TicketServices/FindOrCreateTicketService";
import CheckIsValidContact from "../services/WbotServices/CheckIsValidContact";
import CheckContactNumber from "../services/WbotServices/CheckNumber";
import SendWhatsAppMedia, {
  getMessageOptions
} from "../services/WbotServices/SendWhatsAppMedia";
import UpdateTicketService from "../services/TicketServices/UpdateTicketService";
import { getWbot } from "../libs/wbot";
import SendWhatsAppMessageLink from "../services/WbotServices/SendWhatsAppMessageLink";
import SendWhatsAppMessageAPI from "../services/WbotServices/SendWhatsAppMessageAPI";
import SendWhatsAppMediaImage from "../services/WbotServices/SendWhatsappMediaImage";
import ApiUsages from "../models/ApiUsages";
import { useDate } from "../utils/useDate";
import moment from "moment";
import CompaniesSettings from "../models/CompaniesSettings";
import ShowUserService from "../services/UserServices/ShowUserService";
import { isNil } from "lodash";
import {
  verifyMediaMessage,
  verifyMessage
} from "../services/WbotServices/wbotMessageListener";
import ShowQueueService from "../services/QueueService/ShowQueueService";
import path from "path";
import Contact from "../models/Contact";
import FindOrCreateATicketTrakingService from "../services/TicketServices/FindOrCreateATicketTrakingService";
import { Mutex } from "async-mutex";
import logger from "../utils/logger";
import { WhatsAppServiceFactory } from "../services/WhatsappService/WhatsAppServiceFactory";
import { IWhatsAppMessage } from "../services/WhatsappService/interfaces/IWhatsAppProvider";
import { WAMessage } from "baileys";
import SendWhatsAppStatus from "../services/WbotServices/SendWhatsAppStatus";
import SendWhatsAppSticker from "../services/WbotServices/SendWhatsAppSticker";
import SendWhatsAppLocation from "../services/WbotServices/SendWhatsAppLocation";
import SendWhatsAppPoll from "../services/WbotServices/SendWhatsAppPoll";
import SendWhatsAppButtons from "../services/WbotServices/SendWhatsAppButtons";
import SendWhatsAppList from "../services/WbotServices/SendWhatsAppList";
import SendWhatsAppReaction from "../services/WbotServices/SendWhatsAppReaction";
import Tag from "../models/Tag";
import TicketTag from "../models/TicketTag";
import ContactTag from "../models/ContactTag";
import Ticket from "../models/Ticket";
import Queue from "../models/Queue";
import User from "../models/User";
import { Op } from "sequelize";
import CreateLogTicketService from "../services/TicketServices/CreateLogTicketService";
import { getIO } from "../libs/socket";

type WhatsappData = {
  whatsappId: number;
};

export class OnWhatsAppDto {
  constructor(public readonly jid: string, public readonly exists: boolean) {}
}

type MessageData = {
  body: string;
  fromMe: boolean;
  read: boolean;
  quotedMsg?: Message;
  number?: string;
  queueId?: number;
  userId?: number;
  sendSignature?: boolean;
  closeTicket?: boolean;
  ignoreTicket?: boolean;
  noRegister?: boolean;
  whatsappId?: number;
  msdelay?: number;
};

interface ContactData {
  number: string;
  isGroup: boolean;
}

const createContact = async (
  whatsappId: number | undefined,
  companyId: number | undefined,
  newContact: string,
  userId?: number | 0,
  queueId?: number | 0,
  wbot?: any,
  skipNumberCheck: boolean = false,
  isGroup: boolean = false
) => {
  try {
    // Validar se newContact foi fornecido
    if (!newContact || typeof newContact !== 'string') {
      throw new AppError("Número de contato é obrigatório e deve ser uma string");
    }

    // await CheckIsValidContact(newContact, companyId);
    let validNumber: any;
    
    // Pular validação de número quando usando providers (CheckContactNumber só funciona com Baileys)
    if (isGroup) {
      // Grupo: preservar o ID original (pode conter hífen)
      validNumber = newContact;
    } else if (skipNumberCheck) {
      // Apenas normalizar o número básico
      validNumber = newContact.replace(/\D/g, "");
    } else {
      try {
        validNumber = await CheckContactNumber(
          newContact,
          companyId,
          newContact.length > 17
        );
        // Se CheckContactNumber retornar null ou undefined, usar o número normalizado
        if (!validNumber || validNumber === null || validNumber === undefined) {
          logger.warn({ 
            newContact, 
            companyId 
          }, '⚠️ CheckContactNumber retornou null/undefined, usando número normalizado');
          validNumber = newContact.replace(/\D/g, "");
        }
      } catch (error: any) {
        // Se houver erro na validação, usar o número normalizado como fallback
        logger.warn({ 
          newContact, 
          companyId,
          error: error?.message 
        }, '⚠️ Erro ao validar número, usando número normalizado como fallback');
        validNumber = newContact.replace(/\D/g, "");
      }
    }

    // Validar se validNumber foi gerado corretamente
    if (!validNumber || (typeof validNumber === 'string' && validNumber.trim() === "")) {
      logger.error({ 
        newContact, 
        skipNumberCheck, 
        companyId,
        whatsappId,
        validNumber 
      }, '❌ Erro: validNumber está vazio ou inválido');
      throw new AppError("Número de contato inválido após validação");
    }

    // Garantir que validNumber seja uma string válida
    const finalNumber = String(validNumber).trim();
    
    if (!finalNumber || finalNumber === "" || finalNumber === "null" || finalNumber === "undefined") {
      logger.error({ 
        newContact, 
        skipNumberCheck, 
        companyId,
        whatsappId,
        validNumber,
        finalNumber 
      }, '❌ Erro: finalNumber está inválido após conversão');
      throw new AppError("Número de contato não pode ser nulo ou vazio");
    }

    const contactData = {
      name: finalNumber,
      number: finalNumber, // Garantir que seja string válida
      profilePicUrl: "",
      isGroup: isGroup,
      companyId,
      whatsappId,
      remoteJid: isGroup
        ? `${finalNumber}@g.us`
        : `${finalNumber}@s.whatsapp.net`,
      wbot
    };

    // Validação final antes de criar o contato
    if (!contactData.number || contactData.number === "" || contactData.number === null || contactData.number === undefined) {
      logger.error({ 
        contactData, 
        validNumber,
        finalNumber,
        newContact,
        companyId,
        whatsappId 
      }, '❌ Erro: contactData.number está inválido antes de criar contato');
      throw new AppError("Número de contato não pode ser nulo ou vazio");
    }

    // Validação final antes de chamar o serviço
    if (!contactData.number || contactData.number === null || contactData.number === undefined || contactData.number === "") {
      logger.error({ 
        contactData, 
        validNumber,
        finalNumber,
        newContact,
        companyId,
        whatsappId 
      }, '❌ Erro CRÍTICO: contactData.number está inválido antes de chamar CreateOrUpdateContactService');
      throw new AppError("Número de contato não pode ser nulo ou vazio antes de criar contato");
    }

    // Garantir que todos os campos obrigatórios estão presentes
    const serviceRequest = {
      name: contactData.name || contactData.number,
      number: String(contactData.number).trim(), // Garantir que seja string e não null
      isGroup: contactData.isGroup || false,
      profilePicUrl: contactData.profilePicUrl || "",
      companyId: contactData.companyId,
      channel: "whatsapp",
      remoteJid: contactData.remoteJid,
      whatsappId: contactData.whatsappId,
      wbot: contactData.wbot
    };

    // Validação final do serviceRequest
    if (!serviceRequest.number || serviceRequest.number === null || serviceRequest.number === undefined || serviceRequest.number === "") {
      logger.error({ 
        serviceRequest,
        contactData, 
        validNumber,
        finalNumber,
        newContact,
        companyId,
        whatsappId 
      }, '❌ Erro CRÍTICO: serviceRequest.number está inválido antes de chamar CreateOrUpdateContactService');
      throw new AppError("Número de contato não pode ser nulo ou vazio no serviceRequest");
    }

    logger.info({ 
      serviceRequest: { 
        name: serviceRequest.name,
        number: serviceRequest.number,
        isGroup: serviceRequest.isGroup,
        companyId: serviceRequest.companyId,
        whatsappId: serviceRequest.whatsappId,
        remoteJid: serviceRequest.remoteJid,
        wbot: serviceRequest.wbot ? 'present' : 'undefined' 
      },
      newContact,
      companyId,
      whatsappId 
    }, '✅ Criando contato com dados validados');

    const contact = await CreateOrUpdateContactService(serviceRequest);

    const settings = await CompaniesSettings.findOne({
      where: { companyId }
    }); // return contact;

    let whatsapp: Whatsapp | null;

    if (whatsappId === undefined) {
      whatsapp = await GetDefaultWhatsApp(companyId);
    } else {
      whatsapp = await Whatsapp.findByPk(whatsappId);

      if (whatsapp === null) {
        throw new AppError(`whatsapp #${whatsappId} not found`);
      }
    }

    const mutex = new Mutex();
    // Inclui a busca de ticket aqui, se realmente não achar um ticket, então vai para o findorcreate
    const createTicket = await mutex.runExclusive(async () => {
      const ticket = await FindOrCreateTicketService(
        contact,
        whatsapp,
        0,
        companyId,
        queueId,
        userId,
        isGroup ? contact : null,
        whatsapp.channel,
        null,
        false,
        settings,
        false,
        false
      );
      return ticket;
    });

    if (createTicket && createTicket.channel === "whatsapp") {
      SetTicketMessagesAsRead(createTicket);

      await FindOrCreateATicketTrakingService({
        ticketId: createTicket.id,
        companyId,
        whatsappId: whatsapp.id,
        userId
      });
    }

    return createTicket;
  } catch (error) {
    throw new AppError(error.message);
  }
};

function formatBRNumber(jid: string) {
  const regexp = new RegExp(/^(\d{2})(\d{2})\d{1}(\d{8})$/);
  if (regexp.test(jid)) {
    const match = regexp.exec(jid);
    if (
      match &&
      match[1] === "55" &&
      Number.isInteger(Number.parseInt(match[2]))
    ) {
      const ddd = Number.parseInt(match[2]);
      if (ddd < 31) {
        return match[0];
      } else if (ddd >= 31) {
        return match[1] + match[2] + match[3];
      }
    }
  } else {
    return jid;
  }
}

function createJid(number: string) {
  if (number.includes("@g.us") || number.includes("@s.whatsapp.net")) {
    return formatBRNumber(number) as string;
  }
  return number.includes("-")
    ? `${number}@g.us`
    : `${formatBRNumber(number)}@s.whatsapp.net`;
}

export const index = async (req: Request, res: Response): Promise<Response> => {
  const {
    number,
    body,
    quotedMsg,
    userId,
    queueId,
    sendSignature = false,
    closeTicket = false,
    noRegister = false,
    whatsappId,
    msdelay
  }: MessageData = req.body;
  const medias = req.files as Express.Multer.File[];

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  // Validar se number foi fornecido
  if (!number || typeof number !== 'string') {
    return res.status(400).json({
      error: "NUMBER_REQUIRED",
      message: "O campo 'number' é obrigatório e deve ser uma string"
    });
  }

  // Detectar se é um ID de grupo:
  // - contém "-" (formato JID de grupo: XXXXX-XXXXX)
  // - contém "@g.us" (JID completo de grupo)
  // - número com mais de 17 dígitos (IDs de grupo são tipicamente 18+ dígitos, telefones max 15)
  const cleanNumber = number.replace(/\s/g, "");
  const digitsOnly = cleanNumber.replace(/\D/g, "");
  const isGroupMessage = cleanNumber.includes("-") || cleanNumber.includes("@g.us") || digitsOnly.length > 17;

  let normalizedNumber: string;
  const newContact: ContactData = { number: "", isGroup: false };

  if (isGroupMessage) {
    // Grupo: preservar o ID original (remover apenas @g.us se presente)
    normalizedNumber = cleanNumber.replace("@g.us", "");
    newContact.number = normalizedNumber;
    newContact.isGroup = true;

    // Validação básica para grupos
    if (!normalizedNumber || normalizedNumber.length < 5) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "ID de grupo inválido"
      });
    }
  } else {
    // Número individual: fluxo original
    normalizedNumber = cleanNumber.replace(/-/g, "");
    newContact.number = normalizedNumber;
    newContact.isGroup = false;

    const schema = Yup.object().shape({
      number: Yup.string()
        .required("O campo 'number' é obrigatório")
        .matches(
          /^\d+$/,
          "Formato de número inválido. Somente números são permitidos"
        )
        .min(10, "Número deve ter pelo menos 10 dígitos")
    });

    try {
      await schema.validate(newContact);
    } catch (err: any) {
      return res.status(400).json({
        error: "VALIDATION_ERROR",
        message: err.message
      });
    }
  }

  // Verificar se deve usar provider (WhatsMeow ou Meta API)
  const useProvider = whatsapp.provider === 'whatsmeow' || 
                     whatsapp.provider === 'meta' || 
                     whatsapp.provider === 'metaapi' ||
                     whatsapp.provider === 'cloudapi';

  logger.info({ 
    whatsappId: whatsapp.id, 
    provider: whatsapp.provider,
    useProvider,
    status: whatsapp.status
  }, '🔍 API: Verificando provider e status');

  let wbot: any;
  let provider: any;

  if (useProvider) {
    // Usar sistema de providers
    provider = WhatsAppServiceFactory.getProvider(whatsapp);
    
    // Verificar status da sessão antes de enviar
    try {
      const status = await provider.getStatus(whatsapp.id);
      logger.info({ 
        whatsappId: whatsapp.id, 
        provider: whatsapp.provider,
        status,
        statusFromDB: whatsapp.status
      }, '📊 API: Status verificado');
      
      if (status !== 'CONNECTED') {
        logger.warn({ 
          whatsappId: whatsapp.id, 
          provider: whatsapp.provider,
          status,
          statusFromDB: whatsapp.status
        }, '⚠️ API: Sessão não conectada');
        return res.status(400).json({ 
          error: "ERR_WAPP_NOT_INITIALIZED",
          message: `Sessão WhatsApp não está conectada. Status: ${status}. Verifique se a sessão foi iniciada corretamente.`
        });
      }
    } catch (statusError: any) {
      logger.error({ 
        whatsappId: whatsapp.id, 
        provider: whatsapp.provider,
        error: statusError?.message || statusError,
        stack: statusError?.stack
      }, '❌ API: Erro ao verificar status da sessão');
      return res.status(400).json({ 
        error: "ERR_WAPP_NOT_INITIALIZED",
        message: `Não foi possível verificar o status da sessão WhatsApp: ${statusError?.message || 'Erro desconhecido'}`
      });
    }
    
    logger.info({ 
      whatsappId: whatsapp.id, 
      provider: whatsapp.provider 
    }, '📤 API: Usando provider para envio de mensagem');
  } else {
    // Usar Baileys diretamente (comportamento original)
    try {
      wbot = await getWbot(whatsapp.id);
    } catch (error) {
      if (error?.message === "ERR_WAPP_PAUSED") {
        return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
      }
      if (error?.message === "ERR_WAPP_NOT_INITIALIZED") {
        return res.status(400).json({ 
          error: "ERR_WAPP_NOT_INITIALIZED",
          message: "Sessão WhatsApp não está inicializada"
        });
      }
      throw error;
    }
  }

  let user;
  if (userId?.toString() !== "" && !isNaN(userId)) {
    user = await ShowUserService(userId, companyId);
  }

  let queue;
  if (queueId?.toString() !== "" && !isNaN(queueId)) {
    queue = await ShowQueueService(queueId, companyId);
  }

  let bodyMessage;
  if (sendSignature && !isNil(user)) {
    bodyMessage = `*${user.name}:*\n${body.trim()}`;
  } else {
    bodyMessage = body.trim();
  }

  if (noRegister) {
    const number = `${newContact.number}@${
      newContact.isGroup ? "g.us" : "s.whatsapp.net"
    }`;

    if (medias) {
      try {
        if (useProvider && provider) {
          // Usar provider para envio de mídia
          await Promise.all(
            medias.map(async (media: Express.Multer.File) => {
              const publicFolder = path.resolve(__dirname, "..", "..", "public");
              const filePath = path.join(
                publicFolder,
                `company${companyId}`,
                media.filename
              );

              // Ler arquivo e converter para URL ou base64
              const fileBuffer = fs.readFileSync(filePath);
              const fileBase64 = fileBuffer.toString('base64');
              const mediaUrl = `data:${media.mimetype};base64,${fileBase64}`;

              await provider.sendMediaMessage(
                whatsapp.id,
                number,
                {
                  url: mediaUrl,
                  mimetype: media.mimetype,
                  filename: media.originalname,
                  caption: bodyMessage || undefined
                }
              );

              const fileExists = fs.existsSync(filePath);
              if (fileExists) {
                fs.unlinkSync(filePath);
              }
            })
          );
        } else {
          // Usar Baileys (comportamento original)
          await Promise.all(
            medias.map(async (media: Express.Multer.File) => {
              const publicFolder = path.resolve(__dirname, "..", "..", "public");
              const filePath = path.join(
                publicFolder,
                `company${companyId}`,
                media.filename
              );

              const options = await getMessageOptions(
                media.filename,
                filePath,
                companyId.toString(),
                `\u200e${bodyMessage}`
              );
              await wbot.sendMessage(number, options);

              const fileExists = fs.existsSync(filePath);
              if (fileExists) {
                fs.unlinkSync(filePath);
              }
            })
          );
        }
      } catch (error) {
        if (error?.message === "ERR_WAPP_PAUSED") {
          try {
            await Promise.all(
              (medias || []).map(async (media: Express.Multer.File) => {
                const publicFolder = path.resolve(
                  __dirname,
                  "..",
                  "..",
                  "public"
                );
                const filePath = path.join(
                  publicFolder,
                  `company${companyId}`,
                  media.filename
                );
                if (fs.existsSync(filePath)) {
                  fs.unlinkSync(filePath);
                }
              })
            );
          } catch {}
          return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
        }
        logger.error({ error, medias, provider: whatsapp.provider }, "Error sending API media");
        throw new AppError("Error sending API media: " + error.message);
      }
    } else {
      try {
        if (useProvider && provider) {
          // Usar provider para envio de texto
          await provider.sendTextMessage(
            whatsapp.id,
            number,
            `\u200e${bodyMessage}`
          );
        } else {
          // Usar Baileys (comportamento original)
          await wbot.sendMessage(number, {
            text: `\u200e${bodyMessage}`
          });
        }
      } catch (error) {
        if (error?.message === "ERR_WAPP_PAUSED") {
          return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
        }
        throw error;
      }
    }
  } else {
    // Validar se newContact.number existe antes de chamar createContact
    if (!newContact.number || newContact.number.trim() === "") {
      logger.error({ 
        number, 
        newContact, 
        body: req.body 
      }, '❌ Erro: newContact.number está vazio ou inválido');
      return res.status(400).json({
        error: "INVALID_NUMBER",
        message: "O campo 'number' é obrigatório e não pode estar vazio"
      });
    }

    // Não passar wbot quando usando providers (pode ser undefined)
    // Pular validação de número quando usando providers (CheckContactNumber só funciona com Baileys)
    const contactAndTicket = await createContact(
      whatsapp.id,
      companyId,
      newContact.number,
      userId,
      queueId,
      useProvider ? undefined : wbot,
      useProvider, // skipNumberCheck = true quando usando providers
      newContact.isGroup // isGroup
    );
    let sentMessage;

    if (medias) {
      try {
        if (useProvider && provider) {
          // Usar provider para envio de mídia
          const number = `${contactAndTicket.contact.number}@${
            contactAndTicket.contact.isGroup ? "g.us" : "s.whatsapp.net"
          }`;

          await Promise.all(
            medias.map(async (media: Express.Multer.File) => {
              const publicFolder = path.resolve(__dirname, "..", "..", "public");
              const filePath = path.join(
                publicFolder,
                `company${companyId}`,
                media.filename
              );

              // Ler arquivo e converter para base64
              const fileBuffer = fs.readFileSync(filePath);
              const fileBase64 = fileBuffer.toString('base64');
              const mediaUrl = `data:${media.mimetype};base64,${fileBase64}`;

              const providerMessage = await provider.sendMediaMessage(
                whatsapp.id,
                number,
                {
                  url: mediaUrl,
                  mimetype: media.mimetype,
                  filename: media.originalname,
                  caption: bodyMessage || undefined
                }
              );

              // Converter para WAMessage para compatibilidade
              sentMessage = {
                key: {
                  id: providerMessage.key.id,
                  remoteJid: number,
                  fromMe: true,
                  participant: providerMessage.key.participant
                },
                message: providerMessage.message || {},
                messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
              } as WAMessage;

              const fileExists = fs.existsSync(filePath);
              if (fileExists) {
                fs.unlinkSync(filePath);
              }
            })
          );

          logger.info({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider 
          }, '✅ API: Mídia enviada via provider');
        } else {
          // Usar Baileys (comportamento original)
          await Promise.all(
            medias.map(async (media: Express.Multer.File) => {
              sentMessage = await SendWhatsAppMedia({
                body: `\u200e${bodyMessage}`,
                media,
                ticket: contactAndTicket,
                isForwarded: false
              });

              const publicFolder = path.resolve(__dirname, "..", "..", "public");
              const filePath = path.join(
                publicFolder,
                `company${companyId}`,
                media.filename
              );
              const fileExists = fs.existsSync(filePath);

              if (fileExists) {
                fs.unlinkSync(filePath);
              }
            })
          );
          await verifyMediaMessage(
            sentMessage,
            contactAndTicket,
            contactAndTicket.contact,
            null,
            false,
            false,
            wbot
          );
        }
      } catch (error) {
        if (error?.message === "ERR_WAPP_PAUSED") {
          return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
        }
        throw new AppError("Error sending API media: " + error.message);
      }
    } else {
      try {
        if (useProvider && provider) {
          // Usar provider para envio de texto
          const number = `${contactAndTicket.contact.number}@${
            contactAndTicket.contact.isGroup ? "g.us" : "s.whatsapp.net"
          }`;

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
            `\u200e${bodyMessage}`,
            {
              quoted: quotedProviderMsg,
              linkPreview: true
            }
          );

          // Converter IWhatsAppMessage para WAMessage para compatibilidade
          sentMessage = {
            key: {
              id: providerMessage.key.id,
              remoteJid: number,
              fromMe: true,
              participant: providerMessage.key.participant
            },
            message: providerMessage.message || { conversation: bodyMessage },
            messageTimestamp: providerMessage.messageTimestamp || Math.floor(Date.now() / 1000)
          } as WAMessage;

          logger.info({ 
            whatsappId: whatsapp.id, 
            provider: whatsapp.provider,
            messageId: sentMessage.key.id 
          }, '✅ API: Mensagem enviada via provider');
        } else {
          // Usar Baileys (comportamento original)
          sentMessage = await SendWhatsAppMessageAPI({
            body: `\u200e${bodyMessage}`,
            whatsappId: whatsapp.id,
            contact: contactAndTicket.contact,
            quotedMsg,
            msdelay
          });
        }
      } catch (error) {
        if (error?.message === "ERR_WAPP_PAUSED") {
          return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
        }
        throw error;
      }

      // Verificar mensagem apenas para Baileys (providers já salvam automaticamente)
      if (!useProvider || !provider) {
        await verifyMessage(
          sentMessage,
          contactAndTicket,
          contactAndTicket.contact
        );
      }
    }
    if (closeTicket) {
      setTimeout(async () => {
        await UpdateTicketService({
          ticketId: contactAndTicket.id,
          ticketData: {
            status: "closed",
            sendFarewellMessage: false,
            amountUsedBotQueues: 0,
            lastMessage: body
          },
          companyId
        });
      }, 100);
    } else if (userId?.toString() !== "" && !isNaN(userId)) {
      setTimeout(async () => {
        await UpdateTicketService({
          ticketId: contactAndTicket.id,
          ticketData: {
            status: "open",
            amountUsedBotQueues: 0,
            lastMessage: body,
            userId,
            queueId
          },
          companyId
        });
      }, 100);
    }
  }

  setTimeout(async () => {
    const { dateToClient } = useDate();

    const hoje: string = dateToClient(new Date());
    const timestamp = moment().format();

    let exist = await ApiUsages.findOne({
      where: {
        dateUsed: hoje,
        companyId: companyId
      }
    });

    if (exist) {
      if (medias) {
        await Promise.all(
          medias.map(async (media: Express.Multer.File) => {
            if (media.mimetype.includes("pdf")) {
              await exist.update({
                usedPDF: exist.dataValues["usedPDF"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else if (media.mimetype.includes("image")) {
              await exist.update({
                usedImage: exist.dataValues["usedImage"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else if (media.mimetype.includes("video")) {
              await exist.update({
                usedVideo: exist.dataValues["usedVideo"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else {
              await exist.update({
                usedOther: exist.dataValues["usedOther"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            }
          })
        );
      } else {
        await exist.update({
          usedText: exist.dataValues["usedText"] + 1,
          UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
          updatedAt: timestamp
        });
      }
    } else {
      exist = await ApiUsages.create({
        companyId: companyId,
        dateUsed: hoje
      });

      if (medias) {
        await Promise.all(
          medias.map(async (media: Express.Multer.File) => {
            if (media.mimetype.includes("pdf")) {
              await exist.update({
                usedPDF: exist.dataValues["usedPDF"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else if (media.mimetype.includes("image")) {
              await exist.update({
                usedImage: exist.dataValues["usedImage"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else if (media.mimetype.includes("video")) {
              await exist.update({
                usedVideo: exist.dataValues["usedVideo"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            } else {
              await exist.update({
                usedOther: exist.dataValues["usedOther"] + 1,
                UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
                updatedAt: timestamp
              });
            }
          })
        );
      } else {
        await exist.update({
          usedText: exist.dataValues["usedText"] + 1,
          UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
          updatedAt: timestamp
        });
      }
    }
  }, 100);

  return res.send({ status: "SUCCESS" });
};

export const indexImage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const newContact: ContactData = req.body;
  const { whatsappId }: WhatsappData = req.body;
  const { msdelay }: any = req.body;
  const url = req.body.url;
  const caption = req.body.caption;

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Missing Authorization header", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Invalid Authorization header", 401);
  }

  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token", 401);
  }
  const companyId = whatsapp.companyId;

  newContact.number = newContact.number.replace("-", "").replace(" ", "");

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed.")
  });

  try {
    await schema.validate(newContact);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Verificar se deve usar provider (antes de criar contato para pular validação)
  const useProvider = whatsapp.provider === 'whatsmeow' || 
                     whatsapp.provider === 'meta' || 
                     whatsapp.provider === 'metaapi' ||
                     whatsapp.provider === 'cloudapi';

  const contactAndTicket = await createContact(
    whatsappId,
    companyId,
    newContact.number,
    undefined,
    undefined,
    undefined,
    useProvider // skipNumberCheck = true quando usando providers
  );

  if (url) {
    try {
      if (useProvider) {
        // Usar provider para envio de imagem
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        const number = `${contactAndTicket.contact.number}@${
          contactAndTicket.contact.isGroup ? "g.us" : "s.whatsapp.net"
        }`;

        // WhatsMeow-service atualmente aceita mídia apenas como data URL ("data:<mime>;base64,<...>").
        // Se vier uma URL HTTP(S), fazemos download e convertemos.
        let mediaUrlToSend = url as string;
        let mimetypeToSend = "image/jpeg";

        if (/^https?:\/\//i.test(mediaUrlToSend)) {
          logger.info({ url: mediaUrlToSend }, "📥 API: Baixando imagem por URL para envio via provider");
          const resp = await axios.get<ArrayBuffer>(mediaUrlToSend, {
            responseType: "arraybuffer",
            timeout: 30000,
            maxContentLength: 25 * 1024 * 1024,
            maxBodyLength: 25 * 1024 * 1024
          });

          const contentType = (resp.headers?.["content-type"] as string) || "";
          if (contentType) {
            mimetypeToSend = contentType.split(";")[0].trim();
          } else if (mediaUrlToSend.toLowerCase().endsWith(".png")) {
            mimetypeToSend = "image/png";
          } else if (mediaUrlToSend.toLowerCase().endsWith(".webp")) {
            mimetypeToSend = "image/webp";
          }

          const buf = Buffer.from(resp.data);
          // limite conservador (WhatsApp Web costuma falhar com arquivos grandes)
          if (buf.length > 16 * 1024 * 1024) {
            throw new AppError("Image too large (max ~16MB for provider send)", 413);
          }
          mediaUrlToSend = `data:${mimetypeToSend};base64,${buf.toString("base64")}`;
        } else if (mediaUrlToSend.startsWith("data:")) {
          // tentar inferir mime do data URL
          const match = mediaUrlToSend.match(/^data:([^;]+);base64,/i);
          if (match?.[1]) {
            mimetypeToSend = match[1];
          }
        }

        await provider.sendMediaMessage(
          whatsapp.id,
          number,
          {
            url: mediaUrlToSend,
            mimetype: mimetypeToSend,
            caption: caption || undefined
          }
        );

        logger.info({ 
          whatsappId: whatsapp.id, 
          provider: whatsapp.provider 
        }, '✅ API: Imagem enviada via provider');
      } else {
        // Usar Baileys (comportamento original)
        await SendWhatsAppMediaImage({
          ticket: contactAndTicket,
          url,
          caption,
          msdelay
        });
      }
    } catch (error) {
      if (error?.message === "ERR_WAPP_PAUSED") {
        return res.status(423).json({ error: "ERR_WAPP_PAUSED" });
      }
      throw error;
    }
  }

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: {
        status: "closed",
        sendFarewellMessage: false,
        amountUsedBotQueues: 0
      },
      companyId
    });
  }, 100);

  setTimeout(async () => {
    const { dateToClient } = useDate();

    const hoje: string = dateToClient(new Date());
    const timestamp = moment().format();

    const exist = await ApiUsages.findOne({
      where: {
        dateUsed: hoje,
        companyId: companyId
      }
    });

    if (exist) {
      await exist.update({
        usedImage: exist.dataValues["usedImage"] + 1,
        UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
        updatedAt: timestamp
      });
    } else {
      const usage = await ApiUsages.create({
        companyId: companyId,
        dateUsed: hoje
      });

      await usage.update({
        usedImage: usage.dataValues["usedImage"] + 1,
        UsedOnDay: usage.dataValues["UsedOnDay"] + 1,
        updatedAt: timestamp
      });
    }
  }, 100);

  return res.send({ status: "SUCCESS" });
};

export const checkNumber = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const newContact: ContactData = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const number = newContact.number.replace("-", "").replace(" ", "");

  const whatsappDefault = await GetDefaultWhatsApp(companyId);
  const jid = createJid(number);

  // Verificar se deve usar provider
  const useProvider = whatsappDefault.provider === 'whatsmeow' || 
                     whatsappDefault.provider === 'meta' || 
                     whatsappDefault.provider === 'metaapi' ||
                     whatsappDefault.provider === 'cloudapi';

  try {
    let result: { exists: boolean; jid: string } | null = null;

    if (useProvider) {
      try {
        const provider = WhatsAppServiceFactory.getProvider(whatsappDefault);
        
        // Verificar se o provider suporta verificação de número
        if (provider.checkNumber) {
          logger.info({ whatsappId: whatsappDefault.id, provider: whatsappDefault.provider, number }, '🔍 Verificando número via provider');
          
          const checkResult = await provider.checkNumber(
            whatsappDefault.id,
            number
          );

          result = {
            exists: checkResult.exists,
            jid: checkResult.jid
          };

          logger.info({ whatsappId: whatsappDefault.id, exists: result.exists }, '✅ Número verificado via provider');
        } else {
          // Provider não suporta verificação, retornar erro informativo
          return res.status(400).json({
            existsInWhatsapp: false,
            number: jid,
            error: `Number verification is not available with ${whatsappDefault.provider} provider. Please use Baileys provider for this feature.`
          });
        }
      } catch (providerError: any) {
        logger.error({ 
          error: providerError, 
          whatsappId: whatsappDefault.id, 
          provider: whatsappDefault.provider 
        }, '❌ Erro ao verificar número via provider');
        
        return res.status(400).json({
          existsInWhatsapp: false,
          number: jid,
          error: `Failed to verify number with ${whatsappDefault.provider} provider: ${providerError.message || 'Unknown error'}`
        });
      }
    } else {
      // Usar Baileys
      const wbot = getWbot(whatsappDefault.id);
      const [baileysResult] = (await wbot.onWhatsApp(jid)) as {
        exists: boolean;
        jid: string;
      }[];
      result = baileysResult;
    }

    if (result && result.exists) {
      setTimeout(async () => {
        const { dateToClient } = useDate();

        const hoje: string = dateToClient(new Date());
        const timestamp = moment().format();

        const exist = await ApiUsages.findOne({
          where: {
            dateUsed: hoje,
            companyId: companyId
          }
        });

        if (exist) {
          await exist.update({
            usedCheckNumber: exist.dataValues["usedCheckNumber"] + 1,
            UsedOnDay: exist.dataValues["UsedOnDay"] + 1,
            updatedAt: timestamp
          });
        } else {
          const usage = await ApiUsages.create({
            companyId: companyId,
            dateUsed: hoje
          });

          await usage.update({
            usedCheckNumber: usage.dataValues["usedCheckNumber"] + 1,
            UsedOnDay: usage.dataValues["UsedOnDay"] + 1,
            updatedAt: timestamp
          });
        }
      }, 100);

      return res.status(200).json({
        existsInWhatsapp: true,
        number: number,
        numberFormatted: result.jid
      });
    } else {
      // Número não existe
      return res.status(400).json({
        existsInWhatsapp: false,
        number: jid,
        error: "Not exists on Whatsapp"
      });
    }
  } catch (error: any) {
    logger.error({ error, whatsappId: whatsappDefault.id, number }, '❌ Erro ao verificar número');
    return res.status(400).json({
      existsInWhatsapp: false,
      number: jid,
      error: error?.message || "Not exists on Whatsapp"
    });
  }
};

// Enviar Status/Stories
export const sendStatus = async (req: Request, res: Response): Promise<Response> => {
  const { number, body, mediaUrl, backgroundColor, font, msdelay } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed.")
  });

  try {
    await schema.validate({ number: number.replace("-", "").replace(" ", "") });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppStatus({
    ticket: contactAndTicket,
    body,
    mediaUrl,
    backgroundColor,
    font,
    msdelay
  });

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
      companyId
    });
  }, 100);

  return res.send({ status: "SUCCESS" });
};

// Enviar Sticker
export const sendSticker = async (req: Request, res: Response): Promise<Response> => {
  const { number, stickerUrl, stickerBase64, msdelay } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed.")
  });

  try {
    await schema.validate({ number: number.replace("-", "").replace(" ", "") });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  if (!stickerUrl && !stickerBase64) {
    throw new AppError("Sticker URL or Base64 is required");
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppSticker({
    ticket: contactAndTicket,
    stickerUrl,
    stickerBase64,
    msdelay
  });

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
      companyId
    });
  }, 100);

  return res.send({ status: "SUCCESS" });
};

// Enviar Localização
export const sendLocation = async (req: Request, res: Response): Promise<Response> => {
  const { number, latitude, longitude, name, address, msdelay } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed."),
    latitude: Yup.number().required("Latitude is required"),
    longitude: Yup.number().required("Longitude is required")
  });

  try {
    await schema.validate({ 
      number: number.replace("-", "").replace(" ", ""),
      latitude,
      longitude
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppLocation({
    ticket: contactAndTicket,
    latitude,
    longitude,
    name,
    address,
    msdelay
  });

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
      companyId
    });
  }, 100);

  return res.send({ status: "SUCCESS" });
};

// Enviar Enquete
export const sendPoll = async (req: Request, res: Response): Promise<Response> => {
  const { number, name, options, selectableCount, msdelay, closeTicket } = req.body;
  const shouldCloseTicket = closeTicket === true;

  logger.info({ number, name, optionsCount: options?.length }, "📊 [ApiController] sendPoll chamado");

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }
  const companyId = whatsapp.companyId;

  logger.info({ whatsappId: whatsapp?.id, companyId, provider: whatsapp?.provider }, "📊 [ApiController] WhatsApp encontrado");

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed."),
    name: Yup.string().required("Poll name is required"),
    options: Yup.array()
      .of(Yup.string())
      .min(2, "Poll must have at least 2 options")
      .max(12, "Poll can have maximum 12 options"),
    closeTicket: Yup.boolean().notRequired()
  });

  try {
    await schema.validate({ 
      number: number.replace("-", "").replace(" ", ""),
      name,
      options,
      closeTicket
    });
  } catch (err: any) {
    logger.error({ error: err }, "❌ [ApiController] Erro na validação");
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    logger.error("❌ [ApiController] Contato/Ticket não criado");
    throw new AppError("Cliente em outro atendimento");
  }

  logger.info({ ticketId: contactAndTicket.id, contactId: contactAndTicket.contactId }, "📊 [ApiController] Ticket criado/encontrado");

  let sent: any;
  try {
    logger.info("📊 [ApiController] Chamando SendWhatsAppPoll...");
    sent = await SendWhatsAppPoll({
      ticket: contactAndTicket,
      name,
      options,
      selectableCount,
      msdelay
    });
    logger.info("✅ [ApiController] SendWhatsAppPoll concluído com sucesso");
  } catch (pollError: any) {
    logger.error({ error: pollError?.message || pollError }, "❌ [ApiController] Erro ao enviar enquete");
    throw pollError;
  }

  if (shouldCloseTicket) {
    setTimeout(async () => {
      await UpdateTicketService({
        ticketId: contactAndTicket.id,
        ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
        companyId
      });
    }, 100);
  }

  logger.info("✅ [ApiController] Retornando SUCCESS");
  return res.send({
    status: "SUCCESS",
    ticketId: contactAndTicket.id,
    wid: sent?.key?.id,
    closeTicket: shouldCloseTicket
  });
};

// Enviar Reação
export const sendReaction = async (req: Request, res: Response): Promise<Response> => {
  const { number, messageId, emoji } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed."),
    messageId: Yup.string().required("Message ID is required"),
    emoji: Yup.string().required("Emoji is required")
  });

  try {
    await schema.validate({ 
      number: number.replace("-", "").replace(" ", ""),
      messageId,
      emoji
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppReaction({
    ticket: contactAndTicket,
    messageId,
    reaction: emoji
  });

  return res.send({ status: "SUCCESS" });
};

// Enviar Botões Interativos
export const sendButtons = async (req: Request, res: Response): Promise<Response> => {
  const { number, text, buttons, footer, msdelay } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed."),
    text: Yup.string().required("Text is required"),
    buttons: Yup.array()
      .of(
        Yup.object().shape({
          id: Yup.string().required("Button ID is required"),
          displayText: Yup.string().required("Button display text is required")
        })
      )
      .min(1, "Must have at least 1 button")
      .max(3, "Can have maximum 3 buttons")
      .required("Buttons are required"),
    footer: Yup.string().max(60, "Footer must be less than 60 characters"),
    msdelay: Yup.number().min(0, "Delay must be positive")
  });

  try {
    await schema.validate({ 
      number: number.replace("-", "").replace(" ", ""),
      text,
      buttons,
      footer,
      msdelay
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    whatsapp.id,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppButtons({
    ticket: contactAndTicket,
    text,
    footer,
    buttons,
    msdelay
  });

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
      companyId
    });
  }, 100);

  return res.send({ status: "SUCCESS" });
};

// Enviar Lista Interativa
export const sendList = async (req: Request, res: Response): Promise<Response> => {
  const { number, text, buttonText, title, footer, sections, msdelay } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers is allowed."),
    text: Yup.string().required("Text is required"),
    buttonText: Yup.string().required("Button text is required"),
    title: Yup.string().max(60, "Title must be less than 60 characters"),
    footer: Yup.string().max(60, "Footer must be less than 60 characters"),
    sections: Yup.array()
      .of(
        Yup.object().shape({
          title: Yup.string().required("Section title is required"),
          rows: Yup.array()
            .of(
              Yup.object().shape({
                id: Yup.string().required("Row ID is required"),
                title: Yup.string().required("Row title is required"),
                description: Yup.string().max(72, "Description must be less than 72 characters")
              })
            )
            .min(1, "Section must have at least 1 row")
            .max(10, "Section can have maximum 10 rows")
            .required("Section rows are required")
        })
      )
      .min(1, "Must have at least 1 section")
      .max(10, "Can have maximum 10 sections")
      .required("Sections are required"),
    msdelay: Yup.number().min(0, "Delay must be positive")
  });

  try {
    await schema.validate({ 
      number: number.replace("-", "").replace(" ", ""),
      text,
      buttonText,
      title,
      footer,
      sections,
      msdelay
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const contactAndTicket = await createContact(
    undefined,
    companyId,
    number.replace("-", "").replace(" ", ""),
    undefined,
    undefined,
    undefined,
    true // skipNumberCheck
  );

  if (!contactAndTicket) {
    throw new AppError("Cliente em outro atendimento");
  }

  await SendWhatsAppList({
    ticket: contactAndTicket,
    text,
    footer,
    title,
    buttonText,
    sections,
    msdelay
  });

  setTimeout(async () => {
    await UpdateTicketService({
      ticketId: contactAndTicket.id,
      ticketData: { status: "closed", sendFarewellMessage: false, amountUsedBotQueues: 0 },
      companyId
    });
  }, 100);

  return res.send({ status: "SUCCESS" });
};

// Adicionar Tag ao Contato
export const addTag = async (req: Request, res: Response): Promise<Response> => {
  const { contactNumber, tagId, reason } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    contactNumber: Yup.string()
      .required("Contact number is required")
      .matches(/^\d+$/, "Invalid contact number format. Only numbers are allowed."),
    tagId: Yup.number()
      .required("Tag ID is required")
      .positive("Tag ID must be a positive number"),
    reason: Yup.string()
      .max(500, "Reason must be less than 500 characters")
      .nullable()
  });

  try {
    await schema.validate({ contactNumber, tagId, reason });
  } catch (err: any) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      message: err.message
    });
  }

  try {
    const contact = await Contact.findOne({
      where: {
        number: contactNumber,
        companyId
      }
    });

    if (!contact) {
      return res.status(404).json({
        error: "CONTACT_NOT_FOUND",
        message: "Contact not found with the provided number"
      });
    }

    const tag = await Tag.findOne({
      where: {
        id: tagId,
        companyId
      }
    });

    if (!tag) {
      return res.status(404).json({
        error: "TAG_NOT_FOUND",
        message: "Tag not found or does not belong to this company"
      });
    }

    const existingContactTag = await ContactTag.findOne({
      where: {
        contactId: contact.id,
        tagId
      }
    });

    if (existingContactTag) {
      return res.status(400).json({
        error: "TAG_ALREADY_EXISTS",
        message: "Tag is already associated with this contact"
      });
    }

    const contactTag = await ContactTag.create({
      contactId: contact.id,
      tagId
    });

    const io = getIO();
    io.of(String(companyId))
      .emit(`company${companyId}-tag`, {
        action: "update",
        tag
      });

    return res.status(200).json({
      success: true,
      message: "Tag added to contact successfully",
      data: {
        contactId: contact.id,
        contactNumber,
        contactName: contact.name,
        tagId,
        tagName: tag.name,
        contactTagId: contactTag.id,
        reason: reason || null
      }
    });
  } catch (error) {
    logger.error({ error, contactNumber, tagId }, '❌ Erro ao adicionar tag ao contato');
    return res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message: "An error occurred while adding tag to contact"
    });
  }
};

// Adicionar Tag ao Ticket
export const addTicketTag = async (req: Request, res: Response): Promise<Response> => {
  const { contactNumber, tagId, reason } = req.body;

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    contactNumber: Yup.string()
      .required("Contact number is required")
      .matches(/^\d+$/, "Invalid contact number format. Only numbers are allowed."),
    tagId: Yup.number()
      .required("Tag ID is required")
      .positive("Tag ID must be a positive number"),
    reason: Yup.string()
      .max(500, "Reason must be less than 500 characters")
      .nullable()
  });

  try {
    await schema.validate({ contactNumber, tagId, reason });
  } catch (err: any) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      message: err.message
    });
  }

  try {
    const contact = await Contact.findOne({
      where: {
        number: contactNumber,
        companyId
      }
    });

    if (!contact) {
      return res.status(404).json({
        error: "CONTACT_NOT_FOUND",
        message: "Contact not found with the provided number"
      });
    }

    const ticket = await Ticket.findOne({
      where: {
        contactId: contact.id,
        companyId,
        whatsappId: whatsapp.id,
        status: { [Op.in]: ["open", "pending"] }
      },
      order: [["updatedAt", "DESC"]]
    });

    if (!ticket) {
      return res.status(404).json({
        error: "TICKET_NOT_FOUND",
        message: "No active ticket found for this contact"
      });
    }

    // Buscar apenas tags de kanban (kanban = 1) para tickets
    // Tags de contato têm kanban = 0
    const tag = await Tag.findOne({
      where: {
        id: tagId,
        companyId,
        kanban: 1 // Apenas tags de kanban (ticket) podem ser adicionadas via este endpoint
      }
    });

    if (!tag) {
      return res.status(404).json({
        error: "TAG_NOT_FOUND",
        message: "Tag not found, does not belong to this company, or is not a kanban tag. Kanban tags must have kanban = 1"
      });
    }

    // Verificar se a tag já está associada ao ticket
    const existingTicketTag = await TicketTag.findOne({
      where: {
        ticketId: ticket.id,
        tagId
      }
    });

    if (existingTicketTag) {
      // Se já existe a mesma tag, retornar sucesso (não precisa fazer nada)
      return res.status(200).json({
        success: true,
        message: "Tag already associated with this ticket",
        data: {
          ticketId: ticket.id,
          tagId,
          tagName: tag.name,
          contactNumber,
          ticketTagId: existingTicketTag.id,
          reason: reason || null
        }
      });
    }

    // Remover todas as tags de kanban existentes do ticket
    // (um ticket só pode ter uma tag de kanban por vez, pois representa uma lane)
    const existingTicketTags = await TicketTag.findAll({
      where: { ticketId: ticket.id }
    });

    if (existingTicketTags.length > 0) {
      // Buscar os IDs das tags para verificar quais são de kanban
      const existingTagIds = existingTicketTags.map(tt => tt.tagId);
      const existingKanbanTags = await Tag.findAll({
        where: {
          id: existingTagIds,
          kanban: 1
        }
      });

      // Remover apenas as tags de kanban (não as de contato)
      if (existingKanbanTags.length > 0) {
        const existingKanbanTagIds = existingKanbanTags.map(t => t.id);
        await TicketTag.destroy({
          where: {
            ticketId: ticket.id,
            tagId: existingKanbanTagIds
          }
        });
        logger.info({ 
          ticketId: ticket.id, 
          removedTagIds: existingKanbanTagIds,
          newTagId: tagId 
        }, '🔄 API: Substituindo tags de kanban no ticket');
      }
    }

    // Adicionar a nova tag de kanban
    const ticketTag = await TicketTag.create({
      ticketId: ticket.id,
      tagId
    });

    const io = getIO();
    io.to(`company-${companyId}-mainchannel`)
      .to(`queue-${ticket.queueId}-notification`)
      .to(ticket.uuid)
      .emit(`company-${companyId}-ticket`, {
        action: "update",
        ticket
      });

    await CreateLogTicketService({
      userId: null,
      ticketId: ticket.id,
      type: "queue"
    });

    return res.status(200).json({
      success: true,
      message: "Tag added to ticket successfully",
      data: {
        ticketId: ticket.id,
        tagId,
        tagName: tag.name,
        contactNumber,
        ticketTagId: ticketTag.id,
        reason: reason || null
      }
    });
  } catch (error) {
    logger.error({ error, contactNumber, tagId }, '❌ Erro ao adicionar tag ao ticket');
    return res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message: "An error occurred while adding tag to ticket"
    });
  }
};

// Alterar fila do ticket
export const changeTicketQueue = async (req: Request, res: Response): Promise<Response> => {
  const { contactNumber, queueId, userId, reason } = req.body;

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }
  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    contactNumber: Yup.string()
      .required("Contact number is required")
      .matches(/^\d+$/, "Invalid contact number format. Only numbers are allowed."),
    queueId: Yup.number()
      .required("Queue ID is required")
      .positive("Queue ID must be a positive number"),
    userId: Yup.number()
      .integer("User ID must be an integer")
      .min(0, "User ID must be 0 or a positive number")
      .nullable(),
    reason: Yup.string()
      .max(500, "Reason must be less than 500 characters")
      .nullable()
  });

  try {
    await schema.validate({
      contactNumber: contactNumber.replace("-", "").replace(" ", ""),
      queueId,
      userId: userId === 0 ? null : userId, // Converter 0 para null
      reason
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Normalizar userId: 0 ou undefined vira null
  const normalizedUserId = userId === 0 || userId === undefined ? null : userId;

  const contact = await Contact.findOne({
    where: {
      number: contactNumber.replace("-", "").replace(" ", ""),
      companyId
    }
  });

  if (!contact) {
    throw new AppError("Contact not found", 404);
  }

  const ticket = await Ticket.findOne({
    where: {
      contactId: contact.id,
      status: { [Op.or]: ["open", "pending"] },
      companyId,
      whatsappId: whatsapp.id
    },
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name", "number"]
      },
      {
        model: Queue,
        as: "queue",
        attributes: ["id", "name"]
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "name"]
      }
    ]
  });

  if (!ticket) {
    throw new AppError("No active ticket found for this contact", 404);
  }

  const targetQueue = await Queue.findOne({
    where: {
      id: queueId,
      companyId
    }
  });

  if (!targetQueue) {
    throw new AppError("Target queue not found or does not belong to your company", 404);
  }

  // Verificar se o usuário existe (se fornecido e não for null)
  let targetUser = null;
  if (normalizedUserId) {
    targetUser = await User.findOne({
      where: {
        id: normalizedUserId,
        companyId
      }
    });

    if (!targetUser) {
      throw new AppError("Target user not found or does not belong to your company", 404);
    }
  }

  if (ticket.queueId === queueId) {
    throw new AppError("Ticket is already in the target queue", 400);
  }

  const oldQueueId = ticket.queueId;
  const oldUserId = ticket.userId;

  const updatedTicket = await UpdateTicketService({
    ticketId: ticket.id,
    ticketData: {
      queueId,
      userId: normalizedUserId,
      status: "pending"
    },
    companyId
  });

  await CreateLogTicketService({
    userId: normalizedUserId,
    queueId,
    ticketId: ticket.id,
    type: "queue"
  });

  return res.json({
    status: "SUCCESS",
    message: "Ticket queue changed successfully",
    data: {
      ticketId: ticket.id,
      contactNumber: contact.number,
      contactName: contact.name,
      previousQueue: {
        id: oldQueueId,
        name: ticket.queue?.name || null
      },
      newQueue: {
        id: targetQueue.id,
        name: targetQueue.name
      },
      previousUser: {
        id: oldUserId,
        name: ticket.user?.name || null
      },
      newUser: {
        id: normalizedUserId,
        name: targetUser?.name || null
      },
      reason: reason || null,
      updatedAt: new Date()
    }
  });
};

/**
 * Envia status "digitando..." (composing) ou "gravando..." (recording) para um contato.
 * POST /api/messages/send/typing
 * Body: { number, duration?, presence? }
 *   - number: número do contato (obrigatório)
 *   - duration: duração em ms para manter o status (padrão: 3000, max: 25000)
 *   - presence: "composing" | "recording" (padrão: "composing")
 */
export const sendTyping = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { number, duration = 3000, presence = "composing" } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });

  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }

  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required("Number is required")
      .matches(/^\d+$/, "Invalid number format. Only numbers allowed."),
    duration: Yup.number()
      .min(500, "Duration must be at least 500ms")
      .max(25000, "Duration must be at most 25000ms"),
    presence: Yup.string().oneOf(
      ["composing", "recording"],
      "Presence must be 'composing' or 'recording'"
    )
  });

  try {
    await schema.validate({
      number: number.replace("-", "").replace(" ", ""),
      duration,
      presence
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const cleanNumber = number.replace("-", "").replace(" ", "");
  const remoteJid = `${cleanNumber}@s.whatsapp.net`;

  try {
    const wbot = await getWbot(whatsapp.id);
    await (wbot as any).sendPresenceUpdate(presence, remoteJid);

    // Parar o status após a duração especificada
    const safeDuration = Math.min(Math.max(duration, 500), 25000);
    setTimeout(async () => {
      try {
        await (wbot as any).sendPresenceUpdate("paused", remoteJid);
      } catch {
        // Ignorar erro ao pausar
      }
    }, safeDuration);
  } catch (err: any) {
    logger.error(`❌ Erro ao enviar typing: ${err?.message || err}`);
    throw new AppError("ERR_SENDING_TYPING");
  }

  return res.send({
    status: "SUCCESS",
    message: `Presence '${presence}' sent to ${cleanNumber} for ${duration}ms`
  });
};

/**
 * Marca mensagens como lidas (✓✓ azul) para um contato no WhatsApp.
 * POST /api/messages/send/read
 * Body: { number }
 *   - number: número do contato (obrigatório)
 */
export const sendRead = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { number } = req.body;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const whatsapp = await Whatsapp.findOne({ where: { token } });

  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }

  const companyId = whatsapp.companyId;

  const schema = Yup.object().shape({
    number: Yup.string()
      .required("Number is required")
      .matches(/^\d+$/, "Invalid number format. Only numbers allowed.")
  });

  try {
    await schema.validate({
      number: number.replace("-", "").replace(" ", "")
    });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const cleanNumber = number.replace("-", "").replace(" ", "");

  // Buscar contato e ticket ativo
  const contact = await Contact.findOne({
    where: { number: cleanNumber, companyId }
  });

  if (!contact) {
    throw new AppError("Contact not found", 404);
  }

  const ticket = await Ticket.findOne({
    where: {
      contactId: contact.id,
      whatsappId: whatsapp.id,
      companyId,
      status: { [Op.or]: ["open", "pending", "group"] }
    }
  });

  if (!ticket) {
    throw new AppError("No active ticket found for this contact", 404);
  }

  // Buscar mensagens não lidas recebidas (fromMe: false)
  const unreadMessages = await Message.findAll({
    where: {
      ticketId: ticket.id,
      fromMe: false,
      read: false
    },
    order: [["createdAt", "DESC"]]
  });

  let markedCount = 0;

  if (unreadMessages.length > 0) {
    try {
      const wbot = await getWbot(whatsapp.id);

      // Marcar cada mensagem como lida no WhatsApp via Baileys
      for (const message of unreadMessages) {
        try {
          if (message.dataJson) {
            const msgData = JSON.parse(message.dataJson);
            if (msgData.key && msgData.key.fromMe === false) {
              await (wbot as any).readMessages([msgData.key]);
              markedCount++;
            }
          }
        } catch {
          // Ignorar mensagens individuais que falham
        }
      }
    } catch (err: any) {
      logger.error(`❌ Erro ao enviar read receipt via Baileys: ${err?.message || err}`);
    }

    // Marcar como lidas no banco de dados
    await Message.update(
      { read: true },
      { where: { ticketId: ticket.id, read: false, fromMe: false } }
    );
  }

  // Zerar contador de não lidas
  await ticket.update({ unreadMessages: 0 }, { silent: true });

  // Emitir evento Socket.IO para atualizar frontend
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "updateUnread",
    ticketId: ticket.id
  });

  return res.send({
    status: "SUCCESS",
    message: `${markedCount} messages marked as read for ${cleanNumber}`,
    data: { ticketId: ticket.id, messagesRead: markedCount }
  });
};
