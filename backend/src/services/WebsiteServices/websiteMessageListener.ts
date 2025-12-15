import { Mutex } from "async-mutex";
import { v4 as uuidv4 } from "uuid";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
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

    // Gerar ID único para a mensagem
    const messageId = `website_${whatsapp.id}_${Date.now()}_${uuidv4()}`;

    // Criar mensagem
    const messageData = {
      wid: messageId,
      ticketId: ticket.id,
      contactId: contact.id,
      body: message,
      fromMe: false,
      read: false,
      mediaType: "chat",
      ack: 0,
      channel: "website",
      remoteJid: contactNumber,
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
        contact,
        ticket
      }
    });

    logger.info(
      {
        ticketId: ticket.id,
        contactId: contact.id,
        messageId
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

