import express from "express";
import isAuth from "../middleware/isAuth";

import * as SmtpTestController from "../controllers/SmtpTestController";

const smtpRoutes = express.Router();

smtpRoutes.post("/smtp/test", isAuth, SmtpTestController.testSmtpConnection);

export default smtpRoutes;
