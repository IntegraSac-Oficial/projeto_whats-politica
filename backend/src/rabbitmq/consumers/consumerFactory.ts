import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  getConsumeChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData,
  getPrefetchForQueue,
  updateLastSuccessfulOperation
} from "../connection";

export type MessageCallback = (message: MessageData) => Promise<void>;

export type QueueType =
  | "incoming"
  | "outgoing"
  | "ack"
  | "campaign"
  | "campaignStart"
  | "schedule"
  | "maintenance";

// Configuração de retry
const MAX_RETRIES = parseInt(process.env.RABBITMQ_MAX_RETRIES || "3", 10);
const RETRY_HEADER = "x-retry-count";

// Flag para habilitar DLX (desabilitado por padrão para compatibilidade com filas existentes)
// Para habilitar: RABBITMQ_ENABLE_DLX=true (requer deletar filas existentes no RabbitMQ Management)
const ENABLE_DLX = process.env.RABBITMQ_ENABLE_DLX === "true";

// Rastrear quais filas têm DLX habilitado
const queueDLXStatus: Record<string, boolean> = {};

// Cache de filas que não suportam DLX (já existem sem DLX)
// Evita tentar criar com DLX repetidamente
const queuesWithoutDLX: Set<string> = new Set();

// Métricas por fila
const queueMetrics: Record<string, {
  processed: number;
  errors: number;
  retries: number;
  deadLettered: number;
  lastProcessedAt: Date | null;
  avgProcessingTime: number;
}> = {};

/**
 * Retorna as métricas de todas as filas
 */
export function getQueueMetrics() {
  return { ...queueMetrics };
}

/**
 * Configuração das filas
 */
const queueConfig: Record<QueueType, { name: string; routingKey: string }> = {
  incoming: {
    name: rabbitmqConfig.queueIncoming,
    routingKey: "incoming"
  },
  outgoing: {
    name: rabbitmqConfig.queueOutgoing,
    routingKey: "outgoing"
  },
  ack: {
    name: rabbitmqConfig.queueAck,
    routingKey: "ack"
  },
  campaign: {
    name: rabbitmqConfig.queueCampaign,
    routingKey: "campaign"
  },
  campaignStart: {
    name: rabbitmqConfig.queueCampaignStart,
    routingKey: "campaign.start"
  },
  schedule: {
    name: rabbitmqConfig.queueSchedule,
    routingKey: "schedule"
  },
  maintenance: {
    name: rabbitmqConfig.queueMaintenance,
    routingKey: "maintenance"
  }
};

/**
 * Inicializa métricas para uma fila
 */
function initQueueMetrics(queueType: QueueType): void {
  if (!queueMetrics[queueType]) {
    queueMetrics[queueType] = {
      processed: 0,
      errors: 0,
      retries: 0,
      deadLettered: 0,
      lastProcessedAt: null,
      avgProcessingTime: 0
    };
  }
}

/**
 * Atualiza métricas de processamento
 */
function updateProcessingMetrics(
  queueType: QueueType,
  processingTime: number
): void {
  const metrics = queueMetrics[queueType];
  if (metrics) {
    metrics.processed++;
    metrics.lastProcessedAt = new Date();
    // Média móvel exponencial
    metrics.avgProcessingTime = 
      metrics.avgProcessingTime * 0.9 + processingTime * 0.1;
  }
}

/**
 * Inicia um consumer para uma fila específica
 */
export async function startConsumer(
  queueType: QueueType,
  callback: MessageCallback
): Promise<void> {
  // Inicializar métricas
  initQueueMetrics(queueType);

  try {
    if (!(await ensureConnection())) {
      logger.error(
        `❌ Não foi possível conectar ao RabbitMQ para consumir fila: ${queueType}`
      );
      setTimeout(
        () => startConsumer(queueType, callback),
        rabbitmqConfig.retryDelay
      );
      return;
    }

    const channel = getConsumeChannel();
    if (!channel) {
      logger.error(
        `❌ Canal RabbitMQ não disponível para consumir fila: ${queueType}`
      );
      setTimeout(
        () => startConsumer(queueType, callback),
        rabbitmqConfig.retryDelay
      );
      return;
    }

    const currentQueue = queueConfig[queueType];
    if (!currentQueue) {
      logger.error(`❌ Configuração de fila não encontrada para: ${queueType}`);
      return;
    }

    // Configurar exchange principal
    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    // Configurar Dead Letter Exchange (se habilitado)
    if (ENABLE_DLX) {
      await channel.assertExchange(`${rabbitmqConfig.exchange}.dlx`, "topic", {
        durable: true
      });
    }

    // Tentar configurar fila com Dead Letter Exchange
    // Se a fila já existir sem DLX, vai falhar, então tentamos sem DLX
    let dlxEnabled = false;
    
    // Se já sabemos que esta fila não suporta DLX, criar sem DLX
    if (ENABLE_DLX && queuesWithoutDLX.has(currentQueue.name)) {
      // Fila já marcada como sem DLX - criar sem DLX
      await channel.assertQueue(currentQueue.name, { durable: true });
      logger.debug(`ℹ️ Fila ${currentQueue.name} criada sem DLX (já marcada como sem suporte)`);
    } else if (ENABLE_DLX && !queuesWithoutDLX.has(currentQueue.name)) {
      // Tentar criar com DLX diretamente
      // Se a fila não existir, será criada com DLX
      // Se a fila existir sem DLX, dará PRECONDITION_FAILED
      try {
        await channel.assertQueue(currentQueue.name, { 
          durable: true,
          arguments: {
            "x-dead-letter-exchange": `${rabbitmqConfig.exchange}.dlx`,
            "x-dead-letter-routing-key": `dead.${currentQueue.routingKey}`
          }
        });
        dlxEnabled = true;
        logger.info(`✅ Fila ${currentQueue.name} configurada com DLX`);
      } catch (dlxError: any) {
        // Se o erro for PRECONDITION_FAILED, a fila existe com configuração diferente
        if (dlxError.message?.includes("PRECONDITION_FAILED") || 
            dlxError.code === 406 ||
            dlxError.message?.includes("inequivalent arg")) {
          // Marcar que esta fila não suporta DLX para evitar tentativas futuras
          queuesWithoutDLX.add(currentQueue.name);
          logger.warn(
            `⚠️ Fila ${currentQueue.name} já existe sem DLX. Usando configuração existente. ` +
            `Para habilitar DLX, delete a fila no RabbitMQ Management e reinicie.`
          );
          // O canal foi fechado pelo erro - precisamos reconectar
          if (!(await ensureConnection())) {
            throw new Error("Falha ao reconectar após erro de DLX");
          }
          const newChannel = getConsumeChannel();
          if (!newChannel) {
            throw new Error("Canal não disponível após reconexão");
          }
          // Criar fila sem DLX (assertQueue não falha se já existir)
          await newChannel.assertQueue(currentQueue.name, { durable: true });
        } else {
          throw dlxError;
        }
      }
    } else {
      // DLX desabilitado via env
      await channel.assertQueue(currentQueue.name, { durable: true });
      logger.info(`ℹ️ Fila ${currentQueue.name} configurada sem DLX (desabilitado via env)`);
    }
    
    queueDLXStatus[queueType] = dlxEnabled;

    // Obter o canal atual (pode ter mudado após reconexão)
    const activeChannel = getConsumeChannel();
    if (!activeChannel) {
      throw new Error("Canal não disponível para configurar bindings");
    }

    // Bindings
    await activeChannel.bindQueue(
      currentQueue.name,
      rabbitmqConfig.exchange,
      currentQueue.routingKey
    );
    await activeChannel.bindQueue(
      currentQueue.name,
      rabbitmqConfig.exchange,
      `company.*.${currentQueue.routingKey}`
    );

    // Prefetch configurável por tipo de fila
    const prefetch = getPrefetchForQueue(queueType);
    await activeChannel.prefetch(prefetch);

    logger.info(
      `✅ Consumer iniciado para fila ${currentQueue.name} (prefetch: ${prefetch}, DLX: ${dlxEnabled ? 'habilitado' : 'desabilitado'})`
    );

    // Consumir mensagens
    await activeChannel.consume(currentQueue.name, async msg => {
      if (!msg) return;

      // Obter canal atual (pode mudar durante a vida do consumer)
      const ch = getConsumeChannel();
      if (!ch) {
        logger.error(`❌ Canal não disponível para processar mensagem de ${currentQueue.name}`);
        return;
      }

      const startTime = Date.now();
      const retryCount = (msg.properties.headers?.[RETRY_HEADER] || 0) as number;
      const hasDLX = queueDLXStatus[queueType] ?? false;

      try {
        const content = JSON.parse(msg.content.toString()) as MessageData;

        // Validação de campos obrigatórios
        const requiresWhatsappId = ![
          "maintenance",
          "campaignStart",
          "schedule"
        ].includes(queueType);
        const requiresCompanyId = !["maintenance"].includes(queueType);

        const missingWhatsappId =
          requiresWhatsappId &&
          (content.whatsappId === undefined || content.whatsappId === null);
        const missingCompanyId =
          requiresCompanyId &&
          (content.companyId === undefined || content.companyId === null);

        if (missingWhatsappId || missingCompanyId) {
          logger.error(
            `❌ Mensagem recebida em ${currentQueue.name} com dados incompletos: ${JSON.stringify(content)}`
          );
          // Mensagens inválidas - rejeitar (vai para DLQ se habilitado, senão descartada)
          ch.reject(msg, false);
          queueMetrics[queueType].deadLettered++;
          if (!hasDLX) {
            logger.warn(`⚠️ Mensagem descartada (DLX não habilitado para ${currentQueue.name})`);
          }
          return;
        }

        // Skip ACK de grupos
        if (queueType === "ack" && content.isGroup) {
          logger.debug(`Skipping group ACK message: ${content.messageId}`);
          ch.ack(msg);
          return;
        }

        // Processar mensagem
        await callback(content);
        
        // Sucesso - confirmar mensagem
        ch.ack(msg);
        updateLastSuccessfulOperation();
        updateProcessingMetrics(queueType, Date.now() - startTime);

      } catch (err) {
        Sentry.captureException(err);
        const errorMessage = (err as Error).message;
        queueMetrics[queueType].errors++;

        logger.error(
          `❌ Erro ao processar mensagem da fila ${currentQueue.name} (tentativa ${retryCount + 1}/${MAX_RETRIES}): ${errorMessage}`
        );

        // Mensagem mal-formada (JSON inválido) - descartar/DLQ
        if (err instanceof SyntaxError) {
          logger.error(
            `⚠️ Mensagem mal-formada na fila ${currentQueue.name}, ${hasDLX ? 'enviando para DLQ' : 'descartando'}`
          );
          ch.reject(msg, false);
          queueMetrics[queueType].deadLettered++;
          return;
        }

        // Verificar se já excedeu o número máximo de retries
        if (retryCount >= MAX_RETRIES - 1) {
          logger.error(
            `❌ Mensagem excedeu ${MAX_RETRIES} tentativas, ${hasDLX ? 'enviando para DLQ' : 'descartando'}`
          );
          ch.reject(msg, false);
          queueMetrics[queueType].deadLettered++;
          return;
        }

        // Retry com delay exponencial
        queueMetrics[queueType].retries++;
        const retryDelay = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s...

        logger.warn(
          `🔄 Reagendando mensagem de ${currentQueue.name} para retry em ${retryDelay}ms (tentativa ${retryCount + 1}/${MAX_RETRIES})`
        );

        // Republicar com contador de retry incrementado
        try {
          const content = JSON.parse(msg.content.toString());
          
          const republishSuccess = ch.publish(
            rabbitmqConfig.exchange,
            currentQueue.routingKey,
            Buffer.from(JSON.stringify(content)),
            {
              persistent: true,
              headers: {
                ...msg.properties.headers,
                [RETRY_HEADER]: retryCount + 1,
                "x-original-error": errorMessage.substring(0, 200),
                "x-retry-timestamp": new Date().toISOString()
              },
              expiration: String(retryDelay)
            }
          );

          if (!republishSuccess) {
            throw new Error("Falha ao publicar mensagem para retry (buffer cheio)");
          }

          // Aguardar confirmação do RabbitMQ antes de ack a mensagem original
          // Isso garante que a republicação foi realmente aceita
          try {
            await ch.waitForConfirms();
            // Confirmar mensagem original (já foi republicada e confirmada)
            ch.ack(msg);
            logger.debug(`✅ Mensagem republicada e confirmada para retry em ${currentQueue.name}`);
          } catch (confirmErr) {
            // Se confirmação falhar, não ack a mensagem original
            // Ela será reprocessada na próxima vez
            logger.error(
              `❌ Falha ao confirmar republicação para retry em ${currentQueue.name}: ${(confirmErr as Error).message}. Mensagem original será reprocessada.`
            );
            // NACK com requeue=true para garantir que a mensagem não seja perdida
            try {
              ch.nack(msg, false, true);
              logger.warn(`⚠️ Mensagem devolvida à fila ${currentQueue.name} para reprocessamento`);
            } catch (nackErr) {
              logger.error(`❌ Falha ao fazer NACK da mensagem: ${(nackErr as Error).message}`);
            }
            return;
          }
        } catch (republishErr) {
          logger.error(
            `❌ Erro ao republicar mensagem para retry em ${currentQueue.name}: ${(republishErr as Error).message}`
          );
          Sentry.captureException(republishErr);
          
          // Se falhar ao republicar, verificar se DLX está habilitado
          if (hasDLX) {
            // Com DLX, rejeitar vai para DLQ (não é perdida)
            ch.reject(msg, false);
            queueMetrics[queueType].deadLettered++;
            logger.warn(`⚠️ Mensagem enviada para DLQ após falha ao republicar em ${currentQueue.name}`);
          } else {
            // Sem DLX, fazer NACK com requeue para não perder a mensagem
            try {
              ch.nack(msg, false, true);
              logger.warn(
                `⚠️ Mensagem devolvida à fila ${currentQueue.name} para reprocessamento (DLX não habilitado)`
              );
            } catch (nackErr) {
              logger.error(
                `❌ Falha ao fazer NACK da mensagem em ${currentQueue.name}: ${(nackErr as Error).message}. ` +
                `Mensagem pode ser perdida!`
              );
            }
            return;
          }
        }
      }
    });

  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro crítico ao configurar consumo da fila ${queueType}: ${(err as Error).message}`
    );
    setTimeout(
      () => startConsumer(queueType, callback),
      rabbitmqConfig.retryDelay
    );
  }
}
