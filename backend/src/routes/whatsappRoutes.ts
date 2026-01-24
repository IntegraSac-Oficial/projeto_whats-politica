import express from "express";
import isAuth from "../middleware/isAuth";

import * as WhatsAppController from "../controllers/WhatsAppController";

import multer from "multer";
import uploadConfig from "../config/upload";
import { mediaUpload } from "../services/WhatsappService/uploadMediaAttachment";
import { deleteMedia } from "../services/WhatsappService/uploadMediaAttachment";

const upload = multer(uploadConfig);

const whatsappRoutes = express.Router();

whatsappRoutes.get("/whatsapp/", isAuth, WhatsAppController.index);
whatsappRoutes.get("/whatsapp/filter", isAuth, WhatsAppController.indexFilter);
whatsappRoutes.get("/whatsapp/all", isAuth, WhatsAppController.listAll);

whatsappRoutes.post("/whatsapp/", isAuth, WhatsAppController.store);
whatsappRoutes.post("/facebook/", isAuth, WhatsAppController.storeFacebook);
whatsappRoutes.get("/whatsapp/:whatsappId", isAuth, WhatsAppController.show);
whatsappRoutes.put("/whatsapp/:whatsappId", isAuth, WhatsAppController.update);
whatsappRoutes.delete(
  "/whatsapp/:whatsappId",
  isAuth,
  WhatsAppController.remove
);
whatsappRoutes.post(
  "/closedimported/:whatsappId",
  isAuth,
  WhatsAppController.closedTickets
);

whatsappRoutes.post("/whatsapp-restart/", isAuth, WhatsAppController.restart);
whatsappRoutes.post(
  "/whatsapp/:whatsappId/pause",
  isAuth,
  WhatsAppController.pause
);
whatsappRoutes.post(
  "/whatsapp/:whatsappId/resume",
  isAuth,
  WhatsAppController.resume
);
whatsappRoutes.post(
  "/whatsapp/:whatsappId/media-upload",
  isAuth,
  upload.array("file"),
  mediaUpload
);

whatsappRoutes.delete(
  "/whatsapp/:whatsappId/media-upload",
  isAuth,
  deleteMedia
);

whatsappRoutes.delete(
  "/whatsapp-admin/:whatsappId",
  isAuth,
  WhatsAppController.remove
);

whatsappRoutes.put(
  "/whatsapp-admin/:whatsappId",
  isAuth,
  WhatsAppController.updateAdmin
);

whatsappRoutes.get(
  "/whatsapp-admin/:whatsappId",
  isAuth,
  WhatsAppController.showAdmin
);

whatsappRoutes.post(
  "/stopimport/:whatsappId",
  isAuth,
  WhatsAppController.stopImport
);

whatsappRoutes.post(
  "/whatsapp/:whatsappId/force-start-import",
  isAuth,
  WhatsAppController.forceStartImport
);

// ========== META API ROUTES ==========

// OAuth - Iniciar conexão Meta
whatsappRoutes.post(
  "/whatsapp/:whatsappId/meta/connect",
  isAuth,
  WhatsAppController.connectMeta
);

// OAuth - Callback removido (agora usa endpoint fixo /meta/oauth/callback)
// Mantido apenas para compatibilidade, mas não será usado
// whatsappRoutes.get(
//   "/whatsapp/:whatsappId/meta/callback",
//   WhatsAppController.metaCallback
// );

// Listar WABAs disponíveis
whatsappRoutes.get(
  "/whatsapp/meta/wabas",
  isAuth,
  WhatsAppController.listMetaWabas
);

// Listar números de telefone de uma WABA
whatsappRoutes.get(
  "/whatsapp/meta/wabas/:wabaId/phones",
  isAuth,
  WhatsAppController.listMetaPhoneNumbers
);

// Configurar WhatsApp com credenciais Meta
whatsappRoutes.post(
  "/whatsapp/:whatsappId/meta/configure",
  isAuth,
  WhatsAppController.configureMetaApi
);

// Desconectar Meta API
whatsappRoutes.post(
  "/whatsapp/:whatsappId/meta/disconnect",
  isAuth,
  WhatsAppController.disconnectMeta
);

// Listar templates Meta
whatsappRoutes.get(
  "/whatsapp/:whatsappId/meta/templates",
  isAuth,
  WhatsAppController.listMetaTemplates
);

// Criar template Meta
whatsappRoutes.post(
  "/whatsapp/:whatsappId/meta/templates",
  isAuth,
  WhatsAppController.createMetaTemplate
);

// Deletar template Meta
whatsappRoutes.delete(
  "/whatsapp/:whatsappId/meta/templates/:templateName",
  isAuth,
  WhatsAppController.deleteMetaTemplate
);

export default whatsappRoutes;
