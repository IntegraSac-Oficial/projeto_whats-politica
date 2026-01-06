import express from "express";
import isAuth from "../middleware/isAuth";

import * as CampaignController from "../controllers/CampaignController";
import multer from "multer";
import uploadConfig from "../config/upload";

const upload = multer(uploadConfig);

const routes = express.Router();

routes.get("/campaigns/list", isAuth, CampaignController.findList);
routes.get("/campaigns", isAuth, CampaignController.index);
routes.get("/campaigns/preview", isAuth, CampaignController.preview);
routes.get("/campaigns/preview/multiple", isAuth, CampaignController.previewMultiple);
routes.get("/campaigns/:id", isAuth, CampaignController.show);
routes.get("/campaigns/:id/detailed", isAuth, CampaignController.showDetailed);
routes.get("/campaigns/:id/estimate", isAuth, CampaignController.estimate);
routes.get("/campaigns/:id/export", isAuth, CampaignController.exportReport);
routes.get("/campaigns/:id/failed", isAuth, CampaignController.listFailed);
routes.post("/campaigns/:id/resend", isAuth, CampaignController.resend);
routes.get("/campaigns/webhook", isAuth, CampaignController.getWebhook);
routes.post("/campaigns/webhook", isAuth, CampaignController.setWebhook);
routes.post("/campaigns", isAuth, CampaignController.store);
routes.put("/campaigns/:id", isAuth, CampaignController.update);
routes.delete("/campaigns/:id", isAuth, CampaignController.remove);
routes.post("/campaigns/:id/cancel", isAuth, CampaignController.cancel);
routes.post("/campaigns/:id/restart", isAuth, CampaignController.restart);
routes.post("/campaigns/:id/stop", isAuth, CampaignController.stop);
routes.post(
  "/campaigns/:id/media-upload",
  isAuth,
  upload.array("file"),
  CampaignController.mediaUpload
);
routes.delete(
  "/campaigns/:id/media-upload",
  isAuth,
  CampaignController.deleteMedia
);

export default routes;
