import express from "express";

import * as ApiGroupController from "../../controllers/ApiGroupController";
import tokenAuth from "../../middleware/tokenAuth";

const apiGroupRoutes = express.Router();

/**
 * @swagger
 * /api/groups:
 *   post:
 *     summary: Criar novo grupo
 *     description: |
 *       Cria um novo grupo do WhatsApp com participantes especificados.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateGroupRequest'
 *           examples:
 *             exemplo_simples:
 *               summary: Criar grupo simples
 *               value:
 *                 subject: "Grupo de Teste"
 *                 participants: ["5585999999999", "5585888888888"]
 *             exemplo_completo:
 *               summary: Criar grupo com descrição
 *               value:
 *                 subject: "Grupo de Teste"
 *                 participants: ["5585999999999", "5585888888888"]
 *                 description: "Grupo para testes da API"
 *             curl_example:
 *               summary: Exemplo cURL
 *               value: |
 *                 curl -X POST \
 *                   http://localhost:8080/api/groups \
 *                   -H 'Content-Type: application/json' \
 *                   -H 'Authorization: Bearer SEU_TOKEN' \
 *                   -d '{
 *                         "subject": "Grupo de Teste",
 *                         "participants": ["5585999999999"],
 *                         "description": "Grupo para testes"
 *                       }'
 *     responses:
 *       201:
 *         description: Grupo criado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateGroupResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Grupos não permitidos para esta instância
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
apiGroupRoutes.post("/groups", tokenAuth, ApiGroupController.createGroup);

/**
 * @swagger
 * /api/groups:
 *   get:
 *     summary: Listar grupos
 *     description: |
 *       Lista todos os grupos dos quais o usuário participa na instância WhatsApp especificada.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Número máximo de grupos a retornar
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Offset para paginação
 *     responses:
 *       200:
 *         description: Lista de grupos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ListGroupsResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
apiGroupRoutes.get("/groups", tokenAuth, ApiGroupController.listGroups);

/**
 * @swagger
 * /api/groups/{groupId}:
 *   get:
 *     summary: Buscar grupo por JID
 *     description: |
 *       Busca metadados de um grupo específico usando o JID do grupo.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ✅ **WhatsMeow:** Suportado (via getGroupMetadata)
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *         example: "120363404845642390"
 *     responses:
 *       200:
 *         description: Metadados do grupo
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/GroupMetadata'
 *                     - type: object
 *                       properties:
 *                         originalId:
 *                           type: string
 *                           description: ID original fornecido
 *                         groupId:
 *                           type: string
 *                           description: JID completo do grupo
 *       404:
 *         description: Grupo não encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
apiGroupRoutes.get("/groups/:groupId", tokenAuth, ApiGroupController.getGroupMetadata);

/**
 * @swagger
 * /api/groups/{groupId}/members:
 *   get:
 *     summary: Obter membros do grupo
 *     description: |
 *       Retorna a lista de membros de um grupo específico.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ✅ **WhatsMeow:** Suportado (via getGroupMetadata)
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     responses:
 *       200:
 *         description: Lista de membros do grupo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GroupMembersResponse'
 *       404:
 *         description: Grupo não encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
apiGroupRoutes.get("/groups/:groupId/members", tokenAuth, ApiGroupController.getGroupMembers);

/**
 * @swagger
 * /api/groups/{groupId}/members:
 *   put:
 *     summary: Gerenciar membros do grupo
 *     description: |
 *       Adiciona, remove, promove ou rebaixa membros de um grupo.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateGroupMembersRequest'
 *           examples:
 *             adicionar_membros:
 *               summary: Adicionar membros
 *               value:
 *                 action: "add"
 *                 participants: ["5585999999999", "5585888888888"]
 *             remover_membros:
 *               summary: Remover membros
 *               value:
 *                 action: "remove"
 *                 participants: ["5585999999999"]
 *             promover_admin:
 *               summary: Promover a admin
 *               value:
 *                 action: "promote"
 *                 participants: ["5585999999999"]
 *             curl_example:
 *               summary: Exemplo cURL
 *               value: |
 *                 curl -X PUT \
 *                   http://localhost:8080/api/groups/120363404845642390/members \
 *                   -H 'Content-Type: application/json' \
 *                   -H 'Authorization: Bearer SEU_TOKEN' \
 *                   -d '{
 *                         "action": "add",
 *                         "participants": ["5585999999999"]
 *                       }'
 *     responses:
 *       200:
 *         description: Operação executada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UpdateGroupMembersResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Não autorizado (não é admin do grupo)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
apiGroupRoutes.put("/groups/:groupId/members", tokenAuth, ApiGroupController.updateGroupMembers);

/**
 * @swagger
 * /api/groups/{groupId}/subject:
 *   put:
 *     summary: Atualizar nome do grupo
 *     description: |
 *       Atualiza o nome (subject) de um grupo.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - subject
 *             properties:
 *               subject:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 255
 *                 description: Novo nome do grupo
 *                 example: "Grupo Atualizado"
 *     responses:
 *       200:
 *         description: Nome do grupo atualizado com sucesso
 *       400:
 *         description: Erro na validação dos dados
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Grupo não encontrado
 */
apiGroupRoutes.put("/groups/:groupId/subject", tokenAuth, ApiGroupController.updateGroupSubject);

/**
 * @swagger
 * /api/groups/{groupId}/description:
 *   put:
 *     summary: Atualizar descrição do grupo
 *     description: |
 *       Atualiza a descrição de um grupo.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *                 maxLength: 1024
 *                 description: Nova descrição do grupo (vazio para remover)
 *                 example: "Nova descrição do grupo"
 *     responses:
 *       200:
 *         description: Descrição do grupo atualizada com sucesso
 *       400:
 *         description: Erro na validação dos dados
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Grupo não encontrado
 */
apiGroupRoutes.put("/groups/:groupId/description", tokenAuth, ApiGroupController.updateGroupDescription);

/**
 * @swagger
 * /api/groups/{groupId}/invite-code:
 *   get:
 *     summary: Obter código de convite do grupo
 *     description: |
 *       Retorna o código de convite atual do grupo e a URL completa para compartilhamento.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     responses:
 *       200:
 *         description: Código de convite retornado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     groupId:
 *                       type: string
 *                     inviteCode:
 *                       type: string
 *                     inviteUrl:
 *                       type: string
 *                       example: "https://chat.whatsapp.com/ABC123XYZ"
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Grupo não encontrado
 */
apiGroupRoutes.get("/groups/:groupId/invite-code", tokenAuth, ApiGroupController.getGroupInviteCode);

/**
 * @swagger
 * /api/groups/{groupId}/revoke-invite:
 *   post:
 *     summary: Revogar código de convite do grupo
 *     description: |
 *       Revoga o código de convite atual do grupo e gera um novo.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     responses:
 *       200:
 *         description: Código de convite revogado e novo código gerado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     groupId:
 *                       type: string
 *                     newInviteCode:
 *                       type: string
 *                     newInviteUrl:
 *                       type: string
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Grupo não encontrado
 */
apiGroupRoutes.post("/groups/:groupId/revoke-invite", tokenAuth, ApiGroupController.revokeGroupInvite);

/**
 * @swagger
 * /api/groups/{groupId}/leave:
 *   delete:
 *     summary: Sair do grupo
 *     description: |
 *       Faz o bot sair do grupo especificado.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do grupo (número puro ou JID completo)
 *     responses:
 *       200:
 *         description: Saída do grupo realizada com sucesso
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         description: Grupo não encontrado
 */
apiGroupRoutes.delete("/groups/:groupId/leave", tokenAuth, ApiGroupController.leaveGroup);

/**
 * @swagger
 * /api/groups/find-by-invite/{inviteCode}:
 *   get:
 *     summary: Buscar grupo por código de convite
 *     description: |
 *       Busca informações de um grupo usando apenas o código de convite, sem precisar estar no grupo.
 *       Útil para visualizar informações do grupo antes de entrar.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: inviteCode
 *         required: true
 *         schema:
 *           type: string
 *         description: Código de convite do grupo (extraído da URL https://chat.whatsapp.com/CODE)
 *         example: "ABC123XYZ"
 *     responses:
 *       200:
 *         description: Informações do grupo encontrado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   allOf:
 *                     - $ref: '#/components/schemas/GroupMetadata'
 *                     - type: object
 *                       properties:
 *                         inviteCode:
 *                           type: string
 *                           description: Código de convite usado na busca
 *       400:
 *         description: Código de convite inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Grupo não encontrado ou código de convite inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
apiGroupRoutes.get("/groups/find-by-invite/:inviteCode", tokenAuth, ApiGroupController.findGroupByInviteCode);

export default apiGroupRoutes;

