import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import ListProductCategoryService from "../services/ProductCategoryService/ListProductCategoryService";
import CreateProductCategoryService from "../services/ProductCategoryService/CreateProductCategoryService";
import ShowProductCategoryService from "../services/ProductCategoryService/ShowProductCategoryService";
import UpdateProductCategoryService from "../services/ProductCategoryService/UpdateProductCategoryService";
import DeleteProductCategoryService from "../services/ProductCategoryService/DeleteProductCategoryService";
import AppError from "../errors/AppError";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  isActive: string;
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
  const { searchParam, pageNumber, isActive } = req.query as IndexQuery;
  const { companyId } = req.user;

  const isActiveBool = isActive === "true" ? true : isActive === "false" ? false : undefined;

  const { records, count, hasMore } = await ListProductCategoryService({
    searchParam,
    pageNumber,
    companyId,
    isActive: isActiveBool
  });

  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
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

