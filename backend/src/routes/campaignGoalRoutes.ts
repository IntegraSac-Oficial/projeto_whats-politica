import express from "express";
import isAuth from "../middleware/isAuth";
import * as CampaignGoalController from "../controllers/CampaignGoalController";

const campaignGoalRoutes = express.Router();

campaignGoalRoutes.get(
  "/campaign-goals",
  isAuth,
  CampaignGoalController.show
);

campaignGoalRoutes.post(
  "/campaign-goals",
  isAuth,
  CampaignGoalController.store
);

campaignGoalRoutes.put(
  "/campaign-goals/:id",
  isAuth,
  CampaignGoalController.update
);

export default campaignGoalRoutes;
