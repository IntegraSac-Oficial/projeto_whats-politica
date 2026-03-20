import crypto from "crypto";
import axios from "axios";
import QueueIntegrations from "../../models/QueueIntegrations";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import logger from "../../utils/logger";
import MediaProcessingService from "./MediaProcessingService";

interface DispatchRequest {
  eventType: string;
  companyId: number;
  whatsappId?: number;
  data?: any;
}

interface WebhookPayload {
  event: string;
  data: any;
  timestamp: number;
  companyId: number;
  whatsappId?: number;
}

interface DispatchLogEntry {
  timestamp: number;
  event: string;
  statusCode: number | null;
  responseTime: number;
  error?: string;
}

const RETRY_DELAYS = [0, 1000, 5000]; // 0s, 1s, 5s
const REQUEST_TIMEOUT = 10000; // 10s

const signPayload = (body: string, secret: string): string => {
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(body);
  return `sha256=${hmac.digest("hex")}`;
};

const getTicketInfoForWebhook = async (
  data: any,
  companyId: number
): Promise<any> => {
  try {
    const messages = data?.messages || [];
    if (messages.length === 0) return data;

    const firstMsg = messages[0];
    const remoteJid = firstMsg?.key?.remoteJid;
    if (!remoteJid) return data;

    const number = remoteJid.split("@")[0].replace(/\D/g, "");

    const contact = await Contact.findOne({
      where: { number, companyId },
      include: ["tags"]
    });

    if (!contact) return data;

    const ticket = await Ticket.findOne({
      where: {
        contactId: contact.id,
        companyId,
        status: ["open", "pending"]
      }
    });

    return {
      ...data,
      ticketInfo: {
        queueId: ticket?.queueId || null,
        userId: ticket?.userId || null,
        tagIds: (contact as any).tags?.map((t: any) => t.id) || []
      }
    };
  } catch (e) {
    logger.warn("getTicketInfoForWebhook error:", e);
    return data;
  }
};

const shouldProcessMedia = (eventType: string): boolean => {
  return eventType === "messages.upsert";
};

const processMediaForWebhook = async (
  data: any,
  integration: QueueIntegrations
): Promise<any> => {
  if (
    !integration.webhookMediaMethod ||
    integration.webhookMediaMethod === "none"
  ) {
    return data;
  }

  try {
    const messages = data?.messages || [];
    const processedMessages = await Promise.all(
      messages.map(async (message: any) => {
        if (!message?.message) return message;

        const messageType = Object.keys(message.message)[0];
        const mediaTypes = [
          "imageMessage",
          "videoMessage",
          "audioMessage",
          "documentMessage"
        ];
        if (!mediaTypes.includes(messageType)) return message;

        try {
          const processed = await MediaProcessingService.processMedia(
            message,
            {
              method: integration.webhookMediaMethod as "base64" | "url",
              maxSize: integration.webhookMediaMaxSize || 10485760
            }
          );

          if (processed) {
            return { ...message, processedMedia: processed };
          }
        } catch (e) {
          logger.warn("Media processing failed for webhook:", e);
        }

        return message;
      })
    );

    return { ...data, messages: processedMessages };
  } catch (e) {
    logger.error("processMediaForWebhook error:", e);
    return data;
  }
};

const sendWithRetry = async (
  url: string,
  bodyStr: string,
  headers: Record<string, string>
): Promise<{ statusCode: number; responseTime: number; error?: string }> => {
  let lastError: string | undefined;
  let lastStatus = 0;
  let totalTime = 0;

  for (let attempt = 0; attempt < RETRY_DELAYS.length; attempt++) {
    const delay = RETRY_DELAYS[attempt];
    if (delay > 0) {
      await new Promise(r => setTimeout(r, delay));
    }

    const start = Date.now();
    try {
      const response = await axios.post(url, bodyStr, {
        headers,
        timeout: REQUEST_TIMEOUT,
        validateStatus: () => true // don't throw on non-2xx
      });

      const elapsed = Date.now() - start;
      totalTime += elapsed;

      if (response.status >= 200 && response.status < 400) {
        return { statusCode: response.status, responseTime: totalTime };
      }

      lastStatus = response.status;
      lastError = `HTTP ${response.status}`;
    } catch (err: any) {
      const elapsed = Date.now() - start;
      totalTime += elapsed;
      lastStatus = 0;
      lastError = err.message || "Network error";
    }
  }

  return {
    statusCode: lastStatus,
    responseTime: totalTime,
    error: lastError
  };
};

const updateDispatchLog = async (
  integration: QueueIntegrations,
  entry: DispatchLogEntry
): Promise<void> => {
  try {
    const log = Array.isArray(integration.webhookDispatchLog)
      ? [...integration.webhookDispatchLog]
      : [];

    log.unshift(entry);
    if (log.length > 50) log.length = 50;

    await integration.update({
      webhookLastStatus: entry.statusCode,
      webhookLastDispatchAt: new Date(),
      webhookDispatchLog: log
    });
  } catch (e) {
    logger.warn("Failed to update webhook dispatch log:", e);
  }
};

const DispatchBaileysWebhookService = async ({
  eventType,
  companyId,
  whatsappId,
  data
}: DispatchRequest): Promise<void> => {
  try {
    const webhooks = await QueueIntegrations.findAll({
      where: {
        companyId,
        type: "webhook",
        webhookActive: true
      }
    });

    if (!webhooks || webhooks.length === 0) return;

    const active = webhooks.filter(w => {
      const events = w.webhookEvents || [];
      return events.includes(eventType);
    });

    if (active.length === 0) return;

    let enrichedData = data;
    if (eventType === "messages.upsert") {
      enrichedData = await getTicketInfoForWebhook(data, companyId);
    }

    const promises = active.map(async integration => {
      try {
        if (!integration.webhookUrl) return;

        let dispatchData = enrichedData;
        if (shouldProcessMedia(eventType)) {
          dispatchData = await processMediaForWebhook(
            enrichedData,
            integration
          );
        }

        const payload: WebhookPayload = {
          event: eventType,
          data: dispatchData,
          timestamp: Date.now(),
          companyId,
          ...(whatsappId && { whatsappId })
        };

        const bodyStr = JSON.stringify(payload);

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "User-Agent": "HelpchatsV2-Webhook/1.0",
          "X-Webhook-Event": eventType,
          "X-Webhook-Timestamp": String(payload.timestamp)
        };

        if (integration.webhookSecret) {
          headers["X-Webhook-Signature"] = signPayload(
            bodyStr,
            integration.webhookSecret
          );
        }

        const result = await sendWithRetry(
          integration.webhookUrl,
          bodyStr,
          headers
        );

        const logEntry: DispatchLogEntry = {
          timestamp: Date.now(),
          event: eventType,
          statusCode: result.statusCode,
          responseTime: result.responseTime,
          ...(result.error && { error: result.error })
        };

        await updateDispatchLog(integration, logEntry);

        if (result.error) {
          logger.warn(
            `Webhook dispatch failed for ${integration.name} (${integration.id}): ${result.error}`
          );
        }
      } catch (err: any) {
        logger.error(
          `Webhook dispatch error for integration ${integration.id}: ${err.message}`
        );
      }
    });

    await Promise.allSettled(promises);
  } catch (error: any) {
    logger.error("DispatchBaileysWebhookService error:", error.message);
  }
};

export default DispatchBaileysWebhookService;
