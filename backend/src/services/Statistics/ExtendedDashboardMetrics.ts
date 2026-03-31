import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
}

const CACHE_EXPIRY = 900;

interface ViewExistsResult {
  to_regclass: string | null;
}

const viewExistenceCache = new Map<string, { exists: boolean; ts: number }>();
const VIEW_EXISTS_TTL_MS = 5 * 60 * 1000; // 5 minutos

const checkViewExists = async (viewName: string): Promise<boolean> => {
  const now = Date.now();
  const cached = viewExistenceCache.get(viewName);
  if (cached && now - cached.ts < VIEW_EXISTS_TTL_MS) return cached.exists;
  try {
    const result = await sequelize.query<ViewExistsResult>(
      `SELECT to_regclass('public.${viewName}')`,
      { type: QueryTypes.SELECT }
    );
    const exists = result[0]?.to_regclass !== null;
    viewExistenceCache.set(viewName, { exists, ts: now });
    return exists;
  } catch (error) {
    logger.error(
      `Erro ao verificar existência da view materializada ${viewName}:`,
      error
    );
    return false;
  }
};

const queryTicketsByChannel = {
  view: `
    SELECT 
      channel as channel,
      SUM(count) as count,
      AVG(percentage) as percentage
    FROM tickets_by_channel_mv
    WHERE "companyId" = :companyId
      AND date BETWEEN :startDate AND :endDate
    GROUP BY channel
    ORDER BY SUM(count) DESC
  `,
  fallback: `
    SELECT 
      t.channel as channel,
      COUNT(*) as count,
      ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER(), 2) as percentage
    FROM "Tickets" t
    WHERE t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY t.channel
    ORDER BY count DESC
  `
};

const queryTicketsByQueue = {
  view: `
    SELECT 
      queue,
      SUM(count) as count,
      AVG(percentage) as percentage
    FROM tickets_by_queue_mv
    WHERE "companyId" = :companyId
      AND date BETWEEN :startDate AND :endDate
    GROUP BY queue
    ORDER BY SUM(count) DESC
  `,
  fallback: `
    SELECT 
      COALESCE(q.name, 'Sem fila') as queue,
      COUNT(*) as count,
      ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER(), 2) as percentage
    FROM "Tickets" t
    LEFT JOIN "Queues" q ON q.id = t."queueId"
    WHERE t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY q.name
    ORDER BY count DESC
  `
};

const queryTicketsByDay = {
  view: `
    SELECT 
      formatted_date as date,
      SUM(count) as count
    FROM tickets_by_day_mv
    WHERE "companyId" = :companyId
      AND date BETWEEN :startDate AND :endDate
    GROUP BY formatted_date, date
    ORDER BY date
  `,
  fallback: `
    SELECT 
      TO_CHAR(DATE_TRUNC('day', t."createdAt"), 'DD/MM/YYYY') as date,
      COUNT(*) as count
    FROM "Tickets" t
    WHERE t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY DATE_TRUNC('day', t."createdAt"), TO_CHAR(DATE_TRUNC('day', t."createdAt"), 'DD/MM/YYYY')
    ORDER BY DATE_TRUNC('day', t."createdAt")
  `
};

const queryTicketsByHour = {
  view: `
    SELECT 
      hour::integer as hour,
      SUM(count) as count
    FROM tickets_by_hour_mv
    WHERE "companyId" = :companyId
      AND date BETWEEN :startDate AND :endDate
    GROUP BY hour
    ORDER BY hour
  `,
  fallback: `
    SELECT 
      EXTRACT(HOUR FROM t."createdAt") as hour,
      COUNT(*) as count
    FROM "Tickets" t
    WHERE t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY EXTRACT(HOUR FROM t."createdAt")
    ORDER BY hour
  `
};

const queryTicketsByStatus = {
  view: `
    SELECT 
      status,
      SUM(count) as count,
      AVG(percentage) as percentage
    FROM tickets_by_status_mv
    WHERE "companyId" = :companyId
      AND date BETWEEN :startDate AND :endDate
    GROUP BY status
    ORDER BY SUM(count) DESC
  `,
  fallback: `
    SELECT 
      t.status,
      COUNT(*) as count,
      ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER(), 2) as percentage
    FROM "Tickets" t
    WHERE t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY t.status
    ORDER BY count DESC
  `
};

const queryFirstResponseTime = `
  SELECT 
    AVG(
      CASE 
        WHEN EXTRACT(EPOCH FROM AGE(m."firstResponseTime", t."createdAt")) / 60 > 0 
        THEN EXTRACT(EPOCH FROM AGE(m."firstResponseTime", t."createdAt")) / 60
        ELSE 0
      END
    ) as avg_first_response_time
  FROM "Tickets" t
  INNER JOIN (
    SELECT MIN(m."createdAt") as "firstResponseTime", m."ticketId"
    FROM "Messages" m
    INNER JOIN "Tickets" t ON t.id = m."ticketId"
    WHERE m."fromMe" = true
      AND t."companyId" = :companyId
      AND t."createdAt" BETWEEN :startDate AND :endDate
      AND t."isGroup" = false
    GROUP BY m."ticketId"
  ) m ON m."ticketId" = t.id
  WHERE t."companyId" = :companyId
    AND t."createdAt" BETWEEN :startDate AND :endDate
    AND t."isGroup" = false
    AND m."firstResponseTime" > t."createdAt"
`;

const queryResolutionRate = `
  SELECT 
    ROUND(100.0 * COUNT(CASE WHEN t.status = 'closed' THEN 1 END) / NULLIF(COUNT(*), 0), 2) as resolution_rate
  FROM "Tickets" t
  WHERE t."companyId" = :companyId
    AND t."createdAt" BETWEEN :startDate AND :endDate
    AND t."isGroup" = false
`;

const queryReopenedTickets = `
  SELECT 
    COUNT(DISTINCT t.id) as reopened_count
  FROM "Tickets" t
  INNER JOIN "LogTickets" lt ON lt."ticketId" = t.id AND lt."type" = 'reopen'
  WHERE t."companyId" = :companyId
    AND t."createdAt" BETWEEN :startDate AND :endDate
    AND t."isGroup" = false
`;

const queryAvgTicketsPerDay = `
  SELECT 
    ROUND(COUNT(*) / NULLIF(COUNT(DISTINCT DATE_TRUNC('day', t."createdAt")), 0), 2) as avg_tickets_per_day
  FROM "Tickets" t
  WHERE t."companyId" = :companyId
    AND t."createdAt" BETWEEN :startDate AND :endDate
    AND t."isGroup" = false
`;

const queryPropositions = `
  SELECT
    COUNT(*) as total,
    COUNT(CASE WHEN c.status NOT IN ('resolved', 'closed', 'cancelled') THEN 1 END) as open
  FROM "Chamados" c
  WHERE c."companyId" = :companyId
    AND c."createdAt" BETWEEN :startDate AND :endDate
`;

const queryContactsWithTags = `
  SELECT COUNT(DISTINCT ct."contactId") as count
  FROM "ContactTags" ct
  INNER JOIN "Contacts" co ON co.id = ct."contactId"
  WHERE co."companyId" = :companyId
`;

interface FirstResponseTimeResult {
  avg_first_response_time: number;
}

interface ResolutionRateResult {
  resolution_rate: number;
}

interface ReopenedTicketsResult {
  reopened_count: number;
}

interface AvgTicketsPerDayResult {
  avg_tickets_per_day: number;
}

interface PropositionsResult {
  total: number;
  open: number;
}

interface ContactsWithTagsResult {
  count: number;
}

const generateCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string
): string => {
  return `dashboard:extended:${companyId}:${startDate}:${endDate}`;
};

const executeQueryWithFallback = async (
  viewName: string,
  viewQuery: string,
  fallbackQuery: string,
  replacements: any
) => {
  try {
    const viewExists = await checkViewExists(viewName);

    if (viewExists) {
      try {
        return await sequelize.query(viewQuery, {
          replacements,
          type: QueryTypes.SELECT
        });
      } catch (viewError) {
        logger.error(
          `Erro ao consultar view ${viewName}, usando fallback:`,
          viewError
        );
      }
    }

    return await sequelize.query(fallbackQuery, {
      replacements,
      type: QueryTypes.SELECT
    });
  } catch (error) {
    logger.error(`Erro na consulta ${viewName}:`, error);
    return [];
  }
};

const ExtendedDashboardMetrics = async ({
  startDate,
  endDate,
  companyId
}: Request) => {
  const formattedStartDate = `${startDate} 00:00:00`;
  const formattedEndDate = `${endDate} 23:59:59`;

  const cacheKey = generateCacheKey(companyId, startDate, endDate);

  try {
    const cachedData = await redisClient.get(cacheKey);

    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const replacements = {
      companyId,
      startDate: formattedStartDate,
      endDate: formattedEndDate
    };

    const [
      ticketsByChannel,
      ticketsByQueue,
      ticketsByDay,
      ticketsByHour,
      ticketsByStatus,
      firstResponseTimeResult,
      resolutionRateResult,
      reopenedTicketsResult,
      avgTicketsPerDayResult,
      propositionsResult,
      contactsWithTagsResult
    ] = await Promise.all([
      executeQueryWithFallback(
        "tickets_by_channel_mv",
        queryTicketsByChannel.view,
        queryTicketsByChannel.fallback,
        replacements
      ),
      executeQueryWithFallback(
        "tickets_by_queue_mv",
        queryTicketsByQueue.view,
        queryTicketsByQueue.fallback,
        replacements
      ),
      executeQueryWithFallback(
        "tickets_by_day_mv",
        queryTicketsByDay.view,
        queryTicketsByDay.fallback,
        replacements
      ),
      executeQueryWithFallback(
        "tickets_by_hour_mv",
        queryTicketsByHour.view,
        queryTicketsByHour.fallback,
        replacements
      ),
      executeQueryWithFallback(
        "tickets_by_status_mv",
        queryTicketsByStatus.view,
        queryTicketsByStatus.fallback,
        replacements
      ),
      sequelize.query<FirstResponseTimeResult>(queryFirstResponseTime, {
        replacements,
        type: QueryTypes.SELECT,
        plain: true
      }),
      sequelize.query<ResolutionRateResult>(queryResolutionRate, {
        replacements,
        type: QueryTypes.SELECT,
        plain: true
      }),
      sequelize.query<ReopenedTicketsResult>(queryReopenedTickets, {
        replacements,
        type: QueryTypes.SELECT,
        plain: true
      }),
      sequelize.query<AvgTicketsPerDayResult>(queryAvgTicketsPerDay, {
        replacements,
        type: QueryTypes.SELECT,
        plain: true
      }),
      sequelize.query<PropositionsResult>(queryPropositions, {
        replacements,
        type: QueryTypes.SELECT,
        plain: true
      }),
      sequelize.query<ContactsWithTagsResult>(queryContactsWithTags, {
        replacements: { companyId },
        type: QueryTypes.SELECT,
        plain: true
      })
    ]);

    const firstResponseTime =
      (firstResponseTimeResult as FirstResponseTimeResult)
        ?.avg_first_response_time || 0;
    const resolutionRate =
      (resolutionRateResult as ResolutionRateResult)?.resolution_rate || 0;
    const reopenedTickets =
      (reopenedTicketsResult as ReopenedTicketsResult)?.reopened_count || 0;
    const avgTicketsPerDay =
      (avgTicketsPerDayResult as AvgTicketsPerDayResult)?.avg_tickets_per_day ||
      0;
    const propositions =
      Number((propositionsResult as PropositionsResult)?.total) || 0;
    const openPropositions =
      Number((propositionsResult as PropositionsResult)?.open) || 0;
    const contactsWithTags =
      Number((contactsWithTagsResult as ContactsWithTagsResult)?.count) || 0;

    const result = {
      ticketsByChannel,
      ticketsByQueue,
      ticketsByDay,
      ticketsByHour,
      ticketsByStatus,
      firstResponseTime,
      resolutionRate,
      reopenedTickets,
      avgTicketsPerDay,
      propositions,
      openPropositions,
      contactsWithTags
    };

    await redisClient.setex(cacheKey, CACHE_EXPIRY, JSON.stringify(result));

    return result;
  } catch (error) {
    logger.error("Erro ao buscar métricas estendidas:", error);
    throw error;
  }
};

export const clearExtendedMetricsCache = async (
  companyId: string | number
): Promise<void> => {
  try {
    let cursor = "0";
    do {
      const [newCursor, keys] = await redisClient.scan(
        cursor,
        "MATCH",
        `dashboard:extended:${companyId}:*`,
        "COUNT",
        100
      );
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
      cursor = newCursor;
    } while (cursor !== "0");
  } catch (error) {
    logger.error("Erro ao limpar cache de métricas estendidas:", error);
  }
};

export default ExtendedDashboardMetrics;
