import * as Yup from "yup";
import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import { head } from "lodash";
import fs from "fs";
import path from "path";
import ListService from "../services/CampaignService/ListService";
import CreateService from "../services/CampaignService/CreateService";
import ShowService from "../services/CampaignService/ShowService";
import UpdateService from "../services/CampaignService/UpdateService";
import DeleteService from "../services/CampaignService/DeleteService";
import FindService from "../services/CampaignService/FindService";
import Campaign from "../models/Campaign";
import ContactTag from "../models/ContactTag";
import Contact from "../models/Contact";
import ContactList from "../models/ContactList";
import ContactListItem from "../models/ContactListItem";
import AppError from "../errors/AppError";
import { CancelService } from "../services/CampaignService/CancelService";
import { RestartService } from "../services/CampaignService/RestartService";
import { StopService } from "../services/CampaignService/StopService";
import { CampaignAuditService } from "../services/CampaignService/AuditService";
import { generatePreview, generateMultiplePreviews } from "../services/CampaignService/PreviewService";
import { estimateCampaignTime, quickEstimate } from "../services/CampaignService/EstimateTimeService";
import { exportCampaignReport, sendExportResponse } from "../services/CampaignService/ExportService";
import { resendToContact, resendMultiple, listFailedContacts } from "../services/CampaignService/ResendService";
import { sendWebhook, getWebhookUrl, setWebhookUrl } from "../services/CampaignService/WebhookService";
import { QueryTypes } from "sequelize";
import logger from "../utils/logger";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  companyId: string | number;
};

type StoreData = {
  name: string;
  status: string;
  confirmation: boolean;
  scheduledAt: string;
  companyId: number;
  contactListId: number;
  tagListId: number | string;
  userId: number | string;
  queueId: number | string;
  statusTicket: string;
  openTicket: string;
  confirmationTimeoutHours?: number | null;
};

type FindParams = {
  companyId: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListService({
    searchParam,
    pageNumber,
    companyId
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body as StoreData;

  const schema = Yup.object().shape({
    name: Yup.string().required()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  if (typeof data.tagListId === "number") {
    const tagId = data.tagListId;
    const campanhaNome = data.name;

    async function createContactListFromTag(tagId) {
      const currentDate = new Date();
      const formattedDate = currentDate.toISOString();

      try {
        const contactTags = await ContactTag.findAll({ where: { tagId } });
        const contactIds = contactTags.map(contactTag => contactTag.contactId);

        const contacts = await Contact.findAll({ where: { id: contactIds } });

        const randomName = `${campanhaNome} | TAG: ${tagId} - ${formattedDate}`;
        const contactList = await ContactList.create({
          name: randomName,
          companyId: companyId
        });

        const { id: contactListId } = contactList;

        const contactListItems = contacts.map(contact => ({
          name: contact.name,
          number: contact.number,
          email: contact.email,
          contactListId,
          companyId,
          isWhatsappValid: true,
          isGroup: contact.isGroup
        }));

        await ContactListItem.bulkCreate(contactListItems);

        return contactListId;
      } catch (error) {
        logger.error("Error creating contact list:", error);
        throw error;
      }
    }

    createContactListFromTag(tagId)
      .then(async contactListId => {
        const record = await CreateService({
          ...data,
          companyId,
          contactListId: contactListId
        });

        // Registrar log de auditoria
        await CampaignAuditService.logAction(
          record.id,
          req.user.id ? Number(req.user.id) : null,
          "created",
          `Campanha "${record.name}" criada a partir da tag ${tagId}`
        );

        const io = getIO();
        io.of(String(companyId)).emit(`company-${companyId}-campaign`, {
          action: "create",
          record
        });

        // Enviar webhook
        await sendWebhook(companyId, "campaign.created", record);

        return res.status(200).json(record);
      })
      .catch(error => {
        logger.error("Error:", error);
        return res.status(500).json({ error: "Error creating contact list" });
      });
  } else {
    const record = await CreateService({
      ...data,
      companyId
    });

    // Registrar log de auditoria
    await CampaignAuditService.logAction(
      record.id,
      req.user.id ? Number(req.user.id) : null,
      "created",
      `Campanha "${record.name}" criada`
    );

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-campaign`, {
      action: "create",
      record
    });

    // Enviar webhook
    await sendWebhook(companyId, "campaign.created", record);

    return res.status(200).json(record);
  }
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowService(id, companyId);

  const totalContacts = record.contactList?.contacts?.length || 0;
  const delivered =
    record.shipping?.filter(msg => msg.deliveredAt !== null).length || 0;
  const failed = record.shipping?.filter(msg => msg.error === true).length || 0;
  const pending =
    record.shipping?.filter(msg => msg.deliveredAt === null && !msg.error)
      .length || 0;
  const confirmationRequested =
    record.shipping?.filter(msg => msg.confirmationRequestedAt !== null)
      .length || 0;
  const notConfirmed =
    record.shipping?.filter((msg: any) => msg.notConfirmedAt !== null).length ||
    0;
  const confirmed =
    record.shipping?.filter(msg => msg.confirmedAt !== null).length || 0;

  // Calcular estimativa de tempo se campanha está em andamento ou programada
  let timeEstimate = null;
  if (record.status === "EM_ANDAMENTO" || record.status === "PROGRAMADA") {
    try {
      timeEstimate = await estimateCampaignTime(record.id, companyId);
    } catch (err) {
      logger.error(`Erro ao calcular estimativa para campanha ${record.id}: ${err.message}`);
    }
  }

  const stats = {
    totalContacts,
    delivered,
    failed,
    pending,
    confirmationRequested,
    confirmed,
    notConfirmed,
    lastUpdate: new Date(),
    timeEstimate
  };

  return res.status(200).json({ record, stats });
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const data = req.body as StoreData;

  const { companyId } = req.user;

  const schema = Yup.object().shape({
    name: Yup.string().required()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const { id } = req.params;

  const record = await UpdateService({
    ...data,
    id
  });

  // Registrar log de auditoria
  await CampaignAuditService.logAction(
    +id,
    req.user.id ? Number(req.user.id) : null,
    "updated",
    `Campanha "${record.name}" atualizada`
  );

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-campaign`, {
    action: "update",
    record
  });

  // Enviar webhook
  await sendWebhook(companyId, "campaign.updated", record);

  return res.status(200).json(record);
};

export const cancel = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;

  await CancelService(+id);

  // Registrar log de auditoria
  await CampaignAuditService.logAction(
    +id,
    req.user.id ? Number(req.user.id) : null,
    "paused",
    "Campanha pausada"
  );

  // Enviar webhook
  const campaign = await Campaign.findByPk(+id);
  if (campaign) {
    await sendWebhook(campaign.companyId, "campaign.paused", campaign);
  }

  return res.status(204).json({ message: "Cancelamento realizado" });
};

export const restart = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;

  await RestartService(+id);

  // Registrar log de auditoria
  await CampaignAuditService.logAction(
    +id,
    req.user.id ? Number(req.user.id) : null,
    "restarted",
    "Campanha reiniciada"
  );

  // Enviar webhook
  const campaign = await Campaign.findByPk(+id);
  if (campaign) {
    await sendWebhook(campaign.companyId, "campaign.restarted", campaign);
  }

  return res.status(204).json({ message: "Reinício dos disparos" });
};

export const stop = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const record = await StopService(+id);

  // Registrar log de auditoria
  await CampaignAuditService.logAction(
    +id,
    req.user.id ? Number(req.user.id) : null,
    "stopped",
    "Campanha finalizada"
  );

  // Enviar webhook
  await sendWebhook(record.companyId, "campaign.stopped", record);

  return res.status(200).json({ message: "Campanha finalizada", record });
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  // Buscar campanha antes de deletar para webhook
  const campaign = await Campaign.findByPk(+id);

  await DeleteService(id);

  // Registrar log de auditoria
  await CampaignAuditService.logAction(
    +id,
    req.user.id ? Number(req.user.id) : null,
    "deleted",
    "Campanha excluída"
  );

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-campaign`, {
    action: "delete",
    id
  });

  // Enviar webhook
  if (campaign) {
    await sendWebhook(companyId, "campaign.deleted", campaign);
  }

  return res.status(200).json({ message: "Campaign deleted" });
};

export const findList = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const params = req.query as FindParams;
  const records: Campaign[] = await FindService(params);

  return res.status(200).json(records);
};

export const mediaUpload = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const files = req.files as Express.Multer.File[];
  const file = head(files);

  try {
    const campaign = await Campaign.findByPk(id);
    campaign.mediaPath = file.filename;
    campaign.mediaName = file.originalname;
    await campaign.save();
    return res.send({ mensagem: "Mensagem enviada" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const deleteMedia = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;

  try {
    const campaign = await Campaign.findByPk(id);
    const filePath = path.resolve(
      "public",
      `company${companyId}`,
      campaign.mediaPath
    );
    const fileExists = fs.existsSync(filePath);
    if (fileExists) {
      fs.unlinkSync(filePath);
    }

    campaign.mediaPath = null;
    campaign.mediaName = null;
    await campaign.save();
    return res.send({ mensagem: "Arquivo excluído" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const showDetailed = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  try {
    const campaign = await ShowService(id, companyId);

    if (!campaign) {
      throw new AppError("ERR_NO_CAMPAIGN_FOUND", 404);
    }

    let campaignShippingInfo = {
      delivered: 0,
      failed: 0,
      pending: 0,
      total: 0,
      confirmedCount: 0
    };

    try {
      if (campaign.contactListId) {
        const contactList = await ContactList.findByPk(campaign.contactListId, {
          include: [
            {
              model: ContactListItem,
              as: "contacts",
              attributes: ["id", "name", "number", "email", "isWhatsappValid"]
            }
          ]
        });

        if (contactList) {
          campaign.contactList = contactList;

          const validContacts = contactList.contacts.filter(
            c => c.isWhatsappValid
          );
          campaignShippingInfo.total = validContacts.length;
        }
      }

      const shippingData = await Campaign.sequelize.query(
        `SELECT 
          COUNT(CASE WHEN "deliveredAt" IS NOT NULL THEN 1 END) as delivered,
          COUNT(CASE WHEN "error" IS NOT NULL THEN 1 END) as failed,
          COUNT(CASE WHEN "deliveredAt" IS NULL AND "error" IS NULL THEN 1 END) as pending,
          COUNT(CASE WHEN "confirmedAt" IS NOT NULL THEN 1 END) as confirmed
        FROM "CampaignShipping"
        WHERE "campaignId" = :campaignId`,
        {
          replacements: { campaignId: id },
          type: QueryTypes.SELECT
        }
      );

      if (shippingData && shippingData.length > 0) {
        const data = shippingData[0] as any;
        campaignShippingInfo.delivered = parseInt(data.delivered) || 0;
        campaignShippingInfo.failed = parseInt(data.failed) || 0;
        campaignShippingInfo.pending = parseInt(data.pending) || 0;
        campaignShippingInfo.confirmedCount = parseInt(data.confirmed) || 0;
      }

      (campaign as any).campaignShippingInfo = campaignShippingInfo;
    } catch (error) {
      logger.error("Erro ao buscar informações de envio da campanha:", error);
    }

    return res.status(200).json(campaign);
  } catch (error) {
    logger.error(`Erro ao buscar campanha detalhada ${id}:`, error);
    throw error;
  }
};

export const preview = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { campaignId, message, contactListId } = req.query;
    const { companyId } = req.user;

    const previewData = await generatePreview({
      campaignId: campaignId ? Number(campaignId) : undefined,
      message: message as string,
      contactListId: contactListId ? Number(contactListId) : undefined,
      companyId
    });

    return res.status(200).json(previewData);
  } catch (err: any) {
    logger.error(`Erro ao gerar preview: ${err.message}`);
    throw new AppError(err.message || "Erro ao gerar preview");
  }
};

export const previewMultiple = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { campaignId, message, contactListId, count } = req.query;
    const { companyId } = req.user;

    const previews = await generateMultiplePreviews(
      {
        campaignId: campaignId ? Number(campaignId) : undefined,
        message: message as string,
        contactListId: contactListId ? Number(contactListId) : undefined,
        companyId
      },
      count ? Number(count) : 3
    );

    return res.status(200).json({ previews });
  } catch (err: any) {
    logger.error(`Erro ao gerar múltiplos previews: ${err.message}`);
    throw new AppError(err.message || "Erro ao gerar previews");
  }
};

export const estimate = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;

    const estimate = await estimateCampaignTime(Number(id), companyId);

    return res.status(200).json(estimate);
  } catch (err: any) {
    logger.error(`Erro ao calcular estimativa: ${err.message}`);
    throw new AppError(err.message || "Erro ao calcular estimativa");
  }
};

export const exportReport = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const { format, includeMessage, includeErrorDetails } = req.query;

    // Verificar se campanha pertence à empresa
    const campaign = await Campaign.findByPk(id);
    if (!campaign || campaign.companyId !== companyId) {
      throw new AppError("Campanha não encontrada", 404);
    }

    const exportFormat = (format as string) === "csv" ? "csv" : "xlsx";

    const { filename, buffer, mimeType } = await exportCampaignReport(
      Number(id),
      companyId,
      {
        format: exportFormat,
        includeMessage: includeMessage === "true",
        includeErrorDetails: includeErrorDetails === "true"
      }
    );

    sendExportResponse(res, filename, buffer, mimeType);
  } catch (err: any) {
    logger.error(`Erro ao exportar relatório: ${err.message}`);
    throw new AppError(err.message || "Erro ao exportar relatório");
  }
};

export const listFailed = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const { limit, offset } = req.query;

    const result = await listFailedContacts(
      Number(id),
      companyId,
      limit ? Number(limit) : 100,
      offset ? Number(offset) : 0
    );

    return res.status(200).json(result);
  } catch (err: any) {
    logger.error(`Erro ao listar contatos com erro: ${err.message}`);
    throw new AppError(err.message || "Erro ao listar contatos com erro");
  }
};

export const resend = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const { campaignShippingId, campaignShippingIds } = req.body;

    // Reenvio múltiplo
    if (campaignShippingIds && Array.isArray(campaignShippingIds)) {
      const result = await resendMultiple(
        Number(id),
        campaignShippingIds,
        companyId
      );

      return res.status(200).json({
        message: `Reenvio concluído: ${result.success} sucesso, ${result.failed} falhas`,
        ...result
      });
    }

    // Reenvio individual
    if (!campaignShippingId) {
      throw new AppError("campaignShippingId é obrigatório", 400);
    }

    const shipping = await resendToContact(
      Number(id),
      campaignShippingId,
      companyId
    );

    return res.status(200).json({
      message: "Reenvio solicitado com sucesso",
      shipping
    });
  } catch (err: any) {
    logger.error(`Erro ao reenviar: ${err.message}`);
    throw new AppError(err.message || "Erro ao reenviar mensagem");
  }
};

export const getWebhook = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const url = await getWebhookUrl(companyId);
    return res.status(200).json({ webhookUrl: url });
  } catch (err: any) {
    logger.error(`Erro ao buscar webhook: ${err.message}`);
    throw new AppError(err.message || "Erro ao buscar webhook");
  }
};

export const setWebhook = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { url } = req.body;

    await setWebhookUrl(companyId, url || null);

    return res.status(200).json({
      message: url ? "Webhook configurado com sucesso" : "Webhook removido",
      webhookUrl: url || null
    });
  } catch (err: any) {
    logger.error(`Erro ao configurar webhook: ${err.message}`);
    throw new AppError(err.message || "Erro ao configurar webhook");
  }
};
