import express from "express";
import isAuth from "../middleware/isAuth";
import uploadConfig from "../config/upload";

import * as ContactListController from "../controllers/ContactListController";
import multer from "multer";

const routes = express.Router();

const upload = multer(uploadConfig);

// IMPORTANTE: Rotas específicas DEVEM vir ANTES das rotas com :id
// Listagem e rotas específicas
routes.get("/contact-lists/list", isAuth, ContactListController.findList);
routes.get("/contact-lists/contacts-for-import", isAuth, ContactListController.listContactsForImport);
routes.post("/contact-lists/dynamic", isAuth, ContactListController.createDynamic);
routes.get("/contact-lists", isAuth, ContactListController.index);
routes.post("/contact-lists", isAuth, ContactListController.store);

// Rotas com :id (devem vir depois das rotas específicas)
routes.get("/contact-lists/:id", isAuth, ContactListController.show);
routes.put("/contact-lists/:id", isAuth, ContactListController.update);
routes.delete("/contact-lists/:id", isAuth, ContactListController.remove);
routes.post("/contact-lists/:id/upload", isAuth, upload.array("file"), ContactListController.upload);
routes.post("/contact-lists/:id/import-contacts", isAuth, ContactListController.importFromContacts);
routes.post("/contact-lists/:id/duplicate", isAuth, ContactListController.duplicate);
routes.post("/contact-lists/:id/merge", isAuth, ContactListController.merge);
routes.post("/contact-lists/:id/remove-duplicates", isAuth, ContactListController.removeDuplicates);
routes.post("/contact-lists/:id/sync", isAuth, ContactListController.syncDynamic);

export default routes;
