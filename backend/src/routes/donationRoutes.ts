import express from "express";
import isAuth from "../middleware/isAuth";
import * as DonationController from "../controllers/DonationController";

const donationRoutes = express.Router();

donationRoutes.get(
  "/donations",
  isAuth,
  DonationController.index
);

donationRoutes.post(
  "/donations",
  isAuth,
  DonationController.store
);

donationRoutes.get(
  "/donations/:id",
  isAuth,
  DonationController.show
);

donationRoutes.put(
  "/donations/:id",
  isAuth,
  DonationController.update
);

donationRoutes.delete(
  "/donations/:id",
  isAuth,
  DonationController.remove
);

export default donationRoutes;
