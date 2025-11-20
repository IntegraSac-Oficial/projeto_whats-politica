import Whatsapp from "../../models/Whatsapp";
import AppError from "../../errors/AppError";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Campaign from "../../models/Campaign";
import Schedule from "../../models/Schedule";
import TicketTraking from "../../models/TicketTraking";
import User from "../../models/User";
import TransferWhatsappReferencesService, {
  TransferWhatsappReferencesSummary
} from "./TransferWhatsappReferencesService";

export interface DeleteWhatsappServiceRequest {
  whatsappId: string | number;
  companyId: number;
  transferWhatsappId?: number;
}

export interface DeleteWhatsappServiceResponse {
  transferSummary: TransferWhatsappReferencesSummary | null;
  removedWhatsappId: number;
}

const countReferences = async (whatsappId: number, companyId: number) => {
  const [tickets, contacts, campaigns, schedules, ticketTrakings, users] =
    await Promise.all([
      Ticket.count({ where: { whatsappId, companyId } }),
      Contact.count({ where: { whatsappId, companyId } }),
      Campaign.count({ where: { whatsappId, companyId } }),
      Schedule.count({ where: { whatsappId, companyId } }),
      TicketTraking.count({ where: { whatsappId, companyId } }),
      User.count({ where: { whatsappId, companyId } })
    ]);

  return {
    tickets,
    contacts,
    campaigns,
    schedules,
    ticketTrakings,
    users,
    total: tickets + contacts + campaigns + schedules + ticketTrakings + users
  };
};

const DeleteWhatsAppService = async ({
  whatsappId,
  companyId,
  transferWhatsappId
}: DeleteWhatsappServiceRequest): Promise<DeleteWhatsappServiceResponse> => {
  const id = Number(whatsappId);

  const whatsapp = await Whatsapp.findOne({
    where: { id, companyId }
  });

  if (!whatsapp) {
    throw new AppError("ERR_NO_WAPP_FOUND", 404);
  }

  const references = await countReferences(id, companyId);

  let transferSummary: TransferWhatsappReferencesSummary | null = null;

  if (references.total > 0) {
    if (transferWhatsappId === undefined || transferWhatsappId === null) {
      throw new AppError("ERR_TRANSFER_WHATSAPP_REQUIRED");
    }

    transferSummary = await TransferWhatsappReferencesService({
      companyId,
      sourceWhatsappId: id,
      targetWhatsappId: Number(transferWhatsappId)
    });
  }

  // Se for WhatsMeow, fazer logout para limpar device
  if (whatsapp.channel === "whatsapp" && whatsapp.provider === "whatsmeow") {
    try {
      const { WhatsAppServiceFactory } = await import("../WhatsAppService/WhatsAppServiceFactory");
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      await provider.stopSession(whatsapp.id, true); // true = logout
    } catch (error) {
      console.error(`Erro ao fazer logout do WhatsMeow para whatsappId ${id}:`, error);
    }
  }

  await whatsapp.destroy();

  return {
    transferSummary,
    removedWhatsappId: id
  };
};

export default DeleteWhatsAppService;
