import { Request, Response } from "express";
import { verify } from "jsonwebtoken";
import authConfig from "../config/auth";
import Setting from "../models/Setting";
import User from "../models/User";
import { AsaasService } from "../services/PaymentGatewayService/AsaasService";

interface TokenPayload {
  id: string;
  username: string;
  profile: string;
  companyId: number;
  iat: number;
  exp: number;
}

const GATEWAY_SETTING_KEYS = [
  "asaasApiKey",
  "asaasEnvironment",
  "activePaymentGateway",
  "enabledPaymentMethods",
  "asaasWebhookToken"
];

function maskApiKey(value: string | undefined): string {
  if (!value || value.length <= 4) return "****";
  return "****" + value.slice(-4);
}

async function requireSuperAdmin(req: Request): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    const err: any = new Error("Token não fornecido");
    err.statusCode = 401;
    throw err;
  }

  const [, token] = authHeader.split(" ");
  if (!token) {
    const err: any = new Error("Token malformado");
    err.statusCode = 401;
    throw err;
  }

  let decoded: TokenPayload;
  try {
    decoded = verify(token, authConfig.secret) as TokenPayload;
  } catch {
    const err: any = new Error("Token inválido ou expirado");
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findByPk(decoded.id);
  if (!user || user.super !== true) {
    const err: any = new Error("Acesso restrito a superadmins");
    err.statusCode = 403;
    throw err;
  }
}

async function getSettings(): Promise<Record<string, string>> {
  const settings: Record<string, string> = {};
  for (const key of GATEWAY_SETTING_KEYS) {
    const setting = await Setting.findOne({
      where: { companyId: 1, key }
    });
    settings[key] = setting?.value || "";
  }
  return settings;
}

async function saveSetting(key: string, value: string): Promise<void> {
  const [setting] = await Setting.findOrCreate({
    where: { companyId: 1, key },
    defaults: { companyId: 1, key, value }
  });
  if (setting.value !== value) {
    await setting.update({ value });
  }
}

export const show = async (req: Request, res: Response): Promise<Response> => {
  try {
    await requireSuperAdmin(req);
  } catch (err: any) {
    return res.status(err.statusCode || 401).json({ error: err.message });
  }

  try {
    const settings = await getSettings();
    settings.asaasApiKey = maskApiKey(settings.asaasApiKey);
    return res.json(settings);
  } catch (err: any) {
    return res.status(500).json({ error: "Erro ao buscar configurações do gateway" });
  }
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  try {
    await requireSuperAdmin(req);
  } catch (err: any) {
    return res.status(err.statusCode || 401).json({ error: err.message });
  }

  try {
    const {
      asaasApiKey,
      asaasEnvironment,
      activePaymentGateway,
      enabledPaymentMethods,
      asaasWebhookToken
    } = req.body;

    // If asaasApiKey is provided and gateway is asaas, validate connectivity first
    if (asaasApiKey && activePaymentGateway === "asaas") {
      // Temporarily save the key and environment to validate
      const previousKey = (await Setting.findOne({
        where: { companyId: 1, key: "asaasApiKey" }
      }))?.value;
      const previousEnv = (await Setting.findOne({
        where: { companyId: 1, key: "asaasEnvironment" }
      }))?.value;

      await saveSetting("asaasApiKey", asaasApiKey);
      if (asaasEnvironment) {
        await saveSetting("asaasEnvironment", asaasEnvironment);
      }

      const asaasService = new AsaasService();
      const isValid = await asaasService.validateConnection();

      if (!isValid) {
        // Rollback to previous settings
        if (previousKey) {
          await saveSetting("asaasApiKey", previousKey);
        }
        if (previousEnv && asaasEnvironment) {
          await saveSetting("asaasEnvironment", previousEnv);
        }
        return res.status(400).json({
          error: "GATEWAY_VALIDATION_FAILED",
          message: "Falha na validação de conectividade com o Asaas. Verifique a API Key e o ambiente selecionado."
        });
      }
    } else if (asaasApiKey) {
      await saveSetting("asaasApiKey", asaasApiKey);
    }

    if (asaasEnvironment !== undefined) {
      await saveSetting("asaasEnvironment", asaasEnvironment);
    }
    if (activePaymentGateway !== undefined) {
      await saveSetting("activePaymentGateway", activePaymentGateway);
    }
    if (enabledPaymentMethods !== undefined) {
      await saveSetting("enabledPaymentMethods", enabledPaymentMethods);
    }
    if (asaasWebhookToken !== undefined) {
      await saveSetting("asaasWebhookToken", asaasWebhookToken);
    }

    const settings = await getSettings();
    settings.asaasApiKey = maskApiKey(settings.asaasApiKey);
    return res.json(settings);
  } catch (err: any) {
    return res.status(500).json({ error: "Erro ao atualizar configurações do gateway" });
  }
};

export const validate = async (req: Request, res: Response): Promise<Response> => {
  try {
    await requireSuperAdmin(req);
  } catch (err: any) {
    return res.status(err.statusCode || 401).json({ error: err.message });
  }

  try {
    const asaasService = new AsaasService();
    const isValid = await asaasService.validateConnection();

    return res.json({
      valid: isValid,
      message: isValid
        ? "Conexão com o Asaas validada com sucesso."
        : "Falha na conexão com o Asaas. Verifique a API Key e o ambiente."
    });
  } catch (err: any) {
    return res.json({
      valid: false,
      message: "Falha na conexão com o Asaas. Verifique a API Key e o ambiente."
    });
  }
};
