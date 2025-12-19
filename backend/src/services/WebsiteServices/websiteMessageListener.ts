import { Mutex } from "async-mutex";
import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import CompaniesSettings from "../../models/CompaniesSettings";
import ContactCustomField from "../../models/ContactCustomField";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import CreateMessageService from "../MessageServices/CreateMessageService";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import crypto from "crypto";
import { handleFlowExecution } from "../../helpers/FlowBuilderHelper";

interface WebsiteMessageData {
  whatsapp: Whatsapp;
  name: string;
  email: string;
  message: string;
  phone?: string;
  sessionId?: string;
  medias?: Express.Multer.File[];
}

/**
 * Gera um número único baseado no email para contatos de website
 */
const generateWebsiteNumber = (email: string, companyId: number): string => {
  const hash = crypto
    .createHash("md5")
    .update(`${email}_${companyId}`)
    .digest("hex");
  return `website_${hash.substring(0, 16)}`;
};

/**
 * Processa mensagem recebida do website
 */
export const handleWebsiteMessage = async (
  data: WebsiteMessageData
): Promise<number> => {
  try {
    const { whatsapp, name, email, message, phone, sessionId, medias = [] } = data;

    logger.info(
      {
        whatsappId: whatsapp.id,
        email,
        name,
        companyId: whatsapp.companyId
      },
      "📥 Website: Processando mensagem recebida"
    );

    // Gerar número único para o contato baseado no email
    const contactNumber = generateWebsiteNumber(email, whatsapp.companyId);

    // Criar ou atualizar contato
    // Se o nome for "Visitante" mas já existe um contato com este email, usar o nome existente
    let contactName = name || email;
    if (name === "Visitante" && email && email !== "visitante@exemplo.com") {
      // Tentar encontrar contato existente com este email para preservar o nome
      const existingContact = await Contact.findOne({
        where: {
          companyId: whatsapp.companyId,
          email: email.trim().toLowerCase(),
          channel: "website"
        }
      });
      if (existingContact && existingContact.name !== "Visitante") {
        contactName = existingContact.name;
        logger.info(
          {
            contactId: existingContact.id,
            preservedName: contactName,
            email
          },
          "🔄 Website: Preservando nome existente do contato"
        );
      }
    }

    const contact = await CreateOrUpdateContactService({
      name: contactName,
      number: contactNumber,
      email: email,
      isGroup: false,
      companyId: whatsapp.companyId,
      channel: "website",
      whatsappId: whatsapp.id,
      profilePicUrl: ""
    });

    if (!contact || !contact.id) {
      throw new Error("Falha ao criar/atualizar contato");
    }

    // Salvar telefone como campo customizado se fornecido
    if (phone && phone.trim() !== "") {
      try {
        const existingPhoneField = await ContactCustomField.findOne({
          where: {
            contactId: contact.id,
            name: "phone"
          }
        });

        if (existingPhoneField) {
          await existingPhoneField.update({ value: phone.trim() });
        } else {
          await ContactCustomField.create({
            contactId: contact.id,
            name: "phone",
            value: phone.trim()
          });
        }

        logger.info(
          {
            contactId: contact.id,
            phone: phone.trim()
          },
          "📱 Website: Telefone salvo como campo customizado"
        );
      } catch (error: any) {
        logger.warn(
          {
            contactId: contact.id,
            phone: phone.trim(),
            error: error?.message || error
          },
          "⚠️ Website: Erro ao salvar telefone como campo customizado"
        );
        // Não falhar o processo se houver erro ao salvar telefone
      }
    }

    // Buscar configurações da empresa
    const settings = await CompaniesSettings.findOne({
      where: { companyId: whatsapp.companyId }
    });

    // Criar ou encontrar ticket
    const mutex = new Mutex();
    const ticket = await mutex.runExclusive(async () => {
      const unreadCount = 1; // Mensagem recebida = não lida

      let existingTicket: Ticket | null = null;

      // PRIMEIRO: Buscar ticket aberto pelo contato e whatsapp (mais confiável)
      // Isso garante que mensagens do mesmo contato vão para o mesmo ticket
      existingTicket = await Ticket.findOne({
        where: {
          contactId: contact.id,
          whatsappId: whatsapp.id,
          companyId: whatsapp.companyId,
          status: {
            [Op.in]: ["open", "pending"] // Apenas tickets abertos ou pendentes
          }
        },
        order: [["updatedAt", "DESC"]] // Pegar o mais recente
      });

      if (existingTicket) {
        logger.info(
          {
            ticketId: existingTicket.id,
            contactId: contact.id,
            contactEmail: email,
            contactName: name
          },
          "🔍 Website: Ticket encontrado pelo contato"
        );

        // Atualizar o contato do ticket se o email/nome mudou
        const ticketContact = await Contact.findByPk(existingTicket.contactId);
        if (ticketContact) {
          // Se o email mudou (de visitante@exemplo.com para email real), atualizar contato
          if (email && email !== "visitante@exemplo.com" && ticketContact.email !== email.trim().toLowerCase()) {
            // Verificar se já existe outro contato com este email
            const emailContact = await Contact.findOne({
              where: {
                companyId: whatsapp.companyId,
                email: email.trim().toLowerCase(),
                channel: "website"
              }
            });

            if (emailContact && emailContact.id !== ticketContact.id) {
              // Se existe outro contato com este email, usar esse contato e atualizar o ticket
              await existingTicket.update({ contactId: emailContact.id });
              // Atualizar nome do contato se fornecido
              if (name && name !== "Visitante") {
                await emailContact.update({ name });
              }
              logger.info(
                {
                  oldContactId: ticketContact.id,
                  newContactId: emailContact.id,
                  email
                },
                "🔄 Website: Contato atualizado para email real (ticket encontrado pelo contato)"
              );
            } else {
              // Atualizar o contato existente com novo email/nome
              await ticketContact.update({
                email: email.trim().toLowerCase(),
                name: name && name !== "Visitante" ? name : ticketContact.name
              });
              logger.info(
                {
                  contactId: ticketContact.id,
                  email,
                  name
                },
                "🔄 Website: Contato atualizado com novo email/nome (ticket encontrado pelo contato)"
              );
            }
          } else if (name && name !== "Visitante") {
            // Atualizar nome se fornecido e diferente de "Visitante"
            if (ticketContact.name === "Visitante" || ticketContact.name !== name) {
              await ticketContact.update({ name });
              logger.info(
                {
                  contactId: ticketContact.id,
                  oldName: ticketContact.name,
                  newName: name
                },
                "🔄 Website: Nome do contato atualizado (ticket encontrado pelo contato)"
              );
            }
          }
        }
      } else if (sessionId) {
        // SEGUNDO: Se não encontrou pelo contato, tentar pela sessão
        try {
          // Buscar mensagem com o mesmo sessionId
          // O channel está no Ticket, não na Message, então buscamos pelo dataJson que contém o sessionId
          const existingMessage = await Message.findOne({
            where: {
              companyId: whatsapp.companyId,
              dataJson: {
                [Op.like]: `%${sessionId}%`
              }
            },
            include: [
              {
                model: Ticket,
                as: "ticket",
                where: {
                  channel: "website",
                  whatsappId: whatsapp.id
                },
                required: true
              }
            ],
            order: [["createdAt", "DESC"]]
          });

          if (existingMessage && existingMessage.ticketId) {
            // Buscar o ticket associado à mensagem
            existingTicket = await Ticket.findOne({
              where: {
                id: existingMessage.ticketId,
                whatsappId: whatsapp.id,
                companyId: whatsapp.companyId,
                status: {
                  [Op.in]: ["open", "pending"] // Apenas tickets abertos ou pendentes
                }
              }
            });

            if (existingTicket) {
              logger.info(
                {
                  ticketId: existingTicket.id,
                  sessionId,
                  contactId: existingTicket.contactId
                },
                "🔍 Website: Ticket encontrado pela sessão"
              );
            }
          }
        } catch (error: any) {
          logger.warn(
            { error: error.message, sessionId },
            "⚠️ Website: Erro ao buscar ticket por sessionId, continuando com lógica normal"
          );
        }
      }

      // Se encontrou ticket (pelo contato ou pela sessão), atualizar e retornar
      if (existingTicket) {
        // Garantir que o ticket está usando o contato correto (o que foi criado/atualizado acima)
        // Se o contato do ticket for diferente do contato atual, atualizar o ticket
        if (existingTicket.contactId !== contact.id) {
          // Verificar se o contato atual tem email real (não visitante@exemplo.com)
          if (email && email !== "visitante@exemplo.com") {
            // Atualizar o ticket para usar o contato correto
            await existingTicket.update({ contactId: contact.id });
            logger.info(
              {
                ticketId: existingTicket.id,
                oldContactId: existingTicket.contactId,
                newContactId: contact.id,
                email,
                name
              },
              "🔄 Website: Ticket atualizado para usar contato correto"
            );
          }
        }

        // Não incrementar unreadMessages aqui - será incrementado depois quando a mensagem for criada
        // Apenas atualizar lastMessage e isBot
        await existingTicket.update({
          lastMessage: message.substring(0, 100),
          isBot: false
        });

        // Retornar o ticket encontrado (não criar novo)
        return existingTicket;
      }

      // Se não encontrou ticket, usar a lógica normal (FindOrCreateTicketService)
      const createdTicket = await FindOrCreateTicketService(
        contact,
        whatsapp,
        unreadCount,
        whatsapp.companyId,
        undefined, // queueId
        undefined, // userId
        undefined, // groupContact
        "website", // channel
        undefined, // isImported
        undefined, // isForward
        settings, // settings
        undefined, // isTransfered
        false // isCampaign
      );
      return createdTicket;
    });

    if (!ticket) {
      throw new Error("Falha ao criar/encontrar ticket");
    }

    // Obter o contato correto do ticket (pode ser diferente do contato recém-criado se encontramos ticket pela sessão)
    const ticketContact = await Contact.findByPk(ticket.contactId);
    const finalContact = ticketContact || contact;

    // Processar mídias se houver
    if (medias && medias.length > 0) {
      await Promise.all(
        medias.map(async (media: Express.Multer.File, index: number) => {
          const messageId = `website_${whatsapp.id}_${Date.now()}_${index}_${uuidv4()}`;
          const mediaType = media.mimetype.split("/")[0]; // image, video, audio, application
          
          const messageData = {
            wid: messageId,
            ticketId: ticket.id,
            contactId: finalContact.id,
            body: message || media.originalname || "📎 Arquivo",
            fromMe: false,
            read: false,
            mediaType: mediaType,
            mediaUrl: media.filename,
            ack: 0,
            remoteJid: finalContact.number || contactNumber,
            participant: null,
            dataJson: JSON.stringify({
              sessionId: sessionId || null,
              phone: phone || null,
              source: "website",
              channel: "website",
              filename: media.originalname,
              mimetype: media.mimetype,
              size: media.size
            })
          };

          await CreateMessageService({
            messageData,
            companyId: whatsapp.companyId
          });

          logger.info(
            {
              ticketId: ticket.id,
              mediaFilename: media.filename,
              mediaType: mediaType,
              messageId
            },
            "✅ Website: Mídia processada com sucesso"
          );
        })
      );

      // Atualizar último ticket com preview da mídia
      const lastMessage = medias.length > 0 
        ? `📎 ${medias[0].originalname || "Arquivo"}${medias.length > 1 ? ` +${medias.length - 1}` : ""}`
        : message.substring(0, 100);
      
      await ticket.update({
        lastMessage: lastMessage,
        unreadMessages: ticket.unreadMessages + medias.length
      });
    } else {
      // Criar mensagem de texto apenas
      const messageId = `website_${whatsapp.id}_${Date.now()}_${uuidv4()}`;

      const messageData = {
        wid: messageId,
        ticketId: ticket.id,
        contactId: finalContact.id,
        body: message,
        fromMe: false,
        read: false,
        mediaType: "chat",
        ack: 0,
        remoteJid: finalContact.number || contactNumber,
        participant: null,
        dataJson: JSON.stringify({
          sessionId: sessionId || null,
          phone: phone || null,
          source: "website",
          channel: "website"
        })
      };

      await CreateMessageService({
        messageData,
        companyId: whatsapp.companyId
      });

      // Atualizar último ticket
      await ticket.update({
        lastMessage: message.substring(0, 100),
        unreadMessages: ticket.unreadMessages + 1
      });
    }

    // Emitir eventos via socket para atualizar frontend
    const io = getIO();
    io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-ticket`, {
      action: "update",
      ticket
    });

    // Buscar mensagens criadas para emitir eventos
    // Buscar mensagens do ticket (o channel está no Ticket, não na Message)
    const createdMessages = await Message.findAll({
      where: {
        ticketId: ticket.id,
        companyId: whatsapp.companyId
      },
      order: [["createdAt", "DESC"]],
      limit: medias && medias.length > 0 ? medias.length : 1
    });

    createdMessages.forEach(msg => {
      io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-message`, {
        action: "create",
        message: {
          ...msg.toJSON(),
          contact: finalContact,
          ticket
        }
      });
    });

    logger.info(
      {
        ticketId: ticket.id,
        contactId: finalContact.id,
        hasMedia: medias && medias.length > 0,
        mediaCount: medias ? medias.length : 0,
        sessionId: sessionId || "sem sessão"
      },
      "✅ Website: Mensagem processada com sucesso"
    );

    // Executar FlowBuilder SOMENTE se configurado na conexão website
    // Verificar se flowIdWelcome está definido (não null, não 0, não "")
    const hasFlowConfigured = whatsapp.flowIdWelcome && whatsapp.flowIdWelcome > 0;
    
    if (!hasFlowConfigured) {
      logger.info({ ticketId: ticket.id, whatsappId: whatsapp.id }, "🤖 Website: FlowBuilder desativado - nenhum flow configurado");
    } else if (!ticket.userId) {
      try {
        // Recarregar ticket com associações necessárias
        const ticketForFlow = await Ticket.findByPk(ticket.id, {
          include: [
            { model: Contact, as: "contact" }
          ]
        });

        if (ticketForFlow) {
          // NÃO executar FlowBuilder para mensagens de encerramento
          const isEndMessage = message.includes('encerrou a conversa');
          if (isEndMessage) {
            logger.info({ ticketId: ticket.id }, "🛑 Website: Mensagem de encerramento - não executar FlowBuilder");
          } else {
            // Verificar se é a primeira mensagem (ticket recém-criado)
            const messageCount = await Message.count({
              where: { ticketId: ticket.id }
            });
            const isFirstMessage = messageCount <= 1;

              const flowExecuted = await handleFlowExecution({
              ticket: ticketForFlow,
              contact: ticketForFlow.contact || finalContact,
              message: message,
              companyId: whatsapp.companyId,
              whatsappId: whatsapp.id,
              isFirstMessage
            });

            if (flowExecuted) {
              logger.info({ ticketId: ticket.id }, "🤖 Website: FlowBuilder executado");
            }
          }
        }
      } catch (flowError: any) {
        // Não falhar o processamento da mensagem se o flow falhar
        logger.warn(
          {
            ticketId: ticket.id,
            error: flowError?.message || flowError,
            stack: flowError?.stack
          },
          "⚠️ Website: Erro ao executar FlowBuilder (não crítico)"
        );
      }
    } else {
      logger.info(
        {
          ticketId: ticket.id,
          userId: ticket.userId
        },
        "🤖 Website: FlowBuilder não executado - ticket tem atendente"
      );
    }

    // Retornar ticketId para o controller
    return ticket.id;
  } catch (error) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
        data
      },
      "❌ Website: Erro ao processar mensagem"
    );
    throw error;
  }
};

