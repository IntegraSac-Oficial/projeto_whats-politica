import { Router } from "express";
import * as AsaasWebhookController from "../controllers/AsaasWebhookController";

const asaasWebhookRoutes = Router();

asaasWebhookRoutes.post("/asaas", AsaasWebhookController.handle);

export default asaasWebhookRoutes;
