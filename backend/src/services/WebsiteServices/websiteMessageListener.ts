import { Mutex } from "async-mutex";
import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import CompaniesSettings from "../../models/CompaniesSettings";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import CreateMessageService from "../MessageServices/CreateMessageService";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import crypto from "crypto";

interface WebsiteMessageData {
  whatsapp: Whatsapp;
  name: string;
  email: string;
  message: string;
  phone?: string;
  sessionId?: string;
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
    const { whatsapp, name, email, message, phone, sessionId } = data;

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
    const contact = await CreateOrUpdateContactService({
      name: name || email,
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

    // Buscar configurações da empresa
    const settings = await CompaniesSettings.findOne({
      where: { companyId: whatsapp.companyId }
    });

    // Criar ou encontrar ticket
    const mutex = new Mutex();
    const ticket = await mutex.runExclusive(async () => {
      const unreadCount = 1; // Mensagem recebida = não lida

      let existingTicket: Ticket | null = null;

      // Se tiver sessionId, tentar encontrar ticket existente pela sessão
      if (sessionId) {
        try {
          // Buscar mensagem com o mesmo sessionId
          const existingMessage = await Message.findOne({
            where: {
              companyId: whatsapp.companyId,
              channel: "website",
              dataJson: {
                [Op.like]: `%${sessionId}%`
              }
            },
            order: [["createdAt", "DESC"]]
          });

          if (existingMessage && existingMessage.ticketId) {
            // Buscar o ticket associado à mensagem
            existingTicket = await Ticket.findOne({
              where: {
                id: existingMessage.ticketId,
                whatsappId: whatsapp.id,
                companyId: whatsapp.companyId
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

              // Atualizar o contato do ticket se o email/nome mudou
              const ticketContact = await Contact.findByPk(existingTicket.contactId);
              if (ticketContact) {
                // Se o email mudou (de visitante@exemplo.com para email real), atualizar contato
                if (email && email !== "visitante@exemplo.com" && ticketContact.email !== email) {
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
                      "🔄 Website: Contato atualizado para email real"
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
                      "🔄 Website: Contato atualizado com novo email/nome"
                    );
                  }
                } else if (name && name !== "Visitante" && ticketContact.name === "Visitante") {
                  // Atualizar apenas o nome se ainda for "Visitante"
                  await ticketContact.update({ name });
                }
              }
            }
          }
        } catch (error: any) {
          logger.warn(
            { error: error.message, sessionId },
            "⚠️ Website: Erro ao buscar ticket por sessionId, continuando com lógica normal"
          );
        }
      }

      // Se não encontrou ticket pela sessão, usar a lógica normal
      if (!existingTicket) {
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
      }

      // Se encontrou ticket pela sessão, atualizar e retornar
      // IMPORTANTE: Usar o contato do ticket encontrado, não o recém-criado
      const ticketContact = await Contact.findByPk(existingTicket.contactId);
      if (ticketContact) {
        // Atualizar o contato do ticket com os dados mais recentes
        if (email && email !== "visitante@exemplo.com") {
          ticketContact.email = email.trim().toLowerCase();
        }
        if (name && name !== "Visitante") {
          ticketContact.name = name;
        }
        await ticketContact.save();
      }

      await existingTicket.update({
        unreadMessages: existingTicket.unreadMessages + unreadCount,
        lastMessage: message.substring(0, 100),
        isBot: false
      });

      // Retornar o ticket encontrado (não criar novo)
      return existingTicket;
    });

    if (!ticket) {
      throw new Error("Falha ao criar/encontrar ticket");
    }

    // Obter o contato correto do ticket (pode ser diferente do contato recém-criado se encontramos ticket pela sessão)
    const ticketContact = await Contact.findByPk(ticket.contactId);
    const finalContact = ticketContact || contact;

    // Gerar ID único para a mensagem
    const messageId = `website_${whatsapp.id}_${Date.now()}_${uuidv4()}`;

    // Criar mensagem
    const messageData = {
      wid: messageId,
      ticketId: ticket.id,
      contactId: finalContact.id,
      body: message,
      fromMe: false,
      read: false,
      mediaType: "chat",
      ack: 0,
      channel: "website",
      remoteJid: finalContact.number || contactNumber,
      participant: null,
      dataJson: JSON.stringify({
        sessionId: sessionId || null,
        phone: phone || null,
        source: "website"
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

    // Emitir evento via socket para atualizar frontend
    const io = getIO();
    io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-ticket`, {
      action: "update",
      ticket
    });

    io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-message`, {
      action: "create",
      message: {
        ...messageData,
        contact: finalContact,
        ticket
      }
    });

    logger.info(
      {
        ticketId: ticket.id,
        contactId: finalContact.id,
        messageId,
        sessionId: sessionId || "sem sessão"
      },
      "✅ Website: Mensagem processada com sucesso"
    );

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

