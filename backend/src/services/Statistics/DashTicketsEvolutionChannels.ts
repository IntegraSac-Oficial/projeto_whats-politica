import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";

const CACHE_KEY = "dash-tickets-evolution-channels";
const CACHE_EXPIRATION = 900;

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
  userId: string | number;
  userProfile: string;
  useCache?: boolean;
}

const query = `
  select dt_ref, to_char(dt_ref, 'DD/MM/YYYY') dt_referencia , label, qtd, ROUND(100.0*(qtd/sum(qtd) over ()), 2) pertentual  from (
  select
  date_trunc('day', t."createdAt") dt_ref,
  --to_char(date_trunc('day', t."createdAt"), 'DD/MM/YYYY') ,
  t.channel as label,
  count(1) as qtd
  from "Tickets" t
  INNER JOIN "LogTickets" lt ON lt."ticketId" = t."id"
  where t."companyId" = :companyId  AND lt."userId" = :userId
  and (lt."type" LIKE 'open' OR lt."type" LIKE 'receivedTransfer')
  and date_trunc('day', t."createdAt") between :startDate and :endDate
  group by date_trunc('day', t."createdAt"), t.channel
  ) a
  order by 1
`;

const queryAdmin = `
  select dt_ref, to_char(dt_ref, 'DD/MM/YYYY') dt_referencia , label, qtd, ROUND(100.0*(qtd/sum(qtd) over ()), 2) pertentual  from (
  select
  date_trunc('day', t."createdAt") dt_ref,
  --to_char(date_trunc('day', t."createdAt"), 'DD/MM/YYYY') ,
  t.channel as label,
  count(1) as qtd
  from "Tickets" t
  INNER JOIN "LogTickets" lt ON lt."ticketId" = t."id"
  where t."companyId" = :companyId
  and (lt."type" LIKE 'open' OR lt."type" LIKE 'receivedTransfer')
  and date_trunc('day', t."createdAt") between :startDate and :endDate
  group by date_trunc('day', t."createdAt"), t.channel
  ) a
  order by 1
`;

const getCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string
): string => {
  return `${CACHE_KEY}:${companyId}:${startDate}:${endDate}`;
};

export const clearDashTicketsEvolutionChannelsCache = async (
  companyId: number | string
): Promise<void> => {
  try {
    const cachePattern = `${CACHE_KEY}:${companyId}:*`;
    await scanAndDel(cachePattern);
  } catch (error) {
    logger.error(
      `Erro ao limpar cache de evolução de tickets por canais: ${error}`
    );
  }
};

const DashTicketsEvolutionChannels = async ({
  startDate,
  endDate,
  companyId,
  userId,
  userProfile,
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

    const data = await sequelize.query(
      userProfile == "admin" ? queryAdmin : query,
      {
        replacements: {
          companyId,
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
    logger.error(
      `Erro ao buscar dados de evolução de tickets por canais: ${error}`
    );
    throw error;
  }
};

export default DashTicketsEvolutionChannels;
