import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";

const CACHE_KEY = "dash-tickets-per-users-detail";
const CACHE_EXPIRATION = 900;

interface Request {
  startDate: string;
  endDate: string;
  companyId: string | number;
  userId?: string | number;
  userProfile?: string;
  useCache?: boolean;
}

const query = `
  select
    u.id,
    u.email,
    u.name,
    coalesce(t.tickets_count, 0) as qtd,
    coalesce(avg_response_time, 0) as avg_response_time,
    coalesce(avg_resolution_time, 0) as avg_resolution_time,
    coalesce(perfmance, 0) as perfmance
  from "Users" u
  left join (
    select
      lt.userid,
      count(distinct t.id) as tickets_count,
      round(avg(
        CASE 
          WHEN t."startedAttendanceAt" IS NOT NULL 
          THEN extract(epoch from AGE(to_timestamp(t."startedAttendanceAt"/1000), t."createdAt")::interval)/60 
          ELSE NULL 
        END
      )) as avg_response_time,
      round(avg(
        CASE 
          WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL 
          THEN extract(epoch from AGE(to_timestamp(t."closedAt"/1000), to_timestamp(t."startedAttendanceAt"/1000))::interval)/60 
          ELSE NULL 
        END
      )) as avg_resolution_time,
      round(
        (
          CASE 
            WHEN avg(
              CASE 
                WHEN t."startedAttendanceAt" IS NOT NULL 
                THEN extract(epoch from AGE(to_timestamp(t."startedAttendanceAt"/1000), t."createdAt")::interval)/60 
                ELSE NULL 
              END
            ) > 0 AND avg(
              CASE 
                WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL 
                THEN extract(epoch from AGE(to_timestamp(t."closedAt"/1000), to_timestamp(t."startedAttendanceAt"/1000))::interval)/60 
                ELSE NULL 
              END
            ) > 0 THEN 
              count(distinct t.id) / (
                avg(
                  CASE 
                    WHEN t."startedAttendanceAt" IS NOT NULL 
                    THEN extract(epoch from AGE(to_timestamp(t."startedAttendanceAt"/1000), t."createdAt")::interval)/60 
                    ELSE NULL 
                  END
                ) + 
                avg(
                  CASE 
                    WHEN t."closedAt" IS NOT NULL AND t."startedAttendanceAt" IS NOT NULL 
                    THEN extract(epoch from AGE(to_timestamp(t."closedAt"/1000), to_timestamp(t."startedAttendanceAt"/1000))::interval)/60 
                    ELSE NULL 
                  END
                )
              ) * 100
            ELSE 0
          END
        )::numeric, 2
      ) as perfmance
    from "Tickets" t
    inner join "LogTickets" lt on lt."ticketId" = t.id and (lt."type" LIKE 'open' OR lt."type" LIKE 'receivedTransfer')
    where t."companyId" = :companyId
      and t."isGroup" = false
      and date_trunc('day', t."createdAt") between :startDate and :endDate
    group by lt.userid
  ) t on u.id = t.userid
  where u."companyId" = :companyId
  order by qtd desc;
`;

const getCacheKey = (
  companyId: string | number,
  startDate: string,
  endDate: string
): string => {
  return `${CACHE_KEY}:${companyId}:${startDate}:${endDate}`;
};

export const clearDashTicketsPerUsersDetailCache = async (
  companyId: number | string
): Promise<void> => {
  try {
    const cachePattern = `${CACHE_KEY}:${companyId}:*`;
    await scanAndDel(cachePattern);
  } catch (error) {
    logger.error(
      `Erro ao limpar cache de detalhes de tickets por usuários: ${error}`
    );
  }
};

const DashTicketsPerUsersDetail = async ({
  startDate,
  endDate,
  companyId,
  userId: _userId,
  userProfile: _userProfile,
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
    throw error;
  }
};

export default DashTicketsPerUsersDetail;
