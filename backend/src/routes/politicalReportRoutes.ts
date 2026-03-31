import express from "express";
import isAuth from "../middleware/isAuth";
import * as PoliticalReportController from "../controllers/PoliticalReportController";

const politicalReportRoutes = express.Router();

politicalReportRoutes.get(
  "/political-reports/dashboard",
  isAuth,
  PoliticalReportController.dashboard
);

export default politicalReportRoutes;
