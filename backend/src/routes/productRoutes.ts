import express from "express";
import * as ProductController from "../controllers/ProductController";
import isAuth from "../middleware/isAuth";

const productRoutes = express.Router();

productRoutes.get(
  "/products",
  isAuth,
  ProductController.index
);

productRoutes.get(
  "/products/:id",
  isAuth,
  ProductController.show
);

productRoutes.post(
  "/products",
  isAuth,
  ProductController.store
);

productRoutes.put(
  "/products/:id",
  isAuth,
  ProductController.update
);

productRoutes.delete(
  "/products/:id",
  isAuth,
  ProductController.remove
);

productRoutes.post(
  "/products/:id/toggle-availability",
  isAuth,
  ProductController.toggleAvailability
);

productRoutes.post(
  "/products/:id/toggle-highlight",
  isAuth,
  ProductController.toggleHighlight
);

productRoutes.post(
  "/products/:id/send",
  isAuth,
  ProductController.sendProduct
);

productRoutes.post(
  "/products/send-multiple",
  isAuth,
  ProductController.sendMultipleProducts
);

export default productRoutes;

