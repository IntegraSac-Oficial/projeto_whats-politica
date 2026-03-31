import { Op } from "sequelize";
import CompaniesSettings from "../../models/CompaniesSettings";

// --- Interfaces ---

export interface GeoScope {
  configured: boolean;
  politicalRole: string | null;
  operationState: string | null;
  operationCity: string | null;
  focusCities: string[] | null;
  level: "municipal" | "state" | null;
}

export interface AreaOfOperationInput {
  politicalRole: string;
  operationState: string;
  operationCity?: string | null;
  focusCities?: string[] | null;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: AreaOfOperationInput;
}

// --- Constants ---

export const VALID_UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA",
  "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN",
  "RO", "RR", "RS", "SC", "SE", "SP", "TO"
];

export const ROLE_LEVEL_MAP: Record<string, "municipal" | "state"> = {
  vereador: "municipal",
  prefeito: "municipal",
  deputado_estadual: "state",
  deputado_federal: "state",
  senador: "state",
  governador: "state"
};

export const VALID_ROLES = Object.keys(ROLE_LEVEL_MAP);


// --- Functions ---

/**
 * Carrega a configuração de escopo geográfico da empresa.
 * Retorna um GeoScope com configured=false se não houver cargo político definido.
 *
 * Requisitos: 1.1, 10.1
 */
export async function getGeoScope(companyId: number): Promise<GeoScope> {
  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  if (!settings || !settings.politicalRole) {
    return {
      configured: false,
      politicalRole: null,
      operationState: null,
      operationCity: null,
      focusCities: null,
      level: null
    };
  }

  const level = ROLE_LEVEL_MAP[settings.politicalRole] || null;

  return {
    configured: true,
    politicalRole: settings.politicalRole,
    operationState: settings.operationState || null,
    operationCity: settings.operationCity || null,
    focusCities: settings.focusCities || null,
    level
  };
}

/**
 * Valida a entrada de configuração de área de atuação.
 *
 * Regras:
 * - politicalRole deve ser um dos 5 valores válidos (Req 1.1, 3.3)
 * - operationState deve ser uma UF válida (Req 3.3)
 * - Cargos municipais (vereador/prefeito) exigem operationCity (Req 2.1, 2.2, 3.1)
 * - Senador ignora focusCities (Req 2.5, 3.2)
 * - Deputados aceitam focusCities opcionalmente (Req 2.3, 2.4)
 *
 * Requisitos: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3
 */
export function validateAreaOfOperation(
  input: AreaOfOperationInput
): ValidationResult {
  const errors: string[] = [];

  // Validar cargo político
  if (!input.politicalRole || !VALID_ROLES.includes(input.politicalRole)) {
    errors.push(
      "Cargo político inválido. Valores aceitos: vereador, prefeito, deputado_estadual, deputado_federal, senador, governador"
    );
    return { valid: false, errors };
  }

  // Validar UF
  if (!input.operationState || !VALID_UFS.includes(input.operationState)) {
    errors.push("Estado inválido. Informe uma UF válida do Brasil");
    return { valid: false, errors };
  }

  const level = ROLE_LEVEL_MAP[input.politicalRole];

  // Cargos municipais exigem cidade
  if (level === "municipal") {
    if (!input.operationCity || input.operationCity.trim() === "") {
      errors.push("Cidade é obrigatória para o cargo selecionado");
      return { valid: false, errors };
    }
  }

  // Montar resultado sanitizado
  const sanitized: AreaOfOperationInput = {
    politicalRole: input.politicalRole,
    operationState: input.operationState,
    operationCity: level === "municipal" ? input.operationCity : null,
    focusCities:
      input.politicalRole === "senador"
        ? null
        : input.focusCities && input.focusCities.length > 0
          ? input.focusCities
          : null
  };

  return { valid: true, errors: [], sanitized };
}

/**
 * Aplica filtros geográficos ao objeto where do Sequelize com base no GeoScope.
 *
 * - Se não configurado, retorna where inalterado (Req 10.1)
 * - Se municipal, adiciona state + city (Req 4.1)
 * - Se estadual, adiciona state (Req 4.2)
 * - Se focusOnly=true e focusCities existe, adiciona city IN (...) (Req 4.3)
 *
 * Requisitos: 4.1, 4.2, 4.3, 10.1
 */
export function applyGeoScopeToWhere(
  geoScope: GeoScope,
  where: any,
  focusOnly?: boolean
): any {
  if (!geoScope.configured) {
    return where;
  }

  const result = { ...where };

  if (geoScope.level === "municipal") {
    result.state = geoScope.operationState;
    result.city = geoScope.operationCity;
  } else if (geoScope.level === "state") {
    result.state = geoScope.operationState;
  }

  if (
    focusOnly &&
    geoScope.focusCities &&
    geoScope.focusCities.length > 0
  ) {
    result.city = { [Op.in]: geoScope.focusCities };
  }

  return result;
}

export default {
  getGeoScope,
  validateAreaOfOperation,
  applyGeoScopeToWhere
};
