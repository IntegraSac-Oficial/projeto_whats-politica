import { Request, Response, NextFunction } from "express";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";

const isAuthApi = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("ERR_SESSION_EXPIRED", 401);
  }

  const [, token] = authHeader.split(" ");
  try {
    const whatsapp = await Whatsapp.findOne({ where: { token } });

    const getToken = whatsapp?.token;
    if (!getToken) {
      throw new AppError("ERR_SESSION_EXPIRED", 401);
    }

    if (getToken !== token) {
      throw new AppError("ERR_SESSION_EXPIRED", 401);
    }
  } catch (err: any) {
    // Se for erro de banco de dados ou conexão, logar e relançar com código apropriado
    if (err?.name === 'SequelizeDatabaseError' || err?.name === 'SequelizeConnectionError') {
      throw new AppError("ERR_DATABASE_ERROR", 500);
    }
    
    // Se for erro de token, lançar erro de autenticação
    throw new AppError(
      "Invalid token. We'll try to assign a new one on next request",
      403
    );
  }

  return next();
};

export default isAuthApi;
