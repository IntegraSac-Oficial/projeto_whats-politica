import axios from "axios";
import CampaignSetting from "../../models/CampaignSetting";
import Campaign from "../../models/Campaign";
import logger from "../../utils/logger";

interface WebhookPayload {
  event: string;
  campaignId: number;
  campaignName: string;
  status: string;
  timestamp: string;
  data?: any;
}

/**
 * Obtém URL do webhook configurada para a empresa
 */
export async function getWebhookUrl(companyId: number): Promise<string | null> {
  try {
    const setting = await CampaignSetting.findOne({
      where: {
        companyId,
        key: "campaignWebhookUrl"
      }
    });

    return setting?.value || null;
  } catch (error) {
    logger.error(`Erro ao buscar webhook URL: ${error.message}`);
    return null;
  }
}

/**
 * Configura URL do webhook para a empresa
 */
export async function setWebhookUrl(
  companyId: number,
  url: string | null
): Promise<void> {
  try {
    if (!url) {
      await CampaignSetting.destroy({
        where: {
          companyId,
          key: "campaignWebhookUrl"
        }
      });
      return;
    }

    const [setting] = await CampaignSetting.findOrCreate({
      where: {
        companyId,
        key: "campaignWebhookUrl"
      },
      defaults: {
        companyId,
        key: "campaignWebhookUrl",
        value: url
      }
    });

    if (setting.value !== url) {
      await setting.update({ value: url });
    }
  } catch (error) {
    logger.error(`Erro ao configurar webhook URL: ${error.message}`);
    throw error;
  }
}

/**
 * Envia webhook para URL configurada
 */
export async function sendWebhook(
  companyId: number,
  event: string,
  campaign: Campaign,
  additionalData?: any
): Promise<void> {
  try {
    const webhookUrl = await getWebhookUrl(companyId);

    if (!webhookUrl) {
      return; // Webhook não configurado, não faz nada
    }

    const payload: WebhookPayload = {
      event,
      campaignId: campaign.id,
      campaignName: campaign.name,
      status: campaign.status,
      timestamp: new Date().toISOString(),
      data: additionalData
    };

    await axios.post(webhookUrl, payload, {
      timeout: 5000,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "HelpChats-Campaign-Webhook/1.0"
      }
    });

    logger.info(
      `Webhook enviado: ${event} para campanha ${campaign.id} - ${webhookUrl}`
    );
  } catch (error: any) {
    // Não lança erro para não interromper o fluxo principal
    logger.error(
      `Erro ao enviar webhook (${event}): ${error.message} - URL: ${await getWebhookUrl(
        companyId
      )}`
    );
  }
}

/**
 * Eventos disponíveis:
 * - campaign.created
 * - campaign.started
 * - campaign.paused
 * - campaign.restarted
 * - campaign.stopped
 * - campaign.completed
 * - campaign.cancelled
 * - campaign.message_sent
 * - campaign.message_failed
 * - campaign.progress_update
 */

