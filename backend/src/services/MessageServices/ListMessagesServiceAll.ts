import { Op } from "sequelize";
import Message from "../../models/Message";

import { Sequelize } from "sequelize-typescript";
import { QueryTypes } from "sequelize";
import { differenceInDays, parseISO, format } from "date-fns";
import logger from "../../utils/logger";
import redisClient from "../../libs/redisClient";
import { publishMessage } from "../../rabbitmq";

const dbConfig = require("../../config/database");
const sequelize = new Sequelize(dbConfig);

const CACHE_TTL = 60 * 10;
const REFRESH_VIEW_INTERVAL = 1000 * 60 * 60;

interface Request {
  companyId: number;
  fromMe?: boolean;
  dateStart?: string;
  dateEnd?: string;
}

interface Response {
  count: number;
  byMonth?: Record<string, number>;
}

interface ViewExistsResult {
  to_regclass: string | null;
}

interface MessageCountResult {
  count: string | number | null;
}

interface MonthlyDataResult {
  month: string;
  count: string | number;
}

interface ViewExistsAlternativeResult {
  exists: boolean;
}

const checkDatabaseConnection = async (): Promise<boolean> => {
  try {
    await sequelize.authenticate();
    return true;
  } catch (error) {
    return false;
  }
};

const checkMaterializedViewExists = async (): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      return false;
    }

    const result = await sequelize.query<ViewExistsResult>(
      `SELECT to_regclass('public.messages_stats_mv')`,
      { type: QueryTypes.SELECT }
    );

    return result[0]?.to_regclass !== null;
  } catch (error) {
    logger.error("Erro ao verificar existência da view materializada:", error);
    return false;
  }
};

const checkMaterializedViewExistsAlternative = async (): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      return false;
    }

    const result = await sequelize.query<ViewExistsAlternativeResult>(
      `SELECT EXISTS (
        SELECT FROM pg_catalog.pg_class 
        WHERE relname = 'messages_stats_mv' 
        AND relkind = 'm'
      )`,
      { type: QueryTypes.SELECT, plain: true }
    );

    return result.exists === true;
  } catch (error) {
    return false;
  }
};

const checkFunctionExists = async (): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      logger.error(
        "Não foi possível conectar ao banco de dados para verificar a função refresh_messages_stats_mv"
      );
      return false;
    }

    const result = await sequelize.query<ViewExistsAlternativeResult>(
      `SELECT EXISTS(
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE p.proname = 'refresh_messages_stats_mv'
        AND n.nspname = 'public'
      )`,
      { type: QueryTypes.SELECT, plain: true }
    );

    if (!result || result.exists === undefined) {
      logger.warn(
        `Resultado inesperado ao verificar função refresh_messages_stats_mv: ${JSON.stringify(
          result
        )}`
      );
      return false;
    }

    return result.exists === true;
  } catch (error) {
    logger.error(
      "Erro ao verificar existência da função refresh_messages_stats_mv:",
      error
    );
    return false;
  }
};

const refreshMaterializedView = async (): Promise<boolean> => {
  try {
    logger.info("🔄 Iniciando atualização da view materializada de mensagens");

    const connected = await checkDatabaseConnection();
    if (!connected) {
      logger.error(
        "📛 Falha na conexão com o banco de dados durante atualização da view de mensagens"
      );
      return false;
    }

    const viewExists = await checkMaterializedViewExists();

    if (!viewExists) {
      const altViewExists = await checkMaterializedViewExistsAlternative();
      if (!altViewExists) {
        logger.error("📛 View messages_stats_mv não existe no banco de dados");
        return false;
      }
    }

    const functionExists = await checkFunctionExists();
    if (!functionExists) {
      logger.error(
        "📛 Função refresh_messages_stats_mv não existe. Execute as migrations necessárias."
      );
      return false;
    }

    try {
      await Promise.race([
        sequelize.query(`SELECT refresh_messages_stats_mv()`),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Timeout ao atualizar view de mensagens")),
            30000
          )
        )
      ]);

      await redisClient.set(
        "messages_stats_mv:last_refresh",
        Date.now().toString()
      );
      logger.info("✅ View materializada de mensagens atualizada com sucesso");
      return true;
    } catch (timeoutError) {
      logger.error(
        `📛 Timeout ou erro na atualização da view: ${timeoutError.message}`
      );
      return false;
    }
  } catch (error) {
    logger.error(
      "📛 Erro ao atualizar view materializada de mensagens:",
      error
    );
    return false;
  }
};

const createMaterializedViewIfNotExists = async (): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      return false;
    }

    let viewExists = await checkMaterializedViewExists();
    if (!viewExists) {
      viewExists = await checkMaterializedViewExistsAlternative();
    }

    if (viewExists) {
      return true;
    }

    const messagesTableResult = await sequelize.query<ViewExistsResult>(
      `SELECT to_regclass('public."Messages"')`,
      { type: QueryTypes.SELECT }
    );

    const ticketsTableResult = await sequelize.query<ViewExistsResult>(
      `SELECT to_regclass('public."Tickets"')`,
      { type: QueryTypes.SELECT }
    );

    if (
      !messagesTableResult[0]?.to_regclass ||
      !ticketsTableResult[0]?.to_regclass
    ) {
      logger.error(
        "Tabelas necessárias não encontradas. Impossível criar view materializada."
      );
      return false;
    }

    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_companyid_fromme_createdat ON "Messages" ("companyId", "fromMe", "createdAt");
      CREATE INDEX IF NOT EXISTS idx_tickets_id_isgroup ON "Tickets" (id, "isGroup");
    `);

    await sequelize.query(`
      DROP MATERIALIZED VIEW IF EXISTS messages_stats_mv;
      DROP FUNCTION IF EXISTS refresh_messages_stats_mv();
    `);

    await sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_messages_stats_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY messages_stats_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await sequelize.query(`
      CREATE MATERIALIZED VIEW messages_stats_mv AS
      SELECT 
        m."companyId",
        m."fromMe",
        TO_CHAR(m."createdAt", 'YYYY-MM-DD') as date,
        TO_CHAR(m."createdAt", 'YYYY-MM') as month,
        COUNT(*) as message_count
      FROM "Messages" m
      INNER JOIN "Tickets" t ON m."ticketId" = t.id
      WHERE t."isGroup" = false
      GROUP BY 
        m."companyId",
        m."fromMe",
        TO_CHAR(m."createdAt", 'YYYY-MM-DD'),
        TO_CHAR(m."createdAt", 'YYYY-MM')
      WITH NO DATA;
    `);

    await sequelize.query(`
      CREATE UNIQUE INDEX idx_messages_stats_mv_unique ON messages_stats_mv ("companyId", "fromMe", date, month);
      CREATE INDEX idx_messages_stats_mv_company_fromme ON messages_stats_mv ("companyId", "fromMe");
      CREATE INDEX idx_messages_stats_mv_date ON messages_stats_mv (date);
      CREATE INDEX idx_messages_stats_mv_month ON messages_stats_mv (month);
    `);

    await sequelize.query(`
      REFRESH MATERIALIZED VIEW messages_stats_mv;
    `);

    return true;
  } catch (error) {
    return false;
  }
};

const ensureViewIsUpdated = async (): Promise<void> => {
  try {
    const lastRefresh = await redisClient.get("messages_stats_mv:last_refresh");
    const now = Date.now();

    if (
      !lastRefresh ||
      now - parseInt(lastRefresh, 10) > REFRESH_VIEW_INTERVAL
    ) {
      await refreshMaterializedView();
    }
  } catch (error) {
    logger.error("Erro ao verificar status da view materializada:", error);
  }
};

const queryUsingMaterializedView = async (
  companyId: number,
  fromMe: boolean | undefined,
  dateStart?: string,
  dateEnd?: string
): Promise<Response> => {
  let response: Response = { count: 0 };

  const shouldAggregateByMonth =
    dateStart &&
    dateEnd &&
    differenceInDays(parseISO(dateEnd), parseISO(dateStart)) > 31;

  try {
    const fromMeCondition =
      typeof fromMe !== "undefined" ? `AND "fromMe" = :fromMe` : "";

    let query = `
      SELECT SUM(message_count) as count 
      FROM messages_stats_mv 
      WHERE "companyId" = :companyId 
      ${fromMeCondition}
    `;

    const replacements: any = { companyId };

    if (typeof fromMe !== "undefined") {
      replacements.fromMe = fromMe;
    }

    if (dateStart && dateEnd) {
      query += ` AND date BETWEEN :startDate AND :endDate`;
      replacements.startDate = format(parseISO(dateStart), "yyyy-MM-dd");
      replacements.endDate = format(parseISO(dateEnd), "yyyy-MM-dd");
    }

    const countResult = await sequelize.query<MessageCountResult>(query, {
      replacements,
      type: QueryTypes.SELECT
    });

    response.count = countResult[0]?.count
      ? parseInt(String(countResult[0].count), 10)
      : 0;

    if (shouldAggregateByMonth && dateStart && dateEnd) {
      const monthlyQuery = `
        SELECT 
          month,
          SUM(message_count) as count 
        FROM messages_stats_mv 
        WHERE "companyId" = :companyId 
        ${fromMeCondition}
        AND date BETWEEN :startDate AND :endDate
        GROUP BY month
        ORDER BY month
      `;

      const monthlyData = await sequelize.query<MonthlyDataResult>(
        monthlyQuery,
        {
          replacements,
          type: QueryTypes.SELECT
        }
      );

      if (monthlyData.length > 0) {
        response.byMonth = {};
        monthlyData.forEach((item: MonthlyDataResult) => {
          response.byMonth[item.month] = parseInt(String(item.count), 10);
        });
      }
    }

    return response;
  } catch (error) {
    logger.error("Erro ao consultar view materializada:", error);
    throw error;
  }
};

const queryUsingOriginalTable = async (
  companyId: number,
  fromMe: boolean | undefined,
  dateStart?: string,
  dateEnd?: string
): Promise<Response> => {
  let response: Response = { count: 0 };

  try {
    const whereClause: any = { companyId };

    if (typeof fromMe !== "undefined") {
      whereClause.fromMe = fromMe;
    }

    if (dateStart && dateEnd) {
      whereClause.createdAt = {
        [Op.between]: [`${dateStart} 00:00:00`, `${dateEnd} 23:59:59`]
      };
    }

    const count = await Message.count({ where: whereClause });
    response.count = count;

    const shouldAggregateByMonth =
      dateStart &&
      dateEnd &&
      differenceInDays(parseISO(dateEnd), parseISO(dateStart)) > 31;

    if (shouldAggregateByMonth && dateStart && dateEnd) {
      const monthlyQuery = `
        SELECT 
          TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
          COUNT(*) as count
        FROM "Messages"
        WHERE "companyId" = :companyId
        ${typeof fromMe !== "undefined" ? 'AND "fromMe" = :fromMe' : ""}
        AND "createdAt" BETWEEN :startDate AND :endDate
        GROUP BY TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM')
        ORDER BY month
      `;

      const replacements: any = {
        companyId,
        startDate: `${dateStart} 00:00:00`,
        endDate: `${dateEnd} 23:59:59`
      };

      if (typeof fromMe !== "undefined") {
        replacements.fromMe = fromMe;
      }

      const monthlyData = await sequelize.query(monthlyQuery, {
        replacements,
        type: QueryTypes.SELECT
      });

      if (monthlyData.length > 0) {
        response.byMonth = {};
        monthlyData.forEach((item: { month: string; count: string }) => {
          response.byMonth[item.month] = parseInt(item.count, 10);
        });
      }
    }

    return response;
  } catch (error) {
    logger.error("Erro ao consultar tabela original:", error);
    throw error;
  }
};

const ListMessagesServiceAll = async ({
  companyId,
  fromMe,
  dateStart,
  dateEnd
}: Request): Promise<Response> => {
  try {
    const created = await createMaterializedViewIfNotExists();

    if (created) {
      await ensureViewIsUpdated();
    }

    const cacheKey = `messages:stats:${companyId}:${fromMe}:${
      dateStart || "all"
    }:${dateEnd || "all"}`;

    const cachedResult = await redisClient.get(cacheKey);
    if (cachedResult) {
      return JSON.parse(cachedResult);
    }

    let viewExists = await checkMaterializedViewExists();

    if (!viewExists) {
      viewExists = await checkMaterializedViewExistsAlternative();
    }

    let response: Response;

    if (viewExists) {
      try {
        response = await queryUsingMaterializedView(
          companyId,
          fromMe,
          dateStart,
          dateEnd
        );
      } catch (viewError) {
        response = await queryUsingOriginalTable(
          companyId,
          fromMe,
          dateStart,
          dateEnd
        );
      }
    } else {
      response = await queryUsingOriginalTable(
        companyId,
        fromMe,
        dateStart,
        dateEnd
      );
    }

    await redisClient.set(cacheKey, JSON.stringify(response), "EX", CACHE_TTL);

    return response;
  } catch (error) {
    if (error.message && error.message.includes("does not exist")) {
      await publishMessage("maintenance", {
        type: "maintenance",
        maintenanceType: "viewNotFound",
        timestamp: new Date(),
        error:
          "View materializada não encontrada. Execute as migrations mais recentes.",
        body: "View materializada não encontrada",
        companyId,
        whatsappId: 0
      });
    }

    return { count: 0 };
  }
};

export {
  refreshMaterializedView,
  checkMaterializedViewExists,
  checkMaterializedViewExistsAlternative,
  createMaterializedViewIfNotExists,
  checkDatabaseConnection,
  checkFunctionExists
};
export default ListMessagesServiceAll;
