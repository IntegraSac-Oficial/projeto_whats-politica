import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
  useCache?: boolean;
}

const CACHE_KEY = "statistics-per-user";
const CACHE_EXPIRATION = 60 * 30;

const query = `
    select
    u.id as "userId",
    u.name,
    u.email,
    count(*) FILTER (where t.status = 'open') OVER (PARTITION by u.id ) as qtd_em_atendimento,
    count(*) FILTER (where t.status = 'pending') OVER (PARTITION by u.id) as qtd_pendentes,
    count(*) FILTER (where t.status = 'closed') OVER (PARTITION by u.id ) as qtd_resolvidos,
    count(*) OVER (PARTITION by u.id) as qtd_por_usuario,
    min(
      CASE WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL THEN
        (DATE_PART('day', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000)) * 24 +
        DATE_PART('hour', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))) * 60 +
        DATE_PART('minute', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))
      ELSE NULL END
    ) OVER (PARTITION by u.id) as menor_tempo_por_usuario,
    max(
      CASE WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL THEN
        (DATE_PART('day', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000)) * 24 +
        DATE_PART('hour', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))) * 60 +
        DATE_PART('minute', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))
      ELSE NULL END
    ) OVER (PARTITION by u.id) as maior_tempo_por_usuario,
    avg(
      CASE WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL AND t.status = 'closed' THEN
        (DATE_PART('day', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000)) * 24 +
        DATE_PART('hour', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))) * 60 +
        DATE_PART('minute', to_timestamp(t."closedAt"/1000) - to_timestamp(t."startedAttendanceAt"/1000))
      ELSE NULL END
    ) OVER (PARTITION by u.id) as tempo_medio_por_usuario,
    avg(
      CASE WHEN t."startedAttendanceAt" IS NOT NULL AND t.status != 'closed' THEN
        (DATE_PART('day', CURRENT_TIMESTAMP - to_timestamp(t."startedAttendanceAt"/1000)) * 24 +
        DATE_PART('hour', CURRENT_TIMESTAMP - to_timestamp(t."startedAttendanceAt"/1000))) * 60 +
        DATE_PART('minute', CURRENT_TIMESTAMP - to_timestamp(t."startedAttendanceAt"/1000))
      ELSE NULL END
    ) OVER (PARTITION by u.id) as tempo_medio_em_atendimento
    from "Tickets" t
    left join "Users" u on t."userId" = u.id
    left join "Queues" q on q.id = t."queueId"
    where t."companyId" = :companyId
    and date_trunc('day', t."createdAt") between :startDate and :endDate
    and t."isGroup" = false
    and u.id IS NOT NULL
    order by qtd_por_usuario Desc
`;

const getCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string
) => {
  return `${CACHE_KEY}:${companyId}:${startDate}:${endDate}`;
};

export const clearStatisticsPerUserCache = async (
  companyId: number | string
): Promise<void> => {
  try {
    const cachePattern = `statisticsPerUser:${companyId}:*`;
    await scanAndDel(cachePattern);
  } catch (error) {
    logger.error(`Erro ao limpar cache de estatísticas por usuário: ${error}`);
  }
};

const StatisticsPerUser = async ({
  startDate,
  endDate,
  companyId,
  useCache = true
}: Request): Promise<any[]> => {
  try {
    const cacheKey = getCacheKey(companyId, startDate, endDate);

    if (useCache) {
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        return JSON.parse(cachedData);
      }
    }

    const data = await sequelize.query(query, {
      replacements: {
        companyId,
        startDate,
        endDate
      },
      type: QueryTypes.SELECT
    });

    if (useCache) {
      await redisClient.set(
        cacheKey,
        JSON.stringify(data),
        "EX",
        CACHE_EXPIRATION
      );
    }

    return data;
  } catch (error) {
    logger.error(`Erro ao buscar estatísticas por usuário: ${error}`);
    throw error;
  }
};

export default StatisticsPerUser;
