import { Request, Response } from "express";
import { head } from "lodash";
import AppError from "../../errors/AppError";
import Whatsapp from "../../models/Whatsapp";
import path from "path";
import fs from "fs";
import { publishMessage } from "../../rabbitmq";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";
import CheckDiskQuotaService from "../CompanyService/CheckDiskQuotaService";

export const mediaUpload = async (req: Request, res: Response): Promise<Response> => {
  const { whatsappId } = req.params;
  const files = req.files as Express.Multer.File[];
  const file = head(files);
  const { companyId: requesterCompanyId } = req.user;

  if (!file) {
    return res.status(400).json({ error: "Nenhum arquivo enviado." });
  }

  try {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      fs.unlinkSync(file.path);
      throw new AppError("Whatsapp não encontrado", 404);
    }

    const targetCompanyId = requesterCompanyId || whatsapp.companyId;

    if (!targetCompanyId) {
      fs.unlinkSync(file.path);
      throw new AppError("CompanyId não pôde ser determinado para verificação de quota.", 400);
    }

    const quotaExceeded = await CheckDiskQuotaService({
      companyId: targetCompanyId,
      incomingFileSizeInBytes: file.size
    });

    if (quotaExceeded) {
      fs.unlinkSync(file.path);
      logger.warn(`Upload de greeting media bloqueado para companyId ${targetCompanyId} devido à quota de disco excedida. Arquivo: ${file.filename}`);
      throw new AppError("Não foi possível enviar o arquivo. A quota de disco foi excedida.", 403);
    }

    if (whatsapp.greetingMediaAttachment) {
      const oldFilePath = path.resolve("public", `company${targetCompanyId}`, whatsapp.greetingMediaAttachment);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    const finalFileName = file.filename;

    whatsapp.greetingMediaAttachment = finalFileName;

    await whatsapp.save();

    if (targetCompanyId) {
      try {
        await publishMessage("maintenance", {
          companyId: targetCompanyId,
          type: "maintenance",
          maintenanceType: "invalidateDiskUsageCache",
          body: `Greeting media ${finalFileName} uploaded for company ${targetCompanyId}`,
          timestamp: new Date(),
          whatsappId: 0
        });
      } catch (rabbitError) {
        logger.error(`Erro ao publicar mensagem de invalidação de cache para companyId ${targetCompanyId}: ${rabbitError.message}`);
        Sentry.captureException(rabbitError);
      }
    }

    return res.status(200).json({ mensagem: "Arquivo adicionado!", filename: finalFileName });

  } catch (err: any) {
    if (file && file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (unlinkErr) {
        logger.error(`Erro ao deletar arquivo temporário ${file.path} após falha no upload: ${unlinkErr.message}`);
      }
    }
    if (err instanceof AppError) throw err;
    throw new AppError(err.message);
  }
};

export const deleteMedia = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;

  try {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    const filePath = path.resolve("public", whatsapp.greetingMediaAttachment);
    const fileExists = fs.existsSync(filePath);
    const targetCompanyId = req.user?.companyId || whatsapp.companyId;

    if (fileExists) {
      fs.unlinkSync(filePath);
      if (targetCompanyId) {
        try {
          await publishMessage("maintenance", {
            companyId: targetCompanyId,
            type: "maintenance",
            maintenanceType: "invalidateDiskUsageCache",
            body: `Greeting media ${whatsapp.greetingMediaAttachment} deleted for company ${targetCompanyId}`,
            timestamp: new Date(),
            whatsappId: 0
          });
        } catch (rabbitError) {
          logger.error(`Erro ao publicar mensagem de invalidação de cache para companyId ${targetCompanyId}: ${rabbitError.message}`);
          Sentry.captureException(rabbitError);
        }
      }
    }

    whatsapp.greetingMediaAttachment = null
    await whatsapp.save();
    return res.send({ message: "Arquivo excluído" });
  } catch (err: any) {
    throw new AppError(err.message);
  }
};