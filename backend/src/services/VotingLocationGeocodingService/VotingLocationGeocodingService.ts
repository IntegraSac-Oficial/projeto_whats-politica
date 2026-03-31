import axios from "axios";
import { QueryTypes } from "sequelize";
import sequelize from "../../database";
import VotingLocation from "../../models/VotingLocation";
import logger from "../../utils/logger";

const NOMINATIM_TIMEOUT = 5000;
const NOMINATIM_USER_AGENT = "HelpChats-CRM/1.0 (geocoding-service)";
const BATCH_LIMIT = 50;

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

/**
 * Build the geocoding query string from address parts, skipping empty ones.
 * Always appends "Brasil" at the end.
 *
 * Exported for testability (Property 7).
 */
export function buildAddressQuery(
  endereco: string | null,
  bairro: string | null,
  municipio: string,
  uf: string
): string {
  const parts = [endereco, bairro, municipio, uf, "Brasil"].filter(
    (p): p is string => !!p && p.trim().length > 0
  );
  return parts.join(", ");
}

/**
 * Query Nominatim for coordinates from an address string.
 * Reuses the same pattern as GeocodingService.fetchCoordsFromNominatim.
 */
async function fetchCoordsFromNominatim(
  address: string
): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const response = await axios.get<NominatimResult[]>(
      "https://nominatim.openstreetmap.org/search",
      {
        params: {
          format: "json",
          q: address
        },
        headers: {
          "User-Agent": NOMINATIM_USER_AGENT
        },
        timeout: NOMINATIM_TIMEOUT
      }
    );

    if (!response.data || response.data.length === 0) {
      return null;
    }

    const first = response.data[0];
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);

    if (isNaN(latitude) || isNaN(longitude)) {
      return null;
    }

    return { latitude, longitude };
  } catch (error: any) {
    logger.warn(
      `VotingLocationGeocodingService: Falha Nominatim para "${address}" — ${error.message}`
    );
    return null;
  }
}

/**
 * Sleep helper for rate limiting.
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Geocode pending VotingLocations for a given company.
 *
 * - Fetches up to 50 records with geocodingStatus = 'pending'
 * - Builds address query string from address parts (skipping empty)
 * - Calls Nominatim with 1 req/s rate limit
 * - On success: updates geom via raw SQL ST_SetSRID(ST_MakePoint(lng, lat), 4326), sets status 'success'
 * - On failure: sets status 'failed', logs the address
 *
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 */
export async function geocodePending(
  companyId: number
): Promise<{ processed: number; success: number; failed: number }> {
  const result = { processed: 0, success: 0, failed: 0 };

  const pendingLocations = await VotingLocation.findAll({
    where: {
      companyId,
      geocodingStatus: "pending"
    },
    limit: BATCH_LIMIT
  });

  for (const location of pendingLocations) {
    result.processed++;

    const address = buildAddressQuery(
      location.endereco,
      location.bairro,
      location.municipio,
      location.uf
    );

    const coords = await fetchCoordsFromNominatim(address);

    if (coords) {
      try {
        await sequelize.query(
          `UPDATE "VotingLocations"
           SET "geom" = ST_SetSRID(ST_MakePoint($1, $2), 4326),
               "geocodingStatus" = 'success',
               "updatedAt" = NOW()
           WHERE "id" = $3`,
          {
            bind: [coords.longitude, coords.latitude, location.id],
            type: QueryTypes.UPDATE
          }
        );
        result.success++;
      } catch (error: any) {
        logger.error(
          `VotingLocationGeocodingService: Erro ao atualizar geom para id=${location.id} — ${error.message}`
        );
        await markFailed(location.id);
        result.failed++;
      }
    } else {
      logger.warn(
        `VotingLocationGeocodingService: Geocodificação falhou para id=${location.id}, endereço="${address}"`
      );
      await markFailed(location.id);
      result.failed++;
    }

    // Rate limit: 1 request per second (Requirement 4.4)
    if (result.processed < pendingLocations.length) {
      await sleep(1000);
    }
  }

  logger.info(
    `VotingLocationGeocodingService: companyId=${companyId} — ${result.processed} processados, ${result.success} sucesso, ${result.failed} falhas`
  );

  return result;
}

/**
 * Mark a VotingLocation as failed.
 */
async function markFailed(id: number): Promise<void> {
  try {
    await VotingLocation.update(
      { geocodingStatus: "failed" },
      { where: { id } }
    );
  } catch (error: any) {
    logger.error(
      `VotingLocationGeocodingService: Erro ao marcar id=${id} como failed — ${error.message}`
    );
  }
}

export default { geocodePending, buildAddressQuery };
