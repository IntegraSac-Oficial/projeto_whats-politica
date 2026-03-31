import { Request, Response } from "express";
import ListExpenseService from "../services/ExpenseService/ListExpenseService";
import CreateExpenseService from "../services/ExpenseService/CreateExpenseService";
import ShowExpenseService from "../services/ExpenseService/ShowExpenseService";
import UpdateExpenseService from "../services/ExpenseService/UpdateExpenseService";
import DeleteExpenseService from "../services/ExpenseService/DeleteExpenseService";

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string;
  dataInicial?: string;
  dataFinal?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, dataInicial, dataFinal } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListExpenseService({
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

  const record = await CreateExpenseService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowExpenseService({
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const data = req.body;

  const record = await UpdateExpenseService({
    ...data,
    id,
    companyId
  });

  return res.status(200).json(record);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteExpenseService({
    id,
    companyId
  });

  return res.status(200).json({ message: "Despesa removida" });
};
