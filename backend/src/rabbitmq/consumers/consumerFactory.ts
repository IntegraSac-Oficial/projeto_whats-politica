import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData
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

export async function startConsumer(
  queueType: QueueType,
  callback: MessageCallback
): Promise<void> {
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

    const channel = getChannel();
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

    const queueConfig = {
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

    const currentQueue = queueConfig[queueType];
    if (!currentQueue) {
      logger.error(`❌ Configuração de fila não encontrada para: ${queueType}`);
      return;
    }

    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });
    await channel.assertQueue(currentQueue.name, { durable: true });
    await channel.bindQueue(
      currentQueue.name,
      rabbitmqConfig.exchange,
      currentQueue.routingKey
    );
    await channel.bindQueue(
      currentQueue.name,
      rabbitmqConfig.exchange,
      `company.*.${currentQueue.routingKey}`
    );

    await channel.prefetch(1);

    await channel.consume(currentQueue.name, async msg => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString()) as MessageData;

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
              `❌ Mensagem recebida em ${
                currentQueue.name
              } com dados incompletos: ${JSON.stringify(content)}`
            );
            channel.ack(msg);
            return;
          }

          if (queueType === "ack" && content.isGroup) {
            logger.info(`Skipping group ACK message: ${content.messageId}`);
            channel.ack(msg);
            return;
          }

          await callback(content);
          channel.ack(msg);
        } catch (err) {
          Sentry.captureException(err);
          const errorMessage = (err as Error).message;
          logger.error(
            `❌ Erro ao processar mensagem da fila ${currentQueue.name}: ${errorMessage}`
          );

          if (err instanceof SyntaxError) {
            logger.error(
              `⚠️ Mensagem mal-formada na fila ${
                currentQueue.name
              }, removendo da fila: ${msg.content.toString()}`
            );
            channel.ack(msg);
          } else {
            logger.warn(
              `NACKing message from ${currentQueue.name} for re-processing.`
            );
            channel.nack(msg, false, true);
          }
        }
      }
    });
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro crítico ao configurar consumo da fila ${queueType}: ${
        (err as Error).message
      }`
    );
    setTimeout(
      () => startConsumer(queueType, callback),
      rabbitmqConfig.retryDelay
    );
  }
}
