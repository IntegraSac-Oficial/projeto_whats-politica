import express from "express";
import isAuth from "../middleware/isAuth";

import * as ChamadoController from "../controllers/ChamadoController";

const chamadoRoutes = express.Router();

chamadoRoutes.post("/chamados", isAuth, ChamadoController.store);
chamadoRoutes.get("/chamados", isAuth, ChamadoController.index);
chamadoRoutes.get("/chamados/:id", isAuth, ChamadoController.show);
chamadoRoutes.put("/chamados/:id", isAuth, ChamadoController.update);
chamadoRoutes.delete("/chamados/:id", isAuth, ChamadoController.remove);

export default chamadoRoutes;
