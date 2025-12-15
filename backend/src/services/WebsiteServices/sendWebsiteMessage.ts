import AppError from "../../errors/AppError";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import formatBody from "../../helpers/Mustache";

interface Request {
  body: string;
  ticket: Ticket;
  quotedMsg?: Message;
}

/**
 * Envia mensagem para o website
 * Como o website usa polling/WebSocket, apenas salvamos a mensagem
 * e emitimos evento via socket para que o widget possa buscar
 */
const sendWebsiteMessage = async ({
  body,
  ticket,
  quotedMsg
}: Request): Promise<any> => {
  try {
    // A mensagem já foi criada pelo MessageController
    // Aqui apenas atualizamos o ticket e emitimos eventos
    
    const formattedBody = formatBody(body, ticket);
    
    await ticket.update({ lastMessage: formattedBody });

    const io = getIO();
    
    // Emitir evento para o frontend
    io.of(String(ticket.companyId)).emit(`company-${ticket.companyId}-ticket`, {
      action: "update",
      ticket
    });

    // Emitir evento específico para website (pode ser usado pelo widget via WebSocket)
    io.of(String(ticket.companyId)).emit(`website-${ticket.contactId}-message`, {
      action: "new",
      message: {
        body: formattedBody,
        ticketId: ticket.id,
        contactId: ticket.contactId,
        timestamp: new Date()
      }
    });

    logger.info(
      {
        ticketId: ticket.id,
        contactId: ticket.contactId,
        companyId: ticket.companyId
      },
      "✅ Website: Mensagem enviada com sucesso"
    );

    return { success: true };
  } catch (err) {
    logger.error(
      {
        error: err.message,
        ticketId: ticket.id
      },
      "❌ Website: Erro ao enviar mensagem"
    );
    throw new AppError("ERR_SENDING_WEBSITE_MSG");
  }
};

export default sendWebsiteMessage;

