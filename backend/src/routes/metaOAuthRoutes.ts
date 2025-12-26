/**
 * Rotas para OAuth da Meta
 * IMPORTANTE: Endpoint fixo sem whatsappId (Facebook não aceita wildcards)
 */

import { Router } from "express";
import * as MetaOAuthCallbackController from "../controllers/MetaOAuthCallbackController";

const metaOAuthRoutes = Router();

// Callback OAuth fixo (sem whatsappId) - whatsappId vem no state
metaOAuthRoutes.get("/meta/oauth/callback", MetaOAuthCallbackController.metaOAuthCallback);
metaOAuthRoutes.post("/meta/oauth/callback", MetaOAuthCallbackController.metaOAuthCallback);

export default metaOAuthRoutes;

