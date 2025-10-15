import { clearAllStatisticsCache } from "./CacheManager";
import logger from "../../utils/logger";

interface Ticket {
  id: number;
  companyId: number | string;
  status?: string;
  userId?: number;
  queueId?: number;
}

const CacheInvalidationService = {
  invalidateAfterStatusChange: async (ticket: Ticket, oldStatus?: string): Promise<void> => {
    try {
      if (!ticket || !ticket.companyId) {
        logger.warn("Tentativa de invalidar cache com ticket inválido");
        return;
      }

      if (oldStatus !== ticket.status || ticket.userId !== undefined) {
        await clearAllStatisticsCache(ticket.companyId);
      }
    } catch (error) {
      logger.error(`Erro ao invalidar cache após mudança de status: ${error}`);
    }
  },

  invalidateAfterTransfer: async (ticket: Ticket): Promise<void> => {
    try {
      if (!ticket || !ticket.companyId) {
        logger.warn("Tentativa de invalidar cache com ticket inválido");
        return;
      }

      await clearAllStatisticsCache(ticket.companyId);
    } catch (error) {
      logger.error(`Erro ao invalidar cache após transferência: ${error}`);
    }
  },

  invalidateAfterClosing: async (ticket: Ticket): Promise<void> => {
    try {
      if (!ticket || !ticket.companyId) {
        logger.warn("Tentativa de invalidar cache com ticket inválido");
        return;
      }

      await clearAllStatisticsCache(ticket.companyId);
    } catch (error) {
      logger.error(`Erro ao invalidar cache após fechamento: ${error}`);
    }
  },

  invalidateAfterReopening: async (ticket: Ticket): Promise<void> => {
    try {
      if (!ticket || !ticket.companyId) {
        logger.warn("Tentativa de invalidar cache com ticket inválido");
        return;
      }

      await clearAllStatisticsCache(ticket.companyId);
    } catch (error) {
      logger.error(`Erro ao invalidar cache após reabertura: ${error}`);
    }
  }
};

export default CacheInvalidationService; 