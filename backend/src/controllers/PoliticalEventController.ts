import { Request, Response } from "express";
import ListPoliticalEventService from "../services/PoliticalEventService/ListPoliticalEventService";
import CreatePoliticalEventService from "../services/PoliticalEventService/CreatePoliticalEventService";
import ShowPoliticalEventService from "../services/PoliticalEventService/ShowPoliticalEventService";
import UpdatePoliticalEventService from "../services/PoliticalEventService/UpdatePoliticalEventService";
import DeletePoliticalEventService from "../services/PoliticalEventService/DeletePoliticalEventService";
import ListUpcomingPoliticalEventService from "../services/PoliticalEventService/ListUpcomingPoliticalEventService";

type IndexQuery = {
  type?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  userId?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { type, status, startDate, endDate, userId } = req.query as IndexQuery;
  const { companyId } = req.user;

  const result = await ListPoliticalEventService({
    companyId,
    type,
    status,
    startDate,
    endDate,
    userId
  });

  return res.json(result);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body;

  const record = await CreatePoliticalEventService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowPoliticalEventService({
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const data = req.body;

  const record = await UpdatePoliticalEventService({
    ...data,
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeletePoliticalEventService({
    id,
    companyId
  });

  return res.status(200).json({ message: "Evento removido" });
};

export const upcoming = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;

  const records = await ListUpcomingPoliticalEventService({
    companyId
  });

  return res.json(records);
};
