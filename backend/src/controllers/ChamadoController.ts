import * as Yup from "yup";
import { Request, Response } from "express";

import CreateChamadoService from "../services/ChamadoServices/CreateChamadoService";
import ListChamadoService from "../services/ChamadoServices/ListChamadoService";
import ShowChamadoService from "../services/ChamadoServices/ShowChamadoService";
import UpdateChamadoService from "../services/ChamadoServices/UpdateChamadoService";
import DeleteChamadoService from "../services/ChamadoServices/DeleteChamadoService";
import AppError from "../errors/AppError";

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const chamadoData = req.body;

  const schema = Yup.object().shape({
    title: Yup.string().required("Título é obrigatório"),
    description: Yup.string().nullable().optional(),
    category: Yup.string().optional(),
    priority: Yup.string()
      .oneOf(["baixa", "média", "alta", "urgente"])
      .optional(),
    status: Yup.string()
      .oneOf(["aberto", "em_andamento", "concluído", "cancelado", "nova", "em_analise", "concluída", "cancelada"])
      .optional(),
    contactId: Yup.number().nullable().optional(),
    userId: Yup.number().nullable().optional(),
    channel: Yup.string().optional(),
    kanbanColumn: Yup.string().optional()
  });

  try {
    await schema.validate(chamadoData);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const chamado = await CreateChamadoService({
    ...chamadoData,
    companyId
  });

  return res.status(200).json(chamado);
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const { status, priority, category, userId, pageNumber, searchParam, channel } =
    req.query as {
      status?: string;
      priority?: string;
      category?: string;
      userId?: string;
      pageNumber?: string;
      searchParam?: string;
      channel?: string;
    };

  const { chamados, count, hasMore } = await ListChamadoService({
    companyId,
    status,
    priority,
    category,
    channel,
    userId,
    pageNumber,
    searchParam
  });

  return res.json({ chamados, count, hasMore });
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const chamado = await ShowChamadoService(id, companyId);

  return res.status(200).json(chamado);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const chamadoData = req.body;
  const { companyId } = req.user;
  const { id } = req.params;

  const schema = Yup.object().shape({
    title: Yup.string().optional(),
    description: Yup.string().nullable().optional(),
    category: Yup.string().optional(),
    priority: Yup.string()
      .oneOf(["baixa", "média", "alta", "urgente"])
      .optional(),
    status: Yup.string()
      .oneOf(["aberto", "em_andamento", "concluído", "cancelado", "nova", "em_analise", "concluída", "cancelada"])
      .optional(),
    contactId: Yup.number().nullable().optional(),
    userId: Yup.number().nullable().optional(),
    channel: Yup.string().optional(),
    kanbanColumn: Yup.string().optional()
  });

  try {
    await schema.validate(chamadoData);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const chamado = await UpdateChamadoService({
    chamadoData,
    chamadoId: id,
    companyId
  });

  return res.status(200).json(chamado);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteChamadoService({ id, companyId });

  return res.status(200).json({ message: "Chamado removido" });
};
