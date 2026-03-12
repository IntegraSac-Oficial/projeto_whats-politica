import "./bootstrap";
import "reflect-metadata";
import "express-async-errors";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import * as Sentry from "@sentry/node";
import { config as dotenvConfig } from "dotenv";
import bodyParser from "body-parser";

import "./database";
import uploadConfig from "./config/upload";
import AppError from "./errors/AppError";
import routes from "./routes";
import logger from "./utils/logger";

dotenvConfig();

Sentry.init({ dsn: process.env.SENTRY_DSN });

const app = express();

// Configurar origens permitidas para CORS
const allowedOrigins: string[] = [];

// Adicionar FRONTEND_URL se existir
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

// Adicionar BACKEND_URL (necessário para Swagger UI que roda no próprio domínio do backend)
if (process.env.BACKEND_URL) {
  allowedOrigins.push(process.env.BACKEND_URL);
}

// Em desenvolvimento, permitir localhost:3000 (frontend) e localhost:8080 (backend)
if (process.env.NODE_ENV === "development" || !process.env.NODE_ENV) {
  allowedOrigins.push("http://localhost:3000");
  allowedOrigins.push("http://localhost:8080");
}

// Servir arquivos estáticos ANTES do compression para evitar corrupção de binários
// CORS com origin explícita para /public — não pode ser wildcard '*' quando credentials: true
app.use("/public", cors({
  origin: (origin, callback) => {
    // Sem origin (acesso direto, Postman, etc) — permitir
    if (!origin) return callback(null, true);
    // Origin na lista — permitir
    if (allowedOrigins.includes(origin)) return callback(null, true);
    // Dev — qualquer localhost
    if ((process.env.NODE_ENV === "development" || !process.env.NODE_ENV) && origin.includes("localhost")) {
      return callback(null, true);
    }
    // Permitir qualquer origin para arquivos públicos (mídia)
    return callback(null, true);
  },
  credentials: false,
}), express.static(uploadConfig.directory, {
  maxAge: "1d",
  etag: true,
  lastModified: true,
}));

app.use(
  compression({
    filter: (req, res) => {
      // Arquivos estáticos de /public já foram servidos acima, não chegam aqui
      const contentType = (res.getHeader("Content-Type") || "").toString();
      if (/image|audio|video|application\/octet-stream/.test(contentType)) {
        return false;
      }
      return compression.filter(req, res);
    }
  })
);
// Body parsers - pular para multipart/form-data (multer cuida desses)
app.use((req: Request, res: Response, next: NextFunction) => {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return next();
  }
  bodyParser.json({ limit: "50mb" })(req, res, next);
});
app.use((req: Request, res: Response, next: NextFunction) => {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return next();
  }
  bodyParser.urlencoded({ limit: "50mb", extended: true })(req, res, next);
});

// CORS específico para rotas do website - permite qualquer origem
// Essas rotas são protegidas por API Key, então é seguro
app.use("/api/website", cors({
  credentials: false,
  origin: true, // Permite qualquer origem
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-api-key"],
}));

// CORS restrito para OUTRAS rotas (não /api/website)
app.use((req, res, next) => {
  // Pular CORS geral se a rota já foi tratada pelo CORS do website ou /public (arquivos estáticos)
  // IMPORTANTE: usar '/public/' (com barra final) para não capturar /public-settings/ que precisa de CORS
  if (req.path.startsWith('/api/website') || req.path === '/public' || req.path.startsWith('/public/')) {
    return next();
  }
  
  // Aplicar CORS restrito para painel administrativo e outras rotas
  cors({
    credentials: true,
    origin: (origin, callback) => {
      // Permitir requisições sem origin (ex: Postman, mobile apps)
      if (!origin) {
        return callback(null, true);
      }
      
      // Verificar se a origin está na lista de permitidas
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      // Em desenvolvimento, permitir qualquer localhost
      if ((process.env.NODE_ENV === "development" || !process.env.NODE_ENV) && origin.includes("localhost")) {
        return callback(null, true);
      }
      
      callback(new Error("Not allowed by CORS"));
    }
  })(req, res, next);
});

app.use(cookieParser());
app.use((req: Request, res: Response, next: NextFunction) => {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return next();
  }
  express.json({ limit: "50mb" })(req, res, next);
});
app.use(Sentry.Handlers.requestHandler());

app.use(routes);

app.use(Sentry.Handlers.errorHandler());

app.use(async (err: Error, req: Request, res: Response, _: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn(err);
    return res.status(err.statusCode).json({ error: err.message });
  }

  logger.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

export default app;
