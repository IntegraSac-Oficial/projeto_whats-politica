import * as Sentry from "@sentry/node";
import logger from "../../utils/logger";
import {
  getChannel,
  ensureConnection,
  rabbitmqConfig,
  MessageData,
  isJidGroup,
  updateLastSuccessfulOperation
} from "../connection";

// Flag para habilitar DLX (deve corresponder ao consumerFactory)
const ENABLE_DLX = process.env.RABBITMQ_ENABLE_DLX === "true";

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 200;

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function publishMessage(
  routingKey: "incoming" | "outgoing" | "ack" | "campaign" | "maintenance",
  message: MessageData,
  attempt = 1
): Promise<boolean> {
  try {
    if (routingKey === "ack" && message.isGroup) {
      const isGroup =
        message.isGroup || (message.remoteJid && isJidGroup(message.remoteJid));

      if (isGroup) {
        return true;
      }
    }

    if (!(await ensureConnection())) {
      logger.error(
        `❌ Não foi possível conectar ao RabbitMQ para publicar mensagem: ${routingKey}`
      );
      return false;
    }

    const channel = getChannel();
    if (!channel) {
      logger.error(
        `❌ Canal RabbitMQ não disponível para publicar mensagem: ${routingKey}`
      );
      return false;
    }

    if (routingKey === "ack") {
      if (!message.messageId) {
        logger.error(
          `❌ Mensagem ack sem messageId: ${JSON.stringify(message)}`
        );
        return false;
      }
    }

    if (routingKey === "incoming" || routingKey === "outgoing") {
      if (message.isGroup) {
        if (
          message.remoteJid &&
          !message.remoteJid.includes("@g.us") &&
          message.remoteJid.includes("@")
        ) {
          message.remoteJid = message.remoteJid.replace("@c.us", "@g.us");
        }
      }
    }

    if (message.originalMessage) {
      try {
        delete message.originalMessage._data;

        if (message.isGroup) {
          if (
            message.originalMessage.key &&
            message.originalMessage.key.participant
          ) {
            if (!message.originalMessage.key.participant.includes("@")) {
              message.originalMessage.key.participant += "@s.whatsapp.net";
            }
          }
        }
      } catch (cleanError) {
        logger.warn(
          `⚠️  Falha ao limpar _data da mensagem original, substituindo: ${
            (cleanError as Error).message
          }`
        );
        message.originalMessage = {
          info: "Removido devido a erro de serialização"
        };
      }
    }

    let messageBuffer;
    try {
      messageBuffer = Buffer.from(JSON.stringify(message));
    } catch (jsonError) {
      logger.error(
        `❌ Erro ao serializar mensagem para ${routingKey}: ${
          (jsonError as Error).message
        }`
      );
      Sentry.captureException(jsonError);
      const simplifiedMessage = {
        ...message,
        originalMessage: undefined,
        error: "Mensagem original removida devido a erro de serialização"
      };
      messageBuffer = Buffer.from(JSON.stringify(simplifiedMessage));
    }

    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    let queueNameToPublish = "";
    let baseRouting = routingKey;
    switch (routingKey) {
      case "incoming":
        queueNameToPublish = rabbitmqConfig.queueIncoming;
        break;
      case "outgoing":
        queueNameToPublish = rabbitmqConfig.queueOutgoing;
        break;
      case "ack":
        queueNameToPublish = rabbitmqConfig.queueAck;
        break;
      case "campaign":
        queueNameToPublish = rabbitmqConfig.queueCampaign;
        break;
      case "maintenance":
        queueNameToPublish = rabbitmqConfig.queueMaintenance;
        break;
      default:
        throw new Error(`Routing key desconhecida: ${routingKey}`);
    }

    // Criar fila com a mesma configuração do consumerFactory
    // Se DLX estiver habilitado, criar com DLX; caso contrário, sem DLX
    if (ENABLE_DLX) {
      try {
        await channel.assertQueue(queueNameToPublish, {
          durable: true,
          arguments: {
            "x-dead-letter-exchange": `${rabbitmqConfig.exchange}.dlx`,
            "x-dead-letter-routing-key": `dead.${baseRouting}`
          }
        });
      } catch (queueError: any) {
        // Se a fila já existe com configuração diferente, tentar sem DLX
        if (queueError.message?.includes("PRECONDITION_FAILED") || 
            queueError.code === 406 ||
            queueError.message?.includes("inequivalent arg")) {
          // Fila existe com configuração diferente - usar configuração existente
          await channel.assertQueue(queueNameToPublish, { durable: true });
        } else {
          throw queueError;
        }
      }
    } else {
      await channel.assertQueue(queueNameToPublish, { durable: true });
    }
    await channel.bindQueue(
      queueNameToPublish,
      rabbitmqConfig.exchange,
      `${baseRouting}`
    );
    await channel.bindQueue(
      queueNameToPublish,
      rabbitmqConfig.exchange,
      `company.*.${baseRouting}`
    );

    const companyPrefix = message.companyId
      ? `company.${message.companyId}.`
      : "";
    const rk = `${companyPrefix}${baseRouting}`;
    
    // Publicar mensagem com Publisher Confirms
    // Se confirmSelect() foi chamado, waitForConfirms() garante que RabbitMQ aceitou
    const success = channel.publish(
      rabbitmqConfig.exchange,
      rk,
      messageBuffer,
      { persistent: true }
    );

    if (!success) {
      // Buffer cheio - não foi nem enviado para o buffer local
      logger.warn(
        `⚠️ Falha ao publicar mensagem (tentativa ${attempt}/${MAX_RETRIES}) na rota ${routingKey}, whatsappId: ${message.whatsappId}, tipo: ${message.type}. Buffer de escrita cheio.`
      );

      if (attempt < MAX_RETRIES) {
        const retryDelay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
        logger.info(`🔄 Tentando novamente em ${retryDelay}ms...`);
        await delay(retryDelay);
        return publishMessage(routingKey, message, attempt + 1);
      }

      logger.error(
        `❌ Falha ao publicar mensagem após ${MAX_RETRIES} tentativas na rota: ${routingKey}, whatsappId: ${message.whatsappId}, tipo: ${message.type}.`
      );
      return false;
    }

    // Aguardar confirmação do RabbitMQ (Publisher Confirms)
    // Isso garante que a mensagem foi realmente aceita pelo servidor
    try {
      await channel.waitForConfirms();
      updateLastSuccessfulOperation();
      return true;
    } catch (confirmError) {
      // Se confirmação falhar, mensagem foi rejeitada pelo RabbitMQ
      logger.error(
        `❌ RabbitMQ rejeitou mensagem (tentativa ${attempt}/${MAX_RETRIES}) na rota ${routingKey}, whatsappId: ${message.whatsappId}, tipo: ${message.type}. Erro: ${(confirmError as Error).message}`
      );
      Sentry.captureException(confirmError);

      if (attempt < MAX_RETRIES) {
        const retryDelay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
        logger.info(`🔄 Tentando novamente em ${retryDelay}ms após rejeição do RabbitMQ...`);
        await delay(retryDelay);
        return publishMessage(routingKey, message, attempt + 1);
      }

      logger.error(
        `❌ Falha ao publicar mensagem após ${MAX_RETRIES} tentativas (rejeitada pelo RabbitMQ) na rota: ${routingKey}, whatsappId: ${message.whatsappId}, tipo: ${message.type}.`
      );
      return false;
    }

  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro crítico ao publicar mensagem ${
        message.id || message.messageId
      } (tentativa ${attempt}) para ${routingKey}: ${(err as Error).message}`
    );

    if (attempt < MAX_RETRIES) {
      const retryDelay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
      logger.info(
        `🔄 Tentando novamente em ${retryDelay}ms devido a erro crítico...`
      );
      await delay(retryDelay);
      return publishMessage(routingKey, message, attempt + 1);
    }

    logger.error(
      `❌ Erro crítico final ao publicar mensagem ${
        message.id || message.messageId
      } para ${routingKey} após ${MAX_RETRIES} tentativas.`
    );
    return false;
  }
}
