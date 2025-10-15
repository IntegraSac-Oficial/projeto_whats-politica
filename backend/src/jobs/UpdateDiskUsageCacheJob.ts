import cron from "node-cron";
import Company from "../models/Company";
import GetDiskUsageService from "../services/CompanyService/GetDiskUsageService";
import logger from "../utils/logger";

const CRON_EXPRESSION = "0 3 * * *";

const updateAllCompaniesDiskUsageCache = async (): Promise<void> => {
  try {
    const companies = await Company.findAll({
      where: { status: true },
      attributes: ["id", "name"]
    });

    if (!companies || companies.length === 0) {
      return;
    }

    for (const company of companies) {
      try {
        await GetDiskUsageService(company.id);
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        logger.error(`Erro ao atualizar cache de uso de disco para empresa ID ${company.id}: ${error.message}`);
      }
    }
  } catch (error) {
    logger.error(`Erro geral no job de atualização do cache de uso de disco: ${error.message}`);
  }
};

export const scheduleDiskUsageCacheUpdate = (): void => {

  if (!cron.validate(CRON_EXPRESSION)) {
    logger.error(`Expressão cron inválida para o job de uso de disco: ${CRON_EXPRESSION}. Job não será agendado.`);
    return;
  }

  cron.schedule(CRON_EXPRESSION, updateAllCompaniesDiskUsageCache);
};

export default updateAllCompaniesDiskUsageCache;