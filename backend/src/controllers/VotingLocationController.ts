import { Request, Response } from "express";
import { QueryTypes } from "sequelize";
import * as path from "path";
import * as fs from "fs";
import sequelize from "../database";
import VotingLocation from "../models/VotingLocation";
import AppError from "../errors/AppError";
import { validateBBox, validateTileParams, validateUF } from "../utils/spatialValidation";
import { importCSV as tseImportCSV } from "../services/TSEImportService/TSEImportService";
import { fetchAndImportFromTSE, listAvailableYears } from "../services/TSEImportService/TSEFetchService";
import { geocodePending } from "../services/VotingLocationGeocodingService/VotingLocationGeocodingService";
import logger from "../utils/logger";

/**
 * POST /geo-kpis/voting-locations/import
 * Accept multer file upload, validate CSV, call TSEImportService.
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */
export const importCSV = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const file = req.file as Express.Multer.File;

  if (!file) {
    throw new AppError("Nenhum arquivo enviado");
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== ".csv") {
    // Clean up uploaded file
    fs.unlink(file.path, () => {});
    throw new AppError("Arquivo inválido: apenas arquivos .csv são aceitos");
  }

  try {
    const summary = await tseImportCSV(file.path, companyId, file.originalname);
    return res.status(200).json(summary);
  } finally {
    // Clean up uploaded file
    fs.unlink(file.path, () => {});
  }
};


/**
 * POST /geo-kpis/voting-locations/geocode
 * Trigger async geocoding for pending records.
 * Requirements: 8.1, 8.2, 8.3, 8.4
 */
export const triggerGeocode = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  const pendingCount = await VotingLocation.count({
    where: {
      companyId,
      geocodingStatus: "pending"
    }
  });

  // Fire-and-forget geocoding in background
  setImmediate(() => {
    geocodePending(companyId).catch(err => {
      logger.error(
        `VotingLocationController: Erro na geocodificação assíncrona para companyId=${companyId} — ${err.message}`
      );
    });
  });

  return res.status(202).json({
    message: "Geocodificação iniciada",
    pendingCount
  });
};

/**
 * GET /geo-kpis/voting-locations/geojson
 * Return GeoJSON FeatureCollection filtered by bbox and optional uf/municipio.
 * Requirements: 5.1–5.8
 */
export const geojson = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const bbox = validateBBox(req.query);

  // Build dynamic filters
  let extraFilters = "";
  const binds: any[] = [companyId, bbox.west, bbox.south, bbox.east, bbox.north];
  let bindIdx = 6;

  if (req.query.uf) {
    const uf = validateUF(req.query.uf as string);
    extraFilters += " AND UPPER(TRIM(uf)) = UPPER(TRIM($" + bindIdx + "))";
    binds.push(uf);
    bindIdx++;
  }

  if (req.query.municipio) {
    extraFilters += " AND UPPER(TRIM(municipio)) LIKE UPPER(TRIM($" + bindIdx + "))";
    binds.push(req.query.municipio as string);
    bindIdx++;
  }

  // Auto-filter by political area of operation when no explicit filters
  if (!req.query.uf && !req.query.municipio && req.geoScope?.configured) {
    if (req.geoScope.operationCity) {
      extraFilters += " AND LOWER(unaccent(municipio)) = LOWER(unaccent($" + bindIdx + "))";
      binds.push(req.geoScope.operationCity);
      bindIdx++;
    }
    if (req.geoScope.operationState) {
      extraFilters += " AND LOWER(unaccent(uf)) = LOWER(unaccent($" + bindIdx + "))";
      binds.push(req.geoScope.operationState);
      bindIdx++;
    }
  }

  console.log(
    "=== VotingLocation geojson DEBUG === companyId=" + companyId +
    " geoScope=" + JSON.stringify({
      configured: req.geoScope?.configured,
      city: req.geoScope?.operationCity,
      state: req.geoScope?.operationState
    }) +
    " extraFilters=" + extraFilters +
    " binds=" + JSON.stringify(binds)
  );

  const sql =
    "SELECT json_build_object(" +
    "  'type', 'FeatureCollection'," +
    "  'features', COALESCE(json_agg(json_build_object(" +
    "    'type', 'Feature'," +
    "    'geometry', ST_AsGeoJSON(geom)::json," +
    "    'properties', json_build_object(" +
    "      'id', id," +
    "      'zonaNumero', \"zonaNumero\"," +
    "      'secao', secao," +
    "      'localNome', \"localNome\"," +
    "      'endereco', endereco," +
    "      'bairro', bairro," +
    "      'municipio', municipio," +
    "      'uf', uf" +
    "    )" +
    "  )), '[]'::json)" +
    ") AS geojson " +
    "FROM \"VotingLocations\" " +
    "WHERE \"companyId\" = $1 " +
    "  AND geom IS NOT NULL " +
    "  AND ST_Intersects(geom, ST_MakeEnvelope($2, $3, $4, $5, 4326))" +
    extraFilters;

  const [result]: any = await sequelize.query(sql, {
    bind: binds,
    type: QueryTypes.SELECT
  });

  return res.json(result.geojson);
}


/**
 * GET /geo-kpis/voting-locations/mvt/:z/:x/:y.pbf
 * Return MVT protobuf tile for the given z/x/y.
 * Requirements: 6.1–6.8
 */
export const mvt = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { z, x, y } = validateTileParams(req.params);

  const sql = `
    WITH tile AS (
      SELECT ST_TileEnvelope($1, $2, $3) AS envelope
    ),
    mvtgeom AS (
      SELECT
        ST_AsMVTGeom(v.geom, t.envelope) AS geom,
        v.id,
        v."zonaNumero",
        v.secao,
        v."localNome",
        v.municipio
      FROM "VotingLocations" v, tile t
      WHERE v."companyId" = $4
        AND v.geom IS NOT NULL
        AND ST_Intersects(v.geom, t.envelope)
    )
    SELECT ST_AsMVT(mvtgeom, 'voting_locations') AS tile
    FROM mvtgeom;
  `;

  const [result]: any = await sequelize.query(sql, {
    bind: [z, x, y, companyId],
    type: QueryTypes.SELECT
  });

  const tileData = result.tile;

  if (!tileData || tileData.length === 0) {
    return res.status(204).send();
  }

  res.set("Content-Type", "application/x-protobuf");
  return res.send(tileData);
};

/**
 * GET /geo-kpis/voting-locations
 * List voting locations with optional filters and pagination.
 * Requirements: 9.1–9.6
 */
export const list = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const {
    uf,
    municipio,
    zonaNumero,
    geocodingStatus,
    limit: limitParam,
    offset: offsetParam
  } = req.query as Record<string, string | undefined>;

  const where: any = { companyId };

  if (uf) {
    const validUf = validateUF(uf);
    where.uf = validUf;
  }

  if (municipio) {
    where.municipio = municipio;
  }

  if (zonaNumero) {
    where.zonaNumero = parseInt(zonaNumero, 10);
  }

  if (geocodingStatus) {
    where.geocodingStatus = geocodingStatus;
  }

  const limit = limitParam ? Math.min(parseInt(limitParam, 10) || 50, 1000) : 50;
  const offset = offsetParam ? parseInt(offsetParam, 10) || 0 : 0;

  const { count, rows } = await VotingLocation.findAndCountAll({
    where,
    limit,
    offset,
    order: [["id", "ASC"]],
    attributes: { exclude: ["geom"] }
  });

  res.set("X-Total-Count", String(count));
  res.set("Access-Control-Expose-Headers", "X-Total-Count");

  return res.json(rows);
};

/**
 * GET /geo-kpis/voting-locations/stats
 * Return geocoding status counts for the company.
 * Requirements: 9.7
 */
export const stats = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  const total = await VotingLocation.count({ where: { companyId } });
  const pending = await VotingLocation.count({
    where: { companyId, geocodingStatus: "pending" }
  });
  const success = await VotingLocation.count({
    where: { companyId, geocodingStatus: "success" }
  });
  const failed = await VotingLocation.count({
    where: { companyId, geocodingStatus: "failed" }
  });

  return res.json({ total, pending, success, failed });
};

/**
 * POST /geo-kpis/voting-locations/fetch-tse
 * Fetch voting location data directly from TSE open data portal.
 * Accepts optional year and uf query params.
 */
export const fetchFromTSE = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const year = parseInt(req.body.year as string, 10) || 2024;
  const uf = req.body.uf as string | undefined;

  if (year < 1994 || year > 2030) {
    throw new AppError("Ano inválido. Informe um ano entre 1994 e 2030");
  }

  if (uf) {
    validateUF(uf);
  }

  // Start async import and return 202
  setImmediate(() => {
    fetchAndImportFromTSE(companyId, year, uf).catch(err => {
      logger.error(
        `VotingLocationController: Erro ao buscar dados do TSE para companyId=${companyId} — ${err.message}`
      );
    });
  });

  return res.status(202).json({
    message: `Importação do TSE iniciada para o ano ${year}${uf ? ` (UF: ${uf})` : ""}`,
    year,
    uf: uf || null,
  });
};

/**
 * GET /geo-kpis/voting-locations/available-years
 * List available election years from TSE open data portal.
 */
export const availableYears = async (
  _req: Request,
  res: Response
): Promise<Response> => {
  const years = await listAvailableYears();
  return res.json({ years });
};
