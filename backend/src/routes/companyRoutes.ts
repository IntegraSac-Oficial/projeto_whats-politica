import express from "express";
import isAuth from "../middleware/isAuth";

import * as CompanyController from "../controllers/CompanyController";

const companyRoutes = express.Router();

companyRoutes.get("/companies/list", isAuth, CompanyController.list);
companyRoutes.get("/companies", isAuth, CompanyController.index);
companyRoutes.get("/companies/:id", isAuth, CompanyController.show);
companyRoutes.post("/companies", isAuth, CompanyController.store);
companyRoutes.put("/companies/:id", isAuth, CompanyController.update);
companyRoutes.put("/companies/:id/schedules", isAuth, CompanyController.updateSchedules);
companyRoutes.delete("/companies/:id", isAuth, CompanyController.remove);
companyRoutes.get("/companies/listPlan/:id", isAuth, CompanyController.listPlan);
companyRoutes.get("/companiesPlan", isAuth, CompanyController.indexPlan);
companyRoutes.get("/companies/:id/disk-usage", isAuth, CompanyController.getDiskUsage);
companyRoutes.post("/companies/:id/test-tts", isAuth, CompanyController.testTTS);
companyRoutes.post("/companies/:id/sync-asaas", isAuth, CompanyController.syncAsaas);
companyRoutes.post("/companies/:id/asaas-payment", isAuth, CompanyController.createAsaasPayment);
companyRoutes.post("/companies/:id/notify-expiring", isAuth, CompanyController.notifyExpiringOne);
companyRoutes.post("/companies/notify-expiring", isAuth, CompanyController.notifyExpiringAll);
export default companyRoutes;
