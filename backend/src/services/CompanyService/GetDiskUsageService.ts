import fs from "fs/promises";
import path from "path";
import AppError from "../../errors/AppError";
import cache from "../../libs/cache";

interface DiskUsageResponse {
  usedSpace: number;
  formattedUsedSpace: string;
}

const CACHE_KEY_PREFIX = "diskUsage:company:";
const CACHE_TTL_SECONDS = 60 * 60 * 6;

async function getDirectorySize(directoryPath: string): Promise<number> {
  let totalSize = 0;
  try {
    const files = await fs.readdir(directoryPath, { withFileTypes: true });

    for (const file of files) {
      const filePath = path.join(directoryPath, file.name);
      if (file.isDirectory()) {
        totalSize += await getDirectorySize(filePath);
      } else if (file.isFile()) {
        const stats = await fs.stat(filePath);
        totalSize += stats.size;
      }
    }
  } catch (error) {
    if (error.code === "ENOENT") {
      return 0;
    }
    console.error(
      `Erro ao calcular o tamanho do diretório ${directoryPath}:`,
      error
    );
    throw new AppError(`Erro ao calcular o tamanho do diretório.`);
  }
  return totalSize;
}

function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

const GetDiskUsageService = async (
  companyId: number | string
): Promise<DiskUsageResponse> => {
  if (!companyId) {
    throw new AppError("ERR_COMPANY_ID_NOT_PROVIDED", 400);
  }

  const cacheKey = `${CACHE_KEY_PREFIX}${companyId}`;

  try {
    const cachedResult = await cache.get(cacheKey);
    if (cachedResult) {
      return JSON.parse(cachedResult) as DiskUsageResponse;
    }
  } catch (error) {
    console.error(
      `Erro ao buscar do cache para companyId ${companyId}:`,
      error
    );
  }

  const companyDirectory = path.resolve(
    __dirname,
    "..",
    "..",
    "..",
    "public",
    `company${companyId}`
  );

  try {
    const usedSpace = await getDirectorySize(companyDirectory);
    const result: DiskUsageResponse = {
      usedSpace,
      formattedUsedSpace: formatBytes(usedSpace)
    };

    try {
      await cache.set(
        cacheKey,
        JSON.stringify(result),
        "EX",
        CACHE_TTL_SECONDS
      );
    } catch (error) {
      console.error(
        `Erro ao salvar no cache para companyId ${companyId}:`,
        error
      );
    }

    return result;
  } catch (error) {
    console.error(
      "Erro no GetDiskUsageService ao calcular o uso de disco:",
      error
    );
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Falha ao obter o uso de disco da empresa.", 500);
  }
};

export default GetDiskUsageService;
