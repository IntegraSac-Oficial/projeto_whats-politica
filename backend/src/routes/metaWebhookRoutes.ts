/**
 * Rotas para webhooks da Meta WhatsApp Cloud API
 * IMPORTANTE: Estas rotas devem ser registradas ANTES do middleware de autenticação
 */

import { Router } from "express";
import MetaWebhookController from "../controllers/MetaWebhookController";

const metaWebhookRoutes = Router();

// Rota de verificação (GET) - Meta chama para validar webhook
metaWebhookRoutes.get("/meta", MetaWebhookController.verify);

// Rota de recebimento (POST) - Meta envia eventos
metaWebhookRoutes.post("/meta", MetaWebhookController.receive);

// Rotas alternativas por instância (se necessário)
metaWebhookRoutes.get("/meta/:whatsappId", MetaWebhookController.verify);
metaWebhookRoutes.post("/meta/:whatsappId", MetaWebhookController.receive);

export default metaWebhookRoutes;



















