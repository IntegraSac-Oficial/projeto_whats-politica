import express from "express";
import * as OrderController from "../controllers/OrderController";
import isAuth from "../middleware/isAuth";

const orderRoutes = express.Router();

orderRoutes.get(
  "/orders",
  isAuth,
  OrderController.index
);

orderRoutes.get(
  "/orders/:id",
  isAuth,
  OrderController.show
);

orderRoutes.post(
  "/orders",
  isAuth,
  OrderController.store
);

orderRoutes.put(
  "/orders/:id/status",
  isAuth,
  OrderController.updateStatus
);

orderRoutes.put(
  "/orders/:orderId/stage",
  isAuth,
  OrderController.updateStage
);

orderRoutes.post(
  "/orders/:id/generate-voucher",
  isAuth,
  OrderController.generateVoucher
);

export default orderRoutes;

