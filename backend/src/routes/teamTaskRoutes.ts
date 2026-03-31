import express from "express";
import isAuth from "../middleware/isAuth";
import * as TeamTaskController from "../controllers/TeamTaskController";

const teamTaskRoutes = express.Router();

teamTaskRoutes.get(
  "/team-tasks",
  isAuth,
  TeamTaskController.index
);

// Static routes BEFORE :id to avoid conflicts
teamTaskRoutes.get(
  "/team-tasks/kpis",
  isAuth,
  TeamTaskController.kpis
);

teamTaskRoutes.get(
  "/team-tasks/dashboard",
  isAuth,
  TeamTaskController.dashboard
);

teamTaskRoutes.get(
  "/team-tasks/overdue-count",
  isAuth,
  TeamTaskController.overdueCount
);

teamTaskRoutes.get(
  "/team-tasks/:id",
  isAuth,
  TeamTaskController.show
);

teamTaskRoutes.post(
  "/team-tasks",
  isAuth,
  TeamTaskController.store
);

teamTaskRoutes.put(
  "/team-tasks/:id",
  isAuth,
  TeamTaskController.update
);

teamTaskRoutes.delete(
  "/team-tasks/:id",
  isAuth,
  TeamTaskController.remove
);

teamTaskRoutes.patch(
  "/team-tasks/:taskId/items/:itemId/toggle",
  isAuth,
  TeamTaskController.toggleItem
);

export default teamTaskRoutes;
