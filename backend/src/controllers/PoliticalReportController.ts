import { Request, Response } from "express";
import GetPoliticalReportDashboardService from "../services/PoliticalReportService/GetPoliticalReportDashboardService";
import AppError from "../errors/AppError";

export const dashboard = async (req: Request, res: Response): Promise<Response> => {
  const { startDate, endDate, voteFilter } = req.query as { startDate?: string; endDate?: string; voteFilter?: string };
  const { companyId } = req.user;

  if (
    !startDate ||
    !endDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(endDate)
  ) {
    return res.status(400).json({
      error: "Parâmetros startDate e endDate são obrigatórios e devem estar no formato YYYY-MM-DD"
    });
  }

  try {
    const data = await GetPoliticalReportDashboardService({
      companyId,
      startDate,
      endDate,
      voteFilter: voteFilter || undefined
    });

    return res.json(data);
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("Erro ao gerar relatórios:", err);
    return res.status(500).json({ error: "Erro ao gerar relatórios" });
  }
};
