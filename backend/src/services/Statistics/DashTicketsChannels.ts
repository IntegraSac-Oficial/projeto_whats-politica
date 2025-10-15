import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";

const CACHE_KEY = "dash-tickets-channels";
const CACHE_EXPIRATION = 900;

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
  userId: string | number;
  userProfile: string;
  useCache?: boolean;
}

const queryAdmin = `
  select label, qtd, ROUND(100.0*(qtd/sum(qtd) over ()), 2) pertentual from (
  select
  t.channel as label,
  count(1) as qtd
  from "Tickets" t
  where t."companyId" = :companyId
  and date_trunc('day', t."createdAt") between :startDate and :endDate
  group by t.channel
  ) a
  order by 2 Desc
`;

const query = `
  select label, qtd, ROUND(100.0*(qtd/sum(qtd) over ()), 2) pertentual from (
  select
  t.channel as label,
  count(1) as qtd
  from "Tickets" t
  where t."companyId" = :companyId AND t."userId" = :userId
  and date_trunc('day', t."createdAt") between :startDate and :endDate
  group by t.channel
  ) a
  order by 2 Desc
`;

const getCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string,
  userId: string | number,
  userProfile: string
) => {
  return `${CACHE_KEY}:${companyId}:${startDate}:${endDate}:${userId}:${userProfile}`;
};

export const clearDashTicketsChannelsCache = async (
  companyId: number | string
): Promise<void> => {
  try {
    const cachePattern = `${CACHE_KEY}:${companyId}:*`;
    await scanAndDel(cachePattern);
  } catch (error) {
    logger.error(`Erro ao limpar cache de tickets por canais: ${error}`);
  }
};

const DashTicketsChannels = async ({
  startDate,
  endDate,
  companyId,
  userId,
  userProfile,
  useCache = true
}: Request): Promise<any[]> => {
  try {
    const cacheKey = getCacheKey(
      companyId,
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
    logger.error(`Erro ao buscar dados de tickets por canais: ${error}`);
    throw error;
  }
};

export default DashTicketsChannels;
