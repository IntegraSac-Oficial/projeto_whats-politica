import express from "express";
import * as PipelineStageController from "../controllers/PipelineStageController";
import isAuth from "../middleware/isAuth";
import checkPipelineAccess from "../middleware/checkPipelineAccess";

const pipelineStageRoutes = express.Router();

pipelineStageRoutes.get(
  "/pipeline-stages/contacts-count",
  isAuth,
  PipelineStageController.contactsCount
);

pipelineStageRoutes.get(
  "/stages/:stageId",
  isAuth,
  checkPipelineAccess,
  PipelineStageController.show
);

pipelineStageRoutes.put(
  "/stages/:stageId",
  isAuth,
  checkPipelineAccess,
  PipelineStageController.update
);

pipelineStageRoutes.delete(
  "/stages/:stageId",
  isAuth,
  checkPipelineAccess,
  PipelineStageController.remove
);

export default pipelineStageRoutes;

