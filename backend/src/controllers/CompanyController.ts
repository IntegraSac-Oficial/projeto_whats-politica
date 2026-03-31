import { verify } from "jsonwebtoken";
import { Op } from "sequelize";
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
import { AsaasService } from "../services/PaymentGatewayService/AsaasService";
import { notifyCompany } from "../jobs/PreExpirationNotificationJob";
import Setting from "../models/Setting";
import Invoices from "../models/Invoices";
import axios from "axios";
import logger from "../utils/logger";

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
  street?: string;
  addressNumber?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  cep?: string;
  mandateType?: string;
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

  let company;

  if (requestUser.super === true) {
    company = await UpdateCompanyService({ id, ...companyData });
  } else if (String(companyId) !== id) {
    return res.status(400).json({ error: "Você não possui permissão para acessar este recurso!" });
  } else {
    company = await UpdateCompanyService({ id, ...companyData });
  }

  // Sync updated company data with Asaas if customer is registered
  try {
    if (company.asaasCustomerId) {
      const asaasService = new AsaasService();
      await asaasService.updateCustomer(company.asaasCustomerId, {
        name: company.name,
        email: company.email,
        cpfCnpj: (company.document || "").replace(/\D/g, "")
      });
    }
  } catch (err: any) {
    logger.error("Failed to sync company data with Asaas", {
      companyId: company.id,
      asaasCustomerId: company.asaasCustomerId,
      error: err.message
    });
  }

  return res.status(200).json(company);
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

export const syncAsaas = async (req: Request, res: Response): Promise<Response> => {
  try {
    const requestUser = await User.findByPk(req.user.id);

    if (!requestUser || requestUser.super !== true) {
      return res.status(403).json({
        error: "Acesso negado. Apenas superadmin pode realizar esta ação.",
        code: "ACCESS_DENIED"
      });
    }

    const { id } = req.params;
    const company = await Company.findByPk(id);

    if (!company) {
      return res.status(404).json({
        error: "Empresa não encontrada.",
        code: "COMPANY_NOT_FOUND"
      });
    }

    if (!company.email) {
      return res.status(400).json({
        error: "O email da empresa é obrigatório para criar o cliente no Asaas.",
        code: "VALIDATION_ERROR"
      });
    }

    if (!company.document) {
      return res.status(400).json({
        error: "O CPF/CNPJ da empresa é obrigatório para criar o cliente no Asaas.",
        code: "VALIDATION_ERROR"
      });
    }

    if (company.asaasCustomerId) {
      return res.status(400).json({
        error: "Empresa já está sincronizada com o Asaas.",
        code: "ALREADY_SYNCED"
      });
    }

    const asaasService = new AsaasService();
    const result = await asaasService.createCustomer({
      name: company.name,
      email: company.email,
      cpfCnpj: company.document.replace(/\D/g, "")
    });

    await company.update({ asaasCustomerId: result.customerId });

    return res.status(200).json(company);
  } catch (err: any) {
    logger.error("Erro ao sincronizar empresa com o Asaas", {
      companyId: req.params.id,
      error: err.message
    });
    return res.status(500).json({
      error: err.message || "Erro ao sincronizar empresa com o Asaas.",
      code: "PAYMENT_GATEWAY_ERROR"
    });
  }
};

export const createAsaasPayment = async (req: Request, res: Response): Promise<Response> => {
  try {
    const requestUser = await User.findByPk(req.user.id);

    if (!requestUser || requestUser.super !== true) {
      return res.status(403).json({
        error: "Acesso negado. Apenas superadmin pode realizar esta ação.",
        code: "ACCESS_DENIED"
      });
    }

    const { id } = req.params;
    const company = await Company.findByPk(id);

    if (!company) {
      return res.status(404).json({
        error: "Empresa não encontrada.",
        code: "COMPANY_NOT_FOUND"
      });
    }

    if (!company.asaasCustomerId) {
      return res.status(400).json({
        error: "A empresa precisa ser sincronizada com o Asaas primeiro.",
        code: "NOT_SYNCED"
      });
    }

    const { billingType, value, dueDate, description } = req.body;

    const validBillingTypes = ["PIX", "BOLETO", "CREDIT_CARD"];
    if (!validBillingTypes.includes(billingType)) {
      return res.status(400).json({
        error: "Tipo de pagamento inválido. Use: PIX, BOLETO ou CREDIT_CARD.",
        code: "VALIDATION_ERROR"
      });
    }

    if (!value || value <= 0) {
      return res.status(400).json({
        error: "O valor deve ser maior que zero.",
        code: "VALIDATION_ERROR"
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDateParsed = new Date(dueDate);
    if (dueDateParsed < today) {
      return res.status(400).json({
        error: "A data de vencimento não pode ser anterior à data atual.",
        code: "VALIDATION_ERROR"
      });
    }

    // Call Asaas API directly to bypass enabledPaymentMethods check
    const apiKeySetting = await Setting.findOne({
      where: { companyId: 1, key: "asaasApiKey" }
    });
    const envSetting = await Setting.findOne({
      where: { companyId: 1, key: "asaasEnvironment" }
    });

    const apiKey = apiKeySetting?.value;
    const environment = envSetting?.value || "sandbox";

    if (!apiKey) {
      return res.status(500).json({
        error: "Erro de autenticação com o gateway de pagamento. Verifique as credenciais.",
        code: "PAYMENT_GATEWAY_ERROR"
      });
    }

    const baseUrl =
      environment === "production"
        ? "https://api.asaas.com/v3"
        : "https://sandbox.asaas.com/api/v3";

    const paymentResponse = await axios({
      method: "POST",
      url: `${baseUrl}/payments`,
      data: {
        customer: company.asaasCustomerId,
        billingType,
        value,
        dueDate,
        description
      },
      headers: { access_token: apiKey },
      timeout: 30000
    });

    const payment = paymentResponse.data;

    let pixQrCodeImage: string | null = null;
    let pixCopyPaste: string | null = null;

    if (billingType === "PIX") {
      const pixResponse = await axios({
        method: "GET",
        url: `${baseUrl}/payments/${payment.id}/pixQrCode`,
        headers: { access_token: apiKey },
        timeout: 30000
      });
      pixQrCodeImage = pixResponse.data?.encodedImage || null;
      pixCopyPaste = pixResponse.data?.payload || null;
    }

    // Create an Invoice record so the client can see and interact with the payment
    await Invoices.create({
      companyId: parseInt(id),
      dueDate,
      detail: description || `Cobrança avulsa - ${billingType}`,
      status: "pending",
      value,
      asaasPaymentId: payment.id,
      paymentGateway: "asaas",
      billingType
    } as any);

    return res.status(200).json({
      paymentId: payment.id,
      status: payment.status,
      billingType: payment.billingType,
      bankSlipUrl: payment.bankSlipUrl || null,
      invoiceUrl: payment.invoiceUrl || null,
      pixQrCodeImage,
      pixCopyPaste
    });
  } catch (err: any) {
    logger.error("Erro ao criar cobrança no Asaas", {
      companyId: req.params.id,
      error: err.message
    });

    if (err.response?.data) {
      const asaasErrors = err.response.data.errors || [];
      const message = asaasErrors
        .map((e: any) => e.description || "Erro de validação")
        .join("; ");
      return res.status(500).json({
        error: message || "Erro ao criar cobrança no Asaas.",
        code: "PAYMENT_GATEWAY_ERROR"
      });
    }

    return res.status(500).json({
      error: err.message || "Erro ao criar cobrança no Asaas.",
      code: "PAYMENT_GATEWAY_ERROR"
    });
  }
};

export const notifyExpiringOne = async (req: Request, res: Response): Promise<Response> => {
  try {
    const requestUser = await User.findByPk(req.user.id);
    if (!requestUser || requestUser.super !== true) {
      return res.status(403).json({ error: "Acesso negado.", code: "ACCESS_DENIED" });
    }

    const { id } = req.params;
    const company = await Company.findByPk(id);
    if (!company) {
      return res.status(404).json({ error: "Empresa não encontrada.", code: "COMPANY_NOT_FOUND" });
    }

    const result = await notifyCompany(company);
    if (!result.success) {
      return res.status(400).json({ error: result.error, code: "NOTIFICATION_FAILED" });
    }

    return res.status(200).json({ message: `Notificação enviada para ${company.name}.` });
  } catch (err: any) {
    logger.error("Erro ao notificar empresa", { companyId: req.params.id, error: err.message });
    return res.status(500).json({ error: err.message || "Erro ao enviar notificação.", code: "INTERNAL_ERROR" });
  }
};

export const notifyExpiringAll = async (req: Request, res: Response): Promise<Response> => {
  try {
    const requestUser = await User.findByPk(req.user.id);
    if (!requestUser || requestUser.super !== true) {
      return res.status(403).json({ error: "Acesso negado.", code: "ACCESS_DENIED" });
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // Buscar empresas vencendo em até 3 dias OU já vencidas (exceto superadmin)
    const companies = await Company.findAll({
      where: {
        id: { [Op.ne]: 1 },
        dueDate: { [Op.ne]: null as any }
      }
    });

    const eligible = companies.filter(c => {
      if (!c.dueDate) return false;
      const due = new Date(c.dueDate);
      const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 3; // vencendo em 3 dias ou já vencidas
    });

    if (eligible.length === 0) {
      return res.status(200).json({ message: "Nenhuma empresa elegível para notificação.", results: [] });
    }

    const results = [];
    for (const company of eligible) {
      const result = await notifyCompany(company);
      results.push(result);
    }

    const sent = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return res.status(200).json({
      message: `${sent} notificação(ões) enviada(s), ${failed} falha(s).`,
      results
    });
  } catch (err: any) {
    logger.error("Erro ao notificar empresas", { error: err.message });
    return res.status(500).json({ error: err.message || "Erro ao enviar notificações.", code: "INTERNAL_ERROR" });
  }
};
