import { verify, TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";
import { Response as Res } from "express";

import User from "../../models/User";
import AppError from "../../errors/AppError";
import ShowUserService from "../UserServices/ShowUserService";
import authConfig from "../../config/auth";
import {
  createAccessToken,
  createRefreshToken
} from "../../helpers/CreateTokens";

interface RefreshTokenPayload {
  id: string;
  tokenVersion: number;
  companyId: number;
}

interface Response {
  user: User;
  newToken: string;
  refreshToken: string;
}

export const RefreshTokenService = async (
  res: Res,
  token: string
): Promise<Response> => {
  try {
    const decoded = verify(token, authConfig.refreshSecret);
    const { id, tokenVersion, companyId } = decoded as RefreshTokenPayload;

    const user = await ShowUserService(id, companyId);

    if (user.tokenVersion !== tokenVersion) {
      res.clearCookie("jrt");
      throw new AppError("ERR_TOKEN_VERSION_INVALID", 401);
    }

    const newToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    return { user, newToken, refreshToken };
  } catch (err: any) {
    res.clearCookie("jrt");
    
    // Erro já tratado (AppError)
    if (err instanceof AppError) {
      throw err;
    }
    
    // Refresh token expirado
    if (err instanceof TokenExpiredError) {
      throw new AppError("ERR_REFRESH_TOKEN_EXPIRED", 401);
    }
    
    // Refresh token inválido
    if (err instanceof JsonWebTokenError) {
      throw new AppError("ERR_REFRESH_TOKEN_INVALID", 401);
    }
    
    // Outros erros (banco de dados, etc.)
    throw new AppError("ERR_SESSION_EXPIRED", 401);
  }
};
