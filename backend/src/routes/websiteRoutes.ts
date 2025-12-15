import { Router } from "express";
import * as WebsiteController from "../controllers/WebsiteController";

const websiteRoutes = Router();

/**
 * @route POST /api/website/message
 * @desc Recebe mensagem do widget do website
 * @access Public (com API Key)
 */
websiteRoutes.post("/message", WebsiteController.receiveMessage);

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

export default websiteRoutes;

