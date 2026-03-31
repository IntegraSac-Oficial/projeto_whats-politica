import express from "express";
import multer from "multer";
import isAuth from "../middleware/isAuth";
import * as FinancialKPIController from "../controllers/FinancialKPIController";
import * as OFXController from "../controllers/OFXController";
import * as FinancialReportController from "../controllers/FinancialReportController";

const upload = multer({ storage: multer.memoryStorage() });

const financialRoutes = express.Router();

financialRoutes.get(
  "/financial/kpis",
  isAuth,
  FinancialKPIController.index
);

financialRoutes.post(
  "/financial/ofx",
  isAuth,
  upload.single("file"),
  OFXController.upload
);

financialRoutes.get(
  "/financial/report",
  isAuth,
  FinancialReportController.generatePDF
);

export default financialRoutes;
