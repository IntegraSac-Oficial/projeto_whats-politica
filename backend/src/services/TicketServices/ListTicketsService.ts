import { Op, fn, where, col, Filterable, Includeable, literal } from "sequelize";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import Queue from "../../models/Queue";
import User from "../../models/User";
import ShowUserService from "../UserServices/ShowUserService";
import Tag from "../../models/Tag";
import Whatsapp from "../../models/Whatsapp";
import ContactTag from "../../models/ContactTag";
import removeAccents from "remove-accents";
import FindCompanySettingOneService from "../CompaniesSettings/FindCompanySettingOneService";

interface Request {
  searchParam?: string;
  pageNumber?: string;
  status?: string;
  date?: string;
  dateStart?: string;
  dateEnd?: string;
  updatedAt?: string;
  showAll?: string;
  userId: number;
  withUnreadMessages?: string;
  queueIds: number[];
  tags: number[];
  users: number[];
  contacts?: string[];
  updatedStart?: string;
  updatedEnd?: string;
  connections?: string[];
  whatsappIds?: number[];
  statusFilters?: string[];
  queuesFilter?: string[];
  isGroup?: string;
  companyId: number;
  allTicket?: string;
  sortTickets?: string;
  searchOnMessages?: string;
}

interface MatchingMessage {
  id: number;
  body: string;
  createdAt: Date;
}

interface Response {
  tickets: Ticket[];
  count: number;
  hasMore: boolean;
  matchingMessages?: { [ticketId: number]: MatchingMessage[] };
}

const ListTicketsService = async ({
  searchParam = "",
  pageNumber = "1",
  queueIds,
  tags,
  users,
  status,
  date,
  dateStart,
  dateEnd,
  updatedAt,
  showAll,
  userId,
  withUnreadMessages = "false",
  whatsappIds,
  statusFilters,
  companyId,
  sortTickets = "DESC",
  searchOnMessages = "false"
}: Request): Promise<Response> => {
  const user = await ShowUserService(userId, companyId);
  const userQueueIds = user.queues.map(q => q.id);
  const userWhatsappIds = user.whatsapps?.map(w => w.id) || [];

  const showTicketWithoutQueue_UserPerm = user.allTicket === "enabled";
  const showGroups_UserPerm = user.allowGroup === true;
  const showPendingNotificationSetting = await FindCompanySettingOneService({ companyId, column: "showNotificationPending" });
  const showNotificationPendingValue = showPendingNotificationSetting && showPendingNotificationSetting[0] ? showPendingNotificationSetting[0].showNotificationPending : null;

  let whereCondition: Filterable["where"] = { companyId };
  let includeCondition: Includeable[] = [
    {
      model: Contact,
      as: "contact",
      attributes: ["id", "name", "number", "email", "profilePicUrl", "acceptAudioMessage", "active", "urlPicture", "companyId"],
      include: ["extraInfo", "tags"]
    },
    {
      model: Queue,
      as: "queue",
      attributes: ["id", "name", "color"]
    },
    {
      model: User,
      as: "user",
      attributes: ["id", "name"]
    },
    {
      model: Tag,
      as: "tags",
      attributes: ["id", "name", "color", "kanban"]
    },
    {
      model: Whatsapp,
      as: "whatsapp",
      attributes: ["id", "name", "expiresTicket", "groupAsTicket", "tagColor"]
    },
  ];

  if (status === "group") {
    if (!showGroups_UserPerm) {
      return { tickets: [], count: 0, hasMore: false };
    }
    whereCondition.status = "group";
    const isAdminOrSuperUserWithShowAll = user.profile === "admin" || ((user.allHistoric === "enabled" || user.allUserChat === "enabled") && showAll === "true");

    let relevantQueueIdsForGroupFilter: number[];
    if (isAdminOrSuperUserWithShowAll) {
      relevantQueueIdsForGroupFilter = Array.isArray(queueIds) && queueIds.length > 0 ? queueIds : [];
      if (relevantQueueIdsForGroupFilter.length > 0) {
        whereCondition.queueId = { [Op.or]: [{ [Op.in]: relevantQueueIdsForGroupFilter }, { [Op.is]: null }] };
      }
    } else {
      relevantQueueIdsForGroupFilter = (Array.isArray(queueIds) && queueIds.length > 0)
        ? queueIds.filter(id => userQueueIds.includes(id))
        : userQueueIds;

      if (relevantQueueIdsForGroupFilter.length > 0) {
        whereCondition.queueId = { [Op.or]: [{ [Op.in]: relevantQueueIdsForGroupFilter }, { [Op.is]: null }] };
      } else {
        whereCondition.queueId = { [Op.is]: null };
      }
    }
  } else if (status && status !== "search" && status !== "group") {
    whereCondition.status = status;
    if (showAll === "true") {
      if (user.profile === "admin" || user.allHistoric === "enabled") {
        if (user.profile === "admin") {
          if (Array.isArray(queueIds) && queueIds.length > 0) {
            whereCondition.queueId = { [Op.or]: [{ [Op.in]: queueIds }, { [Op.is]: null }] };
          }
        } else {
          if (!showTicketWithoutQueue_UserPerm) {
            whereCondition.queueId = { [Op.ne]: null };
          }
        }
      } else if (user.allUserChat === "enabled") {
        const effectiveQIds = (Array.isArray(queueIds) && queueIds.length > 0)
          ? queueIds.filter(id => userQueueIds.includes(id))
          : userQueueIds;
        if (effectiveQIds.length > 0 || showTicketWithoutQueue_UserPerm) {
          whereCondition.queueId = showTicketWithoutQueue_UserPerm
            ? { [Op.or]: [{ [Op.in]: effectiveQIds }, { [Op.is]: null }] }
            : { [Op.in]: effectiveQIds };
        } else {
          whereCondition.queueId = { [Op.in]: [-1] };
        }
      } else {
        whereCondition.userId = userId;
        const effectiveQIds = (Array.isArray(queueIds) && queueIds.length > 0)
          ? queueIds.filter(id => userQueueIds.includes(id))
          : userQueueIds;
        if (effectiveQIds.length > 0 || showTicketWithoutQueue_UserPerm) {
          whereCondition.queueId = showTicketWithoutQueue_UserPerm
            ? { [Op.or]: [{ [Op.in]: effectiveQIds }, { [Op.is]: null }] }
            : { [Op.in]: effectiveQIds };
        } else {
          whereCondition.queueId = { [Op.in]: [-1] };
        }
      }
    } else {
      whereCondition.userId = userId;
      const effectiveQIds = (Array.isArray(queueIds) && queueIds.length > 0)
        ? queueIds.filter(id => userQueueIds.includes(id))
        : userQueueIds;
      if (effectiveQIds.length > 0 || showTicketWithoutQueue_UserPerm) {
        whereCondition.queueId = showTicketWithoutQueue_UserPerm
          ? { [Op.or]: [{ [Op.in]: effectiveQIds }, { [Op.is]: null }] }
          : { [Op.in]: effectiveQIds };
      } else {
        whereCondition.queueId = { [Op.in]: [-1] };
      }
    }
    if (status === "pending") {
      delete whereCondition.userId;
    }
  } else if (status === "search" || !status) {
    if (showAll === "true") {
      if (!(user.profile === "admin" || user.allHistoric === "enabled" || user.allUserChat === "enabled")) {
        whereCondition.userId = userId;
      }
      if (user.profile === "admin" || user.allHistoric === "enabled") {
        if (user.profile === "admin") {
          if (Array.isArray(queueIds) && queueIds.length > 0) {
            whereCondition.queueId = { [Op.or]: [{ [Op.in]: queueIds }, { [Op.is]: null }] };
          }
        } else {
          if (!showTicketWithoutQueue_UserPerm) {
            whereCondition.queueId = { [Op.ne]: null };
          }
        }
      } else if (user.allUserChat === "enabled") {
        const relevantQueueIdsForUserChatFilter = (Array.isArray(queueIds) && queueIds.length > 0)
          ? queueIds.filter(id => userQueueIds.includes(id))
          : userQueueIds;

        const condicoesFila = [];
        if (relevantQueueIdsForUserChatFilter.length > 0) {
          condicoesFila.push({ [Op.in]: relevantQueueIdsForUserChatFilter });
        }
        if (showTicketWithoutQueue_UserPerm) {
          condicoesFila.push({ [Op.is]: null });
        }

        if (condicoesFila.length > 0) {
          whereCondition.queueId = condicoesFila.length === 1 ? condicoesFila[0] : { [Op.or]: condicoesFila };
        } else {
          whereCondition.queueId = { [Op.in]: [-1] };
        }
      } else {
        whereCondition.userId = userId;
        const effectiveQIds = (Array.isArray(queueIds) && queueIds.length > 0) ? queueIds.filter(id => userQueueIds.includes(id)) : userQueueIds;
        if (effectiveQIds.length > 0 || showTicketWithoutQueue_UserPerm) {
          whereCondition.queueId = showTicketWithoutQueue_UserPerm ? { [Op.or]: [{ [Op.in]: effectiveQIds }, { [Op.is]: null }] } : { [Op.in]: effectiveQIds };
        } else {
          whereCondition.queueId = { [Op.in]: [-1] };
        }
      }
    } else {
      whereCondition.userId = userId;
      const effectiveQIds = (Array.isArray(queueIds) && queueIds.length > 0)
        ? queueIds.filter(id => userQueueIds.includes(id))
        : userQueueIds;
      if (effectiveQIds.length > 0 || showTicketWithoutQueue_UserPerm) {
        whereCondition.queueId = showTicketWithoutQueue_UserPerm
          ? { [Op.or]: [{ [Op.in]: effectiveQIds }, { [Op.is]: null }] }
          : { [Op.in]: effectiveQIds };
      } else {
        whereCondition.queueId = { [Op.in]: [-1] };
      }
    }
  }

  if (status === "closed") {
    let closedTicketsBaseWhere: Filterable["where"] = { ...whereCondition, status: "closed" };
    const latestTickets = await Ticket.findAll({
      attributes: ['companyId', 'contactId', 'whatsappId', [literal('MAX("id")'), 'id']],
      where: closedTicketsBaseWhere,
      group: ['companyId', 'contactId', 'whatsappId'],
    });
    const ticketIds = latestTickets.map((t) => t.id);
    whereCondition = { id: { [Op.in]: ticketIds }, companyId };
  }
  else if (status === "search") {
    let searchBaseTicketsWhere: Filterable["where"] = { ...whereCondition };
    delete searchBaseTicketsWhere.status;

    const latestTickets = await Ticket.findAll({
      attributes: ['companyId', 'contactId', 'whatsappId', [literal('MAX("id")'), 'id']],
      where: searchBaseTicketsWhere,
      group: ['companyId', 'contactId', 'whatsappId'],
    });
    const ticketIds = latestTickets.map((t) => t.id);
    whereCondition = {
      ...whereCondition,
      id: { [Op.in]: ticketIds },
      status: undefined
    };
    if (statusFilters && statusFilters.length > 0) {
      whereCondition.status = { [Op.in]: statusFilters };
    } else {
      delete whereCondition.status;
    }

    if (searchParam) {
      const sanitizedSearchParam = removeAccents(searchParam.toLocaleLowerCase().trim());
      const contactSearchCondition = {
        [Op.or]: [
          { "$contact.name$": where(fn("LOWER", fn("unaccent", col("contact.name"))), "LIKE", `%${sanitizedSearchParam}%`) },
          { "$contact.number$": { [Op.like]: `%${sanitizedSearchParam}%` } },
        ]
      };
      if (searchOnMessages === "true") {
        // Buscar tickets que tenham mensagens correspondentes
        const ticketsWithMessages = await Message.findAll({
          where: {
            body: where(fn("LOWER", fn('unaccent', col("body"))), "LIKE", `%${sanitizedSearchParam}%`),
            companyId
          },
          attributes: ["ticketId"],
          group: ["ticketId"]
        });
        const ticketIdsWithMessages = ticketsWithMessages.map(m => m.ticketId);
        
        // Combinar: tickets com mensagens correspondentes OU contato correspondente
        (whereCondition as any)[Op.or] = [
          ...(((whereCondition as any)[Op.or] as any[]) || []),
          contactSearchCondition,
          // Adiciona condição para tickets com mensagens correspondentes
          ...(ticketIdsWithMessages.length > 0 ? [{ id: { [Op.in]: ticketIdsWithMessages } }] : [])
        ];
      } else {
        (whereCondition as any)[Op.or] = [
          ...(((whereCondition as any)[Op.or] as any[]) || []),
          contactSearchCondition
        ];
      }
    }
    if (Array.isArray(tags) && tags.length > 0) {
      const contactTags = await ContactTag.findAll({ where: { tagId: tags }, attributes: ['contactId'] });
      const contactIdsWithTags = contactTags.map(ct => ct.contactId);
      if (contactIdsWithTags.length > 0) {
        (whereCondition as any).contactId = (whereCondition as any).contactId
          ? { [Op.and]: [(whereCondition as any).contactId, { [Op.in]: contactIdsWithTags }] }
          : { [Op.in]: contactIdsWithTags };
      } else {
        whereCondition.id = { [Op.in]: [-1] };
      }
    }
    if (Array.isArray(users) && users.length > 0) {
      (whereCondition as any).userId = (whereCondition as any).userId
        ? { [Op.and]: [(whereCondition as any).userId, { [Op.in]: users }] }
        : { [Op.in]: users };
    }
    if (Array.isArray(whatsappIds) && whatsappIds.length > 0) {
      whereCondition.whatsappId = { [Op.in]: whatsappIds };
    }
  }

  // Filter by user's assigned whatsapps (connection filter)
  // If user has whatsapps assigned, only show tickets from those connections
  // Admin users are not filtered unless they also have whatsapps assigned
  if (userWhatsappIds.length > 0 && user.profile !== "admin") {
    if (whereCondition.whatsappId) {
      // Already has a whatsappId filter (from search filters) — intersect
      const existing = (whereCondition.whatsappId as any)[Op.in] || [];
      const intersection = existing.filter((id: number) => userWhatsappIds.includes(id));
      whereCondition.whatsappId = { [Op.in]: intersection.length > 0 ? intersection : [-1] };
    } else {
      whereCondition.whatsappId = { [Op.in]: userWhatsappIds };
    }
  }

  if (withUnreadMessages === "true" && status !== "group") {
    let unreadWhereCondition: Filterable["where"] = {
      companyId,
      unreadMessages: { [Op.gt]: 0 },
    };
    if (whereCondition.queueId) {
      unreadWhereCondition.queueId = whereCondition.queueId;
    }
    if (whereCondition.userId) {
      unreadWhereCondition.userId = whereCondition.userId;
    }

    const statusForUnread = showNotificationPendingValue === "enabled"
      ? { [Op.notIn]: ["closed", "lgpd", "nps"] }
      : { [Op.notIn]: ["pending", "closed", "lgpd", "nps", "group"] };

    if (showNotificationPendingValue === "enabled" && status === "pending") {
      delete unreadWhereCondition.userId;
    }

    unreadWhereCondition.status = whereCondition.status && whereCondition.status !== "search" ? whereCondition.status : statusForUnread;

    whereCondition = unreadWhereCondition;
  }

  const limit = 40;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: tickets } = await Ticket.findAndCountAll({
    where: whereCondition,
    include: includeCondition,
    attributes: ["id", "uuid", "userId", "queueId", "isGroup", "channel", "status", "contactId", "useIntegration", "lastMessage", "updatedAt", "unreadMessages"],
    distinct: true,
    limit,
    offset,
    order: [["updatedAt", sortTickets]],
    subQuery: false
  });

  const hasMore = count > offset + tickets.length;

  // Se buscando em mensagens, buscar os IDs das mensagens que correspondem
  let matchingMessages: { [ticketId: number]: MatchingMessage[] } | undefined;
  
  if (searchOnMessages === "true" && searchParam && tickets.length > 0) {
    const sanitizedSearchParam = removeAccents(searchParam.toLocaleLowerCase().trim());
    const ticketIds = tickets.map(t => t.id);
    
    // Buscar mensagens que correspondem ao termo de busca
    const messages = await Message.findAll({
      where: {
        ticketId: { [Op.in]: ticketIds },
        body: where(fn("LOWER", fn('unaccent', col("body"))), "LIKE", `%${sanitizedSearchParam}%`)
      },
      attributes: ["id", "ticketId", "body", "createdAt"],
      order: [["createdAt", "DESC"]] // Mais recentes primeiro
    });
    
    // Agrupar mensagens por ticketId
    matchingMessages = {};
    for (const msg of messages) {
      const ticketId = msg.ticketId;
      if (!matchingMessages[ticketId]) {
        matchingMessages[ticketId] = [];
      }
      matchingMessages[ticketId].push({
        id: msg.id,
        body: msg.body.length > 100 ? msg.body.substring(0, 100) + "..." : msg.body,
        createdAt: msg.createdAt
      });
    }
  }

  return {
    tickets,
    count,
    hasMore,
    matchingMessages
  };
};

export default ListTicketsService;
