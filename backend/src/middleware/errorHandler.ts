import { Request, Response, NextFunction } from "express";
import AppError from "../errors/AppError";
import logger from "../utils/logger";

/**
 * Middleware global de tratamento de erros estruturado.
 *
 * - AppError (erros conhecidos): loga como warn e retorna a mensagem ao cliente.
 * - Erros desconhecidos (500): loga em formato estruturado (rota, parâmetros,
 *   query, body, stack trace) e retorna mensagem amigável sem expor detalhes internos.
 *
 * Valida: Requisitos 2.1, 2.4
 */
const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  if (err instanceof AppError) {
    logger.warn({
      type: "AppError",
      statusCode: err.statusCode,
      message: err.message,
      route: `${req.method} ${req.originalUrl}`
    });
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Erro desconhecido — log estruturado completo para diagnóstico
  logger.error({
    type: "UnhandledError",
    message: err.message,
    route: `${req.method} ${req.originalUrl}`,
    params: req.params,
    query: req.query,
    body: req.body,
    stack: err.stack
  });

  return res.status(500).json({
    error: "Erro interno do servidor. Tente novamente mais tarde."
  });
};

export default errorHandler;
