import express from "express";
import isAuth from "../middleware/isAuth";
import * as PoliticalEventController from "../controllers/PoliticalEventController";

const politicalEventRoutes = express.Router();

politicalEventRoutes.get(
  "/political-events",
  isAuth,
  PoliticalEventController.index
);

politicalEventRoutes.get(
  "/political-events/upcoming",
  isAuth,
  PoliticalEventController.upcoming
);

politicalEventRoutes.get(
  "/political-events/:id",
  isAuth,
  PoliticalEventController.show
);

politicalEventRoutes.post(
  "/political-events",
  isAuth,
  PoliticalEventController.store
);

politicalEventRoutes.put(
  "/political-events/:id",
  isAuth,
  PoliticalEventController.update
);

politicalEventRoutes.delete(
  "/political-events/:id",
  isAuth,
  PoliticalEventController.remove
);

export default politicalEventRoutes;
