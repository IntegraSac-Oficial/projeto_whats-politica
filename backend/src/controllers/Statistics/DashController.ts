import { Request, Response } from "express";
import DashTicketsAndTimes from "../../services/Statistics/DashTicketsAndTimes";
import DashTicketsChannels from "../../services/Statistics/DashTicketsChannels";
import DashTicketsEvolutionChannels from "../../services/Statistics/DashTicketsEvolutionChannels";
import DashTicketsEvolutionByPeriod from "../../services/Statistics/DashTicketsEvolutionByPeriod";
import DashTicketsPerUsersDetail from "../../services/Statistics/DashTicketsPerUsersDetail";
import DashTicketsQueue from "../../services/Statistics/DashTicketsQueue";
import logger from "../../utils/logger";

type IndexQuery = {
  dateStart: string;
  dateEnd: string;
  userId?: string;
};

export const getDashTicketsAndTimes = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsAndTimes({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      tenantId: companyId,
      userId: id,
      userProfile: profile,
      useCache: true
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas de tickets e tempos:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas de tickets e tempos" });
  }
};

export const getDashTicketsChannels = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsChannels({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      companyId,
      userId: id,
      userProfile: profile
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas de canais:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas de canais" });
  }
};

export const getDashTicketsEvolutionChannels = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsEvolutionChannels({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      companyId,
      userId: id,
      userProfile: profile
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas de evolução de canais:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas de evolução de canais" });
  }
};

export const getDashTicketsEvolutionByPeriod = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsEvolutionByPeriod({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      companyId,
      userId: id,
      userProfile: profile
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas de evolução por período:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas de evolução por período" });
  }
};

export const getDashTicketsPerUsersDetail = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsPerUsersDetail({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      companyId,
      userId: id,
      userProfile: profile
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas detalhadas por usuário:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas detalhadas por usuário" });
  }
};

export const getDashTicketsQueue = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { dateStart, dateEnd } = req.query as IndexQuery;
  const { companyId, profile, id } = req.user;

  try {
    const statistics = await DashTicketsQueue({
      startDate: dateStart as string,
      endDate: dateEnd as string,
      companyId,
      userId: id,
      userProfile: profile
    });

    return res.status(200).json(statistics);
  } catch (error) {
    logger.error("Erro ao obter estatísticas de filas:", error);
    return res.status(500).json({ error: "Erro ao processar estatísticas de filas" });
  }
}; 