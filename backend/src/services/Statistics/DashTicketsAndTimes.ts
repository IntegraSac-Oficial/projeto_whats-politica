import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";

interface Request {
  startDate: string;
  endDate: string;
  tenantId: string | number;
  userId: string | number;
  userProfile: string;
  useCache?: boolean;
}

const CACHE_KEY = "dash-tickets-times";
const CACHE_EXPIRATION = 60 * 15;

const query = `
  select
    sum(qtd_total_atendimentos) qtd_total_atendimentos,
    sum(qtd_demanda_ativa) qtd_demanda_ativa,
    sum(qtd_demanda_receptiva) qtd_demanda_receptiva,
    coalesce(concat(ROUND(AVG(CASE WHEN tma > 0 AND tma IS NOT NULL AND status != 'closed' THEN tma ELSE NULL END)::decimal,0), ' minutes'), '0 minutes')::interval TMA,
    coalesce(concat(ROUND(AVG(CASE WHEN tme > 0 AND tme IS NOT NULL THEN tme ELSE NULL END)::decimal,0), ' minutes'), '0 minutes')::interval TME,
    (select count(distinct(c."id"))
      from "Contacts" c
      INNER JOIN "Tickets" tc ON tc."contactId" = c."id"
      INNER JOIN "LogTickets" ltc ON ltc."ticketId" = tc."id"
      where
        c."tenantId" = :tenantId
        and ltc."userId" = :userId
        and date_trunc('day', c."createdAt") between :startDate and :endDate
        and c."isGroup" = false
        and tc."isGroup" = false
    ) new_contacts
  from (
    select
      date_trunc('month', t."createdAt") dt_referencia,
      1 qtd_total_atendimentos,
      case when t."isActiveDemand" is true then 1 else 0 end qtd_demanda_ativa,
      case when t."isActiveDemand" is not true then 1 else 0 end qtd_demanda_receptiva,
      t."createdAt",
      to_timestamp(t."closedAt"/1000) closedAt,
      to_timestamp(t."startedAttendanceAt"/1000) startedAttendanceAt,
      CASE 
        WHEN t."startedAttendanceAt" IS NOT NULL 
        THEN extract(epoch from AGE(CURRENT_TIMESTAMP, to_timestamp(t."startedAttendanceAt"/1000))::interval)/60 
        ELSE NULL 
      END tma,
      CASE 
        WHEN t."startedAttendanceAt" IS NOT NULL 
        THEN extract(epoch from AGE(to_timestamp(t."startedAttendanceAt"/1000), t."createdAt"::timestamp)::interval)/60 
        ELSE NULL 
      END tme,
      t."tenantId",
      t.status
    from "Tickets" t
    INNER JOIN "LogTickets" lt ON lt."ticketId" = t."id"
    where
      t."tenantId" = :tenantId
      and date_trunc('day', t."createdAt") between :startDate and :endDate
      and lt."userId" = :userId
      and t."isGroup" = false
      and (lt."type" LIKE 'open' OR lt."type" LIKE 'receivedTransfer')
  ) a
  order by 1 Desc
`;

const queryAdmin = `
  select
    sum(qtd_total_atendimentos) qtd_total_atendimentos,
    sum(qtd_demanda_ativa) qtd_demanda_ativa,
    sum(qtd_demanda_receptiva) qtd_demanda_receptiva,
    coalesce(concat(ROUND(AVG(CASE WHEN tma > 0 AND tma IS NOT NULL AND status != 'closed' THEN tma ELSE NULL END)::decimal,0), ' minutes'), '0 minutes')::interval TMA,
    coalesce(concat(ROUND(AVG(CASE WHEN tme > 0 AND tme IS NOT NULL THEN tme ELSE NULL END)::decimal,0), ' minutes'), '0 minutes')::interval TME,
    (select count(1)
      from "Contacts" c
      where
        c."tenantId" = :tenantId
        and date_trunc('day', c."createdAt") between :startDate and :endDate
        and c."isGroup" = false
    ) new_contacts
  from (
    select
      date_trunc('month', t."createdAt") dt_referencia,
      1 qtd_total_atendimentos,
      case when t."isActiveDemand" is true then 1 else 0 end qtd_demanda_ativa,
      case when t."isActiveDemand" is not true then 1 else 0 end qtd_demanda_receptiva,
      t."createdAt",
      to_timestamp(t."closedAt"/1000) closedAt,
      to_timestamp(t."startedAttendanceAt"/1000) startedAttendanceAt,
      CASE 
        WHEN t."startedAttendanceAt" IS NOT NULL 
        THEN extract(epoch from AGE(CURRENT_TIMESTAMP, to_timestamp(t."startedAttendanceAt"/1000))::interval)/60 
        ELSE NULL 
      END tma,
      CASE 
        WHEN t."startedAttendanceAt" IS NOT NULL 
        THEN extract(epoch from AGE(to_timestamp(t."startedAttendanceAt"/1000), t."createdAt"::timestamp)::interval)/60 
        ELSE NULL 
      END tme,
      t."tenantId",
      t.status
    from "Tickets" t
    INNER JOIN "LogTickets" lt ON lt."ticketId" = t."id"
    where
      t."tenantId" = :tenantId
      and date_trunc('day', t."createdAt") between :startDate and :endDate
      and t."isGroup" = false
      and (lt."type" LIKE 'open' OR lt."type" LIKE 'receivedTransfer')
  ) a
  order by 1 Desc
`;

const getCacheKey = (
  tenantId: string | number,
  startDate: string,
  endDate: string,
  userId: string | number,
  userProfile: string
) => {
  return `${CACHE_KEY}:${tenantId}:${startDate}:${endDate}:${userId}:${userProfile}`;
};

export const clearTicketsAndTimesCache = async (
  companyId: number | string
): Promise<void> => {
  try {
    const cachePattern = `dashTicketsAndTimes:${companyId}:*`;
    await scanAndDel(cachePattern);
  } catch (error) {
    logger.error(`Erro ao limpar cache de tickets e tempos: ${error}`);
  }
};

const DashTicketsAndTimes = async ({
  startDate,
  endDate,
  tenantId,
  userId,
  userProfile,
  useCache = true
}: Request): Promise<any[]> => {
  try {
    const cacheKey = getCacheKey(
      tenantId,
      startDate,
      endDate,
      userId,
      userProfile
    );

    if (useCache) {
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        return JSON.parse(cachedData);
      }
    }

    const data = await sequelize.query(
      userProfile == "admin" ? queryAdmin : query,
      {
        replacements: {
          tenantId,
          startDate,
          endDate,
          userId
        },
        type: QueryTypes.SELECT
      }
    );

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
    logger.error(`Erro ao buscar estatísticas de tickets e tempos: ${error}`);
    throw error;
  }
};

export default DashTicketsAndTimes;
