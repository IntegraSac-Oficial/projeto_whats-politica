import express from "express";
import * as ProductController from "../controllers/ProductController";
import isAuth from "../middleware/isAuth";

const productRoutes = express.Router();

productRoutes.get(
  "/products",
  isAuth,
  ProductController.index
);

// Rotas específicas devem vir ANTES de rotas com parâmetros dinâmicos
productRoutes.get(
  "/products/stats",
  isAuth,
  ProductController.stats
);

productRoutes.post(
  "/products/send-multiple",
  isAuth,
  ProductController.sendMultipleProducts
);

productRoutes.post(
  "/products/bulk-update",
  isAuth,
  ProductController.bulkUpdate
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

export default productRoutes;

