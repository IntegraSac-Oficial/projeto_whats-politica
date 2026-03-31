import { Request, Response } from "express";
import ParseOFXService from "../services/FinancialService/ParseOFXService";
import AppError from "../errors/AppError";

export const upload = async (req: Request, res: Response): Promise<Response> => {
  if (!req.file) {
    throw new AppError("Nenhum arquivo enviado", 400);
  }

  const transactions = await ParseOFXService(req.file.buffer);

  return res.status(200).json({ transactions });
};
