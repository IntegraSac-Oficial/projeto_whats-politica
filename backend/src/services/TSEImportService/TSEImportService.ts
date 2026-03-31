import * as fs from "fs";
import * as readline from "readline";
import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import logger from "../../utils/logger";

export interface ParsedRecord {
  zonaNumero: number;
  secao: string;
  localNome: string;
  endereco: string | null;
  bairro: string | null;
  municipio: string;
  uf: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ImportSummary {
  totalProcessed: number;
  totalImported: number;
  totalSkipped: number;
  totalPendingGeocoding: number;
  errors: string[];
}

/**
 * Strip surrounding quotes from a CSV field.
 */
function unquote(s: string | undefined): string {
  if (!s) return "";
  const trimmed = s.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Parse a single CSV line into a structured record.
 *
 * TSE "Eleitorado por local de votação" CSV format (semicolon-separated, quoted, Latin-1):
 *  0: DT_GERACAO, 1: HH_GERACAO, 2: AA_ELEICAO, 3: DT_ELEICAO, 4: DS_ELEICAO,
 *  5: NR_TURNO, 6: SG_UF, 7: CD_MUNICIPIO, 8: NM_MUNICIPIO, 9: NR_ZONA,
 * 10: NR_SECAO, 11: CD_TIPO_SECAO_AGREGADA, 12: DS_TIPO_SECAO_AGREGADA,
 * 13: NR_SECAO_PRINCIPAL, 14: NR_LOCAL_VOTACAO, 15: NM_LOCAL_VOTACAO,
 * 16: CD_TIPO_LOCAL, 17: DS_TIPO_LOCAL, 18: DS_ENDERECO, 19: NM_BAIRRO,
 * 20: NR_CEP, 21: NR_TELEFONE_LOCAL, 22: NR_LATITUDE, 23: NR_LONGITUDE, ...
 *
 * Returns null if required fields are missing or invalid.
 */
export function parseCSVLine(line: string): ParsedRecord | null {
  if (!line || !line.trim()) return null;

  const fields = line.split(";");

  const uf = unquote(fields[6]);
  const municipio = unquote(fields[8]);
  const zonaNumeroRaw = unquote(fields[9]);
  const secao = unquote(fields[10]);
  const localNome = unquote(fields[15]);
  const endereco = unquote(fields[18]);
  const bairro = unquote(fields[19]);
  const latRaw = unquote(fields[22]);
  const lngRaw = unquote(fields[23]);

  const zonaNumero = parseInt(zonaNumeroRaw, 10);

  // Validate required fields
  if (isNaN(zonaNumero) || !secao || !localNome || !municipio || !uf) {
    return null;
  }

  let latitude: number | null = null;
  let longitude: number | null = null;

  if (latRaw && lngRaw && latRaw !== "-1" && lngRaw !== "-1") {
    const lat = parseFloat(latRaw);
    const lng = parseFloat(lngRaw);
    if (
      !isNaN(lat) && !isNaN(lng) &&
      lat >= -90 && lat <= 90 &&
      lng >= -180 && lng <= 180
    ) {
      latitude = lat;
      longitude = lng;
    }
  }

  return {
    zonaNumero,
    secao,
    localNome,
    endereco: endereco || null,
    bairro: bairro || null,
    municipio,
    uf,
    latitude,
    longitude
  };
}

/**
 * Import a TSE CSV file into VotingLocations table.
 * Streams the file line-by-line for memory efficiency.
 * Bulk inserts in batches of 500 rows using raw SQL for PostGIS GEOMETRY support.
 */
export async function importCSV(
  filePath: string,
  companyId: number,
  fileName: string,
  filterUf?: string
): Promise<ImportSummary> {
  const summary: ImportSummary = {
    totalProcessed: 0,
    totalImported: 0,
    totalSkipped: 0,
    totalPendingGeocoding: 0,
    errors: []
  };

  const BATCH_SIZE = 500;
  let batch: ParsedRecord[] = [];
  let isHeader = true;

  const fileStream = fs.createReadStream(filePath, { encoding: "latin1" });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    // Skip header line
    if (isHeader) {
      isHeader = false;
      continue;
    }

    summary.totalProcessed++;

    const record = parseCSVLine(line);
    if (!record) {
      summary.totalSkipped++;
      const lineNum = summary.totalProcessed;
      const errMsg = "Linha " + lineNum + ": campos obrigatórios ausentes ou inválidos";
      summary.errors.push(errMsg);
      logger.warn("TSEImportService: " + errMsg);
      continue;
    }

    // Filter by UF if specified
    if (filterUf && record.uf.toUpperCase() !== filterUf.toUpperCase()) {
      summary.totalSkipped++;
      continue;
    }

    batch.push(record);

    if (batch.length >= BATCH_SIZE) {
      await insertBatch(batch, companyId, fileName, summary);
      batch = [];
    }
  }

  // Insert remaining records
  if (batch.length > 0) {
    await insertBatch(batch, companyId, fileName, summary);
  }

  logger.info(
    "TSEImportService: Importação concluída — " +
    summary.totalImported + " importados, " +
    summary.totalSkipped + " ignorados, " +
    summary.totalPendingGeocoding + " pendentes de geocodificação"
  );

  return summary;
}

/**
 * Build a parameterized value clause for a single record.
 * Returns the SQL fragment and the bind parameters.
 */
function buildRecordClause(
  record: ParsedRecord,
  companyId: number,
  fileName: string,
  now: string,
  startIdx: number
): { clause: string; params: any[]; nextIdx: number } {
  const hasCoords = record.latitude !== null && record.longitude !== null;
  const geocodingStatus = hasCoords ? "success" : "pending";

  if (hasCoords) {
    const i = startIdx;
    const clause =
      "($" + i +
      ", $" + (i + 1) +
      ", $" + (i + 2) +
      ", $" + (i + 3) +
      ", $" + (i + 4) +
      ", $" + (i + 5) +
      ", $" + (i + 6) +
      ", $" + (i + 7) +
      ", ST_SetSRID(ST_MakePoint($" + (i + 8) + ", $" + (i + 9) + "), 4326)" +
      ", $" + (i + 10) +
      ", $" + (i + 11) +
      ", $" + (i + 12) +
      ", $" + (i + 12) + ")";
    const params = [
      companyId,
      record.zonaNumero,
      record.secao,
      record.localNome,
      record.endereco,
      record.bairro,
      record.municipio,
      record.uf,
      record.longitude,
      record.latitude,
      geocodingStatus,
      fileName,
      now
    ];
    return { clause, params, nextIdx: i + 13 };
  }

  const i = startIdx;
  const clause =
    "($" + i +
    ", $" + (i + 1) +
    ", $" + (i + 2) +
    ", $" + (i + 3) +
    ", $" + (i + 4) +
    ", $" + (i + 5) +
    ", $" + (i + 6) +
    ", $" + (i + 7) +
    ", NULL" +
    ", $" + (i + 8) +
    ", $" + (i + 9) +
    ", $" + (i + 10) +
    ", $" + (i + 10) + ")";
  const params = [
    companyId,
    record.zonaNumero,
    record.secao,
    record.localNome,
    record.endereco,
    record.bairro,
    record.municipio,
    record.uf,
    geocodingStatus,
    fileName,
    now
  ];
  return { clause, params, nextIdx: i + 11 };
}

/**
 * Insert a batch of parsed records into VotingLocations using raw SQL.
 * Uses ST_SetSRID(ST_MakePoint(lng, lat), 4326) for geometry when coordinates are present.
 */
async function insertBatch(
  records: ParsedRecord[],
  companyId: number,
  fileName: string,
  summary: ImportSummary
): Promise<void> {
  if (records.length === 0) return;

  const now = new Date().toISOString();
  const valueClauses: string[] = [];
  const allParams: any[] = [];
  let idx = 1;

  for (const record of records) {
    const result = buildRecordClause(record, companyId, fileName, now, idx);
    valueClauses.push(result.clause);
    allParams.push(...result.params);
    idx = result.nextIdx;
  }

  const sql =
    'INSERT INTO "VotingLocations"' +
    ' ("companyId", "zonaNumero", "secao", "localNome", "endereco", "bairro",' +
    ' "municipio", "uf", "geom", "geocodingStatus", "sourceFile", "createdAt", "updatedAt")' +
    " VALUES " + valueClauses.join(", ");

  try {
    await sequelize.query(sql, {
      bind: allParams,
      type: QueryTypes.INSERT
    });

    for (const record of records) {
      summary.totalImported++;
      if (record.latitude === null || record.longitude === null) {
        summary.totalPendingGeocoding++;
      }
    }
  } catch (error: any) {
    logger.error("TSEImportService: Erro ao inserir lote — " + error.message);
    summary.totalSkipped += records.length;
    summary.errors.push(
      "Erro ao inserir lote de " + records.length + " registros: " + error.message
    );
  }
}

export default { parseCSVLine, importCSV };
