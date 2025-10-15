import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import TicketTraking from "../../models/TicketTraking";
import AppError from "../../errors/AppError";
import logger from "../../utils/logger";
import sequelize from "../../database";

const DeleteContactService = async (id: string): Promise<void> => {
  const transaction = await sequelize.transaction();

  try {
    if (!id) {
      throw new AppError("ERR_INVALID_ID", 400);
    }

    const contact = await Contact.findByPk(id, {
      include: [
        {
          model: Ticket,
          as: "tickets",
          attributes: ["id"]
        }
      ],
      transaction
    });

    if (!contact) {
      throw new AppError("ERR_NO_CONTACT_FOUND", 404);
    }

    const ticketIds = contact.tickets.map(ticket => ticket.id);

    if (ticketIds.length > 0) {
      const deletedTrackings = await TicketTraking.destroy({
        where: { ticketId: ticketIds },
        transaction
      });
    }

    await contact.destroy({ transaction });

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();

    logger.error("Erro em DeleteContactService:", error);
    throw error;
  }
};

export default DeleteContactService;
