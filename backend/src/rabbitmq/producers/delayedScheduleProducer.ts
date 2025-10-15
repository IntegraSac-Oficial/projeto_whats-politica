import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData
} from "../connection";

export async function publishDelayedSchedule(
  message: MessageData,
  delayMs: number
): Promise<boolean> {
  try {
    if (!(await ensureConnection())) {
      logger.error(
        "❌ Não foi possível conectar ao RabbitMQ para publicar delayed schedule"
      );
      return false;
    }

    const channel = getChannel();
    if (!channel) {
      logger.error(
        "❌ Canal RabbitMQ não disponível para publicar delayed schedule"
      );
      return false;
    }

    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    await channel.assertQueue(rabbitmqConfig.queueSchedule, { durable: true });
    await channel.bindQueue(
      rabbitmqConfig.queueSchedule,
      rabbitmqConfig.exchange,
      "schedule"
    );
    await channel.bindQueue(
      rabbitmqConfig.queueSchedule,
      rabbitmqConfig.exchange,
      "company.*.schedule"
    );

    const delayQueue = `${rabbitmqConfig.queueSchedule}.delay`;
    await channel.assertQueue(delayQueue, {
      durable: true,
      arguments: {
        "x-dead-letter-exchange": rabbitmqConfig.exchange,
        "x-dead-letter-routing-key": "schedule"
      }
    });
    await channel.bindQueue(
      delayQueue,
      rabbitmqConfig.exchange,
      "schedule.delay"
    );
    await channel.bindQueue(
      delayQueue,
      rabbitmqConfig.exchange,
      "company.*.schedule.delay"
    );

    const buffer = Buffer.from(JSON.stringify(message));
    const companyPrefix = message.companyId
      ? `company.${message.companyId}.`
      : "";
    const ok = channel.publish(
      rabbitmqConfig.exchange,
      `${companyPrefix}schedule.delay`,
      buffer,
      { persistent: true, expiration: String(Math.max(0, delayMs || 0)) }
    );
    return ok;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro ao publicar delayed schedule: ${(err as Error).message}`
    );
    return false;
  }
}
