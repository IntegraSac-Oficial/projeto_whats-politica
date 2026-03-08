import { Router } from "express";
import isAuth from "../middleware/isAuth";
import isSuper from "../middleware/isSuper";

import * as GatewaySettingsController from "../controllers/GatewaySettingsController";

const gatewaySettingsRoutes = Router();

gatewaySettingsRoutes.get("/gateway-settings", isAuth, isSuper, GatewaySettingsController.show);
gatewaySettingsRoutes.put("/gateway-settings", isAuth, isSuper, GatewaySettingsController.update);
gatewaySettingsRoutes.post("/gateway-settings/validate", isAuth, isSuper, GatewaySettingsController.validate);

export default gatewaySettingsRoutes;
