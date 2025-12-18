import { v4 as uuidv4 } from "uuid";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import CreateMessageService from "../MessageServices/CreateMessageService";
import logger from "../../utils/logger";

interface Request {
  body: string;
  ticket: Ticket;
  quotedMsg?: Message;
}

/**
 * Envia mensagem para o canal website
 * Similar ao SendWhatsAppMessage, mas para o canal website
 * A mensagem é salva no banco e emitida via Socket.IO pelo CreateMessageService
 */
const SendWebsiteMessage = async ({
  body,
  ticket,
  quotedMsg
}: Request): Promise<Message> => {
  try {
    if (!body || body.trim().length === 0) {
      logger.warn("SendWebsiteMessage: Attempted to send empty message");
      throw new Error("Cannot send empty message");
    }

    if (!ticket || !ticket.id) {
      logger.error("SendWebsiteMessage: Invalid ticket");
      throw new Error("Invalid ticket");
    }

    // Gerar ID único para a mensagem
    const messageId = `website_${uuidv4()}`;

    // Criar dados da mensagem
    const messageData = {
      wid: messageId,
      ticketId: ticket.id,
      body: body.trim(),
      contactId: ticket.contactId,
      fromMe: true, // Mensagem do sistema/bot
      read: true,
      mediaType: "chat",
      ack: 2, // Delivered
      dataJson: JSON.stringify({
        channel: "website",
        source: "flowbuilder",
        timestamp: new Date().toISOString()
      })
    };

    // Criar mensagem usando o serviço existente (já emite Socket.IO)
    const message = await CreateMessageService({
      messageData,
      companyId: ticket.companyId
    });

    return message;
  } catch (error: any) {
    logger.error(
      {
        error: error?.message || error,
        ticketId: ticket?.id,
        bodyPreview: body?.substring(0, 50)
      },
      "❌ SendWebsiteMessage: Erro ao enviar mensagem"
    );
    throw error;
  }
};

export default SendWebsiteMessage;
