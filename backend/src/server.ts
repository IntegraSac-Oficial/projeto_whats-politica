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
import sequelize from "./database";
import { initUserMonitorQueues } from "./userMonitor";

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
  } catch (error) {
    logger.error(`❌ Erro ao iniciar o servidor: ${(error as Error).message}`);
    if (server) {
      server.close();
    }
    process.exit(1);
  }
})();
