import express from "express";

import * as ApiController from "../../controllers/ApiController";
import tokenAuth from "../../middleware/tokenAuth";

const apiContactTagRoutes = express.Router();

/**
 * @swagger
 * /api/contacts/addTag:
 *   post:
 *     summary: Adicionar tag ao contato
 *     description: Adiciona uma tag a um contato específico usando o número do contato
 *     tags:
 *       - Contatos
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
 *         description: Tag adicionada ao contato com sucesso
 */
apiContactTagRoutes.post("/contacts/addTag", tokenAuth, ApiController.addTag);

export default apiContactTagRoutes;

