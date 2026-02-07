import redisClient from "../../libs/redisClient";
import CampaignSetting from "../../models/CampaignSetting";
import logger from "../../utils/logger";

interface RateLimitConfig {
  messagesPerMinute: number;
  messagesPerHour: number;
  messagesPerDay: number;
  cooldownAfterErrors: number; // minutos
}

const DEFAULT_RATE_LIMITS: RateLimitConfig = {
  messagesPerMinute: 20,
  messagesPerHour: 500,
  messagesPerDay: 5000,
  cooldownAfterErrors: 5
};

export class CampaignRateLimitService {
  private static readonly REDIS_PREFIX = "campaign:ratelimit:";
  private static readonly COOLDOWN_PREFIX = "campaign:cooldown:";

  /**
   * Obtém configurações de rate limit para uma empresa
   */
  static async getRateLimitConfig(
    companyId: number
  ): Promise<RateLimitConfig> {
    try {
      const settings = await CampaignSetting.findAll({
        where: { companyId },
        attributes: ["key", "value"]
      });

      const config: RateLimitConfig = { ...DEFAULT_RATE_LIMITS };

      settings.forEach(setting => {
        if (setting.key === "rateLimitMessagesPerMinute") {
          config.messagesPerMinute = parseInt(setting.value) || DEFAULT_RATE_LIMITS.messagesPerMinute;
        }
        if (setting.key === "rateLimitMessagesPerHour") {
          config.messagesPerHour = parseInt(setting.value) || DEFAULT_RATE_LIMITS.messagesPerHour;
        }
        if (setting.key === "rateLimitMessagesPerDay") {
          config.messagesPerDay = parseInt(setting.value) || DEFAULT_RATE_LIMITS.messagesPerDay;
        }
        if (setting.key === "rateLimitCooldownAfterErrors") {
          config.cooldownAfterErrors = parseInt(setting.value) || DEFAULT_RATE_LIMITS.cooldownAfterErrors;
        }
      });

      return config;
    } catch (error) {
      logger.error(`Erro ao obter rate limit config: ${error.message}`);
      return DEFAULT_RATE_LIMITS;
    }
  }

  /**
   * Verifica se pode enviar mensagem respeitando rate limits
   */
  static async canSendMessage(
    whatsappId: number,
    companyId: number
  ): Promise<{ allowed: boolean; reason?: string; waitSeconds?: number }> {
    try {
      // Verificar se está em cooldown
      const cooldownKey = `${this.COOLDOWN_PREFIX}${whatsappId}`;
      const cooldownRemaining = await redisClient.ttl(cooldownKey);
      
      if (cooldownRemaining > 0) {
        return {
          allowed: false,
          reason: "WhatsApp em cooldown devido a erros anteriores",
          waitSeconds: cooldownRemaining
        };
      }

      const config = await this.getRateLimitConfig(companyId);
      const now = Date.now();
      const minuteKey = `${this.REDIS_PREFIX}${whatsappId}:minute:${Math.floor(now / 60000)}`;
      const hourKey = `${this.REDIS_PREFIX}${whatsappId}:hour:${Math.floor(now / 3600000)}`;
      const dayKey = `${this.REDIS_PREFIX}${whatsappId}:day:${Math.floor(now / 86400000)}`;

      // Verificar limite por minuto
      const minuteCount = await redisClient.incr(minuteKey);
      if (minuteCount === 1) {
        await redisClient.expire(minuteKey, 60);
      }
      if (minuteCount > config.messagesPerMinute) {
        return {
          allowed: false,
          reason: `Limite de ${config.messagesPerMinute} mensagens por minuto excedido`,
          waitSeconds: 60 - (now % 60000) / 1000
        };
      }

      // Verificar limite por hora
      const hourCount = await redisClient.incr(hourKey);
      if (hourCount === 1) {
        await redisClient.expire(hourKey, 3600);
      }
      if (hourCount > config.messagesPerHour) {
        return {
          allowed: false,
          reason: `Limite de ${config.messagesPerHour} mensagens por hora excedido`,
          waitSeconds: 3600 - (now % 3600000) / 1000
        };
      }

      // Verificar limite por dia
      const dayCount = await redisClient.incr(dayKey);
      if (dayCount === 1) {
        await redisClient.expire(dayKey, 86400);
      }
      if (dayCount > config.messagesPerDay) {
        return {
          allowed: false,
          reason: `Limite de ${config.messagesPerDay} mensagens por dia excedido`,
          waitSeconds: 86400 - (now % 86400000) / 1000
        };
      }

      return { allowed: true };
    } catch (error) {
      logger.error(`Erro ao verificar rate limit: ${error.message}`);
      // Em caso de erro, permitir envio para não bloquear o sistema
      return { allowed: true };
    }
  }

  /**
   * Registra erro e ativa cooldown se necessário
   */
  static async registerError(
    whatsappId: number,
    companyId: number,
    errorMessage: string
  ): Promise<void> {
    try {
      // Verificar se é erro de rate limit do WhatsApp
      const isRateLimitError =
        errorMessage.includes("too many requests") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("429");

      if (isRateLimitError) {
        const config = await this.getRateLimitConfig(companyId);
        const cooldownKey = `${this.COOLDOWN_PREFIX}${whatsappId}`;
        const cooldownSeconds = config.cooldownAfterErrors * 60;

        await redisClient.setex(cooldownKey, cooldownSeconds, "1");
        logger.warn(
          `Cooldown ativado para WhatsApp ${whatsappId} por ${config.cooldownAfterErrors} minutos devido a erro de rate limit`
        );
      }
    } catch (error) {
      logger.error(`Erro ao registrar erro de rate limit: ${error.message}`);
    }
  }

  /**
   * Limpa contadores de rate limit (útil para testes ou reset manual)
   */
  static async clearRateLimit(whatsappId: number): Promise<void> {
    try {
      const pattern = `${this.REDIS_PREFIX}${whatsappId}:*`;
      // Fase 3: SCAN em vez de KEYS
      const keys: string[] = [];
      let cursor = "0";
      do {
        const [next, batch] = await redisClient.scan(cursor, "MATCH", pattern, "COUNT", 200);
        cursor = next;
        keys.push(...batch);
      } while (cursor !== "0");
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } catch (error) {
      logger.error(`Erro ao limpar rate limit: ${error.message}`);
    }
  }
}

