import { Request, Response } from "express";
import * as Yup from "yup";
import AppError from "../errors/AppError";
import {
  createTemplateFromCampaign,
  listTemplates,
  getTemplate,
  createCampaignFromTemplate,
  updateTemplate,
  deleteTemplate
} from "../services/CampaignService/TemplateService";
import logger from "../utils/logger";

export const index = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const templates = await listTemplates(companyId);
    return res.status(200).json(templates);
  } catch (err: any) {
    logger.error(`Erro ao listar templates: ${err.message}`);
    throw new AppError(err.message || "Erro ao listar templates");
  }
};

export const show = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const template = await getTemplate(Number(id), companyId);
    return res.status(200).json(template);
  } catch (err: any) {
    logger.error(`Erro ao buscar template: ${err.message}`);
    throw new AppError(err.message || "Erro ao buscar template");
  }
};

export const createFromCampaign = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { campaignId, name } = req.body;
    const { companyId, id: userId } = req.user;

    const schema = Yup.object().shape({
      campaignId: Yup.number().required(),
      name: Yup.string().min(3).required()
    });

    await schema.validate({ campaignId, name });

    const template = await createTemplateFromCampaign(
      campaignId,
      companyId,
      Number(userId),
      name
    );

    return res.status(200).json(template);
  } catch (err: any) {
    logger.error(`Erro ao criar template: ${err.message}`);
    throw new AppError(err.message || "Erro ao criar template");
  }
};

export const createCampaign = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const data = req.body;

    const schema = Yup.object().shape({
      name: Yup.string().min(3).required(),
      contactListId: Yup.number().required(),
      whatsappId: Yup.number().required()
    });

    await schema.validate(data);

    const campaign = await createCampaignFromTemplate(
      Number(id),
      companyId,
      {
        ...data,
        userId: req.user.id ? Number(req.user.id) : undefined
      }
    );

    return res.status(200).json(campaign);
  } catch (err: any) {
    logger.error(`Erro ao criar campanha do template: ${err.message}`);
    throw new AppError(err.message || "Erro ao criar campanha do template");
  }
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    const data = req.body;

    const template = await updateTemplate(Number(id), companyId, data);

    return res.status(200).json(template);
  } catch (err: any) {
    logger.error(`Erro ao atualizar template: ${err.message}`);
    throw new AppError(err.message || "Erro ao atualizar template");
  }
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;

    await deleteTemplate(Number(id), companyId);

    return res.status(200).json({ message: "Template excluído" });
  } catch (err: any) {
    logger.error(`Erro ao deletar template: ${err.message}`);
    throw new AppError(err.message || "Erro ao deletar template");
  }
};

