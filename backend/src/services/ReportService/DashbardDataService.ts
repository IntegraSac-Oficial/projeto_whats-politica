import { QueryTypes } from "sequelize";
import * as _ from "lodash";
import sequelize from "../../database";
import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";

const CACHE_EXPIRY = 600;

export interface DashboardData {
  counters: {
    avgSupportTime: number;
    avgWaitTime: number;
    contacts: number;
    supportFinished: number;
    supportHappening: number;
    supportPending: number;
    supportGroups: number;
    leads: number;
    activeTickets: number;
    passiveTickets: number;
    waitRating: number;
    withoutRating: number;
    withRating: number;
    percRating: number;
    npsPromotersPerc: number;
    npsPassivePerc: number;
    npsDetractorsPerc: number;
    npsScore: number;
    ticketsByChannel: Array<{
      channel: string;
      count: number;
      percentage: number;
    }>;
    ticketsByQueue: Array<{
      queue: string;
      count: number;
      percentage: number;
    }>;
    ticketsByDay: Array<{
      date: string;
      count: number;
    }>;
    ticketsByHour: Array<{
      hour: number;
      count: number;
    }>;
    ticketsByStatus: Array<{
      status: string;
      count: number;
      percentage: number;
    }>;
    firstResponseTime: number;
    resolutionRate: number;
    reopenedTickets: number;
    avgTicketsPerDay: number;
  };
  attendants: Array<{
    id: number;
    name: string;
    online: boolean;
    profileImage: string | null;
    avgWaitTime: number;
    avgSupportTime: number;
    tickets: number;
    rating: number;
    countRating: number;
  }>;
}

export interface Params {
  days?: number;
  date_from?: string;
  date_to?: string;
  queueIds?: number[];
}

const generateCacheKey = (
  companyId: string | number,
  params: Params
): string => {
  const components = [`dashboard:${companyId}`];

  if (params.days) {
    components.push(`days:${params.days}`);
  }

  if (params.date_from) {
    components.push(`from:${params.date_from}`);
  }

  if (params.date_to) {
    components.push(`to:${params.date_to}`);
  }

  if (params.queueIds && params.queueIds.length > 0) {
    components.push(
      `queues:${params.queueIds
        .slice()
        .sort((a, b) => a - b)
        .join(",")}`
    );
  }

  return components.join(":");
};

export default async function DashboardDataService(
  companyId: string | number,
  params: Params
): Promise<DashboardData> {
  try {
    if (params.days && !params.date_from && !params.date_to) {
      const daysInt = parseInt(String(params.days).replace(/\D/g, ""), 10);
      if (!isNaN(daysInt) && daysInt > 0) {
        const end = new Date();
        const start = new Date(end);
        start.setDate(end.getDate() - (daysInt - 1));
        const fmt = (d: Date) =>
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
            2,
            "0"
          )}-${String(d.getDate()).padStart(2, "0")}`;
        params.date_from = fmt(start);
        params.date_to = fmt(end);
      }
    }
    const cacheKey = generateCacheKey(companyId, params);

    const cachedData = await redisClient.get(cacheKey);

    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const query = `
      with
      traking as (
        select
          c.name "companyName",
          u.name "userName",
          u.online "userOnline",
          w.name "whatsappName",
          ct.name "contactName",
          ct.number "contactNumber",
          (t."status" = 'closed') "finished",
          (tt."userId" is null and coalesce(tt."closedAt",tt."finishedAt") is null and t."status" = 'pending') "pending",        (t."status" = 'group') "groups",
          (t."isActiveDemand" = true) "active",
          (t."isActiveDemand" = false) "passive",
          coalesce((
            (date_part('day', age(coalesce(tt."closedAt",tt."finishedAt"))) * 24 * 60) +
            (date_part('hour', age(coalesce(tt."closedAt",tt."finishedAt"), tt."startedAt")) * 60) +
            (date_part('minutes', age(coalesce(tt."closedAt",tt."finishedAt"), tt."startedAt")))
          ), 0) "supportTime",
          coalesce((
            (date_part('day', age( tt."queuedAt", tt."startedAt")) * 24 * 60) +
            (date_part('hour', age(tt."queuedAt", tt."startedAt")) * 60) +
            (date_part('minutes', age(tt."queuedAt", tt."startedAt")))
          ), 0) "waitTime",
          t.status,
          tt.*,
          ct."id" "contactId"
        from "TicketTraking" tt
        left join "Companies" c on c.id = tt."companyId"
        left join "Users" u on u.id = tt."userId"
        left join "Whatsapps" w on w.id = tt."whatsappId"
        inner join "Tickets" t on t.id = tt."ticketId"
        left join "Contacts" ct on ct.id = t."contactId"
        -- filterPeriod
        AND t."isGroup" = false  -- Excluir grupos das métricas
      ),
      counters as (
        select
          (select avg("supportTime") from traking where "supportTime" > 0) "avgSupportTime",
          (select avg("waitTime") from traking where "waitTime" > 0) "avgWaitTime",
          (select count(id) from "Contacts" where "companyId" = ?) "contacts",
          (select count(id) from traking where finished) "supportFinished",
          (
            select count(distinct "id")
            from "Tickets" t
            where status like 'open' and t."companyId" = ? and t."isGroup" = false
          ) "supportHappening",
          (
            select count(distinct "id")
            from "Tickets" t
            where status like 'pending' and t."companyId" = ? and t."isGroup" = false
          ) "supportPending",
          (select count(id) from traking where groups) "supportGroups",
          (
            select count(leads.id) from (
              select
                ct1.id,
                count(tt1.id) total
              from traking tt1
              left join "Tickets" t1 on t1.id = tt1."ticketId"
              left join "Contacts" ct1 on ct1.id = t1."contactId"
              where ct1."createdAt" between ? and ?
              group by 1
              having count(tt1.id) = 1
            ) leads
          ) "leads",        
          (select count(*) from traking where active) "activeTickets",
          (select count(*) from traking where passive) "passiveTickets",
          (select count(id) from traking where "status" = 'nps') "waitRating",
          (select count(id) from traking where "status" = 'closed' and "rated" = false) "withoutRating",
          (select count(id) from traking where "status" = 'closed' and "rated" = true) "withRating",
          (((select count(id) from traking where "rated" = true)* 100) / nullif((select count(id) from traking),0)) "percRating",
          (select 
            (100*count(tt.*))/NULLIF((select count(*) total from traking tt inner join "UserRatings" ur on ur."ticketId" = tt."ticketId" where rated= true),0)
            from traking  tt
            inner join "UserRatings" ur on ur."ticketId" = tt."ticketId"
            where tt.rated = true 
              and ur."rate" > 8
          ) "npsPromotersPerc",
          (select 
                (100*count(tt.*))/NULLIF((select count(*) total from traking tt inner join "UserRatings" ur on ur."ticketId" = tt."ticketId" where rated= true),0)
              from traking  tt
              inner join "UserRatings" ur on ur."ticketId" = tt."ticketId"
              where tt.rated = true 
                and ur."rate" in (7,8)
            ) "npsPassivePerc",
            (
              select 
                (100*count(tt.*))/NULLIF((select count(*) total from traking tt inner join "UserRatings" ur on ur."ticketId" = tt."ticketId" where rated= true),0)
              from traking  tt
              inner join "UserRatings" ur on ur."ticketId" = tt."ticketId"
              where tt.rated = true 
                and ur."rate" < 7
            ) "npsDetractorsPerc",
            (
              select sum(nps.promoter) - sum(nps.detractor) from (
                (select 
                  (100*count(tt.*))/NULLIF((select count(*) total from traking tt inner join "UserRatings" ur on ur."ticketId" = tt."ticketId" where rated= true),0) promoter
                        ,0 detractor
                          from traking tt
                          inner join "UserRatings" ur on ur."ticketId" = tt."ticketId"
                      where tt.rated =true 
                      and ur."rate" > 8
                union
                select 
                            0,(100*count(tt.*))/NULLIF((select count(*) total from traking tt inner join "UserRatings" ur on ur."ticketId" = tt."ticketId" where rated= true),0)
                          from traking  tt
                          inner join "UserRatings" ur on ur."ticketId" = tt."ticketId"
                      where tt.rated =true 
                      and ur.rate < 7)) nps
              ) "npsScore"
      ),
      attedants as (
        select
          u1.id,
          u1."name",
          u1."online",
          u1."profileImage",
          avg(t."waitTime") "avgWaitTime",
          avg(t."supportTime") "avgSupportTime",
          count(t."id") "tickets",
          round(coalesce(avg(ur."rate"), 0),2) "rating",
          coalesce(count(ur."id"), 0) "countRating"
        from "Users" u1
          left join traking t on t."userId" = u1.id
          left join "UserRatings" ur on ur."userId" = t."userId" and ur."ticketId" = t."ticketId"
        where u1."companyId" = ?
        group by 1, 2
        order by u1."name"
        )
        select
            (select coalesce(jsonb_build_object('counters', c.*)->>'counters', '{}')::jsonb from counters c) counters,
            (select coalesce(json_agg(a.*), '[]')::jsonb from attedants a) attendants;
    `;

    let where = 'where tt."companyId" = ?';
    const replacements: any[] = [companyId];

    if (_.has(params, "date_from")) {
      where += ` and t."createdAt" >= ?`;
      replacements.push(`${params.date_from} 00:00:00`);
    }

    if (_.has(params, "date_to")) {
      where += ` and t."createdAt" <= ?`;
      replacements.push(`${params.date_to} 23:59:59`);
    }

    if (Array.isArray(params.queueIds) && params.queueIds.length > 0) {
      const placeholders = params.queueIds.map(() => "?").join(",");
      where += ` and t."queueId" in (${placeholders})`;
      replacements.push(...params.queueIds);
    }

    replacements.push(companyId);
    replacements.push(companyId);
    replacements.push(companyId);
    replacements.push(
      _.has(params, "date_from")
        ? `${params.date_from} 00:00:00`
        : "1970-01-01 00:00:00"
    );
    replacements.push(
      _.has(params, "date_to")
        ? `${params.date_to} 23:59:59`
        : "2099-12-31 23:59:59"
    );
    replacements.push(companyId);
    replacements.push(companyId);
    replacements.push(companyId);

    const finalQuery = query.replace("-- filterPeriod", where);

    const responseData: DashboardData = await sequelize.query(finalQuery, {
      replacements,
      type: QueryTypes.SELECT,
      plain: true
    });

    await redisClient.setex(
      cacheKey,
      CACHE_EXPIRY,
      JSON.stringify(responseData)
    );

    return responseData;
  } catch (error) {
    logger.error("Erro ao buscar dados do dashboard:", error);
    throw error;
  }
}

export const clearDashboardCache = async (
  companyId: string | number
): Promise<void> => {
  try {
    let cursor = "0";
    do {
      const [newCursor, keys] = await redisClient.scan(
        cursor,
        "MATCH",
        `dashboard:${companyId}:*`,
        "COUNT",
        100
      );
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
      cursor = newCursor;
    } while (cursor !== "0");
  } catch (error) {
    logger.error("Erro ao limpar cache do dashboard:", error);
  }
};
