import express from "express";
import * as ExternalConnectionController from "../../controllers/api/ExternalConnectionController";
import tokenAuth from "../../middleware/tokenAuth";

const apiExternalConnectionRoutes = express.Router();

// POST /api/external/connections - Criar nova conexão (Token Master)
apiExternalConnectionRoutes.post(
  "/external/connections",
  tokenAuth,
  ExternalConnectionController.createConnection
);

// GET /api/external/connections - Listar conexões (Token Master)
apiExternalConnectionRoutes.get(
  "/external/connections",
  tokenAuth,
  ExternalConnectionController.listConnections
);

// POST /api/external/connections/start - Iniciar sessão (Token da Conexão)
apiExternalConnectionRoutes.post(
  "/external/connections/start",
  tokenAuth,
  ExternalConnectionController.startSession
);

// GET /api/external/connections/qrcode - Obter QR Code (Token da Conexão)
apiExternalConnectionRoutes.get(
  "/external/connections/qrcode",
  tokenAuth,
  ExternalConnectionController.getQrCode
);

// GET /api/external/connections/status - Verificar status (Token da Conexão)
apiExternalConnectionRoutes.get(
  "/external/connections/status",
  tokenAuth,
  ExternalConnectionController.getStatus
);

// POST /api/external/connections/disconnect - Desconectar (Token da Conexão)
apiExternalConnectionRoutes.post(
  "/external/connections/disconnect",
  tokenAuth,
  ExternalConnectionController.disconnectSession
);

// DELETE /api/external/connections/:connectionId - Deletar conexão (Token Master)
apiExternalConnectionRoutes.delete(
  "/external/connections/:connectionId",
  tokenAuth,
  ExternalConnectionController.deleteConnection
);

export default apiExternalConnectionRoutes;
