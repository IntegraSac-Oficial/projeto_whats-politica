import { Request, Response } from "express";
import ShowPipelineStageService from "../services/PipelineStageService/ShowPipelineStageService";
import CreatePipelineStageService from "../services/PipelineStageService/CreatePipelineStageService";
import UpdatePipelineStageService from "../services/PipelineStageService/UpdatePipelineStageService";
import DeletePipelineStageService from "../services/PipelineStageService/DeletePipelineStageService";
import ListPipelineStageContactsCountService from "../services/PipelineStageService/ListPipelineStageContactsCountService";

type StoreData = {
  name: string;
  description?: string;
  color?: string;
  isClosed?: boolean;
  isLost?: boolean;
  isWon?: boolean;
  autoMoveOnOrderStatus?: string;
};

type UpdateData = {
  name?: string;
  description?: string;
  color?: string;
  order?: number;
  isClosed?: boolean;
  isLost?: boolean;
  isWon?: boolean;
  status?: boolean;
  autoMoveOnOrderStatus?: string;
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { stageId } = req.params;
  const { companyId } = req.user;

  const record = await ShowPipelineStageService({
    stageId,
    companyId
  });

  return res.status(200).json(record);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { pipelineId } = req.params;
  const data = req.body as StoreData;

  const record = await CreatePipelineStageService({
    ...data,
    pipelineId,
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
  const { stageId } = req.params;

  const record = await UpdatePipelineStageService({
    ...data,
    stageId,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { stageId } = req.params;
  const { companyId } = req.user;
  const { transferStageId } = req.body;

  await DeletePipelineStageService({
    stageId,
    companyId,
    transferStageId
  });

  return res.status(200).json({ message: "Estágio removido" });
};

export const contactsCount = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  const stages = await ListPipelineStageContactsCountService({ companyId });

  return res.status(200).json(stages);
};

