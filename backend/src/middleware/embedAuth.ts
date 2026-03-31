import { verify } from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

import AppError from "../errors/AppError";
import authConfig from "../config/auth";

interface TokenPayload {
  id: string;
  username: string;
  profile: string;
  companyId: number;
  iat: number;
  exp: number;
}

const embedAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const token = req.query.token as string | undefined;

  if (!token) {
    throw new AppError("Token de autenticação não fornecido", 401);
  }

  try {
    const decoded = verify(token, authConfig.secret);
    const { id, profile, companyId } = decoded as TokenPayload;

    req.user = {
      id,
      profile,
      companyId
    };
  } catch (err: any) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Token de autenticação expirado", 401);
    }
    throw new AppError("Token de autenticação inválido", 401);
  }

  // Configure security headers for iframe embedding
  const allowedOrigins = process.env.ALLOWED_EMBED_ORIGINS || "";
  const origins = allowedOrigins
    .split(",")
    .map(o => o.trim())
    .filter(Boolean);

  if (origins.length > 0) {
    // X-Frame-Options only supports a single origin; use the first one
    res.setHeader("X-Frame-Options", `ALLOW-FROM ${origins[0]}`);
    res.setHeader(
      "Content-Security-Policy",
      `frame-ancestors ${origins.join(" ")}`
    );
  } else {
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
  }

  return next();
};

export default embedAuth;
