import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import CreatePromptService from "../services/PromptServices/CreatePromptService";
import DeletePromptService from "../services/PromptServices/DeletePromptService";
import ListPromptsService from "../services/PromptServices/ListPromptsService";
import ShowPromptService from "../services/PromptServices/ShowPromptService";
import UpdatePromptService from "../services/PromptServices/UpdatePromptService";
import Whatsapp from "../models/Whatsapp";
import { verify } from "jsonwebtoken";
import authConfig from "../config/auth";
import AppError from "../errors/AppError";

interface TokenPayload {
  id: string;
  username: string;
  profile: string;
  companyId: number;
  iat: number;
  exp: number;
}

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string | number;
};



export const index = async (req: Request, res: Response): Promise<Response> => {
  const { pageNumber, searchParam } = req.query as IndexQuery;
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(403).json({ message: "Authorization header missing" });
  }

  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret) as TokenPayload;
  const { companyId } = decoded as TokenPayload;

  const { prompts, count, hasMore } = await ListPromptsService({ searchParam, pageNumber, companyId });
  return res.status(200).json({ prompts, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError("JWT token não encontrado", 401);
  }

  const [, token ] = authHeader.split(" ");

  if (!token) {
    throw new AppError("JWT token ausente ou malformado", 401);
  }

  try {
    const decoded = verify(token, authConfig.secret)as TokenPayload;
    const { companyId } = decoded;
    const { name, apiKey, prompt, maxTokens, temperature, promptTokens, completionTokens, totalTokens, queueId, maxMessages, voice, voiceKey, voiceRegion } = req.body;

    const promptTable = await CreatePromptService({
      name,
      apiKey,
      prompt,
      maxTokens,
      temperature,
      promptTokens,
      completionTokens,
      totalTokens,
      queueId,
      maxMessages,
      companyId,
      voice,
      voiceKey,
      voiceRegion
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-prompt`, {
      action: "update",
      prompt: promptTable
    });

    return res.status(200).json(promptTable);
  } catch (error) {
    throw new AppError("token invalido", 401);
  }
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { promptId } = req.params;
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    throw new AppError("JWT token não encontrado", 401);
  }

  const [, token] = authHeader.split(" ");

  try {
    const decoded = verify(token, authConfig.secret) as TokenPayload;
    const { companyId } = decoded;
    const prompt = await ShowPromptService({ promptId, companyId });

    return res.status(200).json(prompt);
  } catch (error) {
    throw new AppError("token invalido", 401);
  }
};



export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { promptId } = req.params;
  const promptData = req.body;
  
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'Token not provided' });
  }

  const [bearer, token] = authHeader.split(" ");

  if (bearer !== "Bearer" || !token) {
    return res.status(401).json({ error: 'Token malformed or missing' });
  }

  try {
    const decoded = verify(token, authConfig.secret) as TokenPayload;
    const { companyId } = decoded;

    const prompt = await UpdatePromptService({ promptData, promptId: promptId, companyId });

    const io = getIO();
    io.of(String(companyId))
      .emit(`company-${companyId}-prompt`, {
        action: "update",
        prompt
      });

    return res.status(200).json(prompt);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { promptId } = req.params;
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(403).json({ message: "Authorization header missing" });
  }

  const [, token] = authHeader.split(" ");

  if (!token) {
    return res.status(403).json({ message: "Token missing from authorization header" });
  }

  try {
    const decoded = verify(token, authConfig.secret);
    const { companyId } = decoded as TokenPayload;

    const { count } = await Whatsapp.findAndCountAll({ where: { promptId: +promptId, companyId } });

    if (count > 0) {
      return res.status(200).json({ message: "Não foi possível excluir! Verifique se este prompt está sendo usado nas conexões Whatsapp!" });
    }

    await DeletePromptService(promptId, companyId);

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-prompt`, {
      action: "delete",
      intelligenceId: +promptId
    });

    return res.status(200).json({ message: "Prompt deleted" });
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Token inválido ou malformado" });
    }

    console.error("Error deleting prompt:", error);
    return res.status(500).json({ message: "Não foi possível excluir! Verifique se este prompt está sendo usado!" });
  }
};