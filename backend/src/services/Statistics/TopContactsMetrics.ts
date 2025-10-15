import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";

const CACHE_EXPIRY = 900;

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
}

interface TopContactResult {
  id: number;
  name: string;
  number: string;
  profilePicUrl: string;
  email: string;
  ticketsCount: number;
  mostCommonQueue: string;
  mostCommonQueueId: number;
  totalAttendanceTime: number;
}

const generateCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string
): string => {
  return `dashboard:topcontacts:${companyId}:${startDate}:${endDate}`;
};

const TopContactsMetrics = async ({
  startDate,
  endDate,
  companyId
}: Request): Promise<TopContactResult[]> => {
  const formattedStartDate = `${startDate} 00:00:00`;
  const formattedEndDate = `${endDate} 23:59:59`;

  const cacheKey = generateCacheKey(companyId, startDate, endDate);

  try {
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const query = `
      WITH contact_tickets AS (
        SELECT 
          c.id,
          COALESCE(c.name, 'Sem nome') as name,
          c.number,
          COALESCE(c.email, '') as email,
          COALESCE(c."profilePicUrl", '') as "profilePicUrl",
          COUNT(t.id) AS tickets_count,
          SUM(
            CASE 
              WHEN t.status = 'closed' AND t."updatedAt" IS NOT NULL 
              THEN EXTRACT(EPOCH FROM (t."updatedAt" - t."createdAt"))/60 
              ELSE 0 
            END
          ) AS total_attendance_time
        FROM "Contacts" c
        INNER JOIN "Tickets" t ON t."contactId" = c.id
        WHERE c."companyId" = :companyId
          AND t."companyId" = :companyId
          AND t."createdAt" BETWEEN :startDate AND :endDate
          AND t."isGroup" = false
        GROUP BY c.id, c.name, c.number, c.email, c."profilePicUrl"
        ORDER BY tickets_count DESC
        LIMIT 10
      ),
      contact_queues AS (
        SELECT 
          t."contactId",
          t."queueId",
          COALESCE(q.name, 'Sem fila') AS queue_name,
          COUNT(*) AS queue_count,
          ROW_NUMBER() OVER (PARTITION BY t."contactId" ORDER BY COUNT(*) DESC) AS rn
        FROM "Tickets" t
        LEFT JOIN "Queues" q ON q.id = t."queueId"
        WHERE t."companyId" = :companyId
          AND t."createdAt" BETWEEN :startDate AND :endDate
          AND t."isGroup" = false
        GROUP BY t."contactId", t."queueId", q.name
      )
      SELECT 
        ct.id,
        ct.name,
        ct.number,
        ct.email,
        ct."profilePicUrl",
        ct.tickets_count AS "ticketsCount",
        COALESCE(cq.queue_name, 'Sem fila') AS "mostCommonQueue",
        COALESCE(cq."queueId", 0) AS "mostCommonQueueId",
        ROUND(ct.total_attendance_time) AS "totalAttendanceTime"
      FROM contact_tickets ct
      LEFT JOIN contact_queues cq ON cq."contactId" = ct.id AND cq.rn = 1
      ORDER BY ct.tickets_count DESC;
    `;

    const replacements = {
      companyId,
      startDate: formattedStartDate,
      endDate: formattedEndDate
    };

    const results = await sequelize.query<TopContactResult>(query, {
      replacements,
      type: QueryTypes.SELECT
    });

    await redisClient.setex(cacheKey, CACHE_EXPIRY, JSON.stringify(results));

    return results;
  } catch (error) {
    logger.error("Erro ao buscar métricas de top contatos:", error);
    if (error instanceof Error) {
      logger.error(`Detalhes do erro: ${error.message}`);
      logger.error(`Stack do erro: ${error.stack}`);
    }
    throw new Error(
      `Erro ao obter métricas de top contatos: ${
        error instanceof Error ? error.message : "Erro desconhecido"
      }`
    );
  }
};

export const clearTopContactsCache = async (
  companyId: string | number
): Promise<void> => {
  try {
    let cursor = "0";
    do {
      const [newCursor, keys] = await redisClient.scan(
        cursor,
        "MATCH",
        `dashboard:topcontacts:${companyId}:*`,
        "COUNT",
        100
      );
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
      cursor = newCursor;
    } while (cursor !== "0");
  } catch (error) {
    logger.error("Erro ao limpar cache de top contatos:", error);
  }
};

export default TopContactsMetrics;
