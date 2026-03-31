import express from "express";
import isAuth from "../middleware/isAuth";

import * as ReportController from "../controllers/ReportController";

const reportRoutes = express.Router();

reportRoutes.get("/reports/productivity", isAuth, ReportController.productivity);
reportRoutes.get("/reports/productivity/:userId", isAuth, ReportController.productivityDrilldown);

export default reportRoutes;
