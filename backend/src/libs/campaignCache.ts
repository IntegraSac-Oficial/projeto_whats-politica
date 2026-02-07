import redisClient from "./redisClient";
import logger from "../utils/logger";

/**
 * Cache distribuído para campanhas usando Redis
 * Substitui o Set em memória para suportar múltiplas instâncias
 */
export class CampaignCache {
  private static readonly PREFIX = "campaign:processed:";
  private static readonly TTL = 3600; // 1 hora

  /**
   * Marca mensagem como processada
   */
  static async markAsProcessed(
    companyId: number,
    campaignId: number,
    contactId: number,
    stage: string = "main"
  ): Promise<boolean> {
    try {
      const key = `${this.PREFIX}${companyId}:${campaignId}:${contactId}:${stage}`;
      const result = await redisClient.setex(key, this.TTL, "1");
      return result === "OK";
    } catch (error) {
      logger.error(`Erro ao marcar mensagem como processada: ${error.message}`);
      return false;
    }
  }

  /**
   * Verifica se mensagem já foi processada
   */
  static async isProcessed(
    companyId: number,
    campaignId: number,
    contactId: number,
    stage: string = "main"
  ): Promise<boolean> {
    try {
      const key = `${this.PREFIX}${companyId}:${campaignId}:${contactId}:${stage}`;
      const exists = await redisClient.exists(key);
      return exists === 1;
    } catch (error) {
      logger.error(`Erro ao verificar se mensagem foi processada: ${error.message}`);
      return false;
    }
  }

  /**
   * Remove marcação de processado (útil para retry)
   */
  static async removeProcessed(
    companyId: number,
    campaignId: number,
    contactId: number,
    stage: string = "main"
  ): Promise<void> {
    try {
      const key = `${this.PREFIX}${companyId}:${campaignId}:${contactId}:${stage}`;
      await redisClient.del(key);
    } catch (error) {
      logger.error(`Erro ao remover marcação de processado: ${error.message}`);
    }
  }

  /**
   * Limpa cache de uma campanha específica
   */
  static async clearCampaignCache(campaignId: number): Promise<void> {
    try {
      const pattern = `${this.PREFIX}*:${campaignId}:*`;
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
      logger.error(`Erro ao limpar cache da campanha: ${error.message}`);
    }
  }
}

