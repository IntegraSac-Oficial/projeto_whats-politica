import express from "express";
import isAuth from "../middleware/isAuth";
import * as ExpenseController from "../controllers/ExpenseController";

const expenseRoutes = express.Router();

expenseRoutes.get(
  "/expenses",
  isAuth,
  ExpenseController.index
);

expenseRoutes.post(
  "/expenses",
  isAuth,
  ExpenseController.store
);

expenseRoutes.get(
  "/expenses/:id",
  isAuth,
  ExpenseController.show
);

expenseRoutes.put(
  "/expenses/:id",
  isAuth,
  ExpenseController.update
);

expenseRoutes.delete(
  "/expenses/:id",
  isAuth,
  ExpenseController.remove
);

export default expenseRoutes;
