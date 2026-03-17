import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import AppError from "../errors/AppError";
import CreateService from "../services/ScheduleServices/CreateService";
import ListService from "../services/ScheduleServices/ListService";
import UpdateService from "../services/ScheduleServices/UpdateService";
import ShowService from "../services/ScheduleServices/ShowService";
import DeleteService from "../services/ScheduleServices/DeleteService";
import Schedule from "../models/Schedule";
import path from "path";
import fs from "fs";
import { head } from "lodash";
import logger from "../utils/logger";
import { Op, fn, col, literal } from "sequelize";

type IndexQuery = {
  searchParam?: string;
  contactId?: number | string;
  userId?: number | string;
  pageNumber?: string | number;
  status?: string;
  all?: string;
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { contactId, userId, pageNumber, searchParam, status, all } =
    req.query as IndexQuery;
  const { companyId } = req.user;

  const { schedules, count, hasMore } = await ListService({
    searchParam,
    contactId,
    userId,
    pageNumber,
    companyId,
    status,
    all: all === "true"
  });

  return res.status(200).json({ schedules, count, hasMore });
};

export const stats = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;

  try {
    const results = await Schedule.findAll({
      where: { companyId },
      attributes: [
        [fn("UPPER", col("status")), "status"],
        [fn("COUNT", col("id")), "count"]
      ],
      group: [fn("UPPER", col("status"))],
      raw: true
    }) as any[];

    const statsMap: Record<string, number> = {};
    let total = 0;
    for (const row of results) {
      const s = (row.status || "PENDENTE").toUpperCase();
      const c = Number(row.count) || 0;
      statsMap[s] = (statsMap[s] || 0) + c;
      total += c;
    }

    return res.status(200).json({
      total,
      pendente: statsMap["PENDENTE"] || 0,
      agendada: statsMap["AGENDADA"] || 0,
      enviada: statsMap["ENVIADA"] || 0,
      erro: statsMap["ERRO"] || 0
    });
  } catch (err: any) {
    logger.error("Error fetching schedule stats:", err);
    return res.status(500).json({ error: "Erro ao buscar estatísticas" });
  }
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const {
    body,
    sendAt,
    contactId,
    userId,
    ticketUserId,
    queueId,
    openTicket,
    statusTicket,
    whatsappId,
    intervalo = 1,
    valorIntervalo = 0,
    enviarQuantasVezes = 1,
    tipoDias = 4,
    contadorEnvio = 0,
    assinar = false
  } = req.body;
  const { companyId } = req.user;

  const schedule = await CreateService({
    body,
    sendAt,
    contactId,
    companyId,
    userId,
    ticketUserId,
    queueId,
    openTicket,
    statusTicket,
    whatsappId,
    intervalo,
    valorIntervalo,
    enviarQuantasVezes,
    tipoDias,
    contadorEnvio,
    assinar
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company${companyId}-schedule`, {
    action: "create",
    schedule
  });

  return res.status(200).json(schedule);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { scheduleId } = req.params;
  const { companyId } = req.user;

  const schedule = await ShowService(scheduleId, companyId);

  return res.status(200).json(schedule);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { scheduleId } = req.params;
  const scheduleData = req.body;
  const { companyId } = req.user;

  const schedule = await UpdateService({
    scheduleData,
    id: scheduleId,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company${companyId}-schedule`, {
    action: "update",
    schedule
  });

  return res.status(200).json(schedule);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { scheduleId } = req.params;
  const { companyId } = req.user;

  await DeleteService(scheduleId, companyId);

  const io = getIO();
  io.of(String(companyId)).emit(`company${companyId}-schedule`, {
    action: "delete",
    scheduleId
  });

  return res.status(200).json({ message: "Schedule deleted" });
};

export const mediaUpload = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const files = req.files as Express.Multer.File[];
  const file = head(files);

  try {
    const schedule = await Schedule.findByPk(id);

    if (!schedule) {
      throw new AppError("Schedule not found", 404);
    }

    const companyDir = path.resolve("public", `company${companyId}`);
    const schedulesDir = path.resolve(companyDir, "schedules");

    if (schedule.mediaPath) {
      const oldFilePath = path.resolve("public", schedule.mediaPath);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    if (!fs.existsSync(companyDir)) {
      fs.mkdirSync(companyDir, { recursive: true });
    }

    if (!fs.existsSync(schedulesDir)) {
      fs.mkdirSync(schedulesDir, { recursive: true });
    }

    const destPath = path.join(schedulesDir, file.filename);
    if (
      !fs.existsSync(destPath) &&
      fs.existsSync(path.resolve("public", file.filename))
    ) {
      fs.renameSync(path.resolve("public", file.filename), destPath);
    }

    schedule.mediaPath = `company${companyId}/schedules/${file.filename}`;
    schedule.mediaName = file.originalname;

    await schedule.save();
    return res.status(200).json({ message: "Arquivo anexado com sucesso" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};

export const deleteMedia = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  try {
    const schedule = await Schedule.findByPk(id);

    if (!schedule) {
      throw new AppError("Schedule not found", 404);
    }

    if (schedule.companyId !== companyId) {
      throw new AppError("You don't have permission to delete this media", 403);
    }

    const filePath = path.resolve("public", schedule.mediaPath);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    schedule.mediaPath = null;
    schedule.mediaName = null;
    await schedule.save();

    return res.status(200).json({ message: "Arquivo excluído com sucesso" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};
