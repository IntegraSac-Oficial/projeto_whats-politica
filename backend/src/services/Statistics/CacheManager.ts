import redisClient from "../../libs/redisClient";
import logger from "../../utils/logger";
import { scanAndDel } from "../../libs/redisUtils";
import { clearTicketsAndTimesCache } from "./DashTicketsAndTimes";
import { clearStatisticsPerUserCache } from "./StatisticsPerUsers";
import { clearExtendedMetricsCache } from "./ExtendedDashboardMetrics";
import { clearTopContactsCache } from "./TopContactsMetrics";
import { clearDashTicketsChannelsCache } from "./DashTicketsChannels";
import { clearDashTicketsEvolutionByPeriodCache } from "./DashTicketsEvolutionByPeriod";
import { clearDashTicketsEvolutionChannelsCache } from "./DashTicketsEvolutionChannels";
import { clearDashTicketsQueueCache } from "./DashTicketsQueue";
import { clearDashTicketsPerUsersDetailCache } from "./DashTicketsPerUsersDetail";

/**
 * @param companyId
 */
export const clearAllStatisticsCache = async (
  companyId: string | number
): Promise<void> => {
  try {
    await clearStatisticsPerUserCache(companyId);

    await clearTicketsAndTimesCache(companyId);

    await clearExtendedMetricsCache(companyId);

    await clearTopContactsCache(companyId);

    await clearDashTicketsChannelsCache(companyId);

    await clearDashTicketsEvolutionByPeriodCache(companyId);

    await clearDashTicketsEvolutionChannelsCache(companyId);

    await clearDashTicketsQueueCache(companyId);

    await clearDashTicketsPerUsersDetailCache(companyId);

    await scanAndDel(`*:${companyId}:*`);
  } catch (error) {
    logger.error(`Erro ao limpar caches de estatísticas: ${error}`);
  }
};

/**
 * @param cacheKeyPattern
 */
export const clearCacheByPattern = async (
  cacheKeyPattern: string
): Promise<void> => {
  try {
    await scanAndDel(cacheKeyPattern);
  } catch (error) {
    logger.error(
      `Erro ao limpar cache com padrão ${cacheKeyPattern}: ${error}`
    );
  }
};

const CacheManager = {
  clearAllStatisticsCache,
  clearCacheByPattern,

  getRedisStats: async (): Promise<any> => {
    try {
      const info = await redisClient.info();
      return {
        info,
        dbSize: await redisClient.dbsize(),
        status: "connected"
      };
    } catch (error) {
      logger.error(`Erro ao obter estatísticas do Redis: ${error}`);
      return {
        error: error.message,
        status: "error"
      };
    }
  }
};

export default CacheManager;
