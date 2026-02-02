import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData
} from "../connection";

// Flag para habilitar DLX (deve corresponder ao consumerFactory)
const ENABLE_DLX = process.env.RABBITMQ_ENABLE_DLX === "true";

export async function publishDelayedOutgoing(
  message: MessageData,
  delayMs: number
): Promise<boolean> {
  try {
    if (!(await ensureConnection())) {
      logger.error(
        "❌ Não foi possível conectar ao RabbitMQ para publicar delayed outgoing"
      );
      return false;
    }

    const channel = getChannel();
    if (!channel) {
      logger.error(
        "❌ Canal RabbitMQ não disponível para publicar delayed outgoing"
      );
      return false;
    }

    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    // Criar fila principal com a mesma configuração do consumerFactory
    if (ENABLE_DLX) {
      try {
        await channel.assertQueue(rabbitmqConfig.queueOutgoing, {
          durable: true,
          arguments: {
            "x-dead-letter-exchange": `${rabbitmqConfig.exchange}.dlx`,
            "x-dead-letter-routing-key": "dead.outgoing"
          }
        });
      } catch (queueError: any) {
        // Se a fila já existe com configuração diferente, tentar sem DLX
        if (queueError.message?.includes("PRECONDITION_FAILED") || 
            queueError.code === 406 ||
            queueError.message?.includes("inequivalent arg")) {
          await channel.assertQueue(rabbitmqConfig.queueOutgoing, { durable: true });
        } else {
          throw queueError;
        }
      }
    } else {
      await channel.assertQueue(rabbitmqConfig.queueOutgoing, { durable: true });
    }
    await channel.bindQueue(
      rabbitmqConfig.queueOutgoing,
      rabbitmqConfig.exchange,
      "outgoing"
    );
    await channel.bindQueue(
      rabbitmqConfig.queueOutgoing,
      rabbitmqConfig.exchange,
      "company.*.outgoing"
    );

    const delayQueue = `${rabbitmqConfig.queueOutgoing}.delay`;
    await channel.assertQueue(delayQueue, {
      durable: true,
      arguments: {
        "x-dead-letter-exchange": rabbitmqConfig.exchange,
        "x-dead-letter-routing-key": "outgoing"
      }
    });
    await channel.bindQueue(
      delayQueue,
      rabbitmqConfig.exchange,
      "outgoing.delay"
    );
    await channel.bindQueue(
      delayQueue,
      rabbitmqConfig.exchange,
      "company.*.outgoing.delay"
    );

    const buffer = Buffer.from(JSON.stringify(message));
    const companyPrefix = message.companyId
      ? `company.${message.companyId}.`
      : "";
    const ok = channel.publish(
      rabbitmqConfig.exchange,
      `${companyPrefix}outgoing.delay`,
      buffer,
      { persistent: true, expiration: String(Math.max(0, delayMs || 0)) }
    );
    return ok;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro ao publicar delayed outgoing: ${(err as Error).message}`
    );
    return false;
  }
}
