import express from "express";
import isAuth from "../middleware/isAuth";
import * as CampaignTemplateController from "../controllers/CampaignTemplateController";

const routes = express.Router();

routes.get("/campaign-templates", isAuth, CampaignTemplateController.index);
routes.get("/campaign-templates/:id", isAuth, CampaignTemplateController.show);
routes.post("/campaign-templates/from-campaign", isAuth, CampaignTemplateController.createFromCampaign);
routes.post("/campaign-templates/:id/create-campaign", isAuth, CampaignTemplateController.createCampaign);
routes.put("/campaign-templates/:id", isAuth, CampaignTemplateController.update);
routes.delete("/campaign-templates/:id", isAuth, CampaignTemplateController.remove);

export default routes;

