import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import ListProductService from "../services/ProductService/ListProductService";
import CreateProductService from "../services/ProductService/CreateProductService";
import ShowProductService from "../services/ProductService/ShowProductService";
import UpdateProductService from "../services/ProductService/UpdateProductService";
import DeleteProductService from "../services/ProductService/DeleteProductService";
import ToggleProductAvailabilityService from "../services/ProductService/ToggleProductAvailabilityService";
import ToggleProductHighlightService from "../services/ProductService/ToggleProductHighlightService";
import SendProductViaWhatsAppService from "../services/ProductService/SendProductViaWhatsAppService";
import SendMultipleProductsViaWhatsAppService from "../services/ProductService/SendMultipleProductsViaWhatsAppService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  categoryId: string;
  isAvailable: string;
  isHighlighted: string;
  isPromotion: string;
  type: string;
};

type StoreData = {
  name: string;
  description?: string;
  image?: string;
  images?: string[];
  price: number;
  originalPrice?: number;
  isAvailable?: boolean;
  isHighlighted?: boolean;
  isPromotion?: boolean;
  type?: string;
  customFields?: object;
  categoryId?: number;
};

type UpdateData = {
  name?: string;
  description?: string;
  image?: string;
  images?: string[];
  price?: number;
  originalPrice?: number;
  isAvailable?: boolean;
  isHighlighted?: boolean;
  isPromotion?: boolean;
  type?: string;
  customFields?: object;
  categoryId?: number;
};

type SendProductData = {
  ticketId: number;
};

type SendMultipleProductsData = {
  ticketId: number;
  productIds: number[];
  delayBetweenMessages?: number;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, categoryId, isAvailable, isHighlighted, isPromotion, type } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { records, count, hasMore } = await ListProductService({
    searchParam,
    pageNumber,
    companyId,
    categoryId: categoryId ? parseInt(categoryId) : undefined,
    isAvailable: isAvailable === "true" ? true : isAvailable === "false" ? false : undefined,
    isHighlighted: isHighlighted === "true" ? true : isHighlighted === "false" ? false : undefined,
    isPromotion: isPromotion === "true" ? true : isPromotion === "false" ? false : undefined,
    type
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body as StoreData;

  const record = await CreateProductService({
    ...data,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "create",
    record
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ShowProductService(id, companyId);

  return res.status(200).json(record);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const data = req.body as UpdateData;
  const { companyId } = req.user;
  const { id } = req.params;

  const record = await UpdateProductService({
    ...data,
    id,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "update",
    record
  });

  return res.status(200).json(record);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteProductService(id, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "delete",
    id
  });

  return res.status(200).json({ message: "Product deleted" });
};

export const toggleAvailability = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ToggleProductAvailabilityService(id, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "update",
    record
  });

  return res.status(200).json(record);
};

export const toggleHighlight = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const record = await ToggleProductHighlightService(id, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "update",
    record
  });

  return res.status(200).json(record);
};

export const sendProduct = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const { ticketId } = req.body as SendProductData;

  if (!ticketId) {
    throw new AppError("ERR_TICKET_ID_REQUIRED", 400);
  }

  await SendProductViaWhatsAppService({
    productId: parseInt(id),
    ticketId,
    companyId
  });

  return res.status(200).json({ message: "Product sent via WhatsApp" });
};

export const sendMultipleProducts = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { ticketId, productIds, delayBetweenMessages } = req.body as SendMultipleProductsData;

  if (!ticketId || !productIds || productIds.length === 0) {
    throw new AppError("ERR_TICKET_ID_AND_PRODUCTS_REQUIRED", 400);
  }

  await SendMultipleProductsViaWhatsAppService({
    productIds,
    ticketId,
    companyId,
    delayBetweenMessages
  });

  return res.status(200).json({ message: "Products sent via WhatsApp" });
};

