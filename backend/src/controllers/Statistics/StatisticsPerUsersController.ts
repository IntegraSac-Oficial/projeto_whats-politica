import { Request, Response } from "express";
import StatisticsPerUser from "../../services/Statistics/StatisticsPerUsers";
import logger from "../../utils/logger";

type IndexQuery = {
  startDate: string;
  endDate: string;
  companyId: string | number;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { startDate, endDate } = req.query as IndexQuery;
  const { companyId } = req.user;

  try {
    const statistics = await StatisticsPerUser({
      startDate: startDate as string,
      endDate: endDate as string,
      companyId,
      useCache: true
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error(`Erro ao obter estatísticas por usuário: ${error}`);
    return res.status(500).json({ error: "Erro ao processar estatísticas por usuário" });
  }
}; 