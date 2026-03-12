import * as Yup from "yup";
import { Op } from "sequelize";

import AppError from "../../errors/AppError";
import Whatsapp from "../../models/Whatsapp";
import ShowWhatsAppService from "./ShowWhatsAppService";
import AssociateWhatsappQueue from "./AssociateWhatsappQueue";
import logger from "../../utils/logger";

interface WhatsappData {
  name?: string;
  status?: string;
  session?: string;
  isDefault?: boolean;
  greetingMessage?: string;
  complationMessage?: string;
  outOfHoursMessage?: string;
  queueIds?: number[];
  token?: string;
  provider?: string;
  maxUseBotQueues?: number;
  timeUseBotQueues?: string;  
  expiresTicket?: string;
  allowGroup?: boolean;
  sendIdQueue?: number;
  timeSendQueue?: number;
  timeInactiveMessage?: string;
  inactiveMessage?: string;
  ratingMessage?: string;
  maxUseBotQueuesNPS?: number;
  expiresTicketNPS?: number;
  whenExpiresTicket?: string;
  expiresInactiveMessage?: string;
  groupAsTicket?: string;
  importOldMessages?:string;
  importRecentMessages?:string;
  importOldMessagesGroups?: boolean;
  closedTicketsPostImported?: boolean;
  timeCreateNewTicket?: number;
  integrationId?: number;
  schedules?: any[];
  promptId?: number;
  requestQR?: boolean;
  collectiveVacationMessage?: string;
  collectiveVacationStart?: string;
  collectiveVacationEnd?: string;
  queueIdImportMessages?: number;
  flowIdWelcome?: number;
  flowIdReturning?: number;
  // Meta API fields
  metaAppId?: string;
  metaAppSecret?: string;
  websiteUrl?: string;
  tagColor?: string;
}

interface Request {
  whatsappData: WhatsappData;
  whatsappId: string;
  companyId: number;
}

interface Response {
  whatsapp: Whatsapp;
  oldDefaultWhatsapp: Whatsapp | null;
}

const UpdateWhatsAppService = async ({
  whatsappData,
  whatsappId,
  companyId
}: Request): Promise<Response> => {
  const schema = Yup.object().shape({
    name: Yup.string().min(2),
    status: Yup.string(),
    isDefault: Yup.boolean()
  });

  const {
    name,
    status,
    isDefault,
    session,
    greetingMessage,
    complationMessage,
    outOfHoursMessage,
    queueIds = [],
    token,
    provider,
    maxUseBotQueues = 0,
    timeUseBotQueues = 0,
    expiresTicket = 0,
    allowGroup,
    timeSendQueue = 0,
    sendIdQueue = null,
    timeInactiveMessage = 0,
    inactiveMessage,
    ratingMessage,
    maxUseBotQueuesNPS,
    expiresTicketNPS = 0,
    whenExpiresTicket,
    expiresInactiveMessage,
    groupAsTicket,
    importOldMessages,
    importRecentMessages,
    closedTicketsPostImported,
    importOldMessagesGroups,
    timeCreateNewTicket = null,
    integrationId,
    schedules,
    promptId,
    requestQR = false,
    collectiveVacationEnd,
    collectiveVacationMessage,
    collectiveVacationStart,
    queueIdImportMessages,
    flowIdWelcome,
    flowIdReturning,
    metaAppId,
    metaAppSecret,
    websiteUrl,
    tagColor
  } = whatsappData;

  try {
    await schema.validate({ name, status, isDefault });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  if (queueIds.length > 1 && !greetingMessage) {
    throw new AppError("ERR_WAPP_GREETING_REQUIRED");
  }

  let oldDefaultWhatsapp: Whatsapp | null = null;

  if (isDefault) {
    oldDefaultWhatsapp = await Whatsapp.findOne({
      where: {
        isDefault: true,
        id: { [Op.not]: whatsappId },
        companyId
      }
    });
    if (oldDefaultWhatsapp) {
      await oldDefaultWhatsapp.update({ isDefault: false });
    }
  }
  // console.log("GETTING WHATSAPP SHOW WHATSAPP 1", whatsappId, companyId)
  const whatsapp = await ShowWhatsAppService(whatsappId, companyId);

  // Preparar objeto de atualização
  const updateData: any = {
    name,
    status,
    session,
    greetingMessage,
    complationMessage,
    outOfHoursMessage,
    isDefault,
    companyId,
    token,
    provider,
    maxUseBotQueues: maxUseBotQueues || 0,
    timeUseBotQueues: timeUseBotQueues || 0,
    expiresTicket: expiresTicket || 0,
    allowGroup,
    timeSendQueue,
    sendIdQueue,
    timeInactiveMessage,
    inactiveMessage,
    ratingMessage,
    maxUseBotQueuesNPS,
    expiresTicketNPS,
    whenExpiresTicket,
    expiresInactiveMessage,
    groupAsTicket,
    importOldMessages,
    importRecentMessages,
    closedTicketsPostImported,
    importOldMessagesGroups,
    timeCreateNewTicket,
    integrationId: integrationId || null,
    schedules,
    promptId: promptId || null,
    collectiveVacationEnd,
    collectiveVacationMessage,
    collectiveVacationStart,
    queueIdImportMessages,
  };

  // Tratar explicitamente flowIdWelcome e flowIdReturning
  // Se o campo foi enviado (mesmo que seja null), atualizar explicitamente
  // Isso garante que null seja processado corretamente pelo Sequelize
  if (flowIdWelcome !== undefined) {
    updateData.flowIdWelcome = flowIdWelcome === null ? null : Number(flowIdWelcome);
    logger.debug('[UpdateWhatsAppService] Atualizando flowIdWelcome:', {
      valor: flowIdWelcome,
      tipo: typeof flowIdWelcome,
      valorFinal: updateData.flowIdWelcome
    });
  }

  if (flowIdReturning !== undefined) {
    updateData.flowIdReturning = flowIdReturning === null ? null : Number(flowIdReturning);
    logger.debug('[UpdateWhatsAppService] Atualizando flowIdReturning:', {
      valor: flowIdReturning,
      tipo: typeof flowIdReturning,
      valorFinal: updateData.flowIdReturning
    });
  }

  // Meta API fields (apenas atualizar se fornecidos)
  if (metaAppId !== undefined) {
    updateData.metaAppId = metaAppId || null;
  }
  if (metaAppSecret !== undefined) {
    updateData.metaAppSecret = metaAppSecret || null;
  }

  // Website URL (apenas atualizar se fornecido)
  if (websiteUrl !== undefined) {
    updateData.websiteUrl = websiteUrl || null;
  }

  // Tag Color (apenas atualizar se fornecido)
  if (tagColor !== undefined) {
    updateData.tagColor = tagColor || null;
  }

  await whatsapp.update(updateData);

  if (!requestQR) {
    await AssociateWhatsappQueue(whatsapp, queueIds);
  }
  
  return { whatsapp, oldDefaultWhatsapp };
};

export default UpdateWhatsAppService;
