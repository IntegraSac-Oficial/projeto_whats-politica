import logger from "../utils/logger";
import {
  connectRabbitMQ,
  closeConnection as closeRabbitMQConnection,
  ensureConnection,
  getChannel,
  MessageData,
  isRabbitMQConnected
} from "./connection";
import { publishMessage as publishRabbitMQMessage } from "./producers/messageProducer";
import { initializeIncomingConsumer } from "./consumers/incomingConsumer";
import { initializeOutgoingConsumer } from "./consumers/outgoingConsumer";
import { initializeAckConsumer } from "./consumers/ackConsumer";
import { initializeCampaignConsumer } from "./consumers/campaignConsumer";
import { initializeCampaignStartConsumer } from "./consumers/campaignStartConsumer";
import { initializeScheduleConsumer } from "./consumers/scheduleConsumer";
import { initializeMaintenanceConsumer } from "./consumers/maintenanceConsumer";

export { MessageData };
export { publishRabbitMQMessage as publishMessage };
export { closeRabbitMQConnection as closeConnection };
export { ensureConnection, getChannel, isRabbitMQConnected, connectRabbitMQ };

let consumersInitialized = false;

export async function initializeRabbitMQ(): Promise<void> {
  try {
    const connected = await connectRabbitMQ();
    if (connected && !consumersInitialized) {
      const consumerInitializers = [
        initializeIncomingConsumer(),
        initializeOutgoingConsumer(),
        initializeAckConsumer(),
        initializeCampaignConsumer(),
        initializeCampaignStartConsumer(),
        initializeScheduleConsumer(),
        initializeMaintenanceConsumer()
      ];

      const results = await Promise.allSettled(consumerInitializers);

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          logger.error(
            `❌ Falha ao inicializar consumidor ${index}: ${result.reason}`
          );
        }
      });

      consumersInitialized = true;
    } else if (!connected) {
      logger.error(
        "❌ Falha ao conectar ao RabbitMQ. Consumidores não iniciados."
      );
    } else {
      logger.info("ℹ️ RabbitMQ já conectado e consumidores já inicializados.");
    }
  } catch (error) {
    logger.error("❌ Erro crítico durante a inicialização do RabbitMQ:", error);
  }
}

process.on("SIGINT", async () => {
  logger.info("🔌 Recebido SIGINT. Fechando conexão RabbitMQ...");
  await closeRabbitMQConnection();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  logger.info("🔌 Recebido SIGTERM. Fechando conexão RabbitMQ...");
  await closeRabbitMQConnection();
  process.exit(0);
});
