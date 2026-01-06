import * as Yup from "yup";
import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import ListService from "../services/ContactListService/ListService";
import CreateService from "../services/ContactListService/CreateService";
import ShowService from "../services/ContactListService/ShowService";
import UpdateService from "../services/ContactListService/UpdateService";
import DeleteService from "../services/ContactListService/DeleteService";
import FindService from "../services/ContactListService/FindService";
import ImportFromContactsService from "../services/ContactListService/ImportFromContactsService";
import ListContactsForImportService from "../services/ContactListService/ListContactsForImportService";
import DuplicateListService from "../services/ContactListService/DuplicateListService";
import MergeListsService from "../services/ContactListService/MergeListsService";
import RemoveDuplicatesService from "../services/ContactListService/RemoveDuplicatesService";
import SyncDynamicListService from "../services/ContactListService/SyncDynamicListService";
import { head } from "lodash";
import ContactList from "../models/ContactList";
import AppError from "../errors/AppError";
import { publishMessage } from "../rabbitmq";
import logger from "../utils/logger";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  companyId: string | number;
};

type StoreData = {
  name: string;
  companyId: string;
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

  const record = await CreateService({
    ...data,
    companyId
  });

  const io = getIO();
  io.of(String(companyId))
    .emit(`company-${companyId}-ContactList`, {
      action: "create",
      record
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

  const io = getIO();
  io.of(String(companyId))
    .emit(`company-${companyId}-ContactList`, {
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

  await DeleteService(id);

  const io = getIO();
  io.of(String(companyId))
    .emit(`company-${companyId}-ContactList`, {
      action: "delete",
      id
    });

  return res.status(200).json({ message: "Contact list deleted" });
};

export const findList = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const params = req.query as FindParams;
  const records: ContactList[] = await FindService(params);

  return res.status(200).json(records);
};

export const upload = async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  const file: Express.Multer.File = head(files) as Express.Multer.File;
  const { id } = req.params;
  const { companyId, id: userId } = req.user;

  if (!file) {
    throw new AppError("Nenhum arquivo enviado", 400);
  }

  try {
    const io = getIO();

    // Emitir evento indicando que importação foi adicionada à fila
    const emitEvent = (data: any) => {
      io.of(String(companyId)).emit(`contactList-import`, data);
      io.emit(`contactList-import`, data);
      io.emit(`${companyId}:contactList-import`, data);
    };

    emitEvent({
      action: "queued",
      contactListId: +id,
      message: "Importação adicionada à fila de processamento",
      timestamp: new Date().getTime()
    });

    // Publicar na fila RabbitMQ para processamento assíncrono
    const published = await publishMessage("maintenance", {
      type: "maintenance",
      maintenanceType: "contactImport",
      companyId,
      whatsappId: 0, // Não necessário para importação
      userId: Number(userId),
      contactListId: +id,
      filePath: file.path,
      fileName: file.originalname,
      options: {
        validateNumbers: true,
        batchSize: 500
      },
      body: `Importação de contatos para lista ${id}`,
      timestamp: new Date()
    });

    if (!published) {
      throw new AppError("Falha ao adicionar importação à fila", 500);
    }

    logger.info(
      `📤 Importação enviada para fila: contactListId=${id}, companyId=${companyId}, file=${file.originalname}`
    );

    // Retornar imediatamente com status 202 (Accepted)
    return res.status(202).json({
      status: "queued",
      message: "Importação iniciada em segundo plano. Acompanhe o progresso na tela.",
      contactListId: +id,
      fileName: file.originalname
    });
  } catch (error) {
    logger.error("Erro ao enfileirar importação de contatos:", error);

    const io = getIO();
    io.of(String(companyId)).emit(`contactList-import`, {
      action: "error",
      contactListId: +id,
      message: `Erro ao iniciar importação: ${error.message || "Erro desconhecido"}`,
      error: error.message || "Erro desconhecido",
      timestamp: new Date().getTime()
    });

    throw error;
  }
};

// Listar contatos do sistema disponíveis para importação
export const listContactsForImport = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const {
    search,
    tagIds,
    channel,
    dateFrom,
    dateTo,
    pageNumber,
    excludeListId
  } = req.query;

  const result = await ListContactsForImportService({
    companyId,
    search: search as string,
    tagIds: tagIds ? (tagIds as string).split(",").map(Number) : undefined,
    channel: channel as string,
    dateFrom: dateFrom as string,
    dateTo: dateTo as string,
    pageNumber: pageNumber ? Number(pageNumber) : 1,
    excludeListId: excludeListId ? Number(excludeListId) : undefined
  });

  return res.json(result);
};

// Importar contatos do sistema para uma lista
export const importFromContacts = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;
  const { contactIds, filters, skipDuplicates } = req.body;

  const result = await ImportFromContactsService({
    contactListId: Number(id),
    companyId,
    contactIds,
    filters,
    skipDuplicates
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactListItem`, {
    action: "reload",
    records: []
  });

  return res.json(result);
};

// Duplicar uma lista
export const duplicate = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;
  const { newName } = req.body;

  if (!newName) {
    throw new AppError("Nome da nova lista é obrigatório");
  }

  const newList = await DuplicateListService({
    sourceListId: Number(id),
    newName,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactList`, {
    action: "create",
    record: newList
  });

  return res.json(newList);
};

// Mesclar listas
export const merge = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;
  const { sourceListIds, removeSources, skipDuplicates } = req.body;

  if (!sourceListIds || !Array.isArray(sourceListIds) || sourceListIds.length === 0) {
    throw new AppError("IDs das listas de origem são obrigatórios");
  }

  const result = await MergeListsService({
    targetListId: Number(id),
    sourceListIds,
    companyId,
    removeSources,
    skipDuplicates
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactList`, {
    action: "update",
    record: { id: Number(id) }
  });

  return res.json(result);
};

// Remover duplicados de uma lista
export const removeDuplicates = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;

  const result = await RemoveDuplicatesService({
    contactListId: Number(id),
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactListItem`, {
    action: "reload",
    records: []
  });

  return res.json(result);
};

// Sincronizar lista dinâmica
export const syncDynamic = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { id } = req.params;

  const result = await SyncDynamicListService(Number(id), companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactListItem`, {
    action: "reload",
    records: []
  });

  return res.json(result);
};

// Criar lista dinâmica
export const createDynamic = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { name, filters } = req.body;

  if (!name) {
    throw new AppError("Nome da lista é obrigatório");
  }

  const record = await ContactList.create({
    name,
    companyId,
    type: "dynamic",
    dynamicFilters: JSON.stringify(filters || {})
  });

  // Sincronizar imediatamente
  const syncResult = await SyncDynamicListService(record.id, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-ContactList`, {
    action: "create",
    record
  });

  return res.json({ list: record, sync: syncResult });
};
