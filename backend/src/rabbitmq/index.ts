import logger from "../utils/logger";
import {
  connectRabbitMQ,
  closeConnection as closeRabbitMQConnection,
  ensureConnection,
  getChannel,
  getConsumeChannel,
  MessageData,
  isRabbitMQConnected,
  getConnectionMetrics,
  prefetchConfig,
  onChannelRecreated
} from "./connection";
import { publishMessage as publishRabbitMQMessage } from "./producers/messageProducer";
import { initializeIncomingConsumer } from "./consumers/incomingConsumer";
import { initializeOutgoingConsumer } from "./consumers/outgoingConsumer";
import { initializeAckConsumer } from "./consumers/ackConsumer";
import { initializeCampaignConsumer } from "./consumers/campaignConsumer";
import { initializeCampaignStartConsumer } from "./consumers/campaignStartConsumer";
import { initializeScheduleConsumer } from "./consumers/scheduleConsumer";
import { initializeMaintenanceConsumer } from "./consumers/maintenanceConsumer";
import { getQueueMetrics } from "./consumers/consumerFactory";

// Exports
export { MessageData };
export { publishRabbitMQMessage as publishMessage };
export { closeRabbitMQConnection as closeConnection };
export { ensureConnection, getChannel, getConsumeChannel, isRabbitMQConnected, connectRabbitMQ };
export { getConnectionMetrics, getQueueMetrics, prefetchConfig };

let consumersInitialized = false;
let isShuttingDown = false;
let consumersInitializing = false;

// Lista de inicializadores de consumers para reinicialização
const consumerInitializers = [
  { name: "incoming", init: initializeIncomingConsumer },
  { name: "outgoing", init: initializeOutgoingConsumer },
  { name: "ack", init: initializeAckConsumer },
  { name: "campaign", init: initializeCampaignConsumer },
  { name: "campaignStart", init: initializeCampaignStartConsumer },
  { name: "schedule", init: initializeScheduleConsumer },
  { name: "maintenance", init: initializeMaintenanceConsumer }
];

/**
 * Reinicia todos os consumers
 */
async function reinitializeConsumers(): Promise<void> {
  if (consumersInitializing || isShuttingDown) {
    logger.info("⏸️ Reinicialização de consumers ignorada (já em andamento ou shutdown)");
    return;
  }
  
  consumersInitializing = true;
  logger.info("🔄 Reinicializando todos os consumers...");
  
  const results = await Promise.allSettled(
    consumerInitializers.map(c => c.init())
  );

  results.forEach((result, index) => {
    const consumer = consumerInitializers[index];
    if (result.status === "rejected") {
      logger.error(
        `❌ Falha ao reinicializar consumer ${consumer.name}: ${result.reason}`
      );
    } else {
      logger.info(`✅ Consumer ${consumer.name} reinicializado`);
    }
  });

  const failedCount = results.filter(r => r.status === "rejected").length;
  if (failedCount > 0) {
    logger.warn(`⚠️ ${failedCount} consumer(s) falharam na reinicialização`);
  } else {
    logger.info("✅ Todos os consumers reinicializados com sucesso!");
  }
  
  consumersInitializing = false;
}

/**
 * Retorna o status completo do RabbitMQ para health check
 */
export function getRabbitMQHealth() {
  const connectionMetrics = getConnectionMetrics();
  const queueMetrics = getQueueMetrics();

  return {
    status: isRabbitMQConnected() ? "healthy" : "unhealthy",
    connection: connectionMetrics,
    queues: queueMetrics,
    prefetchConfig,
    consumersInitialized,
    timestamp: new Date().toISOString()
  };
}

/**
 * Inicializa o RabbitMQ e todos os consumers
 */
export async function initializeRabbitMQ(): Promise<void> {
  try {
    logger.info("🔌 Inicializando RabbitMQ...");
    
    // Registrar callback para reiniciar consumers quando canal for recriado
    onChannelRecreated(reinitializeConsumers);
    
    const connected = await connectRabbitMQ();
    
    if (connected && !consumersInitialized) {
      logger.info("🚀 Iniciando consumers...");
      
      consumersInitializing = true;

      const results = await Promise.allSettled(
        consumerInitializers.map(c => c.init())
      );

      results.forEach((result, index) => {
        const consumer = consumerInitializers[index];
        if (result.status === "rejected") {
          logger.error(
            `❌ Falha ao inicializar consumer ${consumer.name}: ${result.reason}`
          );
        } else {
          logger.info(`✅ Consumer ${consumer.name} inicializado`);
        }
      });

      const failedCount = results.filter(r => r.status === "rejected").length;
      if (failedCount > 0) {
        logger.warn(
          `⚠️ ${failedCount} consumer(s) falharam na inicialização`
        );
      }

      consumersInitialized = true;
      consumersInitializing = false;
      logger.info("✅ Todos os consumers do RabbitMQ inicializados");
      
    } else if (!connected) {
      logger.error(
        "❌ Falha ao conectar ao RabbitMQ. Consumidores não iniciados."
      );
    } else {
      logger.info("ℹ️ RabbitMQ já conectado e consumidores já inicializados.");
    }
  } catch (error) {
    logger.error("❌ Erro crítico durante a inicialização do RabbitMQ:", error);
    throw error;
  }
}

/**
 * Executa o shutdown gracioso
 */
async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    logger.info(`🔄 Shutdown já em andamento (${signal})`);
    return;
  }

  isShuttingDown = true;
  logger.info(`🔌 Recebido ${signal}. Iniciando shutdown gracioso...`);

  const shutdownTimeout = setTimeout(() => {
    logger.error("❌ Timeout no shutdown gracioso, forçando saída");
    process.exit(1);
  }, 30000); // 30 segundos de timeout

  try {
    await closeRabbitMQConnection();
    clearTimeout(shutdownTimeout);
    logger.info("✅ Shutdown gracioso concluído");
    process.exit(0);
  } catch (err) {
    clearTimeout(shutdownTimeout);
    logger.error(`❌ Erro durante shutdown: ${(err as Error).message}`);
    process.exit(1);
  }
}

// Handlers de shutdown
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// Handler para erros não capturados específicos do RabbitMQ
process.on("uncaughtException", (err) => {
  if (err.message?.includes("RabbitMQ") || err.message?.includes("amqp")) {
    logger.error(`❌ Exceção não capturada do RabbitMQ: ${err.message}`);
    // Não fazer exit aqui, deixar a reconexão automática tentar
  }
});
