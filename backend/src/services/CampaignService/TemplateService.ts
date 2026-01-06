import CampaignTemplate from "../../models/CampaignTemplate";
import Campaign from "../../models/Campaign";
import logger from "../../utils/logger";
import AppError from "../../errors/AppError";

/**
 * Cria template a partir de uma campanha
 */
export async function createTemplateFromCampaign(
  campaignId: number,
  companyId: number,
  userId: number,
  templateName: string
): Promise<CampaignTemplate> {
  try {
    const campaign = await Campaign.findByPk(campaignId);

    if (!campaign || campaign.companyId !== companyId) {
      throw new AppError("Campanha não encontrada", 404);
    }

    const template = await CampaignTemplate.create({
      name: templateName,
      message1: campaign.message1 || "",
      message2: campaign.message2 || "",
      message3: campaign.message3 || "",
      message4: campaign.message4 || "",
      message5: campaign.message5 || "",
      confirmationMessage1: campaign.confirmationMessage1 || "",
      confirmationMessage2: campaign.confirmationMessage2 || "",
      confirmationMessage3: campaign.confirmationMessage3 || "",
      confirmationMessage4: campaign.confirmationMessage4 || "",
      confirmationMessage5: campaign.confirmationMessage5 || "",
      confirmation: campaign.confirmation || false,
      statusTicket: (campaign as any).statusTicket || "closed",
      openTicket: (campaign as any).openTicket || "disabled",
      confirmationTimeoutHours: campaign.confirmationTimeoutHours || null,
      companyId,
      userId
    });

    logger.info(
      `Template criado: ${template.id} a partir da campanha ${campaignId}`
    );

    return template;
  } catch (error) {
    logger.error(`Erro ao criar template: ${error.message}`);
    throw error;
  }
}

/**
 * Lista templates de uma empresa
 */
export async function listTemplates(
  companyId: number
): Promise<CampaignTemplate[]> {
  try {
    const templates = await CampaignTemplate.findAll({
      where: { companyId },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: require("../../models/User").default,
          as: "user",
          attributes: ["id", "name", "email"]
        }
      ]
    });

    return templates;
  } catch (error) {
    logger.error(`Erro ao listar templates: ${error.message}`);
    throw error;
  }
}

/**
 * Obtém template por ID
 */
export async function getTemplate(
  templateId: number,
  companyId: number
): Promise<CampaignTemplate> {
  try {
    const template = await CampaignTemplate.findOne({
      where: { id: templateId, companyId }
    });

    if (!template) {
      throw new AppError("Template não encontrado", 404);
    }

    return template;
  } catch (error) {
    logger.error(`Erro ao buscar template: ${error.message}`);
    throw error;
  }
}

/**
 * Cria campanha a partir de template
 */
export async function createCampaignFromTemplate(
  templateId: number,
  companyId: number,
  campaignData: {
    name: string;
    contactListId: number;
    whatsappId: number;
    scheduledAt?: string;
    userId?: number;
    queueId?: number;
  }
): Promise<Campaign> {
  try {
    const template = await getTemplate(templateId, companyId);

    const campaignDataWithTemplate = {
      ...campaignData,
      message1: template.message1,
      message2: template.message2,
      message3: template.message3,
      message4: template.message4,
      message5: template.message5,
      confirmationMessage1: template.confirmationMessage1,
      confirmationMessage2: template.confirmationMessage2,
      confirmationMessage3: template.confirmationMessage3,
      confirmationMessage4: template.confirmationMessage4,
      confirmationMessage5: template.confirmationMessage5,
      confirmation: template.confirmation,
      statusTicket: template.statusTicket,
      openTicket: template.openTicket,
      confirmationTimeoutHours: template.confirmationTimeoutHours,
      companyId,
      status: campaignData.scheduledAt ? "PROGRAMADA" : "INATIVA"
    };

    const CreateService = require("./CreateService").default;
    const campaign = await CreateService(campaignDataWithTemplate);

    logger.info(
      `Campanha ${campaign.id} criada a partir do template ${templateId}`
    );

    return campaign;
  } catch (error) {
    logger.error(`Erro ao criar campanha do template: ${error.message}`);
    throw error;
  }
}

/**
 * Atualiza template
 */
export async function updateTemplate(
  templateId: number,
  companyId: number,
  data: Partial<CampaignTemplate>
): Promise<CampaignTemplate> {
  try {
    const template = await getTemplate(templateId, companyId);

    await template.update(data);

    return template;
  } catch (error) {
    logger.error(`Erro ao atualizar template: ${error.message}`);
    throw error;
  }
}

/**
 * Deleta template
 */
export async function deleteTemplate(
  templateId: number,
  companyId: number
): Promise<void> {
  try {
    const template = await getTemplate(templateId, companyId);
    await template.destroy();
  } catch (error) {
    logger.error(`Erro ao deletar template: ${error.message}`);
    throw error;
  }
}

