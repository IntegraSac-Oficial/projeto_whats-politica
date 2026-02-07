import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData
} from "../connection";
import { ensureQueue, ensureDelayQueue } from "../queueSetup";

export async function publishDelayedCampaign(
  message: MessageData,
  delayMs: number
): Promise<boolean> {
  try {
    if (!(await ensureConnection())) {
      logger.error(
        "❌ Não foi possível conectar ao RabbitMQ para publicar delayed campaign"
      );
      return false;
    }

    const channel = getChannel();
    if (!channel) {
      logger.error(
        "❌ Canal RabbitMQ não disponível para publicar delayed campaign"
      );
      return false;
    }

    // Fase 2: declaração cacheada
    await ensureQueue(rabbitmqConfig.queueCampaign, "campaign", channel);
    await ensureDelayQueue(
      rabbitmqConfig.queueCampaignDelay,
      "campaign",
      "campaign.delay",
      channel
    );

    const buffer = Buffer.from(JSON.stringify(message));
    const companyPrefix = message.companyId
      ? `company.${message.companyId}.`
      : "";
    const ok = channel.publish(
      rabbitmqConfig.exchange,
      `${companyPrefix}campaign.delay`,
      buffer,
      { persistent: true, expiration: String(Math.max(0, delayMs || 0)) }
    );
    return ok;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro ao publicar delayed campaign: ${(err as Error).message}`
    );
    return false;
  }
}
