import { Request, Response } from "express";
import GetFinancialKPIsService from "../services/FinancialService/GetFinancialKPIsService";

type IndexQuery = {
  dataInicial?: string;
  dataFinal?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { dataInicial, dataFinal } = req.query as IndexQuery;
  const { companyId } = req.user;

  const kpis = await GetFinancialKPIsService({
    companyId,
    dataInicial: dataInicial || "",
    dataFinal: dataFinal || ""
  });

  return res.json(kpis);
};
