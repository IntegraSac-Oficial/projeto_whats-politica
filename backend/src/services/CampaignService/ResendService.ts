import Campaign from "../../models/Campaign";
import CampaignShipping from "../../models/CampaignShipping";
import ContactListItem from "../../models/ContactListItem";
import ContactList from "../../models/ContactList";
import Whatsapp from "../../models/Whatsapp";
import { CampaignBlacklistService } from "./BlacklistService";
import { publishDelayedCampaign } from "../../rabbitmq/producers/delayedProducer";
import { publishMessage } from "../../rabbitmq";
import { runDispatchCampaignByShipping } from "../../queues";
import logger from "../../utils/logger";
import { Op } from "sequelize";
import AppError from "../../errors/AppError";

/**
 * Reenvia mensagem para um contato específico que teve erro
 */
export async function resendToContact(
  campaignId: number,
  campaignShippingId: number,
  companyId: number
): Promise<CampaignShipping> {
  try {
    // Buscar shipping
    const shipping = await CampaignShipping.findByPk(campaignShippingId, {
      include: [
        {
          model: ContactListItem,
          as: "contact",
          attributes: ["id", "name", "number", "email", "isGroup"]
        }
      ]
    });

    if (!shipping) {
      throw new AppError("Registro de envio não encontrado", 404);
    }

    // Verificar se pertence à campanha
    if (shipping.campaignId !== campaignId) {
      throw new AppError("Registro não pertence à campanha especificada", 400);
    }

    // Buscar campanha
    const campaign = await Campaign.findByPk(campaignId, {
      include: [
        {
          model: ContactList,
          as: "contactList"
        },
        {
          model: Whatsapp,
          as: "whatsapp"
        }
      ]
    });

    if (!campaign) {
      throw new AppError("Campanha não encontrada", 404);
    }

    // Verificar se campanha pertence à empresa
    if (campaign.companyId !== companyId) {
      throw new AppError("Campanha não pertence à sua empresa", 403);
    }

    // Verificar se contato está na blacklist
    const isBlacklisted = await CampaignBlacklistService.isBlacklisted(
      shipping.number,
      companyId
    );

    if (isBlacklisted) {
      throw new AppError(
        "Contato está na blacklist e não pode receber campanhas",
        400
      );
    }

    // Verificar se já foi enviado com sucesso
    if (shipping.deliveredAt && !shipping.error) {
      throw new AppError("Mensagem já foi enviada com sucesso", 400);
    }

    // Limpar dados de erro e resetar status
    await shipping.update({
      error: false,
      errorMessage: null,
      deliveredAt: null,
      jobId: null
    });

    // Reenviar mensagem
    if (campaign.confirmation) {
      // Se tem confirmação, enviar mensagem de confirmação primeiro
      await publishDelayedCampaign(
        {
          type: "campaign",
          whatsappId: campaign.whatsappId,
          companyId: campaign.companyId,
          campaignId: campaign.id,
          contactId: shipping.contactId,
          body: shipping.confirmationMessage || "",
          timestamp: new Date(),
          campaignShippingId: shipping.id,
          isGroup: shipping.contact?.isGroup || false,
          stage: "confirmation"
        } as any,
        0 // Enviar imediatamente
      );

      await shipping.update({
        jobId: `rbmq-confirm-resend-${campaign.id}-${shipping.id}`
      });
    } else {
      // Enviar mensagem principal diretamente
      await runDispatchCampaignByShipping(campaignId, campaignShippingId);
    }

    logger.info(
      `🔄 Reenvio solicitado: Campanha ${campaignId}, Shipping ${campaignShippingId}, Contato ${shipping.number}`
    );

    return shipping;
  } catch (error) {
    logger.error(
      `Erro ao reenviar mensagem: ${error.message}`,
      error
    );
    throw error;
  }
}

/**
 * Reenvia mensagens para múltiplos contatos com erro
 */
export async function resendMultiple(
  campaignId: number,
  campaignShippingIds: number[],
  companyId: number
): Promise<{
  success: number;
  failed: number;
  results: Array<{
    shippingId: number;
    success: boolean;
    error?: string;
  }>;
}> {
  const results: Array<{
    shippingId: number;
    success: boolean;
    error?: string;
  }> = [];

  let success = 0;
  let failed = 0;

  for (const shippingId of campaignShippingIds) {
    try {
      await resendToContact(campaignId, shippingId, companyId);
      results.push({ shippingId, success: true });
      success++;
    } catch (error: any) {
      results.push({
        shippingId,
        success: false,
        error: error.message || "Erro desconhecido"
      });
      failed++;
    }
  }

  logger.info(
    `🔄 Reenvio múltiplo concluído: Campanha ${campaignId}, Sucesso: ${success}, Falhas: ${failed}`
  );

  return { success, failed, results };
}

/**
 * Lista contatos com erro de uma campanha
 */
export async function listFailedContacts(
  campaignId: number,
  companyId: number,
  limit: number = 100,
  offset: number = 0
): Promise<{
  records: CampaignShipping[];
  count: number;
}> {
  // Verificar se campanha pertence à empresa
  const campaign = await Campaign.findByPk(campaignId);
  if (!campaign || campaign.companyId !== companyId) {
    throw new AppError("Campanha não encontrada", 404);
  }

  const { count, rows: records } = await CampaignShipping.findAndCountAll({
    where: {
      campaignId,
      error: true
    },
    include: [
      {
        model: ContactListItem,
        as: "contact",
        attributes: ["id", "name", "number", "email", "isGroup"]
      }
    ],
    limit,
    offset,
    order: [["updatedAt", "DESC"]]
  });

  return { records, count };
}

