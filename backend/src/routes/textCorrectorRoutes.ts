import { Router } from "express";

import * as TextCorrectorController from "../controllers/TextCorrectorController";
import isAuth from "../middleware/isAuth";

const textCorrectorRoutes = Router();

textCorrectorRoutes.post(
  "/text-corrector",
  isAuth,
  TextCorrectorController.correctRoute
);

export default textCorrectorRoutes;

