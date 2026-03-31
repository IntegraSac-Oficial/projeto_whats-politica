import AppError from "../errors/AppError";
import { VALID_UFS } from "../services/GeoScopeService/GeoScopeService";

export interface BBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

/**
 * Validates bounding box query parameters.
 * west/east ∈ [-180, 180], south/north ∈ [-90, 90], south < north, west < east.
 * Throws AppError(400) on failure.
 *
 * Requirements: 10.1
 */
export function validateBBox(query: any): BBox {
  const west = parseFloat(query.west);
  const south = parseFloat(query.south);
  const east = parseFloat(query.east);
  const north = parseFloat(query.north);

  if (isNaN(west) || west < -180 || west > 180) {
    throw new AppError("Parâmetro bbox inválido: west deve estar entre -180 e 180");
  }
  if (isNaN(east) || east < -180 || east > 180) {
    throw new AppError("Parâmetro bbox inválido: east deve estar entre -180 e 180");
  }
  if (isNaN(south) || south < -90 || south > 90) {
    throw new AppError("Parâmetro bbox inválido: south deve estar entre -90 e 90");
  }
  if (isNaN(north) || north < -90 || north > 90) {
    throw new AppError("Parâmetro bbox inválido: north deve estar entre -90 e 90");
  }
  if (south >= north) {
    throw new AppError("Parâmetro bbox inválido: south deve ser menor que north");
  }
  if (west >= east) {
    throw new AppError("Parâmetro bbox inválido: west deve ser menor que east");
  }

  return { west, south, east, north };
}

/**
 * Validates MVT tile parameters.
 * z ∈ [0, 22], x ∈ [0, 2^z - 1], y ∈ [0, 2^z - 1], all integers.
 * Throws AppError(400) on failure.
 *
 * Requirements: 10.3
 */
export function validateTileParams(params: any): { z: number; x: number; y: number } {
  const z = Number(params.z);
  const x = Number(params.x);
  const y = Number(params.y);

  if (!Number.isInteger(z) || z < 0 || z > 22) {
    throw new AppError("Parâmetro de tile inválido: z deve ser inteiro entre 0 e 22");
  }

  const maxTile = Math.pow(2, z) - 1;

  if (!Number.isInteger(x) || x < 0 || x > maxTile) {
    throw new AppError(`Parâmetro de tile inválido: x deve ser inteiro entre 0 e ${maxTile}`);
  }

  if (!Number.isInteger(y) || y < 0 || y > maxTile) {
    throw new AppError(`Parâmetro de tile inválido: y deve ser inteiro entre 0 e ${maxTile}`);
  }

  return { z, x, y };
}

/**
 * Validates a Brazilian UF (state abbreviation).
 * Checks against VALID_UFS from GeoScopeService.
 * Throws AppError(400) on failure.
 *
 * Requirements: 10.2
 */
export function validateUF(uf: string): string {
  const normalized = uf?.toUpperCase?.();
  if (!normalized || !VALID_UFS.includes(normalized)) {
    throw new AppError(`UF inválida: '${uf}'. Informe uma UF brasileira válida (ex: SP, RJ)`);
  }
  return normalized;
}
