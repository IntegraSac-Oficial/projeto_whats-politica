import express from "express";
import * as ProductCategoryController from "../controllers/ProductCategoryController";
import isAuth from "../middleware/isAuth";

const productCategoryRoutes = express.Router();

productCategoryRoutes.get(
  "/product-categories",
  isAuth,
  ProductCategoryController.index
);

productCategoryRoutes.get(
  "/product-categories/:id",
  isAuth,
  ProductCategoryController.show
);

productCategoryRoutes.post(
  "/product-categories",
  isAuth,
  ProductCategoryController.store
);

productCategoryRoutes.put(
  "/product-categories/:id",
  isAuth,
  ProductCategoryController.update
);

productCategoryRoutes.delete(
  "/product-categories/:id",
  isAuth,
  ProductCategoryController.remove
);

export default productCategoryRoutes;

