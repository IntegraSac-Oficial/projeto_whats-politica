import Redis from "ioredis";
import logger from "../utils/logger";
import { REDIS_URI_CONNECTION } from "../config/redis";

const redisClient = new Redis(REDIS_URI_CONNECTION || "redis://localhost:6379", {
  // Retry com backoff exponencial + jitter
  retryStrategy(times: number) {
    if (times > 20) {
      logger.error("❌ Redis: máximo de tentativas de reconexão atingido (20)");
      return null; // para de tentar
    }
    const delay = Math.min(times * 200, 10000) + Math.random() * 500;
    logger.warn(`🔄 Redis: reconectando em ${Math.round(delay)}ms (tentativa ${times})`);
    return delay;
  },
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
  // Reconectar automaticamente em caso de erro
  reconnectOnError(err: Error) {
    const targetErrors = ["READONLY", "ECONNRESET", "ECONNREFUSED"];
    return targetErrors.some(e => err.message.includes(e));
  }
});

redisClient.on("error", (err: Error) => {
  logger.error(`❌ Redis error: ${err.message}`);
});

redisClient.on("connect", () => {
  logger.info("✅ Redis conectado");
});

redisClient.on("reconnecting", () => {
  logger.warn("🔄 Redis reconectando...");
});

export default redisClient;
