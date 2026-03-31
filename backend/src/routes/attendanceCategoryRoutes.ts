import express from "express";
import isAuth from "../middleware/isAuth";
import * as AttendanceCategoryController from "../controllers/AttendanceCategoryController";

const attendanceCategoryRoutes = express.Router();

attendanceCategoryRoutes.get("/attendance-categories", isAuth, AttendanceCategoryController.index);
attendanceCategoryRoutes.post("/attendance-categories", isAuth, AttendanceCategoryController.store);
attendanceCategoryRoutes.post("/attendance-categories/seed", isAuth, AttendanceCategoryController.seed);
attendanceCategoryRoutes.put("/attendance-categories/:id", isAuth, AttendanceCategoryController.update);
attendanceCategoryRoutes.delete("/attendance-categories/:id", isAuth, AttendanceCategoryController.remove);

export default attendanceCategoryRoutes;
