import { Request, Response } from "express";
import AppError from "../errors/AppError";
import VisitService from "../services/VisitService";
import logger from "../utils/logger";

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { contactId, visitDate, visitTime, observations } = req.body;
  const { companyId, id: userId } = req.user;

  if (!contactId || !visitDate || !visitTime) {
    return res.status(400).json({
      error: "Campos obrigatórios: contactId, visitDate, visitTime"
    });
  }

  try {
    const visit = await VisitService.createVisit({
      contactId,
      companyId,
      userId,
      visitDate,
      visitTime,
      observations
    });

    return res.status(201).json(visit);
  } catch (error: any) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    logger.error({ error }, "Erro ao criar visita");
    return res.status(500).json({ error: "Erro ao criar visita" });
  }
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { limit, offset } = req.query;

  try {
    const result = await VisitService.listVisits({
      companyId,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined
    });

    return res.status(200).json(result);
  } catch (error: any) {
    logger.error({ error }, "Erro ao listar visitas");
    return res.status(500).json({ error: "Erro ao listar visitas" });
  }
};
