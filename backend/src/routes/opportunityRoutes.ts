import express from "express";
import * as OpportunityController from "../controllers/OpportunityController";
import isAuth from "../middleware/isAuth";
import checkPipelineAccess from "../middleware/checkPipelineAccess";

const opportunityRoutes = express.Router();

opportunityRoutes.get(
  "/opportunities",
  isAuth,
  checkPipelineAccess,
  OpportunityController.index
);

opportunityRoutes.get(
  "/opportunities/:opportunityId",
  isAuth,
  checkPipelineAccess,
  OpportunityController.show
);

opportunityRoutes.post(
  "/opportunities",
  isAuth,
  checkPipelineAccess,
  OpportunityController.store
);

// Criar oportunidade a partir de um ticket
opportunityRoutes.post(
  "/opportunities/from-ticket/:ticketId",
  isAuth,
  checkPipelineAccess,
  OpportunityController.storeFromTicket
);

opportunityRoutes.put(
  "/opportunities/:opportunityId",
  isAuth,
  checkPipelineAccess,
  OpportunityController.update
);

opportunityRoutes.put(
  "/opportunities/:opportunityId/stage",
  isAuth,
  checkPipelineAccess,
  OpportunityController.updateStage
);

opportunityRoutes.put(
  "/opportunities/:opportunityId/reorder",
  isAuth,
  checkPipelineAccess,
  OpportunityController.reorder
);

opportunityRoutes.delete(
  "/opportunities/:opportunityId",
  isAuth,
  checkPipelineAccess,
  OpportunityController.remove
);

opportunityRoutes.get(
  "/opportunities/:opportunityId/history",
  isAuth,
  checkPipelineAccess,
  OpportunityController.history
);

// Converter oportunidade em pedido
opportunityRoutes.post(
  "/opportunities/:opportunityId/convert-to-order",
  isAuth,
  checkPipelineAccess,
  OpportunityController.convertToOrder
);

export default opportunityRoutes;

