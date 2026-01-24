import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import cacheLayer from "../libs/cache";
import { removeWbot, restartWbot, pauseWbot, resumeWbot } from "../libs/wbot";
import Whatsapp from "../models/Whatsapp";
import AppError from "../errors/AppError";
import DeleteBaileysService from "../services/BaileysServices/DeleteBaileysService";
import ShowCompanyService from "../services/CompanyService/ShowCompanyService";
import {
  getAccessTokenFromPage,
  getPageProfile,
  subscribeApp
} from "../services/FacebookServices/graphAPI";
import ShowPlanService from "../services/PlanService/ShowPlanService";
import { StartWhatsAppSession } from "../services/WbotServices/StartWhatsAppSession";
import CreateWhatsAppService from "../services/WhatsappService/CreateWhatsAppService";
import DeleteWhatsAppService, {
  DeleteWhatsappServiceResponse
} from "../services/WhatsappService/DeleteWhatsAppService";
import ListWhatsAppsService from "../services/WhatsappService/ListWhatsAppsService";
import ShowWhatsAppService from "../services/WhatsappService/ShowWhatsAppService";
import UpdateWhatsAppService from "../services/WhatsappService/UpdateWhatsAppService";
import {
  closeTicketsImported,
  cancelImportProcess
} from "../services/WhatsappService/ImportWhatsAppMessageService";
import ImportWhatsAppMessageService from "../services/WhatsappService/ImportWhatsAppMessageService";
import ShowWhatsAppServiceAdmin from "../services/WhatsappService/ShowWhatsAppServiceAdmin";
import UpdateWhatsAppServiceAdmin from "../services/WhatsappService/UpdateWhatsAppServiceAdmin";
import ListAllWhatsAppsService from "../services/WhatsappService/ListAllWhatsAppService";
import ListFilterWhatsAppsService from "../services/WhatsappService/ListFilterWhatsAppsService";
import User from "../models/User";
import { dataMessages } from "../libs/wbot";
import { addLogs } from "../helpers/addLogs";
import moment from "moment";
import logger from "../utils/logger";
import MetaOAuthService from "../services/MetaAPIServices/MetaOAuthService";

interface WhatsappData {
  name: string;
  queueIds: number[];
  companyId: number;
  greetingMessage?: string;
  complationMessage?: string;
  outOfHoursMessage?: string;
  status?: string;
  isDefault?: boolean;
  token?: string;
  provider?: string;
  channel?: string;
  maxUseBotQueues?: string;
  timeUseBotQueues?: string;
  expiresTicket?: number;
  allowGroup?: false;
  sendIdQueue?: number;
  timeSendQueue?: number;
  timeInactiveMessage?: string;
  inactiveMessage?: string;
  ratingMessage?: string;
  maxUseBotQueuesNPS?: number;
  expiresTicketNPS?: number;
  whenExpiresTicket?: string;
  expiresInactiveMessage?: string;
  importOldMessages?: string;
  importRecentMessages?: string;
  importOldMessagesGroups?: boolean;
  closedTicketsPostImported?: boolean;
  groupAsTicket?: string;
  timeCreateNewTicket?: number;
  schedules?: any[];
  promptId?: number;
  collectiveVacationMessage?: string;
  collectiveVacationStart?: string;
  collectiveVacationEnd?: string;
  queueIdImportMessages?: number;
  websiteUrl?: string;
  tagColor?: string;
}

interface QueryParams {
  session?: number | string;
  channel?: string;
}

const deleteConnectionsWithTransfer = async ({
  connections,
  companyId,
  transferWhatsappId,
  emit
}: {
  connections: Whatsapp[];
  companyId: number;
  transferWhatsappId?: number;
  emit: (whatsappId: number) => void;
}): Promise<DeleteWhatsappServiceResponse[]> => {
  const results: DeleteWhatsappServiceResponse[] = [];

  for (const connection of connections) {
    if (connection.channel === "whatsapp") {
      await DeleteBaileysService(String(connection.id));
      await cacheLayer.delFromPattern(`sessions:${connection.id}:*`);
      removeWbot(connection.id);
    }

    const deletionResult = await DeleteWhatsAppService({
      whatsappId: connection.id,
      companyId,
      transferWhatsappId
    });

    results.push(deletionResult);
    emit(connection.id);
  }

  return results;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { session } = req.query as QueryParams;
  const whatsapps = await ListWhatsAppsService({ companyId, session });

  return res.status(200).json(whatsapps);
};

export const indexFilter = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { session, channel } = req.query as QueryParams;

  const whatsapps = await ListFilterWhatsAppsService({
    companyId,
    session,
    channel
  });

  return res.status(200).json(whatsapps);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const {
    name,
    status,
    isDefault,
    greetingMessage,
    complationMessage,
    outOfHoursMessage,
    queueIds,
    token,
    provider,
    channel,
    maxUseBotQueues,
    timeUseBotQueues,
    expiresTicket,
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
    importOldMessages,
    importRecentMessages,
    closedTicketsPostImported,
    importOldMessagesGroups,
    groupAsTicket,
    timeCreateNewTicket,
    schedules,
    promptId,
    collectiveVacationEnd,
    collectiveVacationMessage,
    collectiveVacationStart,
    queueIdImportMessages
  }: WhatsappData = req.body;
  const { companyId } = req.user;

  const company = await ShowCompanyService(companyId);
  const plan = await ShowPlanService(company.planId);

  if (!plan.useWhatsapp) {
    return res.status(400).json({
      error: "Você não possui permissão para acessar este recurso!"
    });
  }

  const { whatsapp, oldDefaultWhatsapp } = await CreateWhatsAppService({
    name,
    status,
    isDefault,
    greetingMessage,
    complationMessage,
    outOfHoursMessage,
    queueIds,
    companyId,
    token,
    provider,
    channel,
    maxUseBotQueues,
    timeUseBotQueues,
    expiresTicket,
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
    importOldMessages,
    importRecentMessages,
    closedTicketsPostImported,
    importOldMessagesGroups,
    groupAsTicket,
    timeCreateNewTicket,
    schedules,
    promptId,
    collectiveVacationEnd,
    collectiveVacationMessage,
    collectiveVacationStart,
    queueIdImportMessages,
    websiteUrl: (req.body as any).websiteUrl
  });

  StartWhatsAppSession(whatsapp, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
    action: "update",
    whatsapp
  });

  if (oldDefaultWhatsapp) {
    io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
      action: "update",
      whatsapp: oldDefaultWhatsapp
    });
  }

  return res.status(200).json(whatsapp);
};

export const storeFacebook = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const {
      facebookUserId,
      facebookUserToken,
      addInstagram
    }: {
      facebookUserId: string;
      facebookUserToken: string;
      addInstagram: boolean;
    } = req.body;
    const { companyId } = req.user;

    const { data } = await getPageProfile(facebookUserId, facebookUserToken);

    if (data.length === 0) {
      return res.status(400).json({
        error: "Facebook page not found"
      });
    }
    const io = getIO();

    const pages = [];
    for await (const page of data) {
      const { name, access_token, id, instagram_business_account } = page;

      const acessTokenPage = await getAccessTokenFromPage(access_token);

      if (instagram_business_account && addInstagram) {
        const {
          id: instagramId,
          username,
          name: instagramName
        } = instagram_business_account;

        pages.push({
          companyId,
          name: `Insta ${username || instagramName}`,
          facebookUserId: facebookUserId,
          facebookPageUserId: instagramId,
          facebookUserToken: acessTokenPage,
          tokenMeta: facebookUserToken,
          isDefault: false,
          channel: "instagram",
          status: "CONNECTED",
          greetingMessage: "",
          farewellMessage: "",
          queueIds: [],
          isMultidevice: false
        });

        pages.push({
          companyId,
          name,
          facebookUserId: facebookUserId,
          facebookPageUserId: id,
          facebookUserToken: acessTokenPage,
          tokenMeta: facebookUserToken,
          isDefault: false,
          channel: "facebook",
          status: "CONNECTED",
          greetingMessage: "",
          farewellMessage: "",
          queueIds: [],
          isMultidevice: false
        });

        await subscribeApp(id, acessTokenPage);
      }

      if (!instagram_business_account) {
        pages.push({
          companyId,
          name,
          facebookUserId: facebookUserId,
          facebookPageUserId: id,
          facebookUserToken: acessTokenPage,
          tokenMeta: facebookUserToken,
          isDefault: false,
          channel: "facebook",
          status: "CONNECTED",
          greetingMessage: "",
          farewellMessage: "",
          queueIds: [],
          isMultidevice: false
        });

        await subscribeApp(page.id, acessTokenPage);
      }
    }

    for await (const pageConection of pages) {
      const exist = await Whatsapp.findOne({
        where: {
          facebookPageUserId: pageConection.facebookPageUserId
        }
      });

      if (exist) {
        await exist.update({
          ...pageConection
        });
      }

      if (!exist) {
        const { whatsapp } = await CreateWhatsAppService(pageConection);

        io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
          action: "update",
          whatsapp
        });
      }
    }
    return res.status(200);
  } catch (error) {
    logger.error(error);
    return res.status(400).json({
      error: "Facebook page not found"
    });
  }
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;
  const { session } = req.query;

  const whatsapp = await ShowWhatsAppService(whatsappId, companyId, session);

  return res.status(200).json(whatsapp);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const whatsappData = req.body;
  const { companyId } = req.user;

  // Log para rastrear campos de fluxo quando presentes
  if (whatsappData.flowIdWelcome !== undefined || whatsappData.flowIdReturning !== undefined) {
    console.log('📥 [WhatsAppController] Recebendo atualização de fluxos:', {
      whatsappId,
      flowIdWelcome: {
        valor: whatsappData.flowIdWelcome,
        tipo: typeof whatsappData.flowIdWelcome
      },
      flowIdReturning: {
        valor: whatsappData.flowIdReturning,
        tipo: typeof whatsappData.flowIdReturning
      }
    });
  }

  const { whatsapp, oldDefaultWhatsapp } = await UpdateWhatsAppService({
    whatsappData,
    whatsappId,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
    action: "update",
    whatsapp
  });

  if (oldDefaultWhatsapp) {
    io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
      action: "update",
      whatsapp: oldDefaultWhatsapp
    });
  }

  return res.status(200).json(whatsapp);
};

export const closedTickets = async (req: Request, res: Response) => {
  const { whatsappId } = req.params;

  closeTicketsImported(whatsappId);

  return res.status(200).json("whatsapp");
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId, profile } = req.user;
  const io = getIO();

  if (profile !== "admin") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }
  logger.warn(`REMOVING WHATSAPP ${whatsappId}`);
  const whatsapp = await ShowWhatsAppService(whatsappId, companyId);

  const transferWhatsappIdRaw =
    (req.body && (req.body as any).transferWhatsappId) ??
    ((req.query as any)?.transferWhatsappId as string | undefined);

  const transferWhatsappId =
    transferWhatsappIdRaw !== undefined &&
    transferWhatsappIdRaw !== null &&
    transferWhatsappIdRaw !== ""
      ? Number(transferWhatsappIdRaw)
      : undefined;

  if (
    transferWhatsappIdRaw !== undefined &&
    transferWhatsappIdRaw !== null &&
    transferWhatsappIdRaw !== "" &&
    Number.isNaN(transferWhatsappId)
  ) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_INVALID_TARGET");
  }

  const isMetaChannel =
    whatsapp.channel === "facebook" || whatsapp.channel === "instagram";

  const connectionsToRemove = isMetaChannel
    ? await Whatsapp.findAll({
        where: {
          facebookUserToken: whatsapp.facebookUserToken,
          companyId
        }
      })
    : [whatsapp];

  if (
    transferWhatsappId &&
    connectionsToRemove.some(conn => conn.id === transferWhatsappId)
  ) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_TARGET_IN_REMOVAL");
  }

  const results = await deleteConnectionsWithTransfer({
    connections: connectionsToRemove,
    companyId,
    transferWhatsappId,
    emit: connectionId => {
      io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
        action: "delete",
        whatsappId: connectionId
      });
    }
  });

  return res.status(200).json({
    message: "Whatsapp deleted.",
    removals: results
  });
};

export const restart = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, profile, id } = req.user;
  const { whatsappId } = req.body as any;

  const user = await User.findByPk(id);
  const { allowConnections } = user;

  if (profile !== "admin" && allowConnections === "disabled") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }

  await restartWbot(
    companyId,
    typeof whatsappId === "number" ? whatsappId : undefined
  );

  return res.status(200).json({ message: "Whatsapp restart." });
};

export const pause = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, profile, id } = req.user;
  const { whatsappId } = req.params as any;
  const user = await User.findByPk(id);
  const { allowConnections } = user;
  if (profile !== "admin" && allowConnections === "disabled") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }
  await pauseWbot(Number(whatsappId));
  try {
    const w = await Whatsapp.findByPk(Number(whatsappId));
    if (w) await w.update({ status: "PAUSED" });
  } catch (e) {
    // ignora
  }
  const io = getIO();
  io.of(String(companyId)).emit(`whatsapp-status-${companyId}`, {
    id: Number(whatsappId),
    status: "PAUSED"
  });
  return res.status(200).json({ message: "Whatsapp paused." });
};

export const resume = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, profile, id } = req.user;
  const { whatsappId } = req.params as any;
  const user = await User.findByPk(id);
  const { allowConnections } = user;
  if (profile !== "admin" && allowConnections === "disabled") {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }
  await resumeWbot(Number(whatsappId));
  try {
    const w = await Whatsapp.findByPk(Number(whatsappId));
    if (w) await w.update({ status: "CONNECTED" });
  } catch (e) {
    // ignora
  }
  const io = getIO();
  io.of(String(companyId)).emit(`whatsapp-status-${companyId}`, {
    id: Number(whatsappId),
    status: "CONNECTED"
  });
  return res.status(200).json({ message: "Whatsapp resumed." });
};

export const listAll = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { session } = req.query as QueryParams;
  const whatsapps = await ListAllWhatsAppsService({ session });
  return res.status(200).json(whatsapps);
};

export const updateAdmin = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const whatsappData = req.body;
  const { companyId } = req.user;

  const { whatsapp, oldDefaultWhatsapp } = await UpdateWhatsAppServiceAdmin({
    whatsappData,
    whatsappId,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`admin-whatsapp`, {
    action: "update",
    whatsapp
  });

  if (oldDefaultWhatsapp) {
    io.of(String(companyId)).emit(`admin-whatsapp`, {
      action: "update",
      whatsapp: oldDefaultWhatsapp
    });
  }

  return res.status(200).json(whatsapp);
};

export const removeAdmin = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;
  const io = getIO();
  logger.warn(`REMOVING WHATSAPP ADMIN ${whatsappId}`);
  const whatsapp = await ShowWhatsAppService(whatsappId, companyId);
  const transferWhatsappIdRaw =
    (req.body && (req.body as any).transferWhatsappId) ??
    ((req.query as any)?.transferWhatsappId as string | undefined);

  const transferWhatsappId =
    transferWhatsappIdRaw !== undefined &&
    transferWhatsappIdRaw !== null &&
    transferWhatsappIdRaw !== ""
      ? Number(transferWhatsappIdRaw)
      : undefined;

  if (
    transferWhatsappIdRaw !== undefined &&
    transferWhatsappIdRaw !== null &&
    transferWhatsappIdRaw !== "" &&
    Number.isNaN(transferWhatsappId)
  ) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_INVALID_TARGET");
  }

  const isMetaChannel =
    whatsapp.channel === "facebook" || whatsapp.channel === "instagram";

  const connectionsToRemove = isMetaChannel
    ? await Whatsapp.findAll({
        where: {
          facebookUserToken: whatsapp.facebookUserToken,
          companyId
        }
      })
    : [whatsapp];

  if (
    transferWhatsappId &&
    connectionsToRemove.some(conn => conn.id === transferWhatsappId)
  ) {
    throw new AppError("ERR_TRANSFER_WHATSAPP_TARGET_IN_REMOVAL");
  }

  const results = await deleteConnectionsWithTransfer({
    connections: connectionsToRemove,
    companyId,
    transferWhatsappId,
    emit: connectionId => {
      io.of(String(companyId)).emit(`admin-whatsapp`, {
        action: "delete",
        whatsappId: connectionId
      });
    }
  });

  return res.status(200).json({
    message: "Whatsapp deleted.",
    removals: results
  });
};

export const showAdmin = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;
  const whatsapp = await ShowWhatsAppServiceAdmin(whatsappId);

  return res.status(200).json(whatsapp);
};

export const stopImport = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;

  try {
    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado." });
    }

    if (dataMessages[whatsappId]) {
      dataMessages[whatsappId] = [];
    }

    cancelImportProcess(whatsappId);

    await whatsapp.update({
      statusImportMessages: null,
      importOldMessages: null,
      importRecentMessages: null
    });

    addLogs({
      fileName: `processImportMessagesWppId${whatsappId}.txt`,
      text: `
Processo de importação interrompido manualmente pelo usuário em ${moment().format(
        "DD/MM/YYYY HH:mm:ss"
      )}
      `
    });

    const io = getIO();

    io.of(companyId.toString()).emit(`importMessages-${companyId}`, {
      action: "refresh",
      whatsappId
    });

    io.of(companyId.toString()).emit(`company-${companyId}-whatsappSession`, {
      action: "update",
      session: whatsapp
    });

    return res
      .status(200)
      .json({ message: "Importação interrompida com sucesso." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const forceStartImport = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;

  try {
    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado." });
    }

    if (!whatsapp.importOldMessages) {
      return res
        .status(400)
        .json({ error: "Importação não configurada para este WhatsApp." });
    }

    const messagesCount = dataMessages[whatsappId]?.length || 0;

    // Verificar se já está em execução
    if (whatsapp.statusImportMessages === "Running") {
      return res.status(400).json({
        error: "A importação já está em execução."
      });
    }

    // Permitir forçar início mesmo sem mensagens coletadas (útil quando preparação está travada)
    if (messagesCount === 0) {
      addLogs({
        fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
        text: `⚠️ ATENÇÃO: Início da importação forçado manualmente SEM mensagens coletadas em ${moment().format(
          "DD/MM/YYYY HH:mm:ss"
        )}. Isso pode indicar que a preparação estava travada.`
      });
    } else {
      addLogs({
        fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
        text: `Início da importação forçado manualmente pelo usuário em ${moment().format(
          "DD/MM/YYYY HH:mm:ss"
        )}. Mensagens coletadas: ${messagesCount}`
      });
    }

    await ImportWhatsAppMessageService(whatsappId);
    await whatsapp.update({
      statusImportMessages: "Running"
    });

    const io = getIO();

    io.of(companyId.toString()).emit(`importMessages-${companyId}`, {
      action: "refresh",
      whatsappId
    });

    io.of(companyId.toString()).emit(`company-${companyId}-whatsappSession`, {
      action: "update",
      session: whatsapp
    });

    return res.status(200).json({
      message: "Importação iniciada com sucesso.",
      messagesCollected: messagesCount
    });
  } catch (err) {
    logger.error(`Erro ao forçar início da importação: ${err.message}`);
    return res.status(500).json({
      error: "Erro ao iniciar importação. Tente novamente mais tarde."
    });
  }
};

// ========== META API METHODS ==========

/**
 * Gera URL OAuth para conectar com Meta
 */
export const connectMeta = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { companyId } = req.user;
    const { appId, appSecret } = req.body; // Receber do frontend
    
    // Validar se appId e appSecret foram fornecidos
    if (!appId || !appSecret) {
      return res.status(400).json({ 
        error: "App ID e App Secret são obrigatórios. Configure no frontend primeiro." 
      });
    }

    // Salvar credenciais no Whatsapp antes de iniciar OAuth
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    // Verificar se pertence à company
    if (whatsapp.companyId !== companyId) {
      return res.status(403).json({ error: "Acesso negado" });
    }

    // Salvar credenciais temporariamente (serão atualizadas no callback)
    await whatsapp.update({
      metaAppId: appId,
      metaAppSecret: appSecret
    });

    // Usar endpoint fixo sem whatsappId (Facebook não aceita wildcards)
    const backendUrl = process.env.BACKEND_URL || process.env.FRONTEND_URL || "http://localhost:8080";
    const redirectUri = `${backendUrl}/meta/oauth/callback`;

    logger.info({ backendUrl, redirectUri, whatsappId }, "🔗 Gerando URL OAuth Meta");

    const oauthUrl = await MetaOAuthService.generateOAuthUrl(
      parseInt(whatsappId),
      redirectUri,
      appId
    );

    logger.info({ redirectUri, oauthUrlPreview: oauthUrl.substring(0, 150) }, "✅ Meta OAuth URL gerada");
    return res.status(200).json({ oauthUrl, redirectUri });
  } catch (error: any) {
    logger.error({ error }, "Erro ao gerar URL OAuth Meta");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Processa callback OAuth da Meta
 */
export const metaCallback = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).json({ error: "Código OAuth não fornecido" });
    }

    // Buscar Whatsapp para obter credenciais
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    if (!whatsapp.metaAppId || !whatsapp.metaAppSecret) {
      const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("Credenciais Meta não configuradas")}`;
      res.redirect(frontendUrl);
      return;
    }

    const redirectUri = `${process.env.BACKEND_URL || process.env.FRONTEND_URL}/whatsapp/${whatsappId}/meta/callback`;

    // Trocar código por token usando credenciais do Whatsapp
    const tokenResponse = await MetaOAuthService.exchangeCodeForToken(
      code as string,
      redirectUri,
      whatsapp.metaAppId,
      whatsapp.metaAppSecret
    );

    // Obter token de longa duração
    const longLivedToken = await MetaOAuthService.getLongLivedToken(
      tokenResponse.access_token,
      whatsapp.metaAppId,
      whatsapp.metaAppSecret
    );

    // Obter WABAs disponíveis
    const wabas = await MetaOAuthService.getWhatsAppBusinessAccounts(
      longLivedToken.access_token
    );

    // Se tiver apenas uma WABA, configurar automaticamente
    if (wabas.length === 1) {
      const waba = wabas[0];
      const phones = await MetaOAuthService.getPhoneNumbers(
        waba.id,
        longLivedToken.access_token
      );

      if (phones.length > 0) {
        const phone = phones[0];
        await MetaOAuthService.configureWhatsApp(parseInt(whatsappId), {
          accessToken: longLivedToken.access_token,
          phoneNumberId: phone.id,
          wabaId: waba.id,
          appId: whatsapp.metaAppId,
          appSecret: whatsapp.metaAppSecret
        });

        // Iniciar sessão
        await StartWhatsAppSession(whatsapp, whatsapp.companyId);

        // Redirecionar para frontend
        const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=connected`;
        res.redirect(frontendUrl);
        return;
      }
    }

    // Se tiver múltiplas WABAs, retornar para seleção
    return res.status(200).json({
      message: "Selecione uma WABA e número de telefone",
      wabas,
      accessToken: longLivedToken.access_token
    });
  } catch (error: any) {
    logger.error({ error }, "Erro ao processar callback OAuth Meta");
    const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent(error.message)}`;
    res.redirect(frontendUrl);
    return;
  }
};

/**
 * Lista WABAs disponíveis
 */
export const listMetaWabas = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { accessToken } = req.query;

    if (!accessToken) {
      return res.status(400).json({ error: "Access token não fornecido" });
    }

    const wabas = await MetaOAuthService.getWhatsAppBusinessAccounts(
      accessToken as string
    );

    return res.status(200).json(wabas);
  } catch (error: any) {
    logger.error({ error }, "Erro ao listar WABAs");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Lista números de telefone de uma WABA
 */
export const listMetaPhoneNumbers = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { wabaId } = req.params;
    const { accessToken } = req.query;

    if (!accessToken) {
      return res.status(400).json({ error: "Access token não fornecido" });
    }

    const phones = await MetaOAuthService.getPhoneNumbers(
      wabaId,
      accessToken as string
    );

    return res.status(200).json(phones);
  } catch (error: any) {
    logger.error({ error }, "Erro ao listar números de telefone");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Configura WhatsApp com credenciais Meta
 */
export const configureMetaApi = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { accessToken, phoneNumberId, wabaId } = req.body;
    const { companyId } = req.user;

    if (!accessToken || !phoneNumberId || !wabaId) {
      return res.status(400).json({
        error: "accessToken, phoneNumberId e wabaId são obrigatórios"
      });
    }

    // Buscar Whatsapp para obter credenciais
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    if (whatsapp.companyId !== companyId) {
      return res.status(403).json({ error: "Acesso negado" });
    }

    // App ID e App Secret são opcionais (usados apenas para OAuth)
    // Para configuração manual, apenas Access Token, Phone Number ID e WABA ID são necessários
    const configuredWhatsapp = await MetaOAuthService.configureWhatsApp(
      parseInt(whatsappId),
      {
        accessToken,
        phoneNumberId,
        wabaId,
        appId: whatsapp.metaAppId || null,
        appSecret: whatsapp.metaAppSecret || null
      }
    );

    // Iniciar sessão
    await StartWhatsAppSession(configuredWhatsapp, companyId);

    // Configurar webhook na Meta
    const webhookUrl = `${process.env.BACKEND_URL || process.env.FRONTEND_URL}/webhook/meta`;
    await MetaOAuthService.subscribeWebhook(
      wabaId,
      accessToken,
      webhookUrl,
      configuredWhatsapp.metaWebhookVerifyToken || ""
    );

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-whatsappSession`, {
      action: "update",
      session: configuredWhatsapp
    });

    return res.status(200).json(configuredWhatsapp);
  } catch (error: any) {
    logger.error({ error }, "Erro ao configurar Meta API");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Desconecta WhatsApp da Meta API
 */
export const disconnectMeta = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { companyId } = req.user;

    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    // Limpar credenciais Meta
    await whatsapp.update({
      provider: "baileys", // Voltar para provider padrão
      metaAccessToken: null,
      metaPhoneNumberId: null,
      metaWabaId: null,
      metaWebhookVerifyToken: null,
      status: "DISCONNECTED"
    });

    // Parar sessão se estiver ativa
    if (whatsapp.channel === "whatsapp") {
      removeWbot(whatsapp.id);
    }

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-whatsappSession`, {
      action: "update",
      session: whatsapp
    });

    return res.status(200).json({ message: "Meta API desconectada com sucesso" });
  } catch (error: any) {
    logger.error({ error }, "Erro ao desconectar Meta API");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Lista templates de uma conexão WhatsApp Meta
 */
export const listMetaTemplates = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { companyId } = req.user;

    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    if (whatsapp.provider !== "meta") {
      return res.status(400).json({ error: "Esta conexão não é Meta API" });
    }

    const MetaTemplateService = (await import("../services/MetaAPIServices/MetaTemplateService")).default;
    const templates = await MetaTemplateService.listTemplates(parseInt(whatsappId));

    return res.status(200).json(templates);
  } catch (error: any) {
    logger.error({ error }, "Erro ao listar templates Meta");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Cria um novo template Meta
 */
export const createMetaTemplate = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId } = req.params;
    const { name, language, category, components } = req.body;
    const { companyId } = req.user;

    if (!name || !language || !category || !components) {
      return res.status(400).json({
        error: "name, language, category e components são obrigatórios"
      });
    }

    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    if (whatsapp.provider !== "meta") {
      return res.status(400).json({ error: "Esta conexão não é Meta API" });
    }

    const MetaTemplateService = (await import("../services/MetaAPIServices/MetaTemplateService")).default;
    const template = await MetaTemplateService.createTemplate(parseInt(whatsappId), {
      name,
      language,
      category,
      components
    });

    return res.status(201).json(template);
  } catch (error: any) {
    logger.error({ error }, "Erro ao criar template Meta");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Deleta um template Meta
 */
export const deleteMetaTemplate = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { whatsappId, templateName } = req.params;
    const { companyId } = req.user;

    const whatsapp = await Whatsapp.findOne({
      where: { id: whatsappId, companyId }
    });

    if (!whatsapp) {
      return res.status(404).json({ error: "WhatsApp não encontrado" });
    }

    if (whatsapp.provider !== "meta") {
      return res.status(400).json({ error: "Esta conexão não é Meta API" });
    }

    const MetaTemplateService = (await import("../services/MetaAPIServices/MetaTemplateService")).default;
    await MetaTemplateService.deleteTemplate(parseInt(whatsappId), templateName);

    return res.status(200).json({ message: "Template deletado com sucesso" });
  } catch (error: any) {
    logger.error({ error }, "Erro ao deletar template Meta");
    return res.status(400).json({ error: error.message });
  }
};
