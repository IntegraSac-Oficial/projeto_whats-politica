import express from "express";
import multer from "multer";
import * as ProductController from "../controllers/ProductController";
import isAuth from "../middleware/isAuth";
import uploadConfig from "../config/upload";

const productRoutes = express.Router();
const upload = multer(uploadConfig);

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

productRoutes.post(
  "/products/:id/image",
  isAuth,
  upload.single("image"),
  ProductController.uploadImage
);

export default productRoutes;

