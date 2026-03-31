import axios from "axios";
import logger from "../../utils/logger";
import Contact from "../../models/Contact";
import { isValidCEP, stripCEP } from "../../utils/cepValidator";

const VIACEP_TIMEOUT = 5000;
const NOMINATIM_TIMEOUT = 5000;
const NOMINATIM_USER_AGENT = "HelpChats-CRM/1.0 (geocoding-service)";

interface GeocodingResult {
  latitude: number;
  longitude: number;
  source: string; // 'viacep+nominatim' | 'manual'
}

interface ViaCEPResponse {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

/**
 * Consulta a API ViaCEP para obter o endereço textual a partir de um CEP.
 */
async function fetchAddressFromViaCEP(
  cep: string
): Promise<ViaCEPResponse | null> {
  try {
    const response = await axios.get<ViaCEPResponse>(
      `https://viacep.com.br/ws/${cep}/json/`,
      { timeout: VIACEP_TIMEOUT }
    );

    if (response.data.erro) {
      logger.warn(`GeocodingService: CEP ${cep} não encontrado no ViaCEP`);
      return null;
    }

    return response.data;
  } catch (error: any) {
    logger.warn(
      `GeocodingService: Falha ao consultar ViaCEP para CEP ${cep} — ${error.message}`
    );
    return null;
  }
}

/**
 * Consulta a API Nominatim/OpenStreetMap para obter coordenadas a partir de um endereço textual.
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
      logger.warn(
        `GeocodingService: Nenhum resultado Nominatim para endereço "${address}"`
      );
      return null;
    }

    const first = response.data[0];
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);

    if (isNaN(latitude) || isNaN(longitude)) {
      logger.warn(
        `GeocodingService: Coordenadas inválidas retornadas pelo Nominatim para "${address}"`
      );
      return null;
    }

    return { latitude, longitude };
  } catch (error: any) {
    logger.warn(
      `GeocodingService: Falha ao consultar Nominatim para "${address}" — ${error.message}`
    );
    return null;
  }
}

/**
 * Geocodifica um CEP brasileiro: ViaCEP → endereço textual → Nominatim → lat/lng.
 *
 * Requisitos: 3.1, 3.2, 3.3
 */
export async function geocodeByCEP(
  cep: string
): Promise<GeocodingResult | null> {
  const stripped = stripCEP(cep);

  if (!isValidCEP(stripped)) {
    logger.warn(`GeocodingService: CEP inválido: ${cep}`);
    return null;
  }

  // Step 1: ViaCEP → endereço textual
  const viaCepData = await fetchAddressFromViaCEP(stripped);
  if (!viaCepData) {
    return null;
  }

  // Build textual address for Nominatim query
  const addressParts = [
    viaCepData.logradouro,
    viaCepData.bairro,
    viaCepData.localidade,
    viaCepData.uf,
    "Brasil"
  ].filter(Boolean);

  const address = addressParts.join(", ");

  // Step 2: Nominatim → lat/lng
  const coords = await fetchCoordsFromNominatim(address);
  if (!coords) {
    return null;
  }

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    source: "viacep+nominatim"
  };
}

/**
 * Geocodifica um endereço completo usando Nominatim diretamente.
 */
async function geocodeByAddress(
  street?: string,
  neighborhood?: string,
  city?: string,
  state?: string
): Promise<{ latitude: number; longitude: number } | null> {
  const addressParts = [street, neighborhood, city, state, "Brasil"].filter(Boolean);
  
  if (addressParts.length < 2) {
    return null;
  }

  const address = addressParts.join(", ");
  return await fetchCoordsFromNominatim(address);
}

/**
 * Dispara geocodificação para um contato específico (fire-and-forget).
 *
 * 1. Carrega o contato
 * 2. Verifica se latitude/longitude já estão preenchidos (se sim, pula — Requisito 3.4)
 * 3. Tenta geocodificar por CEP (mais preciso)
 * 4. Se não tiver CEP, tenta por endereço completo
 * 5. Atualiza o contato com o resultado
 *
 * Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5
 */
export async function triggerGeocodingForContact(
  contactId: number
): Promise<void> {
  try {
    const contact = await Contact.findByPk(contactId);

    if (!contact) {
      logger.warn(
        `GeocodingService: Contato ${contactId} não encontrado para geocodificação`
      );
      return;
    }

    // Requisito 3.4: Não sobrescrever coordenadas preenchidas manualmente
    if (
      contact.latitude !== null &&
      contact.latitude !== undefined &&
      contact.longitude !== null &&
      contact.longitude !== undefined
    ) {
      return;
    }

    let result: GeocodingResult | { latitude: number; longitude: number } | null = null;

    // Prioridade 1: Geocodificar por CEP (mais preciso)
    if (contact.cep) {
      result = await geocodeByCEP(contact.cep);
    }

    // Prioridade 2: Geocodificar por endereço completo
    if (!result && (contact.street || contact.neighborhood || contact.city)) {
      const coords = await geocodeByAddress(
        contact.street,
        contact.neighborhood,
        contact.city,
        contact.state
      );
      if (coords) {
        result = { ...coords, source: "nominatim-address" };
      }
    }

    if (!result) {
      logger.info(
        `GeocodingService: Não foi possível geocodificar contato ${contactId} - dados insuficientes`
      );
      return;
    }

    await contact.update({
      latitude: result.latitude,
      longitude: result.longitude
    });

    logger.info(
      `GeocodingService: Contato ${contactId} geocodificado com sucesso (${result.latitude}, ${result.longitude})`
    );
  } catch (error: any) {
    // Requisito 3.3: Log de erros, contato salvo sem coordenadas
    logger.warn(
      `GeocodingService: Erro ao geocodificar contato ${contactId} — ${error.message}`
    );
  }
}

export default { geocodeByCEP, triggerGeocodingForContact };
