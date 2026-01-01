import express from "express";
import * as PipelineController from "../controllers/PipelineController";
import isAuth from "../middleware/isAuth";
import checkPipelineAccess from "../middleware/checkPipelineAccess";

const pipelineRoutes = express.Router();

pipelineRoutes.get("/pipelines", isAuth, checkPipelineAccess, PipelineController.index);

pipelineRoutes.get("/pipelines/:pipelineId", isAuth, checkPipelineAccess, PipelineController.show);

pipelineRoutes.post("/pipelines", isAuth, checkPipelineAccess, PipelineController.store);

pipelineRoutes.put("/pipelines/:pipelineId", isAuth, checkPipelineAccess, PipelineController.update);

pipelineRoutes.delete(
  "/pipelines/:pipelineId",
  isAuth,
  checkPipelineAccess,
  PipelineController.remove
);

pipelineRoutes.get(
  "/pipelines/:pipelineId/stages",
  isAuth,
  checkPipelineAccess,
  PipelineController.stages
);

pipelineRoutes.post(
  "/pipelines/:pipelineId/stages",
  isAuth,
  checkPipelineAccess,
  require("../controllers/PipelineStageController").store
);

pipelineRoutes.put(
  "/pipelines/:pipelineId/stages/reorder",
  isAuth,
  checkPipelineAccess,
  PipelineController.reorderStages
);

pipelineRoutes.get(
  "/pipelines/:pipelineId/statistics",
  isAuth,
  checkPipelineAccess,
  PipelineController.statistics
);

export default pipelineRoutes;

