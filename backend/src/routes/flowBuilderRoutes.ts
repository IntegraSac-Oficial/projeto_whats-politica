import express from "express";
import isAuth from "../middleware/isAuth";

import * as FlowBuilderController from "../controllers/FlowBuilderController";

const flowBuilderRoutes = express.Router();

// List all flowbuilders
flowBuilderRoutes.get("/flowbuilder", isAuth, FlowBuilderController.index);

// Create a new flowbuilder (initial creation with name only)
flowBuilderRoutes.post("/flowbuilder", isAuth, FlowBuilderController.store);

// Get flowbuilder by ID (simplified - used for variables hook)
flowBuilderRoutes.get("/flowbuilder/:id", isAuth, FlowBuilderController.show);

// Get flow details (GET /flowbuilder/flow/:id)
flowBuilderRoutes.get("/flowbuilder/flow/:id", isAuth, FlowBuilderController.showFlow);

// Get full flow details (GET /flowbuilder/flow/full/:id)
flowBuilderRoutes.get("/flowbuilder/flow/full/:id", isAuth, FlowBuilderController.showFlowFull);

// Save/Update flow (POST /flowbuilder/flow)
flowBuilderRoutes.post("/flowbuilder/flow", isAuth, FlowBuilderController.saveFlow);

// Update flowbuilder
flowBuilderRoutes.put("/flowbuilder/:id", isAuth, FlowBuilderController.update);

// Delete flowbuilder
flowBuilderRoutes.delete("/flowbuilder/:id", isAuth, FlowBuilderController.remove);

// Duplicate flowbuilder
flowBuilderRoutes.post("/flowbuilder/duplicate", isAuth, FlowBuilderController.duplicate);

// Test HTTP request
flowBuilderRoutes.post("/flowbuilder/test/http", isAuth, FlowBuilderController.testHttp);

// Test SQL query
flowBuilderRoutes.post("/flowbuilder/test/sql", isAuth, FlowBuilderController.testSql);

// Test agendamento request
flowBuilderRoutes.post("/flowbuilder/test/agendamento", isAuth, FlowBuilderController.testAgendamento);

// Test grupo request
flowBuilderRoutes.post("/flowbuilder/test/grupo", isAuth, FlowBuilderController.testGrupo);

// Test IA Agent
flowBuilderRoutes.post("/flowbuilder/test-ia-agent", isAuth, FlowBuilderController.testIAAgent);

// Test Classifier
flowBuilderRoutes.post("/flowbuilder/test/classifier", isAuth, FlowBuilderController.testClassifier);

// Fix flow nodes - corrige nodes com type "custom" no banco
flowBuilderRoutes.post("/flowbuilder/:flowId/fix-nodes", isAuth, FlowBuilderController.fixFlowNodes);

// Upload media content for flow nodes
import multer from "multer";
import uploadConfig from "../config/upload";
const upload = multer({
  ...uploadConfig,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max
});
flowBuilderRoutes.post("/flowbuilder/content", isAuth, upload.array("medias"), FlowBuilderController.uploadContent);

// Execute flowbuilder
flowBuilderRoutes.post("/flowbuilder/:id/execute", isAuth, FlowBuilderController.execute);

// Test flowbuilder
flowBuilderRoutes.post("/flowbuilder/:id/test", isAuth, FlowBuilderController.test);

// IA Agent Memory Management
flowBuilderRoutes.delete("/flowbuilder/ia-agent-memory/contact/:contactId", isAuth, FlowBuilderController.clearIAAgentMemoryByContact);
flowBuilderRoutes.get("/flowbuilder/ia-agent-memory/contact/:contactId", isAuth, FlowBuilderController.listIAAgentMemoryByContact);

export default flowBuilderRoutes;

