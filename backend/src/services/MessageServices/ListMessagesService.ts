import AppError from "../../errors/AppError";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { Op } from "sequelize";
import { intersection } from "lodash";
import User from "../../models/User";
import Contact from "../../models/Contact";
import Queue from "../../models/Queue";
import {
  applyGroupParticipantFallbackToMessage,
  extractGroupParticipantFallbackFromDataJson
} from "../../helpers/groupParticipantFallback";

interface Request {
  ticketId: string;
  companyId: number;
  pageNumber?: string;
  queues?: number[];
  user?: User;
  includePrivate?: boolean;
  strictTicketOnly?: boolean;
  order?: "ASC" | "DESC";
  limit?: number;
  allTickets?: boolean;
  aroundMessageId?: number; // ID da mensagem para carregar ao redor
}

interface Response {
  messages: Message[];
  ticket: Ticket;
  count: number;
  hasMore: boolean;
  hasMoreBefore?: boolean; // Se há mais mensagens antes (para navegação)
  hasMoreAfter?: boolean; // Se há mais mensagens depois (para navegação)
}

const ListMessagesService = async ({
  pageNumber = "1",
  ticketId,
  companyId,
  queues = [],
  user,
  includePrivate = false,
  strictTicketOnly = false,
  order = "DESC",
  limit: externalLimit,
  allTickets = false,
  aroundMessageId
}: Request): Promise<Response> => {
  if (!isNaN(Number(ticketId))) {
    const uuid = await Ticket.findOne({
      where: {
        id: ticketId,
        companyId
      },
      attributes: ["uuid"]
    });
    ticketId = uuid.uuid;
  }
  const ticket = await Ticket.findOne({
    where: {
      uuid: ticketId,
      companyId
    },
    include: [{ model: Queue, as: "queue" }]
  });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  const effectivelyViewAsAdminOrOwnerOrAllHistoric =
    user.profile === "admin" ||
    (ticket.userId && ticket.userId === user.id) ||
    user.allHistoric === "enabled";

  let canProceedWithLessQueueFiltering =
    effectivelyViewAsAdminOrOwnerOrAllHistoric;

  if (!canProceedWithLessQueueFiltering && user.allUserChat === "enabled") {
    const ticketIsInUserQueues =
      ticket.queueId && queues.includes(ticket.queueId);
    const ticketIsNoQueueAndUserCanSeeNoQueue =
      !ticket.queueId && user.allTicket === "enabled";

    if (ticketIsInUserQueues || ticketIsNoQueueAndUserCanSeeNoQueue) {
      canProceedWithLessQueueFiltering = true;
    }
  }

  const ticketsFilter: any[] | null = [];
  const showTicketWithoutQueue = user.allTicket === "enabled";

  let ticketIdsResult = [] as any[];
  if (strictTicketOnly) {
    ticketIdsResult = [{ id: ticket.id }];
  } else if (!canProceedWithLessQueueFiltering) {
    const queueFilter = showTicketWithoutQueue
      ? { [Op.or]: [{ [Op.in]: queues }, null] }
      : { [Op.in]: queues };

    ticketIdsResult = await Ticket.findAll({
      where: {
        ...(allTickets ? {} : { id: { [Op.lte]: ticket.id } }),
        companyId: ticket.companyId,
        contactId: ticket.contactId,
        whatsappId: ticket.whatsappId,
        isGroup: ticket.isGroup,
        queueId:
          user.profile === "admin" ||
          user.allTicket === "enabled" ||
          (ticket.isGroup && user.allowGroup)
            ? queueFilter
            : { [Op.in]: queues }
      },
      attributes: ["id"]
    });
  } else {
    let whereConditions = {
      companyId: ticket.companyId,
      contactId: ticket.contactId,
      whatsappId: ticket.whatsappId,
      isGroup: ticket.isGroup
    };

    if (
      !user.profile.includes("admin") &&
      user.allHistoric !== "enabled" &&
      user.allUserChat === "enabled"
    ) {
      const queueFilter = showTicketWithoutQueue
        ? { [Op.or]: [{ [Op.in]: queues }, null] }
        : { [Op.in]: queues };

      whereConditions["queueId"] = queueFilter;
    }

    ticketIdsResult = await Ticket.findAll({
      where: whereConditions,
      attributes: ["id"],
      order: [["createdAt", "ASC"]]
    });
  }

  if (ticketIdsResult.length > 0) {
    ticketsFilter.push(ticketIdsResult.map(t => t.id));
  } else {
    if (
      canProceedWithLessQueueFiltering ||
      (!canProceedWithLessQueueFiltering &&
        ((ticket.queueId && queues.includes(ticket.queueId)) ||
          (!ticket.queueId && showTicketWithoutQueue)))
    ) {
      ticketsFilter.push([ticket.id]);
    }
  }

  const tickets: number[] = intersection(...ticketsFilter);

  if (!tickets || tickets.length === 0) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  const limit = externalLimit && externalLimit > 0 ? externalLimit : 20;
  
  const baseWhere = {
    ticketId: tickets,
    companyId,
    ...(includePrivate
      ? {}
      : { [Op.or]: [{ isPrivate: false }, { mediaUrl: null }] })
  };

  const messageAttributes = [
    "id",
    "fromMe",
    "mediaUrl",
    "body",
    "mediaType",
    "ack",
    "createdAt",
    "ticketId",
    "isDeleted",
    "queueId",
    "isForwarded",
    "isEdited",
    "isPrivate",
    "companyId",
    "reaction",
    "deletedForMe",
    "dataJson"
  ];

  const includeConfig = [
    {
      model: Contact,
      as: "contact",
      attributes: ["id", "name"]
    },
    {
      model: Message,
      attributes: [
        "id",
        "fromMe",
        "mediaUrl",
        "body",
        "mediaType",
        "companyId",
        "reaction",
        "remoteJid", // Adicionado para identificar status (status@broadcast)
        "wid", // Adicionado para referência completa
        "dataJson" // Adicionado para thumbnail de status
      ],
      as: "quotedMsg",
      include: [
        {
          model: Contact,
          as: "contact",
          attributes: ["id", "name"]
        }
      ],
      required: false
    },
    {
      model: Ticket,
      required: true,
      attributes: ["id", "whatsappId", "queueId"],
      include: [
        {
          model: Queue,
          as: "queue",
          attributes: ["id", "name", "color"]
        }
      ]
    }
  ];

  let messages: Message[] = [];
  let count = 0;
  let hasMore = false;
  let hasMoreBefore = false;
  let hasMoreAfter = false;

  // Se aroundMessageId for fornecido, carregar mensagens ao redor dessa mensagem
  if (aroundMessageId) {
    // Primeiro, buscar a mensagem de referência
    const targetMessage = await Message.findOne({
      where: { id: aroundMessageId, companyId }
    });

    if (targetMessage) {
      const halfLimit = Math.floor(limit / 2);
      
      // Buscar mensagens ANTES (mais antigas que a target)
      const messagesBefore = await Message.findAll({
        where: {
          ...baseWhere,
          id: { [Op.lt]: aroundMessageId }
        },
        attributes: messageAttributes,
        include: includeConfig,
        limit: halfLimit,
        order: [["id", "DESC"]], // Pegar as mais recentes antes da target
        subQuery: false
      });

      // Buscar a mensagem target + mensagens DEPOIS (mais recentes que a target)
      const messagesAfterIncludingTarget = await Message.findAll({
        where: {
          ...baseWhere,
          id: { [Op.gte]: aroundMessageId }
        },
        attributes: messageAttributes,
        include: includeConfig,
        limit: halfLimit + 1, // +1 para incluir a target
        order: [["id", "ASC"]], // Pegar as mais antigas depois da target
        subQuery: false
      });

      // Combinar mensagens em ordem cronológica
      messages = [
        ...messagesBefore.reverse(), // Reverter para ordem cronológica
        ...messagesAfterIncludingTarget
      ];

      // Verificar se há mais mensagens antes e depois
      const countBefore = await Message.count({
        where: {
          ...baseWhere,
          id: { [Op.lt]: aroundMessageId }
        }
      });
      hasMoreBefore = countBefore > halfLimit;

      const countAfter = await Message.count({
        where: {
          ...baseWhere,
          id: { [Op.gt]: aroundMessageId }
        }
      });
      hasMoreAfter = countAfter > halfLimit;

      count = await Message.count({ where: baseWhere });
      hasMore = hasMoreBefore || hasMoreAfter;
    }
  } else {
    // Comportamento original - paginação normal
    const offset = limit * (+pageNumber - 1);

    const result = await Message.findAndCountAll({
      where: baseWhere,
      attributes: messageAttributes,
      limit,
      include: includeConfig,
      distinct: true,
      offset,
      subQuery: false,
      order: [["createdAt", order]]
    });

    messages = result.rows;
    count = result.count;
    hasMore = count > offset + messages.length;
  }

  messages.forEach(message => {
    const fallback = extractGroupParticipantFallbackFromDataJson(
      (message as any).dataJson
    );
    applyGroupParticipantFallbackToMessage(message, fallback);
  });

  try {
    messages.forEach((m: any) => {
      if (m?.mediaType === "mediaGroup" && m?.dataJson) {
        try {
          const parsed = JSON.parse(m.dataJson);
          if (parsed && Array.isArray(parsed.albumItems)) {
            m.setDataValue && m.setDataValue("albumItems", parsed.albumItems);
            if (!m.albumItems) m.albumItems = parsed.albumItems;
          }
        } catch {}
      }
    });
  } catch {}

  // Se não usou aroundMessageId, aplicar a inversão do order DESC
  const finalMessages = aroundMessageId 
    ? messages 
    : (order === "DESC" ? messages.reverse() : messages);

  return {
    messages: finalMessages,
    ticket,
    count,
    hasMore,
    hasMoreBefore,
    hasMoreAfter
  };
};

export default ListMessagesService;
