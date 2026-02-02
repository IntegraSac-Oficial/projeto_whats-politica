import Ticket from "../../models/Ticket";
import TicketTraking from "../../models/TicketTraking";
import AppError from "../../errors/AppError";
import sequelize from "../../database";
import { CacheInvalidationService } from "../Statistics";
import logger from "../../utils/logger";

const DeleteTicketService = async (id: string, userId: string, companyId: number): Promise<Ticket> => {
  const transaction = await sequelize.transaction();

  try {
    const ticket = await Ticket.findOne({
      where: { id, companyId },
      transaction
    });

    if (!ticket) {
      await transaction.rollback();
      throw new AppError("ERR_NO_TICKET_FOUND", 404);
    }

    const deletedTrackings = await TicketTraking.destroy({
      where: { ticketId: id },
      transaction
    });

    await ticket.destroy({ transaction });

    await transaction.commit();

    await CacheInvalidationService.invalidateAfterStatusChange(ticket);

    return ticket;
  } catch (error) {
    await transaction.rollback();

    if (error instanceof AppError) {
      throw error;
    }

    logger.error("[DeleteTicketService] Erro ao deletar ticket:", error);
    throw new AppError("ERR_DELETE_TICKET_TRACKING", 500);
  }
};

export default DeleteTicketService;
