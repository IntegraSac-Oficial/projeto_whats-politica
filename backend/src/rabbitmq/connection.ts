import * as amqp from "amqplib";
import * as Sentry from "@sentry/node";
import logger from "../utils/logger";

const queuePrefix = process.env.RABBITMQ_QUEUE_PREFIX || "onticket";

export const rabbitmqConfig = {
  uri: process.env.RABBITMQ_URI || "amqp://admin:123456@localhost:5672",
  exchange: process.env.RABBITMQ_EXCHANGE || "messages",
  queueIncoming: `${queuePrefix}.incoming`,
  queueOutgoing: `${queuePrefix}.outgoing`,
  queueAck: `${queuePrefix}.ack`,
  queueCampaign: `${queuePrefix}.campaign`,
  queueCampaignStart: `${queuePrefix}.campaign.start`,
  queueMaintenance: `${queuePrefix}.maintenance`,
  queueCampaignDelay: `${queuePrefix}.campaign.delay`,
  queueSchedule: `${queuePrefix}.schedule`,
  retryDelay: parseInt(process.env.RABBITMQ_RETRY_DELAY || "3000", 10)
};

export interface MessageData {
  id?: string;
  whatsappId: number;
  companyId: number;
  contactId?: number;
  type:
    | "incoming"
    | "outgoing"
    | "ack"
    | "campaign"
    | "maintenance"
    | "campaign.start"
    | "schedule";
  body: string;
  mediaUrl?: string;
  timestamp: Date;
  status?: string;
  ticketId?: number;
  ack?: number;
  messageId?: string;
  isGroup?: boolean;
  groupContact?: any;
  originalMessage?: any;
  campaignId?: number;
  campaignShippingId?: number;
  scheduleId?: number;
  remoteJid?: string;
  maintenanceType?:
    | "deleteAllContacts"
    | "bulkOperation"
    | "refreshDashboardViews"
    | "viewRefreshError"
    | "viewNotFound"
    | "viewsRefreshed"
    | "invalidateDiskUsageCache"
    | "contactImport";
  userId?: number;
  error?: string;
  stage?: "confirmation" | "main";
  // Campos específicos para contactImport
  contactListId?: number;
  filePath?: string;
  fileName?: string;
  options?: {
    validateNumbers?: boolean;
    batchSize?: number;
  };
}

let connection: amqp.Connection | null = null;
let channel: amqp.Channel | null = null;
let reconnectAttempts = 0;
let reconnecting = false;
let rabbitMQConnected = false;

export function getChannel(): amqp.Channel | null {
  return channel;
}

export function isRabbitMQConnected(): boolean {
  return rabbitMQConnected;
}

async function handleReconnectInternal() {
  if (reconnecting) return;

  reconnecting = true;
  rabbitMQConnected = false;

  if (reconnectAttempts >= 5) {
    logger.error(
      `❌ Falha após 5 tentativas de reconexão ao RabbitMQ. Desistindo.`
    );
    reconnecting = false;
    return;
  }

  reconnectAttempts++;
  logger.warn(`🔄 Tentando reconectar ao RabbitMQ (${reconnectAttempts}/5)...`);

  setTimeout(async () => {
    try {
      if (channel) {
        try {
          await channel.close();
        } catch (err) {
          /* ignore */
        }
      }

      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          /* ignore */
        }
      }

      connection = null;
      channel = null;
      rabbitMQConnected = false;

      await connectRabbitMQ();
      reconnecting = false;
    } catch (err) {
      logger.error(
        `❌ Erro ao reconectar ao RabbitMQ: ${(err as Error).message}`
      );
      reconnecting = false;
      setTimeout(() => handleReconnectInternal(), 5000);
    }
  }, 5000);
}

export async function connectRabbitMQ(): Promise<boolean> {
  try {
    if (!rabbitmqConfig.uri) {
      logger.warn(
        "⚠️ RABBITMQ_URI não configurado. Ignorando conexão com RabbitMQ."
      );
      return false;
    }

    if (connection && channel) {
      return true;
    }

    rabbitMQConnected = false;

    connection = await amqp.connect(rabbitmqConfig.uri);
    logger.info("✅ Conectado ao RabbitMQ com sucesso!");

    connection.on("error", err => {
      Sentry.captureException(err);
      logger.error(`❌ Erro na conexão RabbitMQ: ${err.message}`);
      handleReconnectInternal();
    });

    connection.on("close", () => {
      logger.warn("⚠️ Conexão RabbitMQ fechada. Tentando reconectar...");
      channel = null;
      handleReconnectInternal();
    });

    channel = await connection.createChannel();

    channel.on("error", err => {
      Sentry.captureException(err);
      logger.error(`❌ Erro no canal RabbitMQ: ${err.message}`);
      rabbitMQConnected = false;
    });

    channel.on("close", () => {
      logger.warn("⚠️ Canal RabbitMQ fechado");
      rabbitMQConnected = false;
    });

    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    reconnectAttempts = 0;
    rabbitMQConnected = true;
    return true;
  } catch (err) {
    Sentry.captureException(err);
    logger.error(`❌ Erro ao conectar ao RabbitMQ: ${(err as Error).message}`);
    rabbitMQConnected = false;
    handleReconnectInternal();
    return false;
  }
}

export async function ensureConnection(): Promise<boolean> {
  if (!connection || !channel) {
    return connectRabbitMQ();
  }
  return true;
}

export async function closeConnection(): Promise<void> {
  try {
    reconnecting = true;
    rabbitMQConnected = false;
    if (channel) {
      try {
        await channel.close();
        logger.warn("🔌 Canal RabbitMQ fechado com sucesso (manual)");
      } catch (chErr) {
        Sentry.captureException(chErr);
        logger.error(
          `❌ Erro ao fechar canal RabbitMQ (manual): ${
            (chErr as Error).message
          }`
        );
      }
      channel = null;
    }

    if (connection) {
      try {
        await connection.close();
        logger.warn("🔌 Conexão RabbitMQ fechada com sucesso (manual)");
      } catch (connErr) {
        Sentry.captureException(connErr);
        logger.error(
          `❌ Erro ao fechar conexão RabbitMQ (manual): ${
            (connErr as Error).message
          }`
        );
      }
      connection = null;
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro inesperado ao fechar conexão com RabbitMQ: ${
        (err as Error).message
      }`
    );
  } finally {
    channel = null;
    connection = null;
    reconnecting = false;
  }
}

export function isJidGroup(jid?: string): boolean {
  if (!jid) return false;
  return jid.endsWith("@g.us");
}
