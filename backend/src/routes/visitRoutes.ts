import express from "express";
import isAuth from "../middleware/isAuth";

import * as VisitController from "../controllers/VisitController";

const visitRoutes = express.Router();

visitRoutes.post("/visits", isAuth, VisitController.store);
visitRoutes.get("/visits", isAuth, VisitController.index);

export default visitRoutes;
