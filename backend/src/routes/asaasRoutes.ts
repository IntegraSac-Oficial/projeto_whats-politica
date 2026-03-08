import { Router } from "express";
import isAuth from "../middleware/isAuth";

import * as AsaasController from "../controllers/AsaasController";

const asaasRoutes = Router();

asaasRoutes.post("/asaas/payments", isAuth, AsaasController.createPayment);
asaasRoutes.get("/asaas/payments/:invoiceId", isAuth, AsaasController.getPaymentStatus);
asaasRoutes.post("/asaas/subscriptions", isAuth, AsaasController.createSubscription);
asaasRoutes.put("/asaas/subscriptions/:id", isAuth, AsaasController.updateSubscription);
asaasRoutes.delete("/asaas/subscriptions/:id", isAuth, AsaasController.cancelSubscription);

export default asaasRoutes;
