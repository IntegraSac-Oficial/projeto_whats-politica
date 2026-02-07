import logger from "../utils/logger";
import { getChannel, rabbitmqConfig } from "./connection";

/**
 * Fase 2: Cache de declaração de filas/exchange.
 * Evita assertExchange/assertQueue/bindQueue em CADA publish.
 * As filas são declaradas uma vez e cacheadas em memória.
 * O cache é limpo quando o canal é recriado (reconexão).
 */

const ENABLE_DLX = process.env.RABBITMQ_ENABLE_DLX === "true";

// Set de filas já declaradas neste canal
const declaredQueues = new Set<string>();
let exchangeDeclared = false;

/**
 * Limpa o cache — chamar quando o canal for recriado
 */
export function clearQueueCache(): void {
  declaredQueues.clear();
  exchangeDeclared = false;
  logger.info("🧹 Cache de filas RabbitMQ limpo (canal recriado)");
}

/**
 * Garante que o exchange principal está declarado (uma vez por canal)
 */
async function ensureExchange(ch: ReturnType<typeof getChannel>): Promise<void> {
  if (exchangeDeclared || !ch) return;
  await ch.assertExchange(rabbitmqConfig.exchange, "topic", { durable: true });
  exchangeDeclared = true;
}

/**
 * Declara uma fila principal + bindings (uma vez por canal).
 * Retorna true se já estava declarada (skip).
 */
export async function ensureQueue(
  queueName: string,
  routingKey: string,
  ch: ReturnType<typeof getChannel>
): Promise<void> {
  if (!ch) return;

  await ensureExchange(ch);

  if (declaredQueues.has(queueName)) return;

  if (ENABLE_DLX) {
    try {
      await ch.assertQueue(queueName, {
        durable: true,
        arguments: {
          "x-dead-letter-exchange": `${rabbitmqConfig.exchange}.dlx`,
          "x-dead-letter-routing-key": `dead.${routingKey}`
        }
      });
    } catch (queueError: any) {
      if (
        queueError.message?.includes("PRECONDITION_FAILED") ||
        queueError.code === 406 ||
        queueError.message?.includes("inequivalent arg")
      ) {
        await ch.assertQueue(queueName, { durable: true });
      } else {
        throw queueError;
      }
    }
  } else {
    await ch.assertQueue(queueName, { durable: true });
  }

  await ch.bindQueue(queueName, rabbitmqConfig.exchange, routingKey);
  await ch.bindQueue(queueName, rabbitmqConfig.exchange, `company.*.${routingKey}`);

  declaredQueues.add(queueName);
}

/**
 * Declara uma fila de delay + bindings (uma vez por canal).
 */
export async function ensureDelayQueue(
  delayQueueName: string,
  targetRoutingKey: string,
  delayRoutingKey: string,
  ch: ReturnType<typeof getChannel>
): Promise<void> {
  if (!ch) return;

  await ensureExchange(ch);

  if (declaredQueues.has(delayQueueName)) return;

  await ch.assertQueue(delayQueueName, {
    durable: true,
    arguments: {
      "x-dead-letter-exchange": rabbitmqConfig.exchange,
      "x-dead-letter-routing-key": targetRoutingKey
    }
  });

  await ch.bindQueue(delayQueueName, rabbitmqConfig.exchange, delayRoutingKey);
  await ch.bindQueue(delayQueueName, rabbitmqConfig.exchange, `company.*.${delayRoutingKey}`);

  declaredQueues.add(delayQueueName);
}
