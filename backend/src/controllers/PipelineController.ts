import { Request, Response } from "express";
import ListPipelineService from "../services/PipelineService/ListPipelineService";
import ShowPipelineService from "../services/PipelineService/ShowPipelineService";
import CreatePipelineService from "../services/PipelineService/CreatePipelineService";
import UpdatePipelineService from "../services/PipelineService/UpdatePipelineService";
import DeletePipelineService from "../services/PipelineService/DeletePipelineService";
import ListPipelineStageService from "../services/PipelineStageService/ListPipelineStageService";
import ReorderPipelineStageService from "../services/PipelineStageService/ReorderPipelineStageService";
import PipelineStatisticsService from "../services/StatisticsService/PipelineStatisticsService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam?: string;
  type?: string;
  status?: string;
};

type StoreData = {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  type?: string;
  isDefault?: boolean;
  initialStages?: Array<{
    name: string;
    description?: string;
    color?: string;
    isClosed?: boolean;
    isLost?: boolean;
    isWon?: boolean;
  }>;
};

type UpdateData = {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  type?: string;
  isDefault?: boolean;
  status?: boolean;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, type, status } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count } = await ListPipelineService({
    searchParam,
    companyId,
    type,
    status: status === "true" ? true : status === "false" ? false : undefined
  });

  return res.json({ records, count });
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { pipelineId } = req.params;
  const { companyId } = req.user;

  const record = await ShowPipelineService({
    pipelineId,
    companyId
  });

  return res.status(200).json(record);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body as StoreData;

  const record = await CreatePipelineService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const data = req.body as UpdateData;
  const { companyId } = req.user;
  const { pipelineId } = req.params;

  const record = await UpdatePipelineService({
    ...data,
    pipelineId,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { pipelineId } = req.params;
  const { companyId } = req.user;
  const { transferPipelineId } = req.body;

  await DeletePipelineService({
    pipelineId,
    companyId,
    transferPipelineId
  });

  return res.status(200).json({ message: "Pipeline removido" });
};

// Listar estágios de um pipeline
export const stages = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { pipelineId } = req.params;
  const { companyId } = req.user;

  const stages = await ListPipelineStageService({
    pipelineId,
    companyId
  });

  return res.status(200).json(stages);
};

// Reordenar estágios
export const reorderStages = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { pipelineId } = req.params;
  const { companyId } = req.user;
  const { order } = req.body;

  if (!Array.isArray(order)) {
    throw new AppError("ERR_ORDER_MUST_BE_ARRAY", 400);
  }

  const stages = await ReorderPipelineStageService({
    pipelineId,
    companyId,
    order
  });

  return res.status(200).json(stages);
};

// Estatísticas do pipeline
export const statistics = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { pipelineId } = req.params;
  const { companyId } = req.user;
  const { dateStart, dateEnd } = req.query;

  const statistics = await PipelineStatisticsService({
    pipelineId: pipelineId !== "all" ? pipelineId : undefined,
    companyId,
    dateStart: dateStart as string,
    dateEnd: dateEnd as string
  });

  return res.status(200).json(statistics);
};

