import "dotenv/config";
import gracefulShutdown from "http-graceful-shutdown";
import app from "./app";
import { initIO } from "./libs/socket";
import logger from "./utils/logger";
import { StartAllWhatsAppsSessions } from "./services/WbotServices/StartAllWhatsAppsSessions";
import Company from "./models/Company";
import redisClient from "./libs/redisClient";
import { startQueueProcess } from "./queues";
import * as RabbitMQModule from "./rabbitmq";
import setupViewsRefresh from "./jobs/DashboardViewsRefreshJob";
import { scheduleDiskUsageCacheUpdate } from "./jobs/UpdateDiskUsageCacheJob";
import { FlowExecutionCleanupJob } from "./jobs/FlowExecutionCleanupJob";
import PreExpirationNotificationJob from "./jobs/PreExpirationNotificationJob";
import BirthdayNotificationJob from "./jobs/BirthdayNotificationJob";
import sequelize from "./database";
import { initUserMonitorQueues } from "./userMonitor";
import cron from "node-cron";

process.on("uncaughtException", err => {
  logger.error(`${new Date().toUTCString()} uncaughtException:`, err.message);
  logger.error(err.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason, p) => {
  logger.error(`${new Date().toUTCString()} unhandledRejection:`, reason, p);
  process.exit(1);
});

let server;

(async () => {
  try {
  await redisClient.ping();
    logger.info("✅ Conectado ao Redis com sucesso");

    await sequelize.authenticate();
    logger.info("✅ Conectado ao PostgreSQL com sucesso");

    await RabbitMQModule.initializeRabbitMQ();
    if (!RabbitMQModule.isRabbitMQConnected()) {
      logger.error(
        "❌ Falha ao conectar ao RabbitMQ. O servidor não será iniciado."
      );
      process.exit(1);
    }

    server = app.listen(process.env.PORT, () => {
      logger.info(`🚀 Backend iniciado na porta: ${process.env.PORT}`);
    });

    initIO(server);

    gracefulShutdown(server);

    const companies = await Company.findAll({
      where: { status: true },
      attributes: ["id"]
    });

    const whatsappPromises = companies.map(c =>
      StartAllWhatsAppsSessions(c.id)
    );
    await Promise.all(whatsappPromises);

    await startQueueProcess();
    await initUserMonitorQueues();

    await setupViewsRefresh().catch(err => {
      logger.error(
        `Erro ao inicializar o job de atualização das views do dashboard: ${err}`
      );
    });

    scheduleDiskUsageCacheUpdate();

    // Setup FlowExecution cleanup job (runs every hour)
    cron.schedule("0 * * * *", async () => {
      logger.info("⏰ Executando cleanup job de FlowExecution...");
      try {
        await FlowExecutionCleanupJob.run();
      } catch (error) {
        logger.error("❌ Erro no cleanup job de FlowExecution:", error);
      }
    });
    logger.info("✅ Cleanup job de FlowExecution agendado (executa a cada hora)");

    // Setup pre-expiration notification job (runs daily at 09:00)
    cron.schedule("0 9 * * *", async () => {
      logger.info("⏰ Executando job de notificação pré-expiração...");
      try {
        await PreExpirationNotificationJob.run();
      } catch (error) {
        logger.error("❌ Erro no job de notificação pré-expiração:", error);
      }
    });
    logger.info("✅ Job de notificação pré-expiração agendado (executa diariamente às 09:00)");

    // Setup birthday notification job (runs daily at 08:00)
    cron.schedule("0 8 * * *", async () => {
      logger.info("⏰ Executando job de notificação de aniversário...");
      try {
        await BirthdayNotificationJob.run();
      } catch (error) {
        logger.error("❌ Erro no job de notificação de aniversário:", error);
      }
    });
    logger.info("✅ Job de notificação de aniversário agendado (executa diariamente às 08:00)");

    // Run cleanup job once on startup (after 5 minutes)
    setTimeout(async () => {
      try {
        logger.info("🔄 Executando cleanup inicial de FlowExecution...");
        await FlowExecutionCleanupJob.run();
      } catch (error) {
        logger.error("❌ Erro no cleanup inicial de FlowExecution:", error);
      }
    }, 5 * 60 * 1000); // 5 minutes

  } catch (error) {
    logger.error(`❌ Erro ao iniciar o servidor: ${(error as Error).message}`);
    if (server) {
      server.close();
    }
    process.exit(1);
  }
})();
