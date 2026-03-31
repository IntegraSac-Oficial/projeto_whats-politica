import { Request, Response } from "express";
import GenerateFinancialPDFService from "../services/FinancialService/GenerateFinancialPDFService";

type ReportQuery = {
  dataInicial?: string;
  dataFinal?: string;
};

export const generatePDF = async (req: Request, res: Response): Promise<Response> => {
  const { dataInicial, dataFinal } = req.query as ReportQuery;
  const { companyId } = req.user;

  const buffer = await GenerateFinancialPDFService({
    companyId,
    dataInicial: dataInicial || "",
    dataFinal: dataFinal || ""
  });

  res.set("Content-Type", "application/pdf");
  res.set("Content-Disposition", "attachment; filename=fluxo-de-caixa.pdf");

  return res.send(buffer);
};
