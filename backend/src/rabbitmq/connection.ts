import * as amqp from "amqplib";
import * as Sentry from "@sentry/node";
import logger from "../utils/logger";
import { clearQueueCache } from "./queueSetup";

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
  ack: parseInt(process.env.RABBITMQ_PREFETCH_ACK || "100", 10),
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
let publishChannel: amqp.Channel | null = null;
let consumeChannel: amqp.Channel | null = null;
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
 * Retorna o canal de publish (usado por producers)
 */
export function getChannel(): amqp.Channel | null {
  return publishChannel;
}

/**
 * Retorna o canal de consume (usado por consumers)
 * Fase 4: canal dedicado para consumo — não bloqueia publish
 */
export function getConsumeChannel(): amqp.Channel | null {
  return consumeChannel;
}

/**
 * Verifica se está conectado ao RabbitMQ
 */
export function isRabbitMQConnected(): boolean {
  return rabbitMQConnected && connection !== null && publishChannel !== null && consumeChannel !== null;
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
    if (publishChannel) {
      try { await publishChannel.close(); } catch (err) { /* ignorar */ }
    }
    if (consumeChannel) {
      try { await consumeChannel.close(); } catch (err) { /* ignorar */ }
    }
    if (connection) {
      try { await connection.close(); } catch (err) { /* ignorar */ }
    }
  } catch (err) {
    // Ignorar
  }

  connection = null;
  publishChannel = null;
  consumeChannel = null;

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
    if (connection && publishChannel && consumeChannel && rabbitMQConnected) {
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
      publishChannel = null;
      consumeChannel = null;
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

    // Fase 4: Criar canais separados para publish e consume
    // Publish channel com Publisher Confirms
    publishChannel = await connection.createConfirmChannel();
    logger.info("✅ Canal de PUBLISH criado (Publisher Confirms habilitado)");

    // Limpar cache de filas declaradas (novo canal)
    clearQueueCache();

    publishChannel.on("error", err => {
      Sentry.captureException(err);
      connectionMetrics.lastError = err.message;
      logger.error(`❌ Erro no canal de PUBLISH: ${err.message}`);
      publishChannel = null;
      rabbitMQConnected = false;
    });

    publishChannel.on("close", () => {
      logger.warn("⚠️ Canal de PUBLISH fechado");
      publishChannel = null;
      rabbitMQConnected = false;
    });

    // Consume channel (sem Publisher Confirms — não precisa)
    consumeChannel = await connection.createChannel();
    logger.info("✅ Canal de CONSUME criado");

    consumeChannel.on("error", err => {
      Sentry.captureException(err);
      connectionMetrics.lastError = err.message;
      logger.error(`❌ Erro no canal de CONSUME: ${err.message}`);
      consumeChannel = null;
      rabbitMQConnected = false;
    });

    consumeChannel.on("close", () => {
      logger.warn("⚠️ Canal de CONSUME fechado");
      consumeChannel = null;
      rabbitMQConnected = false;
    });

    // Configurar exchange principal em ambos os canais
    await publishChannel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });
    await consumeChannel.assertExchange(rabbitmqConfig.exchange, "topic", {
      durable: true
    });

    // Configurar Dead Letter Exchange (opcional - pode falhar se já existir com config diferente)
    try {
      await consumeChannel.assertExchange(`${rabbitmqConfig.exchange}.dlx`, "topic", {
        durable: true
      });

      // Fila para mensagens mortas
      await consumeChannel.assertQueue(`${queuePrefix}.dead`, {
        durable: true,
        arguments: {
          "x-message-ttl": 604800000 // 7 dias
        }
      });

      // Bind da fila de dead letters
      await consumeChannel.bindQueue(
        `${queuePrefix}.dead`,
        `${rabbitmqConfig.exchange}.dlx`,
        "#"
      );
      logger.info("✅ Dead Letter Exchange configurado com sucesso");
    } catch (dlxError: any) {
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
      if (publishChannel) {
        await publishChannel.checkExchange(rabbitmqConfig.exchange);
        updateLastSuccessfulOperation();
      }
    } catch (err) {
      logger.error(`❌ Health check falhou: ${(err as Error).message}`);
      if (!reconnecting) {
        handleReconnectInternal();
      }
    }

    // Fase 7: Verificar profundidade das filas periodicamente
    checkQueueDepths();
  }, HEALTH_CHECK_INTERVAL);

  logger.info(`✅ Health check RabbitMQ iniciado (intervalo: ${HEALTH_CHECK_INTERVAL}ms)`);
}

/**
 * Fase 7: Monitora profundidade das filas via RabbitMQ Management API.
 * Loga alertas quando filas acumulam muitas mensagens.
 */
const QUEUE_DEPTH_WARN_THRESHOLD = parseInt(process.env.RABBITMQ_QUEUE_DEPTH_WARN || "1000", 10);
const QUEUE_DEPTH_CRITICAL_THRESHOLD = parseInt(process.env.RABBITMQ_QUEUE_DEPTH_CRITICAL || "5000", 10);

async function checkQueueDepths(): Promise<void> {
  try {
    const mgmtPort = process.env.RABBITMQ_MGMT_PORT || "15672";
    const mgmtUser = process.env.RABBITMQ_DEFAULT_USER || "admin";
    const mgmtPass = process.env.RABBITMQ_DEFAULT_PASS || "123456";
    const mgmtHost = process.env.RABBITMQ_HOST || "localhost";

    const url = `http://${mgmtHost}:${mgmtPort}/api/queues/%2F`;
    const auth = Buffer.from(`${mgmtUser}:${mgmtPass}`).toString("base64");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      headers: { Authorization: `Basic ${auth}` },
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) return;

    const queues = (await response.json()) as Array<{
      name: string;
      messages: number;
      consumers: number;
    }>;

    for (const q of queues) {
      if (!q.name.startsWith(queuePrefix)) continue;

      if (q.messages >= QUEUE_DEPTH_CRITICAL_THRESHOLD) {
        logger.error(
          `🚨 CRITICAL: Fila ${q.name} com ${q.messages} mensagens acumuladas (consumers: ${q.consumers})`
        );
        Sentry.captureMessage(
          `RabbitMQ queue depth critical: ${q.name} = ${q.messages}`
        );
      } else if (q.messages >= QUEUE_DEPTH_WARN_THRESHOLD) {
        logger.warn(
          `⚠️ WARN: Fila ${q.name} com ${q.messages} mensagens acumuladas (consumers: ${q.consumers})`
        );
      }

      if (q.consumers === 0 && q.messages > 0) {
        logger.error(
          `🚨 Fila ${q.name} sem consumers ativos e com ${q.messages} mensagens!`
        );
      }
    }
  } catch (err: any) {
    // Silencioso — Management API pode não estar acessível
    if (err.name !== "AbortError") {
      logger.debug(`Queue depth check falhou: ${err.message}`);
    }
  }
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
  if (connection && publishChannel && consumeChannel && rabbitMQConnected) {
    return true;
  }

  // Se a conexão existe mas algum canal não, tentar recriar os canais
  if (connection && (!publishChannel || !consumeChannel)) {
    try {
      logger.info("🔄 Recriando canais RabbitMQ (conexão ativa)...");

      if (!publishChannel) {
        publishChannel = await connection.createConfirmChannel();
        logger.info("✅ Canal de PUBLISH recriado (Publisher Confirms)");

        clearQueueCache();

        publishChannel.on("error", err => {
          Sentry.captureException(err);
          connectionMetrics.lastError = err.message;
          logger.error(`❌ Erro no canal de PUBLISH: ${err.message}`);
          publishChannel = null;
          rabbitMQConnected = false;
        });

        publishChannel.on("close", () => {
          logger.warn("⚠️ Canal de PUBLISH fechado");
          publishChannel = null;
          rabbitMQConnected = false;
        });

        await publishChannel.assertExchange(rabbitmqConfig.exchange, "topic", {
          durable: true
        });
      }

      if (!consumeChannel) {
        consumeChannel = await connection.createChannel();
        logger.info("✅ Canal de CONSUME recriado");

        consumeChannel.on("error", err => {
          Sentry.captureException(err);
          connectionMetrics.lastError = err.message;
          logger.error(`❌ Erro no canal de CONSUME: ${err.message}`);
          consumeChannel = null;
          rabbitMQConnected = false;
        });

        consumeChannel.on("close", () => {
          logger.warn("⚠️ Canal de CONSUME fechado");
          consumeChannel = null;
          rabbitMQConnected = false;
        });

        await consumeChannel.assertExchange(rabbitmqConfig.exchange, "topic", {
          durable: true
        });
      }

      rabbitMQConnected = true;
      updateLastSuccessfulOperation();
      logger.info("✅ Canais RabbitMQ recriados com sucesso!");
      
      // Reiniciar consumers se callback estiver registrada
      if (onChannelRecreatedCallback) {
        logger.info("🔄 Reiniciando consumers após recriação dos canais...");
        try {
          await onChannelRecreatedCallback();
          logger.info("✅ Consumers reiniciados com sucesso!");
        } catch (cbErr) {
          logger.error(`❌ Erro ao reiniciar consumers: ${(cbErr as Error).message}`);
        }
      }
      
      return true;
    } catch (err) {
      logger.error(`❌ Erro ao recriar canais: ${(err as Error).message}`);
      publishChannel = null;
      consumeChannel = null;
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
    if (publishChannel) {
      try {
        await publishChannel.close();
        logger.info("✅ Canal de PUBLISH fechado com sucesso");
      } catch (chErr) {
        logger.warn(`⚠️ Erro ao fechar canal de PUBLISH: ${(chErr as Error).message}`);
      }
      publishChannel = null;
    }

    if (consumeChannel) {
      try {
        await consumeChannel.close();
        logger.info("✅ Canal de CONSUME fechado com sucesso");
      } catch (chErr) {
        logger.warn(`⚠️ Erro ao fechar canal de CONSUME: ${(chErr as Error).message}`);
      }
      consumeChannel = null;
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
    publishChannel = null;
    consumeChannel = null;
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
