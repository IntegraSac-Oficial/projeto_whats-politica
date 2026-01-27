import { verify } from "jsonwebtoken";
import authConfig from "../config/auth";
import * as Yup from "yup";
import { Request, Response } from "express";
import AppError from "../errors/AppError";
import Company from "../models/Company";
import ListCompaniesService from "../services/CompanyService/ListCompaniesService";
import CreateCompanyService from "../services/CompanyService/CreateCompanyService";
import UpdateCompanyService from "../services/CompanyService/UpdateCompanyService";
import ShowCompanyService from "../services/CompanyService/ShowCompanyService";
import UpdateSchedulesService from "../services/CompanyService/UpdateSchedulesService";
import DeleteCompanyService from "../services/CompanyService/DeleteCompanyService";
import FindAllCompaniesService from "../services/CompanyService/FindAllCompaniesService";
import ShowPlanCompanyService from "../services/CompanyService/ShowPlanCompanyService";
import User from "../models/User";
import ListCompaniesPlanService from "../services/CompanyService/ListCompaniesPlanService";
import Plan from "../models/Plan";
import GetDiskUsageService from "../services/CompanyService/GetDiskUsageService";
import { TTSServiceFactory, TTSConfig, TTSProviderType } from "../services/TTSService";

interface TokenPayload {
  id: string;
  username: string;
  profile: string;
  companyId: number;
  iat: number;
  exp: number;
}

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
};

type CompanyData = {
  name: string;
  id?: number;
  phone?: string;
  email?: string;
  password?: string;
  status?: boolean;
  planId?: number;
  campaignsEnabled?: boolean;
  dueDate?: string;
  recurrence?: string;
  document?: string;
  paymentMethod?: string;
};

type SchedulesData = {
  schedules: [];
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id, profile, companyId } = decoded as TokenPayload;
  const company = await Company.findByPk(companyId);
  const requestUser = await User.findByPk(id);

  if (requestUser.super === true) {
    const { companies, count, hasMore } = await ListCompaniesService({
      searchParam,
      pageNumber
    });

    return res.json({ companies, count, hasMore });

  } else {
    const { companies, count, hasMore } = await ListCompaniesService({
      searchParam: company.name,
      pageNumber
    });
    return res.json({ companies, count, hasMore });

  }

};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const newCompany: CompanyData = req.body;

  const schema = Yup.object().shape({
    name: Yup.string().required(),
    password: Yup.string().required().min(5)
  });

  try {
    await schema.validate(newCompany);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const company = await CreateCompanyService(newCompany);

  return res.status(200).json(company);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id: requestUserId, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(requestUserId);

  if (requestUser.super === true) {
    const company = await ShowCompanyService(id);
    return res.status(200).json(company);
  } else if (id !== companyId.toString()) {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  } else if (id === companyId.toString()) {
    const company = await ShowCompanyService(id);
    return res.status(200).json(company);
  }
};

export const list = async (req: Request, res: Response): Promise<Response> => {

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(id);

  if (requestUser.super === true) {
    const companies: Company[] = await FindAllCompaniesService();
    return res.status(200).json(companies);
  } else {
    const companies: Company[] = await FindAllCompaniesService();
    let company = [];

    for (let i = 0; i < companies.length; i++) {
      const id = companies[i].id;

      if (id === companyId) {
        company.push(companies[i])
        return res.status(200).json(company);
      }
    }
  }

};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {

  const companyData: CompanyData = req.body;

  const schema = Yup.object().shape({
    name: Yup.string()
  });

  try {
    await schema.validate(companyData);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const { id } = req.params;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id: requestUserId, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(requestUserId);

  if (requestUser.super === true) {
    const company = await UpdateCompanyService({ id, ...companyData });
    return res.status(200).json(company);
  } else if (String(companyData?.id) !== id || String(companyId) !== id) {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  } else {
    const company = await UpdateCompanyService({ id, ...companyData });
    return res.status(200).json(company);
  }

};

export const updateSchedules = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { schedules }: SchedulesData = req.body;
  const { id } = req.params;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id: requestUserId, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(requestUserId);

  if (requestUser.super === true) {
    const company = await UpdateSchedulesService({ id, schedules });
    return res.status(200).json(company);
  } else if (companyId.toString() !== id) {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  } else {
    const company = await UpdateSchedulesService({ id, schedules });
    return res.status(200).json(company);
  }

};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id: requestUserId, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(requestUserId);

  if (requestUser.super === true) {
    const company = await DeleteCompanyService(id);
    return res.status(200).json(company);
  } else {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  }

};

export const listPlan = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id: requestUserId, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(requestUserId);

  if (requestUser.super === true) {
    const company = await ShowPlanCompanyService(id);
    return res.status(200).json(company);
  } else if (companyId.toString() !== id) {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  } else {
    const company = await ShowPlanCompanyService(id);
    return res.status(200).json(company);
  }

};

export const indexPlan = async (req: Request, res: Response): Promise<Response> => {

  const authHeader = req.headers.authorization;
  const [, token] = authHeader.split(" ");
  const decoded = verify(token, authConfig.secret);
  const { id, profile, companyId } = decoded as TokenPayload;
  const requestUser = await User.findByPk(id);

  if (requestUser.super === true) {
    const companies = await ListCompaniesPlanService();
    return res.json({ companies });
  } else {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  }

};

export const getDiskUsage = async (req: Request, res: Response): Promise<Response> => {
  const { id: targetCompanyId } = req.params;
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  const [, token] = authHeader.split(" ");

  try {
    const decoded = verify(token, authConfig.secret) as TokenPayload;
    const { companyId: requesterCompanyId, id: requesterUserId } = decoded;

    const requesterUser = await User.findByPk(requesterUserId);
    if (!requesterUser) {
      return res.status(404).json({ error: "Usuário solicitante não encontrado." });
    }

    if (!requesterUser.super && requesterCompanyId.toString() !== targetCompanyId) {
      return res.status(403).json({ error: "Você não tem permissão para acessar o uso de disco desta empresa." });
    }

    const targetCompany = await Company.findByPk(targetCompanyId, { include: [Plan] });
    if (!targetCompany) {
      return res.status(404).json({ error: "Empresa alvo não encontrada." });
    }

    const diskUsage = await GetDiskUsageService(targetCompanyId);

    const planQuotaBytes = targetCompany.plan && targetCompany.plan.diskQuota
      ? targetCompany.plan.diskQuota * 1024 * 1024
      : 0;

    function formatBytes(bytes: number, decimals = 2): string {
      if (bytes === 0) return "0 Bytes";
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
    }

    return res.status(200).json({
      companyId: targetCompanyId,
      diskUsage: diskUsage.usedSpace,
      formattedDiskUsage: diskUsage.formattedUsedSpace,
      diskQuota: planQuotaBytes,
      formattedDiskQuota: formatBytes(planQuotaBytes),
      planName: targetCompany.plan ? targetCompany.plan.name : "N/A"
    });

  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    console.error("Erro ao buscar uso de disco:", error);
    return res.status(500).json({ error: "Erro interno ao processar a solicitação de uso de disco." });
  }
};


/**
 * Testa a configuração de TTS da empresa
 * Gera um áudio de teste e retorna como base64
 */
export const testTTS = async (req: Request, res: Response): Promise<Response> => {
  const { id: targetCompanyId } = req.params;
  const { provider, config } = req.body;
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  const [, token] = authHeader.split(" ");

  try {
    const decoded = verify(token, authConfig.secret) as TokenPayload;
    const { companyId: requesterCompanyId, id: requesterUserId } = decoded;

    const requesterUser = await User.findByPk(requesterUserId);
    if (!requesterUser) {
      return res.status(404).json({ error: "Usuário solicitante não encontrado." });
    }

    if (!requesterUser.super && requesterCompanyId.toString() !== targetCompanyId) {
      return res.status(403).json({ error: "Você não tem permissão para testar TTS desta empresa." });
    }

    // Validar provider
    if (!provider || provider === 'disabled') {
      return res.status(400).json({ error: "Provedor TTS não configurado." });
    }

    // Criar configuração TTS
    const ttsConfig: TTSConfig = {
      provider: provider as TTSProviderType,
      voice: config?.voice,
      apiKey: config?.apiKey,
      azureRegion: config?.azureRegion,
      format: (config?.format as 'mp3' | 'wav' | 'ogg') || 'mp3'
    };

    // Criar provider
    const ttsProvider = TTSServiceFactory.create(ttsConfig);

    // Verificar disponibilidade
    const isAvailable = await ttsProvider.isAvailable();
    if (!isAvailable) {
      return res.status(400).json({ 
        error: `Provedor ${provider} não está disponível. Verifique a instalação e configuração.` 
      });
    }

    // Texto de teste
    const testText = "Olá! Este é um teste do sistema de conversão de texto em áudio. Se você está ouvindo esta mensagem, a configuração está funcionando corretamente.";

    // Gerar áudio com parâmetros avançados
    const audioBuffer = await ttsProvider.textToSpeech(testText, {
      voice: config?.voice,
      format: config?.format || 'mp3',
      speed: config?.speed,
      expressiveness: config?.expressiveness,
      sentenceSilence: config?.sentenceSilence
    });

    // Converter para base64
    const audioBase64 = audioBuffer.toString('base64');
    const mimeType = config?.format === 'wav' ? 'audio/wav' : 
                     config?.format === 'ogg' ? 'audio/ogg' : 'audio/mpeg';

    return res.status(200).json({
      success: true,
      message: "Áudio gerado com sucesso!",
      audio: `data:${mimeType};base64,${audioBase64}`,
      format: config?.format || 'mp3',
      size: audioBuffer.length
    });

  } catch (error: any) {
    console.error("Erro ao testar TTS:", error);
    return res.status(500).json({ 
      error: `Erro ao gerar áudio: ${error.message}` 
    });
  }
};
