import * as Yup from "yup";
import { Request, Response } from "express";
import ListService from "../../services/HelpServices/ListService";
import CreateService from "../../services/HelpServices/CreateService";
import ShowService from "../../services/HelpServices/ShowService";
import UpdateService from "../../services/HelpServices/UpdateService";
import DeleteService from "../../services/HelpServices/DeleteService";
import FindContextualService from "../../services/HelpServices/FindContextualService";

import AppError from "../../errors/AppError";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
};

type StoreData = {
  title: string;
  description: string;
  video?: string;
  link?: string;
  tags?: string;
  helpType?: 'general' | 'contextual';
  pageKey?: string;
  imageUrl?: string;
  textContent?: string;
  textItems?: Array<any>;
  imageItems?: Array<any>;
  videoItems?: Array<any>;
  contentBlocks?: Array<any>;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;

  const { records, count, hasMore } = await ListService({
    searchParam,
    pageNumber
  });
  return res.json({ records, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const data = req.body as StoreData;

  const schema = Yup.object().shape({
    title: Yup.string().required(),
    description: Yup.string().nullable(),
    video: Yup.string().nullable(),
    link: Yup.string().nullable(),
    tags: Yup.string().nullable(),
    helpType: Yup.string().oneOf(['general', 'contextual']).nullable(),
    pageKey: Yup.string().nullable(),
    imageUrl: Yup.string().nullable(),
    textContent: Yup.string().nullable(),
    textItems: Yup.array().nullable(),
    imageItems: Yup.array().nullable(),
    videoItems: Yup.array().nullable(),
    contentBlocks: Yup.array().nullable()
  });

  try {
    await schema.validate(data);
  } catch (err) {
    throw new AppError(err.message);
  }

  const record = await CreateService({
    ...data
  });

  return res.status(200).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;

  const record = await ShowService(id);

  return res.status(200).json(record);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const data = req.body as StoreData;

  const schema = Yup.object().shape({
    title: Yup.string().required(),
    description: Yup.string().nullable(),
    video: Yup.string().nullable(),
    link: Yup.string().nullable(),
    tags: Yup.string().nullable(),
    helpType: Yup.string().oneOf(['general', 'contextual']).nullable(),
    pageKey: Yup.string().nullable(),
    imageUrl: Yup.string().nullable(),
    textContent: Yup.string().nullable(),
    textItems: Yup.array().nullable(),
    imageItems: Yup.array().nullable(),
    videoItems: Yup.array().nullable(),
    contentBlocks: Yup.array().nullable()
  });

  try {
    await schema.validate(data);
  } catch (err) {
    throw new AppError(err.message);
  }

  const { id } = req.params;

  const record = await UpdateService({
    ...data,
    id
  });

  return res.status(200).json(record);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;

  const help = await DeleteService(id);

  return res.status(200).json(help);
};

export const findContextual = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { pageKey } = req.params;

  const record = await FindContextualService(pageKey);

  if (!record) {
    return res.status(404).json({ message: "Contextual help not found for this page" });
  }

  return res.status(200).json(record);
};
