import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import Ticket from "../models/Ticket";
import { Op } from "sequelize";
import CreateTicketService from "../services/TicketServices/CreateTicketService";
import DeleteTicketService from "../services/TicketServices/DeleteTicketService";
import ListTicketsService from "../services/TicketServices/ListTicketsService";
import ShowTicketUUIDService from "../services/TicketServices/ShowTicketFromUUIDService";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import UpdateTicketService from "../services/TicketServices/UpdateTicketService";
import ListTicketsServiceKanban from "../services/TicketServices/ListTicketsServiceKanban";
import CreateLogTicketService from "../services/TicketServices/CreateLogTicketService";
import ShowLogTicketService from "../services/TicketServices/ShowLogTicketService";
import ListTicketsServiceReport from "../services/TicketServices/ListTicketsServiceReport";
import CountTicketsByStatusService from "../services/TicketServices/CountTicketsByStatusService";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import { Mutex } from "async-mutex";
import Contact from "../models/Contact";
import User from "../models/User";
import Queue from "../models/Queue";
import { clearDashboardCache } from "../services/ReportService/DashbardDataService";
import { clearExtendedMetricsCache } from "../services/Statistics/ExtendedDashboardMetrics";
import logger from "../utils/logger";
import PinnedTicket from "../models/PinnedTicket";
import Whatsapp from "../models/Whatsapp";
import Tag from "../models/Tag";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  status: string;
  date?: string;
  dateStart?: string;
  dateEnd?: string;
  updatedAt?: string;
  showAll: string;
  withUnreadMessages?: string;
  queueIds?: string;
  tags?: string;
  users?: string;
  whatsapps: string;
  statusFilter: string;
  isGroup?: string;
  sortTickets?: string;
  searchOnMessages?: string;
};

type IndexQueryReport = {
  searchParam: string;
  contactId: string;
  whatsappId: string;
  dateFrom: string;
  dateTo: string;
  status: string;
  queueIds: string;
  tags: string;
  users: string;
  page: string;
  pageSize: string;
  onlyRated: string;
};

interface TicketData {
  contactId: number;
  status: string;
  queueId: number;
  userId: number;
  sendFarewellMessage?: boolean;
  whatsappId?: string;
}

export const index = async (req: Request, res: Response): Promise<Response> => {
  const {
    pageNumber,
    status,
    date,
    dateStart,
    dateEnd,
    updatedAt,
    searchParam,
    showAll,
    queueIds: queueIdsStringified,
    tags: tagIdsStringified,
    users: userIdsStringified,
    withUnreadMessages,
    whatsapps: whatsappIdsStringified,
    statusFilter: statusStringfied,
    sortTickets,
    searchOnMessages
  } = req.query as IndexQuery;

  const userId = Number(req.user.id);
  const { companyId } = req.user;

  let queueIds: number[] = [];
  let tagsIds: number[] = [];
  let usersIds: number[] = [];
  let whatsappIds: number[] = [];
  let statusFilters: string[] = [];

  if (queueIdsStringified) {
    queueIds = JSON.parse(queueIdsStringified);
  }

  if (tagIdsStringified) {
    tagsIds = JSON.parse(tagIdsStringified);
  }

  if (userIdsStringified) {
    usersIds = JSON.parse(userIdsStringified);
  }

  if (whatsappIdsStringified) {
    whatsappIds = JSON.parse(whatsappIdsStringified);
  }

  if (statusStringfied) {
    statusFilters = JSON.parse(statusStringfied);
  }

  const { tickets, count, hasMore, matchingMessages } = await ListTicketsService({
    searchParam,
    tags: tagsIds,
    users: usersIds,
    pageNumber,
    status,
    date,
    dateStart,
    dateEnd,
    updatedAt,
    showAll,
    userId,
    queueIds,
    withUnreadMessages,
    whatsappIds,
    statusFilters,
    companyId,
    sortTickets,
    searchOnMessages
  });

  return res.status(200).json({ tickets, count, hasMore, matchingMessages });
};

export const report = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const {
    searchParam,
    contactId,
    whatsappId: whatsappIdsStringified,
    dateFrom,
    dateTo,
    status: statusStringified,
    queueIds: queueIdsStringified,
    tags: tagIdsStringified,
    users: userIdsStringified,
    page: pageNumber,
    pageSize,
    onlyRated
  } = req.query as IndexQueryReport;

  const userId = req.user.id;
  const { companyId } = req.user;

  let queueIds: number[] = [];
  let whatsappIds: string[] = [];
  let tagsIds: number[] = [];
  let usersIds: number[] = [];
  let statusIds: string[] = [];

  if (statusStringified) {
    statusIds = JSON.parse(statusStringified);
  }

  if (whatsappIdsStringified) {
    whatsappIds = JSON.parse(whatsappIdsStringified);
  }

  if (queueIdsStringified) {
    queueIds = JSON.parse(queueIdsStringified);
  }

  if (tagIdsStringified) {
    tagsIds = JSON.parse(tagIdsStringified);
  }

  if (userIdsStringified) {
    usersIds = JSON.parse(userIdsStringified);
  }

  const { tickets, totalTickets } = await ListTicketsServiceReport(
    companyId,
    {
      searchParam,
      queueIds,
      tags: tagsIds,
      users: usersIds,
      status: statusIds,
      dateFrom,
      dateTo,
      userId,
      contactId,
      whatsappId: whatsappIds,
      onlyRated: onlyRated
    },
    +pageNumber,

    +pageSize
  );

  return res.status(200).json({ tickets, totalTickets });
};

export const kanban = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const {
    pageNumber,
    status,
    date,
    dateStart,
    dateEnd,
    updatedAt,
    searchParam,
    showAll,
    queueIds: queueIdsStringified,
    tags: tagIdsStringified,
    users: userIdsStringified,
    withUnreadMessages
  } = req.query as IndexQuery;

  const userId = req.user.id;
  const { companyId } = req.user;

  let queueIds: number[] = [];
  let tagsIds: number[] = [];
  let usersIds: number[] = [];

  if (queueIdsStringified) {
    queueIds = JSON.parse(queueIdsStringified);
  }

  if (tagIdsStringified) {
    tagsIds = JSON.parse(tagIdsStringified);
  }

  if (userIdsStringified) {
    usersIds = JSON.parse(userIdsStringified);
  }

  const { tickets, count, hasMore } = await ListTicketsServiceKanban({
    searchParam,
    tags: tagsIds,
    users: usersIds,
    pageNumber,
    status,
    date,
    dateStart,
    dateEnd,
    updatedAt,
    showAll,
    userId,
    queueIds,
    withUnreadMessages,
    companyId
  });

  return res.status(200).json({ tickets, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { contactId, status, userId, queueId, whatsappId }: TicketData =
    req.body;
  const { companyId } = req.user;

  const ticket = await CreateTicketService({
    contactId,
    status,
    userId,
    companyId,
    queueId,
    whatsappId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "update",
    ticket
  });

  await clearDashboardCaches(companyId);

  return res.status(200).json(ticket);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { ticketId } = req.params;
  const { id: userId, companyId } = req.user;

  const contact = await ShowTicketService(ticketId, companyId);

  await CreateLogTicketService({
    userId,
    ticketId,
    type: "access"
  });

  return res.status(200).json(contact);
};

export const showLog = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const { id: userId, companyId } = req.user;

  const log = await ShowLogTicketService({ ticketId, companyId });

  return res.status(200).json(log);
};

export const showFromUUID = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { uuid } = req.params;
  const { id: userId, companyId } = req.user;

  const ticket: Ticket = await ShowTicketUUIDService(uuid, companyId);

  // Marcar mensagens como lidas para todos os canais (WhatsApp, webchat, etc)
  if (ticket.unreadMessages > 0) {
    SetTicketMessagesAsRead(ticket);
  }

  await CreateLogTicketService({
    userId,
    ticketId: ticket.id,
    type: "access"
  });

  return res.status(200).json(ticket);
};

const clearDashboardCaches = async (
  companyId: string | number
): Promise<void> => {
  try {
    await Promise.all([
      clearDashboardCache(companyId),
      clearExtendedMetricsCache(companyId)
    ]);
  } catch (error) {
    logger.error("Erro ao limpar cache após alteração em ticket:", error);
  }
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const ticketData: TicketData = req.body;
  const { companyId } = req.user;

  const mutex = new Mutex();
  const { ticket } = await mutex.runExclusive(async () => {
    const result = await UpdateTicketService({
      ticketData,
      ticketId,
      companyId
    });
    return result;
  });

  await clearDashboardCaches(companyId);

  return res.status(200).json(ticket);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const { id: userId, companyId } = req.user;

  const ticket = await DeleteTicketService(ticketId, userId, companyId);

  const io = getIO();

  io.of(String(companyId)).emit(`company-${companyId}-ticket`, {
    action: "delete",
    ticketId: +ticketId
  });

  await clearDashboardCaches(companyId);

  return res.status(200).json({ message: "ticket deleted" });
};

export const closeAll = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { status }: TicketData = req.body;
  const { selectedQueueIds } = req.body as { selectedQueueIds?: number[] };
  getIO();

  const where: any = { companyId, status };
  if (Array.isArray(selectedQueueIds) && selectedQueueIds.length > 0) {
    if (status === "group") {
      where.queueId = {
        [Op.or]: [{ [Op.in]: selectedQueueIds }, { [Op.is]: null }]
      };
    } else {
      where.queueId = { [Op.in]: selectedQueueIds };
    }
  }

  const { rows: tickets } = await Ticket.findAndCountAll({
    where,
    order: [["updatedAt", "DESC"]]
  });

  const BATCH_SIZE = 50;
  let closedCount = 0;
  for (let i = 0; i < tickets.length; i += BATCH_SIZE) {
    const batch = tickets.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async ticket => {
        const ticketData = {
          status: "closed",
          userId: ticket.userId || null,
          queueId: ticket.queueId || null,
          unreadMessages: 0,
          amountUsedBotQueues: 0,
          sendFarewellMessage: false
        };
        await UpdateTicketService({
          ticketData,
          ticketId: ticket.id,
          companyId
        });
      })
    );
    closedCount += results.filter(r => r.status === "fulfilled").length;
  }

  await clearDashboardCaches(companyId);

  return res.status(200).json({ total: tickets.length, closed: closedCount });
};

export const findByContactId = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;

  try {
    const tickets = await Ticket.findAll({
      where: { contactId, companyId },
      include: [
        {
          model: Contact,
          as: "contact",
          attributes: ["id", "name", "number", "profilePicUrl"]
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "name"]
        },
        {
          model: Queue,
          as: "queue",
          attributes: ["id", "name"]
        }
      ],
      order: [["updatedAt", "DESC"]]
    });

    return res.status(200).json(tickets);
  } catch (err) {
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const closeTicketsSticky = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { status }: TicketData = req.body;
  const { selectedQueueIds } = req.body as { selectedQueueIds?: number[] };
  getIO();

  const where: any = { companyId, status };
  if (Array.isArray(selectedQueueIds) && selectedQueueIds.length > 0) {
    if (status === "group") {
      where.queueId = {
        [Op.or]: [{ [Op.in]: selectedQueueIds }, { [Op.is]: null }]
      };
    } else {
      where.queueId = { [Op.in]: selectedQueueIds };
    }
  }

  const { rows: tickets } = await Ticket.findAndCountAll({
    where,
    order: [["updatedAt", "DESC"]]
  });

  const results = await Promise.allSettled(
    tickets.map(async ticket => {
      const ticketData = {
        status: "closed",
        userId: ticket.userId || null,
        queueId: ticket.queueId || null,
        unreadMessages: 0,
        amountUsedBotQueues: 0,
        sendFarewellMessage: false
      };

      await UpdateTicketService({ ticketData, ticketId: ticket.id, companyId });
    })
  );

  await clearDashboardCaches(companyId);

  return res.status(200).json({
    total: tickets.length,
    closed: results.filter(r => r.status === "fulfilled").length
  });
};

export const countByStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { queueIds: queueIdsStringified, showAll } = req.query;

    const userId = Number(req.user.id);

    let queueIds: number[] = [];

    try {
      if (queueIdsStringified) {
        if (typeof queueIdsStringified === "string") {
          queueIds = JSON.parse(queueIdsStringified);
        }
      }
    } catch (parseError) {
      console.error("Erro ao converter queueIds:", parseError);
    }

    const isShowAll = showAll === "true";

    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    const counts = await CountTicketsByStatusService({
      companyId,
      userId,
      queueIds,
      showAll: isShowAll
    });

    return res.status(200).json(counts);
  } catch (error) {
    console.error("Erro ao contar tickets:", error);
    return res.status(500).json({ error: "Erro interno ao contar tickets" });
  }
};

/**
 * Dispara um fluxo para um ticket em atendimento
 * O ticket será transferido para "aguardando" e o fluxo será executado
 */
export const dispatchFlow = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { ticketId } = req.params;
    const { flowId } = req.body;
    const { companyId, id: userId } = req.user;

    if (!flowId) {
      return res.status(400).json({ error: "flowId é obrigatório" });
    }

    const DispatchFlowToTicketService = (
      await import("../services/TicketServices/DispatchFlowToTicketService")
    ).default;

    const result = await DispatchFlowToTicketService({
      ticketId: Number(ticketId),
      flowId: Number(flowId),
      companyId,
      userId: Number(userId)
    });

    logger.info({
      ticketId,
      flowId,
      flowName: result.flowBuilder.name,
      userId,
      companyId
    }, `[TicketController.dispatchFlow] Fluxo disparado com sucesso`);

    return res.status(200).json({
      success: true,
      message: "Fluxo disparado com sucesso",
      ticket: {
        id: result.ticket.id,
        status: result.ticket.status
      },
      flow: {
        id: result.flowBuilder.id,
        name: result.flowBuilder.name
      }
    });
  } catch (error: any) {
    logger.error({
      error: error?.message || String(error),
      ticketId: req.params.ticketId,
      flowId: req.body.flowId
    }, `[TicketController.dispatchFlow] Erro ao disparar fluxo`);

    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }

    return res.status(500).json({ error: "Erro ao disparar fluxo" });
  }
};

// ==============================|| PINNED TICKETS ||============================== //

export const listPinned = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const userId = Number(req.user.id);
  const { companyId } = req.user;

  try {
    const pinned = await PinnedTicket.findAll({
      where: { userId, companyId },
      include: [
        {
          model: Ticket,
          as: "ticket",
          include: [
            {
              model: Contact,
              as: "contact",
              attributes: ["id", "name", "number", "profilePicUrl", "companyId"]
            },
            {
              model: Queue,
              as: "queue",
              attributes: ["id", "name", "color"]
            },
            {
              model: Whatsapp,
              as: "whatsapp",
              attributes: ["id", "name"]
            },
            {
              model: Tag,
              as: "tags",
              attributes: ["id", "name", "color"]
            }
          ]
        }
      ],
      order: [["createdAt", "ASC"]]
    });

    const tickets = pinned
      .filter(p => p.ticket)
      .map(p => ({ ...p.ticket.toJSON(), pinnedAt: p.createdAt }));

    return res.status(200).json(tickets);
  } catch (error) {
    logger.error(error, "[TicketController.listPinned] Erro ao listar tickets fixados");
    return res.status(500).json({ error: "Erro ao listar tickets fixados" });
  }
};

export const pinTicket = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const userId = Number(req.user.id);
  const { companyId } = req.user;
  const { ticketId } = req.params;

  try {
    const [pin, created] = await PinnedTicket.findOrCreate({
      where: { userId, ticketId: Number(ticketId), companyId },
      defaults: { userId, ticketId: Number(ticketId), companyId }
    });

    if (!created) {
      return res.status(200).json({ message: "Ticket já está fixado" });
    }

    // Return the full ticket data
    const pinned = await PinnedTicket.findByPk(pin.id, {
      include: [
        {
          model: Ticket,
          as: "ticket",
          include: [
            {
              model: Contact,
              as: "contact",
              attributes: ["id", "name", "number", "profilePicUrl", "companyId"]
            },
            {
              model: Queue,
              as: "queue",
              attributes: ["id", "name", "color"]
            },
            {
              model: Whatsapp,
              as: "whatsapp",
              attributes: ["id", "name"]
            }
          ]
        }
      ]
    });

    const ticket = pinned?.ticket
      ? { ...pinned.ticket.toJSON(), pinnedAt: pinned.createdAt }
      : null;

    // Emit socket event for real-time update
    const io = getIO();
    io.of(String(companyId))
      .emit(`company-${companyId}-pinned-ticket`, {
        action: "pin",
        ticket,
        userId
      });

    return res.status(201).json(ticket);
  } catch (error) {
    logger.error(error, "[TicketController.pinTicket] Erro ao fixar ticket");
    return res.status(500).json({ error: "Erro ao fixar ticket" });
  }
};

export const unpinTicket = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const userId = Number(req.user.id);
  const { companyId } = req.user;
  const { ticketId } = req.params;

  try {
    await PinnedTicket.destroy({
      where: { userId, ticketId: Number(ticketId), companyId }
    });

    // Emit socket event for real-time update
    const io = getIO();
    io.of(String(companyId))
      .emit(`company-${companyId}-pinned-ticket`, {
        action: "unpin",
        ticketId: Number(ticketId),
        userId
      });

    return res.status(200).json({ message: "Ticket desafixado" });
  } catch (error) {
    logger.error(error, "[TicketController.unpinTicket] Erro ao desafixar ticket");
    return res.status(500).json({ error: "Erro ao desafixar ticket" });
  }
};
