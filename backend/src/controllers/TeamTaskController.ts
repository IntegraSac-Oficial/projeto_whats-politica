import { Request, Response } from "express";
import CreateTeamTaskService from "../services/TeamTaskService/CreateTeamTaskService";
import ListTeamTaskService from "../services/TeamTaskService/ListTeamTaskService";
import ShowTeamTaskService from "../services/TeamTaskService/ShowTeamTaskService";
import UpdateTeamTaskService from "../services/TeamTaskService/UpdateTeamTaskService";
import DeleteTeamTaskService from "../services/TeamTaskService/DeleteTeamTaskService";
import GetTeamTaskKPIsService from "../services/TeamTaskService/GetTeamTaskKPIsService";
import GetTeamTaskDashboardService from "../services/TeamTaskService/GetTeamTaskDashboardService";
import GetOverdueCountService from "../services/TeamTaskService/GetOverdueCountService";
import ToggleTeamTaskItemService from "../services/TeamTaskService/ToggleTeamTaskItemService";

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string;
  status?: string;
  priority?: string;
  userId?: string;
  dueDateStart?: string;
  dueDateEnd?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, status, priority, userId, dueDateStart, dueDateEnd } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListTeamTaskService({
    companyId,
    searchParam,
    pageNumber,
    status,
    priority,
    userId,
    dueDateStart,
    dueDateEnd
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body;

  const record = await CreateTeamTaskService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowTeamTaskService({
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const data = req.body;

  const record = await UpdateTeamTaskService({
    ...data,
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteTeamTaskService({
    id,
    companyId
  });

  return res.status(200).json({ message: "Tarefa removida" });
};

export const kpis = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { userId } = req.query as { userId?: string };

  const result = await GetTeamTaskKPIsService({
    companyId,
    userId
  });

  return res.status(200).json(result);
};

export const dashboard = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;

  const result = await GetTeamTaskDashboardService({
    companyId
  });

  return res.status(200).json(result);
};

export const overdueCount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;

  const result = await GetOverdueCountService({
    companyId,
    userId: id
  });

  return res.status(200).json(result);
};

export const toggleItem = async (req: Request, res: Response): Promise<Response> => {
  const { taskId, itemId } = req.params;
  const { companyId } = req.user;

  const result = await ToggleTeamTaskItemService({
    itemId,
    taskId,
    companyId
  });

  return res.status(200).json(result);
};
