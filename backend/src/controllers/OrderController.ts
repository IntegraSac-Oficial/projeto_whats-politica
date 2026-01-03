import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import ListOrderService from "../services/OrderService/ListOrderService";
import CreateOrderService from "../services/OrderService/CreateOrderService";
import ShowOrderService from "../services/OrderService/ShowOrderService";
import UpdateOrderStatusService from "../services/OrderService/UpdateOrderStatusService";
import UpdateOrderStageService from "../services/OrderService/UpdateOrderStageService";
import GenerateOrderVoucherService from "../services/OrderService/GenerateOrderVoucherService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  contactId: string;
  ticketId: string;
  status: string;
  dateFrom: string;
  dateTo: string;
};

type StoreData = {
  contactId: number;
  ticketId: number;
  userId?: number;
  items: Array<{
    productId: number;
    quantity: number;
    unitPrice?: number;
  }>;
  discount?: number;
  notes?: string;
};

type UpdateStatusData = {
  status: string;
};

type GenerateVoucherData = {
  ticketId: number;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, contactId, ticketId, status, dateFrom, dateTo } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListOrderService({
    searchParam,
    pageNumber,
    companyId,
    contactId: contactId ? parseInt(contactId) : undefined,
    ticketId: ticketId ? parseInt(ticketId) : undefined,
    status,
    dateFrom,
    dateTo
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id: userId } = req.user;
  const data = req.body as StoreData;

  const record = await CreateOrderService({
    ...data,
    companyId,
    userId: data.userId || (typeof userId === 'number' ? userId : parseInt(userId.toString()))
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-order`, {
    action: "create",
    record
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowOrderService(id, companyId);

  return res.status(200).json(record);
};

export const updateStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;
  const { status } = req.body as UpdateStatusData;

  const record = await UpdateOrderStatusService({
    id,
    status,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-order`, {
    action: "update",
    record
  });

  return res.status(200).json(record);
};

export const updateStage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, id: userId } = req.user;
  const { orderId } = req.params;
  const { stageId } = req.body;

  if (!stageId) {
    throw new AppError("ERR_STAGE_ID_REQUIRED", 400);
  }

  const record = await UpdateOrderStageService({
    orderId: Number(orderId),
    stageId: Number(stageId),
    companyId,
    userId: Number(userId)
  });

  return res.status(200).json(record);
};

export const generateVoucher = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;
  const { ticketId } = req.body as GenerateVoucherData;

  if (!ticketId) {
    throw new AppError("ERR_TICKET_ID_REQUIRED", 400);
  }

  await GenerateOrderVoucherService({
    orderId: parseInt(id),
    ticketId,
    companyId
  });

  return res.status(200).json({ message: "Order voucher sent via WhatsApp" });
};

