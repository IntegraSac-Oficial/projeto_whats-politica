import { WASocket } from "baileys";
import { getWbot } from "../libs/wbot";
import GetDefaultWhatsApp from "./GetDefaultWhatsApp";
import Ticket from "../models/Ticket";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";
import logger from "../utils/logger";

type Session = WASocket & {
  id?: number;
};

const GetTicketWbot = async (ticket: Ticket): Promise<Session> => {
  if (!ticket.whatsappId) {
    const defaultWhatsapp = await GetDefaultWhatsApp(ticket.companyId);
    await ticket.$set("whatsapp", defaultWhatsapp);
  }

  try {
    const whatsapp = await Whatsapp.findByPk(ticket.whatsappId);
    if (!whatsapp) {
      throw new AppError("ERR_WAPP_NOT_FOUND");
    }

    if (whatsapp.status === "PAUSED") {
      logger.warn(
        `⚠️ WhatsApp ID ${ticket.whatsappId} está pausado. Bloqueando envio.`
      );
      throw new AppError("ERR_WAPP_PAUSED");
    }
    if (whatsapp.status !== "CONNECTED") {
      logger.error(
        `❌ WhatsApp ID ${ticket.whatsappId} não está conectado. Status: ${whatsapp.status}`
      );
      throw new AppError("ERR_WAPP_NOT_CONNECTED");
    }

    const wbot = getWbot(ticket.whatsappId);
    return wbot;
  } catch (error) {
    if (
      error.message === "ERR_WAPP_NOT_INITIALIZED" ||
      error.message === "ERR_WAPP_NOT_CONNECTED" ||
      error.message === "ERR_WAPP_PAUSED"
    ) {
      throw error;
    }
    logger.error(`❌ Erro ao obter conexão WhatsApp: ${error.message}`);
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }
};

export default GetTicketWbot;
