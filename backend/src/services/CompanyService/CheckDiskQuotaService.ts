import Company from "../../models/Company";
import Plan from "../../models/Plan";
import AppError from "../../errors/AppError";
import GetDiskUsageService from "./GetDiskUsageService";
import logger from "../../utils/logger";

interface CheckQuotaArgs {
  companyId: number | string;
  incomingFileSizeInBytes: number;
}

const CheckDiskQuotaService = async ({
  companyId,
  incomingFileSizeInBytes
}: CheckQuotaArgs): Promise<boolean> => {
  if (!companyId) {
    throw new AppError("ERR_COMPANY_ID_NOT_PROVIDED_FOR_QUOTA_CHECK", 400);
  }

  try {
    const company = await Company.findByPk(companyId, { include: [Plan] });
    if (!company) {
      logger.error(`Empresa ${companyId} não encontrada para verificação de quota.`);
      throw new AppError("ERR_COMPANY_NOT_FOUND_FOR_QUOTA_CHECK", 404);
    }

    if (!company.plan) {
      logger.info(`Empresa ${companyId} não possui plano associado. Quota não verificada.`);
      return false;
    }

    const diskQuotaMB = company.plan.diskQuota;
    if (diskQuotaMB === null || diskQuotaMB === undefined || diskQuotaMB <= 0) {
      return false;
    }

    const diskQuotaBytes = diskQuotaMB * 1024 * 1024;

    const currentDiskUsage = await GetDiskUsageService(companyId);
    const currentUsedBytes = currentDiskUsage.usedSpace;

    if (currentUsedBytes + incomingFileSizeInBytes > diskQuotaBytes) {
      return true;
    }

    return false;
  } catch (error) {
    logger.error(`Erro ao verificar quota de disco para companyId ${companyId}: ${error.message}`);
    if (error instanceof AppError) throw error;
    throw new AppError("ERR_CHECKING_DISK_QUOTA", 500);
  }
};

export default CheckDiskQuotaService; 