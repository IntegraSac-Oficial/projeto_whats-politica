import redisClient from "./redisClient";
import logger from "../utils/logger";

/**
 * Lock distribuído para verificação de campanhas
 * Substitui a flag global isProcessing
 */
export class CampaignLock {
  private static readonly LOCK_KEY = "campaign:verify:lock";
  private static readonly LOCK_TTL = 30; // 30 segundos

  /**
   * Adquire lock para verificação de campanhas
   * @returns true se adquiriu o lock, false caso contrário
   */
  static async acquire(): Promise<boolean> {
    try {
      const lockValue = `${process.pid}-${Date.now()}`;
      const result = await redisClient.set(
        this.LOCK_KEY,
        lockValue,
        "EX",
        this.LOCK_TTL,
        "NX"
      );

      if (result === "OK") {
        logger.debug("Lock adquirido para verificação de campanhas");
        return true;
      }

      return false;
    } catch (error) {
      logger.error(`Erro ao adquirir lock: ${error.message}`);
      return false;
    }
  }

  /**
   * Libera o lock
   */
  static async release(): Promise<void> {
    try {
      await redisClient.del(this.LOCK_KEY);
      logger.debug("Lock liberado para verificação de campanhas");
    } catch (error) {
      logger.error(`Erro ao liberar lock: ${error.message}`);
    }
  }

  /**
   * Verifica se o lock está ativo
   */
  static async isLocked(): Promise<boolean> {
    try {
      const exists = await redisClient.exists(this.LOCK_KEY);
      return exists === 1;
    } catch (error) {
      logger.error(`Erro ao verificar lock: ${error.message}`);
      return false;
    }
  }
}

