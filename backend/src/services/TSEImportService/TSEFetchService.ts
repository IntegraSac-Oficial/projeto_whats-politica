import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import axios from "axios";
import { execSync } from "child_process";
import logger from "../../utils/logger";
import { importCSV } from "./TSEImportService";

const TSE_BASE_URL = "https://cdn.tse.jus.br/estatistica/sead/odsele/eleitorado_locais_votacao";

/**
 * Build the TSE download URL for a given election year.
 */
export function buildTSEUrl(year: number): string {
  return `${TSE_BASE_URL}/eleitorado_local_votacao_${year}.zip`;
}

/**
 * Fetch voting location data directly from the TSE open data portal,
 * extract the CSV, and import into VotingLocations table.
 *
 * Flow:
 * 1. Download ZIP from TSE CDN
 * 2. Extract CSV from ZIP
 * 3. Delegate to TSEImportService.importCSV()
 * 4. Clean up temp files
 */
export async function fetchAndImportFromTSE(
  companyId: number,
  year: number = 2024,
  uf?: string
): Promise<{
  totalProcessed: number;
  totalImported: number;
  totalSkipped: number;
  totalPendingGeocoding: number;
  errors: string[];
}> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tse-import-"));
  const zipPath = path.join(tmpDir, `eleitorado_local_votacao_${year}.zip`);

  try {
    // 1. Download ZIP
    const url = buildTSEUrl(year);
    logger.info(`TSEFetchService: Baixando dados do TSE — ${url}`);

    const response = await axios.get(url, {
      responseType: "stream",
      timeout: 120000, // 2 min timeout for large files
    });

    const writer = fs.createWriteStream(zipPath);
    response.data.pipe(writer);

    await new Promise<void>((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    logger.info(`TSEFetchService: Download concluído — ${zipPath}`);

    // 2. Extract CSV from ZIP
    execSync(`unzip -o "${zipPath}" -d "${tmpDir}"`, { stdio: "pipe" });

    // Find the CSV file (may have UF suffix or be a single file)
    const files = fs.readdirSync(tmpDir).filter(f => f.endsWith(".csv"));

    if (files.length === 0) {
      throw new Error("Nenhum arquivo CSV encontrado no ZIP do TSE");
    }

    // If UF filter provided, try to find UF-specific file
    let csvFile: string;
    if (uf) {
      const ufFile = files.find(f => f.toUpperCase().includes(uf.toUpperCase()));
      csvFile = ufFile || files[0];
    } else {
      // Use the largest file (usually the "BRASIL" or combined file)
      csvFile = files.sort((a, b) => {
        const sizeA = fs.statSync(path.join(tmpDir, a)).size;
        const sizeB = fs.statSync(path.join(tmpDir, b)).size;
        return sizeB - sizeA;
      })[0];
    }

    const csvPath = path.join(tmpDir, csvFile);
    logger.info(`TSEFetchService: Importando CSV — ${csvFile}`);

    // 3. Clean up old data for this year/uf before importing
    const { QueryTypes } = await import("sequelize");
    const db = await import("../../database");

    if (uf) {
      await db.default.query(
        `DELETE FROM "VotingLocations" WHERE "companyId" = $1 AND "sourceFile" LIKE $2 AND UPPER("uf") = $3`,
        { bind: [companyId, `tse-${year}-%`, uf.toUpperCase()], type: QueryTypes.DELETE }
      );
    } else {
      await db.default.query(
        `DELETE FROM "VotingLocations" WHERE "companyId" = $1 AND "sourceFile" LIKE $2`,
        { bind: [companyId, `tse-${year}-%`], type: QueryTypes.DELETE }
      );
    }
    logger.info(`TSEFetchService: Dados antigos removidos (year=${year}, uf=${uf || 'ALL'})`);

    // 4. Import CSV (filter by UF if provided)
    const summary = await importCSV(csvPath, companyId, `tse-${year}-${csvFile}`, uf);

    logger.info(
      `TSEFetchService: Importação concluída — ${summary.totalImported} importados, ` +
      `${summary.totalSkipped} ignorados, ${summary.totalPendingGeocoding} pendentes`
    );

    return summary;
  } finally {
    // 4. Cleanup
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      logger.warn(`TSEFetchService: Falha ao limpar diretório temporário ${tmpDir}`);
    }
  }
}

/**
 * List available years from TSE open data portal.
 * Checks which years have the voting location dataset available.
 */
export async function listAvailableYears(): Promise<number[]> {
  try {
    const { data } = await axios.get(
      "https://dadosabertos.tse.jus.br/api/3/action/package_list",
      { timeout: 10000 }
    );

    if (!data?.success || !Array.isArray(data.result)) {
      return [2024];
    }

    const years: number[] = [];
    for (const pkg of data.result) {
      if (typeof pkg === "string" && pkg.startsWith("eleitorado-")) {
        const match = pkg.match(/eleitorado-(\d{4})$/);
        if (match) {
          years.push(parseInt(match[1], 10));
        }
      }
    }

    return years.length > 0 ? years.sort((a, b) => b - a) : [2024];
  } catch {
    return [2024];
  }
}

export default { fetchAndImportFromTSE, listAvailableYears, buildTSEUrl };
