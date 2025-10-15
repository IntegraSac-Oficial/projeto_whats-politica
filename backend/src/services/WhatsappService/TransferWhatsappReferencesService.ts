import sequelize from "../../database";
import AppError from "../../errors/AppError";
import Whatsapp from "../../models/Whatsapp";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Campaign from "../../models/Campaign";
import Schedule from "../../models/Schedule";
import TicketTraking from "../../models/TicketTraking";
import User from "../../models/User";

interface TransferWhatsappReferencesRequest {
  companyId: number;
  sourceWhatsappId: number;
  targetWhatsappId: number;
}

export interface TransferWhatsappReferencesSummary {
  sourceId: number;
  targetId: number;
  channel: string;
  counts: {
    tickets: number;
    contacts: number;
    campaigns: number;
    schedules: number;
    ticketTrakings: number;
    users: number;
  };
}

const TransferWhatsappReferencesService = async ({
  companyId,
  sourceWhatsappId,
  targetWhatsappId
}: TransferWhatsappReferencesRequest): Promise<TransferWhatsappReferencesSummary> => {
  if (sourceWhatsappId === targetWhatsappId) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_SAME_TARGET");
  }

  const sourceWhatsapp = await Whatsapp.findOne({
    where: { id: sourceWhatsappId, companyId }
  });

  if (!sourceWhatsapp) {
    throw new AppError("ERR_NO_WAPP_FOUND", 404);
  }

  const targetWhatsapp = await Whatsapp.findOne({
    where: { id: targetWhatsappId, companyId }
  });

  if (!targetWhatsapp) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_TARGET_NOT_FOUND");
  }

  if (sourceWhatsapp.channel !== targetWhatsapp.channel) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_CHANNEL_MISMATCH");
  }

  const result = await sequelize.transaction(async transaction => {
    const [tickets] = await Ticket.update(
      { whatsappId: targetWhatsapp.id, channel: targetWhatsapp.channel },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    const [contacts] = await Contact.update(
      { whatsappId: targetWhatsapp.id, channel: targetWhatsapp.channel },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    const [campaigns] = await Campaign.update(
      { whatsappId: targetWhatsapp.id },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    const [schedules] = await Schedule.update(
      { whatsappId: targetWhatsapp.id },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    const [ticketTrakings] = await TicketTraking.update(
      { whatsappId: targetWhatsapp.id },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    const [users] = await User.update(
      { whatsappId: targetWhatsapp.id },
      {
        where: { whatsappId: sourceWhatsapp.id, companyId },
        transaction
      }
    );

    return {
      sourceId: sourceWhatsapp.id,
      targetId: targetWhatsapp.id,
      channel: targetWhatsapp.channel,
      counts: {
        tickets,
        contacts,
        campaigns,
        schedules,
        ticketTrakings,
        users
      }
    };
  });

  return result;
};

export default TransferWhatsappReferencesService;
