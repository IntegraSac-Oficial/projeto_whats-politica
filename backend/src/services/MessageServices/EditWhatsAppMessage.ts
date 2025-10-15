import { WASocket } from "baileys";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";

import formatBody from "../../helpers/Mustache";

interface Request {
  messageId: string;
  body: string;
}

const EditWhatsAppMessage = async ({
  messageId,
  body
}: Request): Promise<{ ticket: Ticket; message: Message }> => {
  const message = await Message.findByPk(messageId, {
    include: [
      {
        model: Ticket,
        as: "ticket",
        include: ["contact", "whatsapp"]
      }
    ]
  });

  if (!message) {
    throw new AppError("Mensagem não encontrada");
  }

  const { ticket } = message;

  if (!ticket) {
    throw new AppError("Ticket não encontrado");
  }

  const formattedBody = formatBody(body, ticket);

  await message.update({
    body: formattedBody,
    isEdited: true
  });

  if (
    !message.isPrivate &&
    ticket.channel === "whatsapp" &&
    ticket.whatsapp &&
    ticket.whatsapp.status === "CONNECTED"
  ) {
    try {
      const wbot = await GetTicketWbot(ticket);

      if (message.dataJson) {
        const messageData = JSON.parse(message.dataJson);

        if (messageData && messageData.key) {
          await (wbot as WASocket).sendMessage(message.remoteJid, {
            text: formattedBody,
            edit: messageData.key
          });
        }
      }
    } catch (err) {
      console.error("Error editing message on WhatsApp", err);
    }
  }

  await message.reload();

  return { message, ticket };
};

export default EditWhatsAppMessage;
