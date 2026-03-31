import express from "express";
import embedAuth from "../middleware/embedAuth";
import * as EmbedController from "../controllers/EmbedController";

const embedRoutes = express.Router();

embedRoutes.get("/embed/chat", embedAuth, EmbedController.chat);

export default embedRoutes;
