import { Request, Response } from "express";
import DashboardDataService, {
  DashboardData,
  Params,
  clearDashboardCache
} from "../services/ReportService/DashbardDataService";
import { TicketsAttendance } from "../services/ReportService/TicketsAttendance";
import { TicketsDayService } from "../services/ReportService/TicketsDayService";
import TicketsQueuesService from "../services/TicketServices/TicketsQueuesService";
import ExtendedDashboardMetrics, {
  clearExtendedMetricsCache
} from "../services/Statistics/ExtendedDashboardMetrics";
import TopContactsMetrics, {
  clearTopContactsCache
} from "../services/Statistics/TopContactsMetrics";
import logger from "../utils/logger";
import { publishMessage } from "../rabbitmq";

type IndexQuery = {
  initialDate: string;
  finalDate: string;
  companyId: number | any;
  includeExtendedMetrics?: string;
};

type IndexQueryPainel = {
  dateStart: string;
  dateEnd: string;
  status: string[];
  queuesIds: string[];
  showAll: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const params: Params = {} as any;
  const q: any = req.query || {};
  if (q.days) (params as any).days = q.days;
  if (q.date_from) params.date_from = String(q.date_from);
  if (q.date_to) params.date_to = String(q.date_to);
  if (q.queueIds) {
    try {
      const parsed =
        typeof q.queueIds === "string" ? JSON.parse(q.queueIds) : q.queueIds;
      if (Array.isArray(parsed)) {
        params.queueIds = parsed
          .map((v: any) => Number(v))
          .filter((n: any) => Number.isFinite(n));
      } else if (Number.isFinite(Number(parsed))) {
        params.queueIds = [Number(parsed)];
      }
    } catch {
      // ignorar
    }
  }
  const { companyId } = req.user;
  const { includeExtendedMetrics } = req.query as IndexQuery;

  const dashboardData: DashboardData = await DashboardDataService(
    companyId,
    params
  );

  if (includeExtendedMetrics === "true" && params.date_from && params.date_to) {
    try {
      const extendedMetrics = await ExtendedDashboardMetrics({
        startDate: params.date_from,
        endDate: params.date_to,
        companyId
      });

      return res.status(200).json({
        ...dashboardData,
        extendedMetrics
      });
    } catch (error) {
      logger.error("Erro ao obter métricas estendidas:", error);
      return res.status(200).json(dashboardData);
    }
  }

  return res.status(200).json(dashboardData);
};

export const reportsUsers = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { initialDate, finalDate, companyId } = req.query as IndexQuery;

  const { data } = await TicketsAttendance({
    initialDate,
    finalDate,
    companyId
  });

  return res.json({ data });
};

export const reportsDay = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { initialDate, finalDate, companyId } = req.query as IndexQuery;

  const { count, data } = await TicketsDayService({
    initialDate,
    finalDate,
    companyId
  });

  return res.json({ count, data });
};

export const DashTicketsQueues = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, profile, id: userId } = req.user;
  const { dateStart, dateEnd, status, queuesIds, showAll } =
    req.query as IndexQueryPainel;

  const tickets = await TicketsQueuesService({
    showAll: profile === "admin" ? showAll : false,
    dateStart,
    dateEnd,
    status,
    queuesIds,
    userId,
    companyId,
    profile
  });

  return res.status(200).json(tickets);
};

export const getExtendedMetrics = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { date_from, date_to } = req.query;

  if (!date_from || !date_to) {
    return res.status(400).json({ error: "Period not informed correctly" });
  }

  try {
    const extendedMetrics = await ExtendedDashboardMetrics({
      startDate: date_from as string,
      endDate: date_to as string,
      companyId
    });

    return res.status(200).json(extendedMetrics);
  } catch (error) {
    logger.error("Erro ao obter métricas estendidas:", error);
    return res.status(500).json({ error: "Error processing extended metrics" });
  }
};

export const getTopContacts = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { date_from, date_to } = req.query;

  if (!date_from || !date_to) {
    return res.status(400).json({ error: "Period not informed correctly" });
  }

  try {
    const topContacts = await TopContactsMetrics({
      startDate: date_from as string,
      endDate: date_to as string,
      companyId
    });

    return res.status(200).json(topContacts);
  } catch (error) {
    logger.error("Erro ao obter métricas de top contatos:", error);
    return res
      .status(500)
      .json({ error: "Error processing top contacts metrics" });
  }
};

export const clearDashboardCaches = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  try {
    await Promise.all([
      clearDashboardCache(companyId),
      clearExtendedMetricsCache(companyId),
      clearTopContactsCache(companyId)
    ]);

    return res.status(200).json({ message: "Caches limpos com sucesso" });
  } catch (error) {
    logger.error("Erro ao limpar caches do dashboard:", error);
    return res.status(500).json({ error: "Erro ao limpar caches" });
  }
};

export const forceRefreshDashboardViews = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { view } = req.body;

  try {
    const published = await publishMessage("maintenance", {
      type: "maintenance",
      maintenanceType: "refreshDashboardViews",
      timestamp: new Date(),
      body: view || "all",
      companyId,
      whatsappId: 0
    });
    
    if (!published) {
      // Log será feito pelo publishMessage, apenas continuar
      // Não lançar erro - continuar mesmo se publicação falhar
    }

    return res.status(200).json({
      message: "Atualização das views do dashboard iniciada com sucesso",
      view: view || "all"
    });
  } catch (error) {
    logger.error("Erro ao iniciar atualização das views do dashboard:", error);
    return res
      .status(500)
      .json({ error: "Erro ao iniciar atualização das views" });
  }
};
