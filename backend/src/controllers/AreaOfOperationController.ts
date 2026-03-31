import { Request, Response } from "express";
import CompaniesSettings from "../models/CompaniesSettings";
import { validateAreaOfOperation } from "../services/GeoScopeService/GeoScopeService";

/**
 * GET /geo-kpis/area-of-operation
 * Returns the current political area of operation configuration for the company.
 * Validates: Requirements 1.2, 9.1, 9.2
 */
export const show = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  if (!settings) {
    return res.status(500).json({
      error: "Configurações da empresa não encontradas"
    });
  }

  return res.json({
    politicalRole: settings.politicalRole || null,
    operationState: settings.operationState || null,
    operationCity: settings.operationCity || null,
    focusCities: settings.focusCities || null
  });
};

/**
 * PUT /geo-kpis/area-of-operation
 * Validates and persists the political area of operation configuration.
 * Validates: Requirements 1.2, 1.4, 2.6, 3.1, 3.2, 3.3, 3.4, 9.1, 9.2
 */
export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { politicalRole, operationState, operationCity, focusCities } = req.body;

  const validation = validateAreaOfOperation({
    politicalRole,
    operationState,
    operationCity,
    focusCities
  });

  if (!validation.valid) {
    return res.status(400).json({
      error: validation.errors.join("; ")
    });
  }

  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  if (!settings) {
    return res.status(500).json({
      error: "Configurações da empresa não encontradas"
    });
  }

  const { sanitized } = validation;

  await settings.update({
    politicalRole: sanitized!.politicalRole,
    operationState: sanitized!.operationState,
    operationCity: sanitized!.operationCity ?? null,
    focusCities: sanitized!.focusCities ?? null
  });

  return res.json({
    politicalRole: settings.politicalRole,
    operationState: settings.operationState,
    operationCity: settings.operationCity,
    focusCities: settings.focusCities
  });
};
