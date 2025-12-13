import express from "express";

import * as ApiController from "../../controllers/ApiController";
import tokenAuth from "../../middleware/tokenAuth";

const apiTicketRoutes = express.Router();

/**
 * @swagger
 * /api/tickets/changeQueue:
 *   post:
 *     summary: Alterar fila do ticket
 *     description: Altera a fila de atendimento de um ticket ativo usando o número do contato
 *     tags:
 *       - Tickets
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - contactNumber
 *               - queueId
 *             properties:
 *               contactNumber:
 *                 type: string
 *                 pattern: '^\\d+$'
 *               queueId:
 *                 type: integer
 *               userId:
 *                 type: integer
 *               reason:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Fila do ticket alterada com sucesso
 */
apiTicketRoutes.post("/tickets/changeQueue", tokenAuth, ApiController.changeTicketQueue);

/**
 * @swagger
 * /api/tickets/addKanban:
 *   post:
 *     summary: Adicionar tag ao ticket
 *     description: Adiciona uma tag a um ticket ativo usando o número do contato
 *     tags:
 *       - Tickets
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - contactNumber
 *               - tagId
 *             properties:
 *               contactNumber:
 *                 type: string
 *                 pattern: '^\\d+$'
 *               tagId:
 *                 type: integer
 *               reason:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Tag adicionada ao ticket com sucesso
 */
apiTicketRoutes.post("/tickets/addKanban", tokenAuth, ApiController.addTicketTag);

export default apiTicketRoutes;

