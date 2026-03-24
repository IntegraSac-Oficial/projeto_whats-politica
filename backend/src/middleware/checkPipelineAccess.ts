import { Request, Response, NextFunction } from "express";
import AppError from "../errors/AppError";
import Company from "../models/Company";
import Plan from "../models/Plan";
import User from "../models/User";

const checkPipelineAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { companyId, id: userId } = req.user;

  if (!companyId) {
    throw new AppError("ERR_COMPANY_ID_REQUIRED", 400);
  }

  // Buscar empresa com plano
  const company = await Company.findByPk(companyId, {
    include: [
      {
        model: Plan,
        as: "plan"
      }
    ]
  });

  if (!company) {
    throw new AppError("ERR_NO_COMPANY_FOUND", 404);
  }

  const plan = (company as any).plan;

  // Verificar se o plano permite pipeline
  if (!plan || !plan.usePipeline) {
    throw new AppError("ERR_PIPELINE_NOT_ALLOWED_IN_PLAN", 403);
  }

  // Verificar se o usuário tem permissão
  if (userId) {
    const user = await User.findByPk(userId);
    if (user && (user.profile === "admin" || user.super)) {
      (req as any).plan = plan;
      return next();
    }
    if (user && user.allowPipeline !== "enabled") {
      throw new AppError("ERR_USER_PIPELINE_ACCESS_DENIED", 403);
    }
  }

  // Adicionar informações do plano ao request para uso posterior
  (req as any).plan = plan;

  return next();
};

export default checkPipelineAccess;

