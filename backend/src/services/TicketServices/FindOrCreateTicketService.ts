import { Op } from "sequelize";
import { sub } from "date-fns";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import ShowTicketService from "./ShowTicketService";
import { isNil } from "lodash";
import Whatsapp from "../../models/Whatsapp";
import CreateLogTicketService from "./CreateLogTicketService";

const FindOrCreateTicketService = async (
  contact: Contact,
  whatsapp: Whatsapp,
  unreadMessages: number,
  companyId: number,
  queueId: number = null,
  userId: number = null,
  groupContact?: Contact,
  channel?: string,
  isImported?: boolean,
  isForward?: boolean,
  settings?: any,
  isTransfered?: boolean,
  isCampaign: boolean = false
): Promise<Ticket> => {
  // Validações críticas
  if (!contact || !contact.id) {
    throw new Error(`FindOrCreateTicketService: contact é obrigatório e deve ter id. contact=${JSON.stringify(contact)}`);
  }
  
  if (!whatsapp || !whatsapp.id) {
    throw new Error(`FindOrCreateTicketService: whatsapp é obrigatório e deve ter id. whatsapp=${JSON.stringify(whatsapp)}`);
  }

  let openAsLGPD = false;
  if (settings && settings.enableLGPD) {
    openAsLGPD =
      !isCampaign &&
      !isTransfered &&
      settings.enableLGPD === "enabled" &&
      settings.lgpdMessage !== "" &&
      (settings.lgpdConsent === "enabled" ||
        (settings.lgpdConsent === "disabled" &&
          isNil(contact?.lgpdAcceptedAt)));
  }

  const DirectTicketsToWallets = settings?.DirectTicketsToWallets || false;

  let ticket = await Ticket.findOne({
    where: {
      status: {
        [Op.or]: ["open", "pending", "group", "nps", "lgpd"]
      },
      contactId: groupContact ? groupContact.id : contact.id,
      companyId,
      whatsappId: whatsapp.id
    },
    order: [["id", "DESC"]]
  });

  if (ticket) {
    if (isCampaign) {
      await ticket.update({
        userId: userId !== ticket.userId ? ticket.userId : userId,
        queueId: queueId !== ticket.queueId ? ticket.queueId : queueId
      });
    } else {
      // Atualizar unreadMessages de forma incremental se não for fromMe
      // O valor passado já foi incrementado no wbotMessageListener
      // Preservar isBot=true quando o ticket ainda está sendo tratado por bot/integração
      // (sem atendente humano e sem fila) para não interromper Typebot/Dialogflow
      const hasActiveIntegration = ticket.isBot && !ticket.userId && !ticket.queueId
        && (ticket.useIntegration || !isNil(whatsapp.integrationId));
      await ticket.update({ unreadMessages, isBot: hasActiveIntegration });
    }

    ticket = await ShowTicketService(ticket.id, companyId);

    return ticket;
  }

  const timeCreateNewTicket = whatsapp.timeCreateNewTicket;

  if (!ticket && timeCreateNewTicket !== 0) {
    // @ts-ignore: Unreachable code error
    if (timeCreateNewTicket !== 0 && timeCreateNewTicket !== "0") {
      ticket = await Ticket.findOne({
        where: {
          updatedAt: {
            [Op.between]: [
              +sub(new Date(), {
                minutes: Number(timeCreateNewTicket)
              }),
              +new Date()
            ]
          },
          contactId: contact.id,
          companyId,
          whatsappId: whatsapp.id
        },
        order: [["updatedAt", "DESC"]]
      });
    }

    if (ticket && ticket.status !== "nps") {
      await ticket.update({
        status: "pending",
        unreadMessages,
        companyId
      });
    }
  }

  if (!ticket) {
    const ticketData: any = {
      contactId: groupContact ? groupContact.id : contact.id,
      status:
        !isImported &&
        settings &&
        !isNil(settings.enableLGPD) &&
        openAsLGPD &&
        !groupContact
          ? "lgpd"
          : whatsapp.groupAsTicket === "enabled" || !groupContact
          ? "pending"
          : "group",
      isGroup: !!groupContact,
      unreadMessages,
      whatsappId: whatsapp.id,
      companyId,
      isBot: groupContact ? false : true,
      channel,
      imported: isImported ? new Date() : null,
      isActiveDemand: false
    };

    if (DirectTicketsToWallets && contact.id) {
      const wallet: any = contact;
      const wallets = await wallet.getWallets();
      if (wallets && wallets[0]?.id) {
        (ticketData.status =
          !isImported &&
          settings &&
          !isNil(settings.enableLGPD) &&
          openAsLGPD &&
          !groupContact
            ? "lgpd"
            : whatsapp.groupAsTicket === "enabled" || !groupContact
            ? "open"
            : "group"),
          (ticketData.userId = wallets[0].id);
      }
    }

    try {
      ticket = await Ticket.create(ticketData);
    } catch (e: any) {
      if (e?.name === "SequelizeUniqueConstraintError") {
        const existing = await Ticket.findOne({
          where: {
            contactId: groupContact ? groupContact.id : contact.id,
            companyId,
            whatsappId: whatsapp.id,
            status: ["open", "pending", "group", "nps", "lgpd"]
          },
          order: [["updatedAt", "DESC"]]
        });
        if (existing) {
          ticket = existing;
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }
  }

  if (!isNil(queueId) && queueId != 0) {
    await ticket.update({ queueId: queueId });
  }

  if (!isNil(userId) && userId != 0) {
    await ticket.update({ userId: userId });
  }

  ticket = await ShowTicketService(ticket.id, companyId);

  await CreateLogTicketService({
    ticketId: ticket.id,
    type: openAsLGPD ? "lgpd" : "create"
  });

  return ticket;
};

export default FindOrCreateTicketService;
