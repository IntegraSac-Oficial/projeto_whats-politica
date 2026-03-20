import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import CreateQueueIntegrationService from "../services/QueueIntegrationServices/CreateQueueIntegrationService";
import DeleteQueueIntegrationService from "../services/QueueIntegrationServices/DeleteQueueIntegrationService";
import ListQueueIntegrationService from "../services/QueueIntegrationServices/ListQueueIntegrationService";
import ShowQueueIntegrationService from "../services/QueueIntegrationServices/ShowQueueIntegrationService";
import TestSessionIntegrationService from "../services/QueueIntegrationServices/TestSessionDialogflowService";
import UpdateQueueIntegrationService from "../services/QueueIntegrationServices/UpdateQueueIntegrationService";
import axios from "axios";
import crypto from "crypto";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
};

const maskSecret = (secret: string | null | undefined): string | null => {
  if (!secret) return null;
  if (secret.length <= 4) return "****";
  return "*".repeat(secret.length - 4) + secret.slice(-4);
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { queueIntegrations, count, hasMore } = await ListQueueIntegrationService({
    searchParam,
    pageNumber,
    companyId
  });

  const masked = queueIntegrations.map(qi => {
    const plain: any = qi.toJSON ? qi.toJSON() : { ...qi };
    if (plain.webhookSecret) {
      plain.webhookSecret = maskSecret(plain.webhookSecret);
    }
    return plain;
  });

  return res.status(200).json({ queueIntegrations: masked, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { type, name, projectName, jsonContent, language, urlN8N,
    typebotExpires,
    typebotKeywordFinish,
    typebotSlug,
    typebotUnknownMessage,
    typebotDelayMessage,
    typebotKeywordRestart,
    typebotRestartMessage,
    webhookUrl,
    webhookSecret,
    webhookActive,
    webhookEvents,
    webhookMediaMethod,
    webhookMediaMaxSize } = req.body;
  const { companyId } = req.user;
  const queueIntegration = await CreateQueueIntegrationService({
    type, name, projectName, jsonContent, language, urlN8N, companyId,
    typebotExpires,
    typebotKeywordFinish,
    typebotSlug,
    typebotUnknownMessage,
    typebotDelayMessage,
    typebotKeywordRestart,
    typebotRestartMessage,
    webhookUrl,
    webhookSecret,
    webhookActive,
    webhookEvents,
    webhookMediaMethod,
    webhookMediaMaxSize
  });

  const io = getIO();
  io.of(String(companyId))
  .emit(`company-${companyId}-queueIntegration`, {
    action: "create",
    queueIntegration
  });

  return res.status(200).json(queueIntegration);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { integrationId } = req.params;
  const { companyId } = req.user;

  const queueIntegration = await ShowQueueIntegrationService(integrationId, companyId);

  const plain: any = queueIntegration.toJSON ? queueIntegration.toJSON() : { ...queueIntegration };
  if (plain.webhookSecret) {
    plain.webhookSecret = maskSecret(plain.webhookSecret);
  }

  return res.status(200).json(plain);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { integrationId } = req.params;
  const integrationData = req.body;
  const { companyId } = req.user;

  const queueIntegration = await UpdateQueueIntegrationService({ integrationData, integrationId, companyId });

  const io = getIO();
  io.of(String(companyId))
  .emit(`company-${companyId}-queueIntegration`, {
    action: "update",
    queueIntegration
  });

  return res.status(201).json(queueIntegration);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { integrationId } = req.params;
  const { companyId } = req.user;

  await DeleteQueueIntegrationService(integrationId);

  const io = getIO();
  io.of(String(companyId))
  .emit(`company-${companyId}-queueIntegration`, {
    action: "delete",
    integrationId: +integrationId
  });

  return res.status(200).send();
};

export const testSession = async (req: Request, res: Response): Promise<Response> => {
  const { projectName, jsonContent, language } = req.body;
  const { companyId } = req.user;

  const response = await TestSessionIntegrationService({ projectName, jsonContent, language });

  const io = getIO();
  io.of(String(companyId))
  .emit(`company-${companyId}-queueIntegration`, {
    action: "testSession",
    response
  });

  return res.status(200).json(response);
};

export const testWebhook = async (req: Request, res: Response): Promise<Response> => {
  const { integrationId } = req.params;
  const { companyId } = req.user;

  const integration = await ShowQueueIntegrationService(integrationId, companyId);

  if (!integration.webhookUrl) {
    return res.status(400).json({ success: false, error: "No webhook URL configured" });
  }

  const payload = {
    event: "webhook.test",
    data: { message: "Test from HelpchatsV2", integrationId: integration.id },
    timestamp: Date.now(),
    companyId
  };

  const bodyStr = JSON.stringify(payload);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "HelpchatsV2-Webhook/1.0",
    "X-Webhook-Event": "webhook.test",
    "X-Webhook-Timestamp": String(payload.timestamp)
  };

  if (integration.webhookSecret) {
    const hmac = crypto.createHmac("sha256", integration.webhookSecret);
    hmac.update(bodyStr);
    headers["X-Webhook-Signature"] = `sha256=${hmac.digest("hex")}`;
  }

  const start = Date.now();
  try {
    const response = await axios.post(integration.webhookUrl, bodyStr, {
      headers,
      timeout: 10000,
      validateStatus: () => true
    });

    const responseTime = Date.now() - start;

    return res.status(200).json({
      success: response.status >= 200 && response.status < 400,
      statusCode: response.status,
      responseTime,
    });
  } catch (err: any) {
    const responseTime = Date.now() - start;
    return res.status(200).json({
      success: false,
      statusCode: 0,
      responseTime,
      error: err.message
    });
  }
};