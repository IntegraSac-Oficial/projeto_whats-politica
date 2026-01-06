import Campaign from "../../models/Campaign";
import ContactList from "../../models/ContactList";
import ContactListItem from "../../models/ContactListItem";
import CampaignSetting from "../../models/CampaignSetting";
import { CampaignRateLimitService } from "./RateLimitService";
import { BusinessHoursService } from "./BusinessHoursService";

interface TimeEstimate {
  totalContacts: number;
  estimatedMinutes: number;
  estimatedHours: number;
  estimatedCompletionDate: Date;
  messageInterval: number;
  longerIntervalAfter: number;
  greaterInterval: number;
  rateLimitFactor: number;
}

/**
 * Calcula estimativa de tempo para conclusão da campanha
 */
export async function estimateCampaignTime(
  campaignId: number,
  companyId: number
): Promise<TimeEstimate> {
  const campaign = await Campaign.findByPk(campaignId, {
    include: [
      {
        model: ContactList,
        as: "contactList",
        attributes: ["id"]
      }
    ]
  });

  if (!campaign || !campaign.contactListId) {
    throw new Error("Campanha ou lista de contatos não encontrada");
  }

  // Contar contatos válidos
  const totalContacts = await ContactListItem.count({
    where: {
      contactListId: campaign.contactListId,
      isWhatsappValid: true
    }
  });

  // Buscar configurações
  const settings = await CampaignSetting.findAll({
    where: { companyId },
    attributes: ["key", "value"]
  });

  let messageInterval: number = 20; // segundos
  let longerIntervalAfter: number = 20; // contatos
  let greaterInterval: number = 60; // segundos

  settings.forEach(setting => {
    if (setting.key === "messageInterval") {
      messageInterval = JSON.parse(setting.value) || 20;
    }
    if (setting.key === "longerIntervalAfter") {
      longerIntervalAfter = JSON.parse(setting.value) || 20;
    }
    if (setting.key === "greaterInterval") {
      greaterInterval = JSON.parse(setting.value) || 60;
    }
  });

  // Calcular tempo base
  let totalSeconds = 0;

  for (let i = 0; i < totalContacts; i++) {
    if (i < longerIntervalAfter) {
      totalSeconds += messageInterval;
    } else {
      totalSeconds += greaterInterval;
    }
  }

  // Considerar rate limiting
  const rateLimitConfig = await CampaignRateLimitService.getRateLimitConfig(companyId);
  const messagesPerMinute = rateLimitConfig.messagesPerMinute;
  const minIntervalFromRateLimit = 60 / messagesPerMinute; // segundos entre mensagens

  // Ajustar se rate limit for mais restritivo
  const effectiveInterval = Math.max(
    messageInterval,
    minIntervalFromRateLimit
  );

  // Recalcular com rate limit
  totalSeconds = 0;
  for (let i = 0; i < totalContacts; i++) {
    if (i < longerIntervalAfter) {
      totalSeconds += Math.max(messageInterval, effectiveInterval);
    } else {
      totalSeconds += Math.max(greaterInterval, effectiveInterval);
    }
  }

  // Considerar horários comerciais
  const businessHoursConfig = await BusinessHoursService.getBusinessHoursConfig(companyId);
  let rateLimitFactor = 1;

  if (businessHoursConfig.enabled) {
    // Se está fora do horário, adicionar delay até próximo horário válido
    const isWithinHours = await BusinessHoursService.isWithinBusinessHours(companyId);
    if (!isWithinHours) {
      const nextTime = await BusinessHoursService.getNextBusinessHoursTime(companyId);
      if (nextTime) {
        const delayUntilBusinessHours = (nextTime.getTime() - Date.now()) / 1000;
        totalSeconds += delayUntilBusinessHours;
      }
    }

    // Calcular quantos dias úteis serão necessários
    const hoursPerDay = (parseInt(businessHoursConfig.endTime.split(":")[0]) - 
                        parseInt(businessHoursConfig.startTime.split(":")[0]));
    const secondsPerDay = hoursPerDay * 3600;
    
    if (totalSeconds > secondsPerDay) {
      // Se precisa de mais de um dia, considerar apenas horas comerciais
      const daysNeeded = Math.ceil(totalSeconds / secondsPerDay);
      totalSeconds = daysNeeded * secondsPerDay;
    }
  }

  const estimatedMinutes = Math.ceil(totalSeconds / 60);
  const estimatedHours = Math.ceil(totalSeconds / 3600);

  // Calcular data de conclusão
  const startTime = campaign.scheduledAt ? new Date(campaign.scheduledAt) : new Date();
  const estimatedCompletionDate = new Date(startTime.getTime() + totalSeconds * 1000);

  return {
    totalContacts,
    estimatedMinutes,
    estimatedHours,
    estimatedCompletionDate,
    messageInterval,
    longerIntervalAfter,
    greaterInterval,
    rateLimitFactor
  };
}

/**
 * Calcula estimativa rápida baseada apenas em número de contatos
 */
export function quickEstimate(
  totalContacts: number,
  messageInterval: number = 20,
  longerIntervalAfter: number = 20,
  greaterInterval: number = 60
): {
  estimatedMinutes: number;
  estimatedHours: number;
} {
  let totalSeconds = 0;

  for (let i = 0; i < totalContacts; i++) {
    if (i < longerIntervalAfter) {
      totalSeconds += messageInterval;
    } else {
      totalSeconds += greaterInterval;
    }
  }

  return {
    estimatedMinutes: Math.ceil(totalSeconds / 60),
    estimatedHours: Math.ceil(totalSeconds / 3600)
  };
}

