import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import uploadConfig from "../config/upload";
import * as WebsiteController from "../controllers/WebsiteController";
import Whatsapp from "../models/Whatsapp";

const websiteRoutes = Router();

// Middleware para buscar companyId antes do multer processar
const websiteUploadMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Buscar apiKey do header ou do body (multer ainda não processou o body)
    const apiKey = req.headers["x-api-key"] as string || req.query.apiKey as string;
    
    if (apiKey) {
      // Buscar whatsapp para obter companyId
      const whatsapp = await Whatsapp.findOne({
        where: {
          token: apiKey,
          channel: "website"
        }
      });
      
      if (whatsapp) {
        // Adicionar companyId ao req para o multer usar
        if (!req.user) {
          req.user = {} as any;
        }
        (req.user as any).companyId = whatsapp.companyId;
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

const upload = multer(uploadConfig);

/**
 * @route POST /api/website/message
 * @desc Recebe mensagem do widget do website (suporta texto e mídias)
 * @access Public (com API Key)
 */
websiteRoutes.post("/message", websiteUploadMiddleware, upload.array("media", 5), WebsiteController.receiveMessage);

/**
 * @route GET /api/website/status
 * @desc Verifica status da conexão website
 * @access Public (com API Key)
 */
websiteRoutes.get("/status", WebsiteController.getStatus);

/**
 * @route GET /api/website/messages/:ticketId
 * @desc Busca mensagens do ticket (para polling do widget)
 * @access Public (com API Key)
 */
websiteRoutes.get("/messages/:ticketId", WebsiteController.getMessages);

/**
 * @route POST /api/website/messages/:messageId/reaction
 * @desc Adiciona/remove reação em uma mensagem
 * @access Public (com API Key)
 */
websiteRoutes.post("/messages/:messageId/reaction", WebsiteController.addReaction);

export default websiteRoutes;

