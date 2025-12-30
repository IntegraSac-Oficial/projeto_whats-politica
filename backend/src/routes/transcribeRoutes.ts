import { Router } from "express";

import * as TranscribeController from "../controllers/TranscribeController";
import isAuth from "../middleware/isAuth";

const transcribeRoutes = Router();

transcribeRoutes.post(
  "/transcribe",
  isAuth,
  TranscribeController.transcribeRoute
);

transcribeRoutes.post(
  "/transcribe/from-me",
  isAuth,
  TranscribeController.transcribeFromMeRoute
);

export default transcribeRoutes;


