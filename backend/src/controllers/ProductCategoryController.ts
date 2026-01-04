import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import ListProductCategoryService from "../services/ProductCategoryService/ListProductCategoryService";
import CreateProductCategoryService from "../services/ProductCategoryService/CreateProductCategoryService";
import ShowProductCategoryService from "../services/ProductCategoryService/ShowProductCategoryService";
import UpdateProductCategoryService from "../services/ProductCategoryService/UpdateProductCategoryService";
import DeleteProductCategoryService from "../services/ProductCategoryService/DeleteProductCategoryService";
import ReorderProductCategoriesService from "../services/ProductCategoryService/ReorderProductCategoriesService";
import GetCategoryStatsService from "../services/ProductCategoryService/GetCategoryStatsService";
import BulkUpdateProductCategoriesService from "../services/ProductCategoryService/BulkUpdateProductCategoriesService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  isActive: string;
  parentId: string;
  includeChildren: string;
};

type StoreData = {
  name: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
};

type UpdateData = {
  name?: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber, isActive, parentId, includeChildren } = req.query as IndexQuery;
  const { companyId } = req.user;

  const isActiveBool = isActive === "true" ? true : isActive === "false" ? false : undefined;
  const parentIdNum = parentId ? (parentId === "null" ? null : parseInt(parentId)) : undefined;
  const includeChildrenBool = includeChildren === "true";

  const { records, count, hasMore } = await ListProductCategoryService({
    searchParam,
    pageNumber,
    companyId,
    isActive: isActiveBool,
    parentId: parentIdNum,
    includeChildren: includeChildrenBool
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const data = req.body as StoreData;

    const record = await CreateProductCategoryService({
      ...data,
      companyId
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-productCategory`, {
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

  const record = await ShowProductCategoryService(id, companyId);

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

    const record = await UpdateProductCategoryService({
      ...data,
      id,
      companyId
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-productCategory`, {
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

  await DeleteProductCategoryService(id, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-productCategory`, {
    action: "delete",
    id
  });

  return res.status(200).json({ message: "ProductCategory deleted" });
};

export const reorder = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { categories } = req.body;

    if (!categories || !Array.isArray(categories)) {
      return res.status(400).json({ error: "Lista de categorias inválida" });
    }

    const updatedCategories = await ReorderProductCategoriesService({
      categories,
      companyId
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-productCategory`, {
      action: "reorder",
      categories: updatedCategories
    });

    return res.status(200).json({ categories: updatedCategories });
  } catch (err: any) {
    console.error("Erro ao reordenar categorias:", err);
    if (err instanceof AppError) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Erro interno do servidor" });
  }
};

export const stats = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  try {
    const stats = await GetCategoryStatsService({
      categoryId: id,
      companyId
    });

    return res.status(200).json(stats);
  } catch (err: any) {
    if (err.message === "ERR_NO_PRODUCT_CATEGORY_FOUND") {
      return res.status(404).json({ error: "Categoria não encontrada" });
    }
    throw err;
  }
};

export const bulkUpdate = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { categoryIds, updates } = req.body;

    if (!categoryIds || !Array.isArray(categoryIds) || categoryIds.length === 0) {
      return res.status(400).json({ error: "Lista de IDs de categorias inválida" });
    }

    const updatedCategories = await BulkUpdateProductCategoriesService({
      categoryIds,
      updates,
      companyId
    });

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-productCategory`, {
      action: "bulkUpdate",
      categories: updatedCategories
    });

    return res.status(200).json({ categories: updatedCategories });
  } catch (err: any) {
    console.error("Erro ao atualizar categorias em massa:", err);
    if (err instanceof AppError) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Erro interno do servidor" });
  }
};

