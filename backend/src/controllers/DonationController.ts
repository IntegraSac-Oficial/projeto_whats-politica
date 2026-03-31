import { Request, Response } from "express";
import ListDonationService from "../services/DonationService/ListDonationService";
import CreateDonationService from "../services/DonationService/CreateDonationService";
import ShowDonationService from "../services/DonationService/ShowDonationService";
import UpdateDonationService from "../services/DonationService/UpdateDonationService";
import DeleteDonationService from "../services/DonationService/DeleteDonationService";

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string;
  dataInicial?: string;
  dataFinal?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, dataInicial, dataFinal } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListDonationService({
    companyId,
    searchParam,
    pageNumber,
    dataInicial,
    dataFinal
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body;

  const record = await CreateDonationService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowDonationService({
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const data = req.body;

  const record = await UpdateDonationService({
    ...data,
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteDonationService({
    id,
    companyId
  });

  return res.status(200).json({ message: "Doação removida" });
};
