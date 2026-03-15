import { Op } from "sequelize";
import Ticket from "../../models/Ticket";
import User from "../../models/User";
import Queue from "../../models/Queue";
import Whatsapp from "../../models/Whatsapp";
import logger from "../../utils/logger";

interface Request {
  companyId: number | string;
  userId: number;
  queueIds: number[];
  showAll: boolean;
}

interface CountResponse {
  open: number;
  pending: number;
  group: number;
  closed: number;
}

interface WhereCondition {
  companyId: number | string;
  queueId?: any;
  userId?: number;
  status?: string;
  [key: string]: any;
}

const CountTicketsByStatusService = async ({
  companyId,
  userId,
  queueIds,
  showAll,
}: Request): Promise<CountResponse> => {
  try {
    const user = await User.findByPk(userId, {
      include: [
        { model: Queue, as: 'queues' },
        { model: Whatsapp, as: 'whatsapps', attributes: ['id'] }
      ]
    });

    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    const userQueueIds = user.queues.map(queue => queue.id);
    const isAdmin = user.profile === 'admin';
    const canSeeAllTicketsGeneral = user.allTicket === 'enabled';
    const canAccessGroups = user.allowGroup === true;
    const canSeeAllHistory = user.allHistoric === 'enabled';
    const canSeeAllUserChats = user.allUserChat === 'enabled';

    const shouldIgnoreGeneralQueueFilter = (isAdmin || ((canSeeAllHistory || canSeeAllUserChats) && showAll));

    const baseWhereCondition: WhereCondition = { companyId };
    let openWhereCondition: WhereCondition = { ...baseWhereCondition, status: "open" };
    let pendingWhereCondition: WhereCondition = { ...baseWhereCondition, status: "pending" };
    let closedWhereCondition: WhereCondition = { ...baseWhereCondition, status: "closed" };
    let groupWhereCondition: WhereCondition | null = { ...baseWhereCondition, status: "group" };

    if (!((isAdmin || canSeeAllTicketsGeneral || canSeeAllUserChats || canSeeAllHistory) && showAll)) {
      openWhereCondition.userId = userId;
      closedWhereCondition.userId = userId;
    }

    if (!isAdmin && (canSeeAllUserChats && showAll)) {
      const queueFilterConditions = [];
      if (userQueueIds.length > 0) {
        queueFilterConditions.push({ [Op.in]: userQueueIds });
      }
      if (canSeeAllTicketsGeneral) {
        queueFilterConditions.push({ [Op.is]: null });
      }

      if (queueFilterConditions.length > 0) {
        const queueFilter = queueFilterConditions.length === 1
          ? queueFilterConditions[0]
          : { [Op.or]: queueFilterConditions };
        openWhereCondition.queueId = queueFilter;
        pendingWhereCondition.queueId = queueFilter;
        closedWhereCondition.queueId = queueFilter;
      } else {
        openWhereCondition.queueId = { [Op.in]: [-1] };
        pendingWhereCondition.queueId = { [Op.in]: [-1] };
        closedWhereCondition.queueId = { [Op.in]: [-1] };
      }
    } else if (!shouldIgnoreGeneralQueueFilter) {
      let effectiveQueueIds = isAdmin
        ? (Array.isArray(queueIds) && queueIds.length > 0 ? queueIds : [])
        : (Array.isArray(queueIds) && queueIds.length > 0
          ? queueIds.filter(id => userQueueIds.includes(id))
          : userQueueIds);

      if (effectiveQueueIds.length > 0 || !canSeeAllTicketsGeneral) {
        const queueFilter = canSeeAllTicketsGeneral
          ? { [Op.or]: [{ [Op.in]: effectiveQueueIds }, { [Op.is]: null }] }
          : { [Op.in]: effectiveQueueIds };
        openWhereCondition.queueId = queueFilter;
        pendingWhereCondition.queueId = queueFilter;
        closedWhereCondition.queueId = queueFilter;
      } else if (canSeeAllTicketsGeneral) {
        const queueFilter = { [Op.is]: null };
        openWhereCondition.queueId = queueFilter;
        pendingWhereCondition.queueId = queueFilter;
        closedWhereCondition.queueId = queueFilter;
      } else {
        openWhereCondition.queueId = { [Op.in]: [-1] };
        pendingWhereCondition.queueId = { [Op.in]: [-1] };
        closedWhereCondition.queueId = { [Op.in]: [-1] };
      }
    }

    if (!isAdmin && canSeeAllHistory && showAll && !canSeeAllTicketsGeneral) {
      if (openWhereCondition.queueId === undefined) {
        openWhereCondition.queueId = { [Op.ne]: null };
      }
      if (pendingWhereCondition.queueId === undefined) {
        pendingWhereCondition.queueId = { [Op.ne]: null };
      }
      if (closedWhereCondition.queueId === undefined) {
        closedWhereCondition.queueId = { [Op.ne]: null };
      }
    }

    if (!canAccessGroups) {
      groupWhereCondition = null;
    } else {
      const userShouldSeeAllQueuesForGroups = isAdmin || ((canSeeAllHistory || canSeeAllUserChats) && showAll);

      if (userShouldSeeAllQueuesForGroups) {
        if (Array.isArray(queueIds) && queueIds.length > 0) {
          groupWhereCondition.queueId = { [Op.or]: [{ [Op.in]: queueIds }, { [Op.is]: null }] };
        }
      } else {
        const queuesForFilterForGroups = (Array.isArray(queueIds) && queueIds.length > 0)
          ? queueIds.filter(id => userQueueIds.includes(id))
          : userQueueIds;

        if (queuesForFilterForGroups.length > 0) {
          groupWhereCondition.queueId = { [Op.or]: [{ [Op.in]: queuesForFilterForGroups }, { [Op.is]: null }] };
        } else {
          groupWhereCondition.queueId = { [Op.is]: null };
        }
      }
    }

    // Filter by user's assigned whatsapps (connection filter)
    const userWhatsappIds = user.whatsapps?.map(w => w.id) || [];
    if (userWhatsappIds.length > 0 && !isAdmin) {
      const whatsappFilter = { [Op.in]: userWhatsappIds };
      openWhereCondition.whatsappId = whatsappFilter;
      pendingWhereCondition.whatsappId = whatsappFilter;
      closedWhereCondition.whatsappId = whatsappFilter;
      if (groupWhereCondition) {
        groupWhereCondition.whatsappId = whatsappFilter;
      }
    }

    const openCount = await Ticket.count({ where: openWhereCondition });
    const pendingCount = await Ticket.count({ where: pendingWhereCondition });
    const closedCount = await Ticket.count({ where: closedWhereCondition });
    const groupCount = groupWhereCondition ? await Ticket.count({ where: groupWhereCondition }) : 0;

    return {
      open: openCount,
      pending: pendingCount,
      group: groupCount,
      closed: closedCount
    };
  } catch (error) {
    logger.error("Erro ao contar tickets por status:", error);
    return { open: 0, pending: 0, group: 0, closed: 0 };
  }
};

export default CountTicketsByStatusService; 