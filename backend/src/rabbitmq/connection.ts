import * as amqp from "amqplib";
import * as Sentry from "@sentry/node";
import logger from "../utils/logger";

const queuePrefix = process.env.RABBITMQ_QUEUE_PREFIX || "onticket";

// Configurações de reconexão
const RECONNECT_MAX_ATTEMPTS = parseInt(process.env.RABBITMQ_RECONNECT_MAX_ATTEMPTS || "0", 10); // 0 = infinito
const RECONNECT_BASE_DELAY = parseInt(process.env.RABBITMQ_RECONNECT_BASE_DELAY || "1000", 10);
const RECONNECT_MAX_DELAY = parseInt(process.env.RABBITMQ_RECONNECT_MAX_DELAY || "60000", 10);
const HEALTH_CHECK_INTERVAL = parseInt(process.env.RABBITMQ_HEALTH_CHECK_INTERVAL || "30000", 10);

// Configurações de prefetch por tipo de fila
export const prefetchConfig = {
  incoming: parseInt(process.env.RABBITMQ_PREFETCH_INCOMING || "10", 10),
  outgoing: parseInt(process.env.RABBITMQ_PREFETCH_OUTGOING || "5", 10),
  ack: parseInt(process.env.RABBITMQ_PREFETCH_ACK || "20", 10),
  campaign: parseInt(process.env.RABBITMQ_PREFETCH_CAMPAIGN || "3", 10),
  campaignStart: parseInt(process.env.RABBITMQ_PREFETCH_CAMPAIGN_START || "1", 10),
  schedule: parseInt(process.env.RABBITMQ_PREFETCH_SCHEDULE || "5", 10),
  maintenance: parseInt(process.env.RABBITMQ_PREFETCH_MAINTENANCE || "1", 10),
  default: parseInt(process.env.RABBITMQ_PREFETCH_DEFAULT || "5", 10)
};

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
  retryDelay: parseInt(process.env.RABBITMQ_RETRY_DELAY || "5000", 10)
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

// Estado da conexão
let connection: amqp.Connection | null = null;
let channel: amqp.Channel | null = null;
let reconnectAttempts = 0;
let reconnecting = false;
let rabbitMQConnected = false;
let shuttingDown = false;
let healthCheckTimer: NodeJS.Timeout | null = null;
let lastSuccessfulOperation = Date.now();

// Callback para reiniciar consumers quando canal for recriado
let onChannelRecreatedCallback: (() => Promise<void>) | null = null;

/**
 * Registra callback para ser chamada quando o canal for recriado
 * Usado para reiniciar consumers após reconexão
 */
export function onChannelRecreated(callback: () => Promise<void>): void {
  onChannelRecreatedCallback = callback;
}

// Métricas para monitoramento
export const connectionMetrics = {
  reconnectAttempts: 0,
  lastConnectedAt: null as Date | null,
  lastDisconnectedAt: null as Date | null,
  totalReconnections: 0,
  lastError: null as string | null
};

/**
 * Retorna o canal atual
 */
export function getChannel(): amqp.Channel | null {
  return channel;
}

/**
 * Verifica se está conectado ao RabbitMQ
 */
export function isRabbitMQConnected(): boolean {
  return rabbitMQConnected && connection !== null && channel !== null;
}

/**
 * Retorna as métricas de conexão
 */
export function getConnectionMetrics() {
  return {
    ...connectionMetrics,
    isConnected: isRabbitMQConnected(),
    reconnecting,
    reconnectAttempts,
    lastSuccessfulOperation: new Date(lastSuccessfulOperation),
    uptime: connectionMetrics.lastConnectedAt 
      ? Date.now() - connectionMetrics.lastConnectedAt.getTime() 
      : 0
  };
}

/**
 * Atualiza o timestamp da última operação bem-sucedida
 */
export function updateLastSuccessfulOperation() {
  lastSuccessfulOperation = Date.now();
}

/**
 * Calcula o delay com backoff exponencial e jitter
 */
function calculateBackoffDelay(attempt: number): number {
  const exponentialDelay = Math.min(
    RECONNECT_BASE_DELAY * Math.pow(2, attempt - 1),
    RECONNECT_MAX_DELAY
  );
  // Adiciona jitter de até 1 segundo para evitar thundering herd
  const jitter = Math.random() * 1000;
  return exponentialDelay + jitter;
}

/**
 * Função de delay assíncrona
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Reconexão com backoff exponencial infinito
 */
async function handleReconnectInternal(): Promise<void> {
  // Não reconectar se estiver em shutdown
  if (shuttingDown) {
    logger.info("🛑 Shutdown em andamento, ignorando reconexão");
    return;
  }

  // Evitar múltiplas reconexões simultâneas
  if (reconnecting) {
    logger.debug("🔄 Reconexão já em andamento, ignorando...");
    return;
  }

  reconnecting = true;
  rabbitMQConnected = false;
  connectionMetrics.lastDisconnectedAt = new Date();

  // Limpar recursos existentes
  try {
    if (channel) {
      try {
        await channel.close();
      } catch (err) {
        // Ignorar erros ao fechar canal já fechado
      }
    }
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        // Ignorar erros ao fechar conexão já fechada
      }
    }
  } catch (err) {
    // Ignorar
  }

  connection = null;
  channel = null;

  // Loop de reconexão com backoff
  while (!shuttingDown) {
    reconnectAttempts++;
    connectionMetrics.reconnectAttempts = reconnectAttempts;

    // Verificar limite de tentativas (0 = infinito)
    if (RECONNECT_MAX_ATTEMPTS > 0 && reconnectAttempts > RECONNECT_MAX_ATTEMPTS) {
      logger.error(
        `❌ Falha após ${RECONNECT_MAX_ATTEMPTS} tentativas de reconexão ao RabbitMQ. Desistindo.`
      );
      reconnecting = false;
      return;
    }

    const backoffDelay = calculateBackoffDelay(reconnectAttempts);
    logger.warn(
      `🔄 Tentando reconectar ao RabbitMQ (tentativa ${reconnectAttempts}${RECONNECT_MAX_ATTEMPTS > 0 ? `/${RECONNECT_MAX_ATTEMPTS}` : ''})... Aguardando ${Math.round(backoffDelay / 1000)}s`
    );

    await delay(backoffDelay);

    // Verificar novamente se não está em shutdown após o delay
    if (shuttingDown) {
      logger.info("🛑 Shutdown detectado durante reconexão, abortando");
      reconnecting = false;
      return;
    }

    try {
      const success = await connectRabbitMQ();
      if (success) {
        connectionMetrics.totalReconnections++;
        logger.info(`✅ Reconectado ao RabbitMQ após ${reconnectAttempts} tentativa(s)`);
        reconnecting = false;
        return;
      }
    } catch (err) {
      connectionMetrics.lastError = (err as Error).message;
      logger.error(
        `❌ Erro na tentativa ${reconnectAttempts} de reconexão: ${(err as Error).message}`
      );
      Sentry.captureException(err);
    }
  }

  reconnecting = false;
}

/**
 * Conecta ao RabbitMQ
 */
export async function connectRabbitMQ(): Promise<boolean> {
  try {
    if (!rabbitmqConfig.uri) {
      logger.warn(
        "⚠️ RABBITMQ_URI não configurado. Ignorando conexão com RabbitMQ."
      );
      return false;
    }

    // Já está conectado
    if (connection && channel && rabbitMQConnected) {
      return true;
    }

    rabbitMQConnected = false;

    logger.info("🔌 Conectando ao RabbitMQ...");
    connection = await amqp.connect(rabbitmqConfig.uri);
    logger.info("✅ Conectado ao RabbitMQ com sucesso!");

    // Event handlers para a conexão
    connection.on("error", err => {
      Sentry.captureException(err);
      connectionMetrics.lastError = err.message;
      logger.error(`❌ Erro na conexão RabbitMQ: ${err.message}`);
      if (!shuttingDown) {
        handleReconnectInternal();
      }
    });

    connection.on("close", () => {
      logger.warn("⚠️ Conexão RabbitMQ fechada");
      channel = null;
      rabbitMQConnected = false;
      connectionMetrics.lastDisconnectedAt = new Date();
      if (!shuttingDown) {
        handleReconnectInternal();
      }
    });

    connection.on("blocked", reason => {
      logger.warn(`⚠️ Conexão RabbitMQ bloqueada: ${reason}`);
      Sentry.captureMessage(`RabbitMQ connection blocked: ${reason}`);
    });

    connection.on("unblocked", () => {
      logger.info("✅ Conexão RabbitMQ desbloqueada");
    });

    // Criar canal com Publisher Confirms habilitado
    // Isso garante que mensagens foram realmente aceitas pelo RabbitMQ
    channel = await connection.createConfirmChannel();
    logger.info("✅ Publisher Confirms habilitado no canal RabbitMQ");

    channel.on("error", err => {
      Sentry.captureException(err);
      connectionMetrics.lastError = err.message;
      logger.error(`❌ Erro no canal RabbitMQ: ${err.message}`);
      channel = null; // Limpar referência ao canal com erro
      rabbitMQConnected = false;
    });

    channel.on("close", () => {
      logger.warn("⚠️ Canal RabbitMQ fechado");
      channel = null; // Limpar referência ao canal fechado
      rabbitMQConnected = false;
    });

    // Configurar exchange principal
    await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    // Configurar Dead Letter Exchange (opcional - pode falhar se já existir com config diferente)
    try {
      await channel.assertExchange(`${rabbitmqConfig.exchange}.dlx`, "topic", {
        durable: true
      });

      // Fila para mensagens mortas
      await channel.assertQueue(`${queuePrefix}.dead`, {
        durable: true,
        arguments: {
          "x-message-ttl": 604800000 // 7 dias
        }
      });

      // Bind da fila de dead letters
      await channel.bindQueue(
        `${queuePrefix}.dead`,
        `${rabbitmqConfig.exchange}.dlx`,
        "#"
      );
      logger.info("✅ Dead Letter Exchange configurado com sucesso");
    } catch (dlxError: any) {
      // Se falhar a configuração de DLX, logar mas continuar
      logger.warn(
        `⚠️ Não foi possível configurar Dead Letter Exchange: ${dlxError.message}. ` +
        `O sistema continuará sem DLX.`
      );
    }

    // Resetar contadores
    reconnectAttempts = 0;
    rabbitMQConnected = true;
    connectionMetrics.lastConnectedAt = new Date();
    connectionMetrics.lastError = null;
    updateLastSuccessfulOperation();

    // Iniciar health check periódico
    startHealthCheck();

    return true;
  } catch (err) {
    Sentry.captureException(err);
    connectionMetrics.lastError = (err as Error).message;
    logger.error(`❌ Erro ao conectar ao RabbitMQ: ${(err as Error).message}`);
    rabbitMQConnected = false;
    return false;
  }
}

/**
 * Inicia o health check periódico
 */
function startHealthCheck(): void {
  // Limpar timer existente
  if (healthCheckTimer) {
    clearInterval(healthCheckTimer);
  }

  healthCheckTimer = setInterval(async () => {
    if (shuttingDown) {
      return;
    }

    // Verificar se a conexão ainda está ativa
    if (!isRabbitMQConnected()) {
      logger.warn("⚠️ Health check detectou RabbitMQ desconectado");
      if (!reconnecting) {
        handleReconnectInternal();
      }
      return;
    }

    // Verificar se houve operações recentes
    const timeSinceLastOperation = Date.now() - lastSuccessfulOperation;
    if (timeSinceLastOperation > HEALTH_CHECK_INTERVAL * 2) {
      logger.warn(
        `⚠️ Nenhuma operação RabbitMQ nos últimos ${Math.round(timeSinceLastOperation / 1000)}s`
      );
    }

    // Tentar uma operação leve para verificar a conexão
    try {
      if (channel) {
        await channel.checkExchange(rabbitmqConfig.exchange);
        updateLastSuccessfulOperation();
      }
    } catch (err) {
      logger.error(`❌ Health check falhou: ${(err as Error).message}`);
      if (!reconnecting) {
        handleReconnectInternal();
      }
    }
  }, HEALTH_CHECK_INTERVAL);

  logger.info(`✅ Health check RabbitMQ iniciado (intervalo: ${HEALTH_CHECK_INTERVAL}ms)`);
}

/**
 * Para o health check
 */
function stopHealthCheck(): void {
  if (healthCheckTimer) {
    clearInterval(healthCheckTimer);
    healthCheckTimer = null;
    logger.info("🛑 Health check RabbitMQ parado");
  }
}

/**
 * Garante que a conexão está ativa
 */
export async function ensureConnection(): Promise<boolean> {
  // Conexão completa e funcionando
  if (connection && channel && rabbitMQConnected) {
    return true;
  }

  // Se a conexão existe mas o canal não, tentar criar apenas o canal
  if (connection && !channel) {
    try {
      logger.info("🔄 Recriando canal RabbitMQ (conexão ativa)...");
      // Criar canal com Publisher Confirms habilitado
      channel = await connection.createConfirmChannel();
      logger.info("✅ Publisher Confirms habilitado no canal recriado");
      
      channel.on("error", err => {
        Sentry.captureException(err);
        connectionMetrics.lastError = err.message;
        logger.error(`❌ Erro no canal RabbitMQ: ${err.message}`);
        channel = null;
        rabbitMQConnected = false;
      });

      channel.on("close", () => {
        logger.warn("⚠️ Canal RabbitMQ fechado");
        channel = null;
        rabbitMQConnected = false;
      });

      // Configurar exchange principal
      await channel.assertExchange(rabbitmqConfig.exchange, "topic", {
        durable: true
      });

      rabbitMQConnected = true;
      updateLastSuccessfulOperation();
      logger.info("✅ Canal RabbitMQ recriado com sucesso!");
      
      // Reiniciar consumers se callback estiver registrada
      if (onChannelRecreatedCallback) {
        logger.info("🔄 Reiniciando consumers após recriação do canal...");
        try {
          await onChannelRecreatedCallback();
          logger.info("✅ Consumers reiniciados com sucesso!");
        } catch (cbErr) {
          logger.error(`❌ Erro ao reiniciar consumers: ${(cbErr as Error).message}`);
        }
      }
      
      return true;
    } catch (err) {
      logger.error(`❌ Erro ao recriar canal: ${(err as Error).message}`);
      channel = null;
      // Se falhar ao criar canal, tentar reconexão completa
      return connectRabbitMQ();
    }
  }

  // Sem conexão, fazer conexão completa
  return connectRabbitMQ();
}

/**
 * Fecha a conexão graciosamente
 */
export async function closeConnection(): Promise<void> {
  logger.info("🔌 Iniciando fechamento gracioso da conexão RabbitMQ...");
  
  shuttingDown = true;
  rabbitMQConnected = false;

  // Parar health check
  stopHealthCheck();

  // Aguardar um pouco para operações em andamento
  await delay(1000);

  try {
    if (channel) {
      try {
        await channel.close();
        logger.info("✅ Canal RabbitMQ fechado com sucesso");
      } catch (chErr) {
        logger.warn(
          `⚠️ Erro ao fechar canal RabbitMQ: ${(chErr as Error).message}`
        );
      }
      channel = null;
    }

    if (connection) {
      try {
        await connection.close();
        logger.info("✅ Conexão RabbitMQ fechada com sucesso");
      } catch (connErr) {
        logger.warn(
          `⚠️ Erro ao fechar conexão RabbitMQ: ${(connErr as Error).message}`
        );
      }
      connection = null;
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(
      `❌ Erro inesperado ao fechar conexão RabbitMQ: ${(err as Error).message}`
    );
  } finally {
    channel = null;
    connection = null;
    reconnecting = false;
    shuttingDown = false;
  }
}

/**
 * Verifica se um JID é de grupo
 */
export function isJidGroup(jid?: string): boolean {
  if (!jid) return false;
  return jid.endsWith("@g.us");
}

/**
 * Retorna o prefetch para um tipo de fila
 */
export function getPrefetchForQueue(queueType: string): number {
  return prefetchConfig[queueType as keyof typeof prefetchConfig] || prefetchConfig.default;
}
