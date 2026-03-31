import { Request, Response } from "express";
import ListOpportunityService from "../services/OpportunityService/ListOpportunityService";
import ShowOpportunityService from "../services/OpportunityService/ShowOpportunityService";
import CreateOpportunityService from "../services/OpportunityService/CreateOpportunityService";
import CreateOpportunityFromTicketService from "../services/OpportunityService/CreateOpportunityFromTicketService";
import UpdateOpportunityService from "../services/OpportunityService/UpdateOpportunityService";
import UpdateOpportunityStageService from "../services/OpportunityService/UpdateOpportunityStageService";
import DeleteOpportunityService from "../services/OpportunityService/DeleteOpportunityService";
import ConvertOpportunityToOrderService from "../services/OpportunityService/ConvertOpportunityToOrderService";
import ReorderOpportunityService from "../services/OpportunityService/ReorderOpportunityService";
import ListOpportunityHistoryService from "../services/OpportunityHistoryService/ListOpportunityHistoryService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string;
  pipelineId?: string;
  stageId?: string;
  userId?: string;
  contactId?: string;
  ticketId?: string;
  status?: string;
  dateStart?: string;
  dateEnd?: string;
  expectedCloseDateStart?: string;
  expectedCloseDateEnd?: string;
  minValue?: string;
  maxValue?: string;
  orderBy?: string;
  order?: string;
};

type StoreData = {
  title: string;
  description?: string;
  value?: number;
  contactId: number;
  userId?: number;
  pipelineId: number;
  stageId: number;
  ticketId?: number;
  orderId?: number;
  status?: string;
  expectedCloseDate?: string;
  lossReason?: string;
  probabilityRate?: number;
  priority?: string;
  source?: string;
};

type UpdateData = {
  title?: string;
  description?: string;
  value?: number;
  contactId?: number;
  userId?: number;
  pipelineId?: number;
  stageId?: number;
  ticketId?: number;
  orderId?: number;
  status?: string;
  expectedCloseDate?: string;
  closedAt?: string;
  lossReason?: string;
  probabilityRate?: number;
  priority?: string;
  source?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const {
    searchParam,
    pageNumber,
    pipelineId,
    stageId,
    userId,
    contactId,
    ticketId,
    status,
    dateStart,
    dateEnd,
    expectedCloseDateStart,
    expectedCloseDateEnd,
    minValue,
    maxValue,
    orderBy,
    order
  } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListOpportunityService({
    companyId,
    searchParam,
    pageNumber,
    pipelineId,
    stageId,
    userId,
    contactId,
    ticketId,
    status,
    dateStart,
    dateEnd,
    expectedCloseDateStart,
    expectedCloseDateEnd,
    minValue,
    maxValue,
    orderBy,
    order
  });

  return res.json({ records, count, hasMore });
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId } = req.user;

  const record = await ShowOpportunityService({
    opportunityId,
    companyId
  });

  return res.status(200).json(record);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id: userId } = req.user;
  const data = req.body as StoreData;

  const record = await CreateOpportunityService({
    ...data,
    companyId,
    userActionId: Number(userId)
  });

  return res.status(200).json(record);
};

// Criar oportunidade a partir de um ticket
export const storeFromTicket = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, id: userId } = req.user;
  const { ticketId } = req.params;
  const {
    pipelineId,
    title,
    description,
    value,
    expectedCloseDate,
    probabilityRate,
    priority,
    forceCreate
  } = req.body;

  const { opportunity, isNew, existingInvalid } = await CreateOpportunityFromTicketService({
    ticketId: Number(ticketId),
    companyId,
    userId: Number(userId),
    pipelineId: pipelineId ? Number(pipelineId) : undefined,
    title,
    description,
    value: value ? Number(value) : undefined,
    expectedCloseDate,
    probabilityRate: probabilityRate ? Number(probabilityRate) : undefined,
    priority,
    forceCreate: forceCreate === true
  });

  return res.status(isNew ? 201 : 200).json({
    opportunity,
    isNew,
    existingInvalid,
    message: isNew
      ? "Oportunidade criada com sucesso"
      : existingInvalid
        ? "Existe uma oportunidade vinculada mas com pipeline/estágio inválido"
        : "Já existe uma oportunidade para este ticket"
  });
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const data = req.body as UpdateData;
  const { companyId, id: userId } = req.user;
  const { opportunityId } = req.params;

  const record = await UpdateOpportunityService({
    ...data,
    opportunityId,
    companyId,
    userActionId: Number(userId)
  });

  return res.status(200).json(record);
};

export const updateStage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId, id: userId } = req.user;
  const { stageId, updatedAt: clientUpdatedAt } = req.body;

  if (!stageId) {
    throw new AppError("ERR_STAGE_ID_REQUIRED", 400);
  }

  const record = await UpdateOpportunityStageService({
    opportunityId,
    stageId,
    companyId,
    userId: Number(userId),
    clientUpdatedAt
  });

  return res.status(200).json(record);
};

export const reorder = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId } = req.user;
  const { position, stageId, updatedAt: clientUpdatedAt } = req.body;

  if (position === undefined || position === null) {
    throw new AppError("ERR_POSITION_REQUIRED", 400);
  }

  if (!stageId) {
    throw new AppError("ERR_STAGE_ID_REQUIRED", 400);
  }

  await ReorderOpportunityService({
    opportunityId,
    newPosition: Number(position),
    stageId: Number(stageId),
    companyId,
    clientUpdatedAt
  });

  return res.status(200).json({ message: "Ordem atualizada" });
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId, id: userId } = req.user;

  await DeleteOpportunityService({
    opportunityId,
    companyId,
    userId: Number(userId)
  });

  return res.status(200).json({ message: "Oportunidade removida" });
};

// Histórico da oportunidade
export const history = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId } = req.user;
  const { pageNumber } = req.query;

  const { records, count, hasMore } = await ListOpportunityHistoryService({
    opportunityId,
    companyId,
    pageNumber: pageNumber as string
  });

  return res.json({ records, count, hasMore });
};

// Converter oportunidade em pedido
export const convertToOrder = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { opportunityId } = req.params;
  const { companyId, id: userId } = req.user;
  const { items, discount, notes } = req.body;

  const order = await ConvertOpportunityToOrderService({
    opportunityId: Number(opportunityId),
    companyId,
    userId: Number(userId),
    items,
    discount,
    notes
  });

  return res.status(200).json({
    order,
    message: "Oportunidade convertida em pedido com sucesso"
  });
};

