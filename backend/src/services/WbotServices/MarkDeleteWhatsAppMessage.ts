import Message from "../../models/Message";
import { getIO } from "../../libs/socket";
import Ticket from "../../models/Ticket";
import UpdateTicketService from "../TicketServices/UpdateTicketService";
import CompaniesSettings from "../../models/CompaniesSettings";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";

const MarkDeleteWhatsAppMessage = async (from: any, timestamp?: any, msgId?: string, companyId?: number): Promise<Message | null> => {
  try {
    if (!msgId || !companyId) {
      logger.warn(`❌ Tentativa de marcar mensagem como excluída sem msgId ou companyId`);
      return null;
    }

    from = String(from || "").replace('@c.us', '').replace('@s.whatsapp.net', '').replace('@g.us', '');

    const messages = await Message.findAll({
      where: {
        wid: msgId,
        companyId
      }
    });

    if (!messages || messages.length === 0) {
      return null;
    }

    const messageToUpdate = await Message.findOne({
      where: {
        wid: messages[0].wid,
      },
      include: [
        "contact",
        {
          model: Message,
          as: "quotedMsg",
          include: ["contact"]
        }
      ]
    });

    if (!messageToUpdate) {
      return null;
    }

    const settings = await CompaniesSettings.findOne({
      where: { companyId }
    });

    if (!settings) {
      return null;
    }

    const ticket = await Ticket.findOne({
      where: {
        id: messageToUpdate.ticketId,
        companyId
      }
    });

    if (!ticket) {
      return null;
    }

    if (settings.lgpdDeleteMessage === "enabled" && settings.enableLGPD === "enabled") {
      await messageToUpdate.update({ body: "🚫 _Mensagem Apagada_", isDeleted: true });
    } else {
      await messageToUpdate.update({ isDeleted: true });
    }

    await UpdateTicketService({
      ticketData: { lastMessage: "🚫 _Mensagem Apagada_" },
      ticketId: ticket.id,
      companyId
    });

    const io = getIO();
    io.of(String(companyId))
      .emit(`company-${companyId}-appMessage`, {
        action: "update",
        message: messageToUpdate
      });

    return messageToUpdate;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`❌ Erro ao marcar mensagem como excluída: ${err.message}`);
    return null;
  }
};

export default MarkDeleteWhatsAppMessage;
