import { Request, Response, NextFunction } from "express";
import { getGeoScope } from "../services/GeoScopeService/GeoScopeService";
import logger from "../utils/logger";

/**
 * Middleware que carrega o escopo geográfico da empresa e injeta em req.geoScope.
 * Deve ser aplicado APÓS isAuth (precisa de req.user.companyId).
 *
 * Em caso de erro, loga e prossegue sem filtro (fail-open) — Requisito 10.1.
 *
 * Requisitos: 9.3, 10.1
 */
const geoScope = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    req.geoScope = await getGeoScope(req.user.companyId);
  } catch (err) {
    logger.warn(
      { err, companyId: req.user?.companyId },
      "geoScope middleware: falha ao carregar escopo geográfico, prosseguindo sem filtro"
    );
    req.geoScope = {
      configured: false,
      politicalRole: null,
      operationState: null,
      operationCity: null,
      focusCities: null,
      level: null
    };
  }

  return next();
};

export default geoScope;
