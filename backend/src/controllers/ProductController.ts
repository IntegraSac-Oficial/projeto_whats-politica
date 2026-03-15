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
import BulkUpdateProductService from "../services/ProductService/BulkUpdateProductService";
import GetProductStatsService from "../services/ProductService/GetProductStatsService";
import AppError from "../errors/AppError";
import path from "path";
import fs from "fs";
import Product from "../models/Product";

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
  try {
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
  } catch (err: any) {
    if (err instanceof AppError) {
      return res.status(err.statusCode || 400).json({ error: err.message });
    }
    throw err;
  }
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
  try {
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
  } catch (err: any) {
    if (err instanceof AppError) {
      return res.status(err.statusCode || 400).json({ error: err.message });
    }
    throw err;
  }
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

export const bulkUpdate = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { productIds, updates } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({ error: "Lista de IDs de produtos inválida" });
    }

    const updatedProducts = await BulkUpdateProductService({
      productIds,
      updates,
      companyId
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-product`, {
      action: "bulkUpdate",
      products: updatedProducts
    });

    return res.status(200).json({ products: updatedProducts });
  } catch (err: any) {
    console.error("Erro ao atualizar produtos em massa:", err);
    if (err instanceof AppError) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Erro interno do servidor" });
  }
};

export const stats = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { categoryId } = req.query as { categoryId?: string };

    let parsedCategoryId: number | undefined;
    if (categoryId) {
      const parsed = parseInt(categoryId, 10);
      if (!isNaN(parsed)) {
        parsedCategoryId = parsed;
      }
    }

    const stats = await GetProductStatsService({
      companyId,
      categoryId: parsedCategoryId
    });

    return res.status(200).json(stats);
  } catch (err: any) {
    console.error("Erro ao buscar estatísticas de produtos:", err);
    console.error("Stack trace:", err.stack);
    if (err instanceof AppError) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
    return res.status(500).json({ 
      error: "Erro interno do servidor",
      message: err.message || "Erro desconhecido"
    });
  }
};

export const uploadImage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const file = req.file as Express.Multer.File;

  if (!file) {
    throw new AppError("ERR_NO_FILE_UPLOADED", 400);
  }

  const product = await Product.findOne({ where: { id, companyId } });
  if (!product) {
    // Remove uploaded file
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  // Delete old uploaded image if it's a local file
  if (product.image && !product.image.startsWith("http")) {
    const oldPath = path.resolve(
      process.env.NODE_ENV === "production" ? "/backend/public" : path.resolve(__dirname, "..", "..", "public"),
      product.image
    );
    if (fs.existsSync(oldPath)) {
      try { fs.unlinkSync(oldPath); } catch (e) { /* ignore */ }
    }
  }

  // Store relative path: company{id}/filename
  const relativePath = `company${companyId}/${file.filename}`;
  await product.update({ image: relativePath });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-product`, {
    action: "update",
    record: product
  });

  return res.status(200).json({ image: relativePath });
};

