import { Sequelize } from "sequelize-typescript";
import { QueryTypes } from "sequelize";
import logger from "../utils/logger";
import * as Sentry from "@sentry/node";
import { publishMessage } from "../rabbitmq";
import { Op } from "sequelize";
import Company from "../models/Company";
import cron from "node-cron";
import redisClient from "../libs/redisClient";
import { getIO } from "../libs/socket";
import sequelize from "../database";

interface ViewExistsResult {
  to_regclass: string | null;
}

interface FunctionExistsResult {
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

const checkViewExists = async (viewName: string): Promise<boolean> => {
  try {
    const result = await sequelize.query<ViewExistsResult>(
      `SELECT to_regclass('public.${viewName}')`,
      { type: QueryTypes.SELECT }
    );

    return result[0]?.to_regclass !== null;
  } catch (error) {
    logger.error(`Erro ao verificar existência da view ${viewName}:`, error);
    return false;
  }
};

const checkFunctionExists = async (functionName: string): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      logger.error(
        `Não foi possível conectar ao banco de dados para verificar a função ${functionName}`
      );
      return false;
    }

    const functionExists = await sequelize.query<FunctionExistsResult>(
      `SELECT EXISTS(
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE p.proname = '${functionName}'
        AND n.nspname = 'public'
      )`,
      { type: QueryTypes.SELECT, plain: true }
    );

    if (!functionExists || functionExists.exists === undefined) {
      logger.warn(
        `Resultado inesperado ao verificar função ${functionName}: ${JSON.stringify(
          functionExists
        )}`
      );
      return false;
    }

    return functionExists.exists;
  } catch (error) {
    logger.error(
      `Erro ao verificar existência da função ${functionName}:`,
      error
    );
    return false;
  }
};

const createRefreshAllViewsFunction = async (): Promise<boolean> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      return false;
    }

    const viewFunctions = [
      "refresh_messages_stats_mv",
      "refresh_tickets_by_channel_mv",
      "refresh_tickets_by_queue_mv",
      "refresh_tickets_by_day_mv",
      "refresh_tickets_by_hour_mv",
      "refresh_tickets_by_status_mv"
    ];

    for (const functionName of viewFunctions) {
      if (!(await checkFunctionExists(functionName))) {
        logger.error(
          `Função ${functionName} não encontrada. Não é possível criar a função de atualização geral.`
        );
        return false;
      }
    }

    await sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_all_dashboard_views()
      RETURNS void AS $$
      BEGIN
        PERFORM refresh_messages_stats_mv();
        PERFORM refresh_tickets_by_channel_mv();
        PERFORM refresh_tickets_by_queue_mv();
        PERFORM refresh_tickets_by_day_mv();
        PERFORM refresh_tickets_by_hour_mv();
        PERFORM refresh_tickets_by_status_mv();
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    return true;
  } catch (error) {
    logger.error("Erro ao criar função refresh_all_dashboard_views:", error);
    return false;
  }
};

const findActiveCompaniesWithRetry = async (
  retries = 2,
  delayMs = 3000
): Promise<Company[]> => {
  let lastError: any;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const connected = await checkDatabaseConnection();
      if (!connected) throw new Error("DB not connected");
      const companies = await Company.findAll({
        where: { status: true }, // status é boolean: true = ativa, false = desabilitada
        attributes: ["id"]
      });
      return companies;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise(res => setTimeout(res, delayMs));
        continue;
      }
    }
  }
  throw lastError;
};

const refreshView = async (
  viewName: string,
  functionName: string
): Promise<boolean> => {
  const timeoutMs = 30000;
  try {
    const functionExists = await checkFunctionExists(functionName);

    if (!functionExists) {
      logger.error(
        `Função ${functionName} não existe. Execute as migrations necessárias.`
      );
      return false;
    }

    logger.info(
      `🚀 Executando ${functionName}() para atualizar ${viewName}...`
    );
    await Promise.race([
      sequelize.query(`SELECT ${functionName}()`),
      new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(
              new Error(
                `Timeout de ${timeoutMs / 1000}s atingido para ${functionName}`
              )
            ),
          timeoutMs
        )
      )
    ]);
    logger.info(`✅ ${functionName}() executado com sucesso para ${viewName}.`);

    return true;
  } catch (error) {
    if (
      error.message &&
      (error.message.includes("connect ETIMEDOUT") ||
        error.message.includes("Connection terminated") ||
        error.message.includes("database connection failed"))
    ) {
      logger.error(
        `📛 Erro de conexão ao executar ${functionName} para ${viewName}:`,
        error.message
      );
    } else {
      logger.error(
        `📛 Erro ao atualizar view ${viewName} com ${functionName}:`,
        error
      );
    }
    Sentry.captureException(error);

    try {
      await publishMessage("maintenance", {
        type: "maintenance",
        maintenanceType: "viewRefreshError",
        timestamp: new Date(),
        error: `Erro ao atualizar view ${viewName}: ${error.message}`,
        body: `Erro ao atualizar view ${viewName}`,
        companyId: 0,
        whatsappId: 0
      });
    } catch (e) {
      logger.error(
        `📛 Erro ao publicar mensagem de erro no RabbitMQ: ${e.message}`
      );
    }

    return false;
  }
};

const refreshAllViews = async (): Promise<boolean> => {
  const masterTimeoutMs = 120000;
  let refreshSuccess = false;

  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      logger.error(
        "📛 Falha na conexão com o banco de dados ANTES de iniciar atualização de views"
      );
      return false;
    }

    let functionExists = await checkFunctionExists(
      "refresh_all_dashboard_views"
    );

    if (!functionExists) {
      logger.info(
        "🔧 Função refresh_all_dashboard_views não encontrada. Tentando criar..."
      );
      const created = await createRefreshAllViewsFunction();

      if (!created) {
        logger.info(
          "⚠️ Não foi possível criar função master. Tentando atualizar views individualmente..."
        );
        refreshSuccess = await refreshViewsIndividually();
        if (refreshSuccess) {
          await clearCacheByPatterns([
            "dashboard:extended:*",
            "messages:stats:*"
          ]);
        }
        return refreshSuccess;
      }

      functionExists = await checkFunctionExists("refresh_all_dashboard_views");
    }

    if (functionExists) {
      try {
        await Promise.race([
          sequelize.query(`SELECT refresh_all_dashboard_views()`),
          new Promise((_, reject) =>
            setTimeout(
              () =>
                reject(
                  new Error(
                    `Timeout de ${
                      masterTimeoutMs / 1000
                    }s atingido para refresh_all_dashboard_views`
                  )
                ),
              masterTimeoutMs
            )
          )
        ]);
        refreshSuccess = true;
      } catch (error) {
        refreshSuccess = false;
        if (
          error.message &&
          (error.message.includes("connect ETIMEDOUT") ||
            error.message.includes("Connection terminated") ||
            error.message.includes("database connection failed"))
        ) {
          logger.warn(
            `⚠️ Erro de conexão ao usar função master: ${error.message}. Tentando atualizar views individualmente...`
          );
        } else {
          logger.error(
            `📛 Erro ao usar função master: ${error.message}. Tentando atualizar views individualmente...`
          );
          Sentry.captureException(error);
        }
        refreshSuccess = await refreshViewsIndividually();
      }
    } else {
      logger.info(
        "ℹ️ Função master não encontrada/criada. Atualizando views individualmente..."
      );
      refreshSuccess = await refreshViewsIndividually();
    }
  } catch (error) {
    refreshSuccess = false;
    logger.error(
      "📛 Erro GERAL ao tentar atualizar todas as views materializadas:",
      error
    );
    Sentry.captureException(error);

    try {
      logger.info(
        "🔄 Tentando atualizar views individualmente após erro GERAL..."
      );
      refreshSuccess = await refreshViewsIndividually();
    } catch (individualError) {
      logger.error(
        "📛 Falha completa na atualização de views (mesmo individualmente):",
        individualError
      );
      refreshSuccess = false;
    }
  } finally {
    if (refreshSuccess) {
      await clearCacheByPatterns(["dashboard:extended:*", "messages:stats:*"]);
      try {
        const io = getIO();
        io.emit("dashboard:viewsRefreshed", { timestamp: Date.now() });
        if ((io as any)._nsps) {
          for (const nsp of (io as any)._nsps.values()) {
            try {
              nsp.emit("dashboard:viewsRefreshed", { timestamp: Date.now() });
            } catch {}
          }
        }
      } catch (e) {
        // ignora
      }
    } else {
      logger.warn("⚠️ Atualização das views falhou. Cache NÃO será limpo.");
    }
  }

  return refreshSuccess;
};

const refreshViewsIndividually = async (): Promise<boolean> => {
  const viewFunctions = [
    { view: "messages_stats_mv", func: "refresh_messages_stats_mv" },
    { view: "tickets_by_channel_mv", func: "refresh_tickets_by_channel_mv" },
    { view: "tickets_by_queue_mv", func: "refresh_tickets_by_queue_mv" },
    { view: "tickets_by_day_mv", func: "refresh_tickets_by_day_mv" },
    { view: "tickets_by_hour_mv", func: "refresh_tickets_by_hour_mv" },
    { view: "tickets_by_status_mv", func: "refresh_tickets_by_status_mv" }
  ];

  let success = true;
  let failedViews = [];

  for (const { view, func } of viewFunctions) {
    try {
      logger.info(`🔄 Atualizando view ${view}...`);
      const result = await refreshView(view, func);

      if (!result) {
        success = false;
        failedViews.push(view);
        logger.warn(`⚠️ Falha na atualização da view ${view}`);
      } else {
        logger.info(`✅ View ${view} atualizada com sucesso`);
      }
    } catch (error) {
      success = false;
      failedViews.push(view);
      logger.error(`📛 Erro ao atualizar view ${view}:`, error);
    }
  }

  if (!success) {
    logger.warn(
      `⚠️ Algumas views não puderam ser atualizadas: ${failedViews.join(", ")}`
    );
  }

  return success;
};

const clearCacheByPatterns = async (patterns: string[]): Promise<void> => {
  try {
    for (const pattern of patterns) {
      let cursor = "0";
      do {
        const [newCursor, keys] = await redisClient.scan(
          cursor,
          "MATCH",
          pattern,
          "COUNT",
          100
        );
        if (keys.length > 0) {
          await redisClient.del(...keys);
        }
        cursor = newCursor;
      } while (cursor !== "0");
    }
  } catch (error) {
    logger.error("📛 Erro ao limpar cache Redis:", error);
    Sentry.captureException(error);
  }
};

const setupViewsRefresh = async (): Promise<void> => {
  try {
    const connected = await checkDatabaseConnection();
    if (!connected) {
      logger.error(
        "📛 Falha na conexão com o banco de dados. Agendando nova tentativa em 30 minutos."
      );
      setTimeout(setupViewsRefresh, 30 * 60 * 1000);
      return;
    }

    const views = [
      "messages_stats_mv",
      "tickets_by_channel_mv",
      "tickets_by_queue_mv",
      "tickets_by_day_mv",
      "tickets_by_hour_mv",
      "tickets_by_status_mv"
    ];

    const viewResults = await Promise.all(
      views.map(async view => {
        const exists = await checkViewExists(view);
        if (!exists) {
          logger.warn(`⚠️ View ${view} não encontrada`);
        }
        return { name: view, exists };
      })
    );

    const missingViews = viewResults.filter(v => !v.exists).map(v => v.name);
    const allViewsExist = missingViews.length === 0;

    if (!allViewsExist) {
      logger.warn(
        `⚠️ Views não encontradas: ${missingViews.join(
          ", "
        )}. Agendando nova verificação em 1 hora.`
      );
      setTimeout(setupViewsRefresh, 60 * 60 * 1000);
      return;
    }

    const viewFunctions = [
      "refresh_messages_stats_mv",
      "refresh_tickets_by_channel_mv",
      "refresh_tickets_by_queue_mv",
      "refresh_tickets_by_day_mv",
      "refresh_tickets_by_hour_mv",
      "refresh_tickets_by_status_mv"
    ];

    const functionResults = await Promise.all(
      viewFunctions.map(async func => {
        const exists = await checkFunctionExists(func);
        if (!exists) {
          logger.warn(`⚠️ Função ${func} não encontrada`);
        }
        return { name: func, exists };
      })
    );

    const missingFunctions = functionResults
      .filter(f => !f.exists)
      .map(f => f.name);

    if (missingFunctions.length > 0) {
      logger.warn(`⚠️ Funções não encontradas: ${missingFunctions.join(", ")}`);
    }

    let functionExists = await checkFunctionExists(
      "refresh_all_dashboard_views"
    );

    if (!functionExists) {
      logger.info(
        "🔧 Função refresh_all_dashboard_views não encontrada. Tentando criar..."
      );

      if (missingFunctions.length > 0) {
        logger.warn(
          "⚠️ Não é possível criar função principal por falta de funções dependentes"
        );
      } else {
        const created = await createRefreshAllViewsFunction();

        if (created) {
          logger.info(
            "✅ Função refresh_all_dashboard_views criada com sucesso"
          );
          functionExists = true;
        } else {
          logger.warn(
            "⚠️ Não foi possível criar a função refresh_all_dashboard_views. Cada view será atualizada individualmente."
          );
        }
      }
    }

    cron.schedule("0 * * * *", async () => {
      logger.info("⏰ Agendando atualização de views");
      try {
        await refreshAllViews();
      } catch (error) {
        logger.error("📛 Erro no agendamento horário:", error);
      }
    });

    cron.schedule("0 0 * * *", async () => {
      logger.info("⏰ Agendamento diário: iniciando atualização de views");
      try {
        const companies = await findActiveCompaniesWithRetry(3, 5000);

        try {
          const success = await refreshAllViews();

          if (success) {
            logger.info("✅ Atualização diária de views concluída com sucesso");

            for (const company of companies) {
              try {
                await publishMessage("maintenance", {
                  type: "maintenance",
                  maintenanceType: "viewsRefreshed",
                  timestamp: new Date(),
                  body: "Views do dashboard atualizadas com sucesso",
                  companyId: company.id,
                  whatsappId: 0
                });
              } catch (e) {
                logger.error(
                  `📛 Erro ao publicar mensagem para empresa ${company.id}:`,
                  e
                );
              }
            }
          } else {
            logger.warn("⚠️ Atualização diária de views concluída com avisos");
          }
        } catch (refreshError) {
          logger.error(
            "📛 Erro na atualização completa das views:",
            refreshError
          );
          Sentry.captureException(refreshError);
          try {
            await publishMessage("maintenance", {
              type: "maintenance",
              maintenanceType: "viewRefreshError",
              timestamp: new Date(),
              error: `Erro ao atualizar views do dashboard: ${refreshError.message}`,
              body: "Erro ao atualizar views do dashboard",
              companyId: 0,
              whatsappId: 0
            });
          } catch (publishError) {
            logger.error(
              "📛 Erro ao enviar notificação de falha:",
              publishError
            );
          }
        }
      } catch (e) {
        logger.error(
          `📛 Erro ao obter lista de empresas: ${(e as any)?.message || e}`
        );
        Sentry.captureException(e);
      }
    });

    setTimeout(async () => {
      try {
        await refreshAllViews();
      } catch (e) {
        logger.error("📛 Erro na atualização inicial das views:", e);
      }
    }, 5000);
  } catch (error) {
    logger.error("📛 Erro ao configurar atualização das views:", error);
    Sentry.captureException(error);

    logger.info("🔄 Agendando nova tentativa de configuração em 1 hora");
    setTimeout(setupViewsRefresh, 60 * 60 * 1000);
  }
};

export {
  setupViewsRefresh,
  refreshAllViews,
  refreshView,
  checkFunctionExists,
  createRefreshAllViewsFunction,
  checkViewExists
};
export default setupViewsRefresh;
