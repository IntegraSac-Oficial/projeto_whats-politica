import express from "express";
import multer from "multer";
import uploadConfig from "../config/upload";

import * as ApiController from "../controllers/ApiController";
import tokenAuth from "../middleware/tokenAuth";

const upload = multer(uploadConfig);

const ApiRoutes = express.Router();

/**
 * @swagger
 * /api/messages/send:
 *   post:
 *     summary: Enviar mensagem via WhatsApp
 *     description: |
 *       Envia mensagens de texto ou mídia através do WhatsApp.
 *       
 *       ### Funcionalidades:
 *       - ✅ Envio de mensagens de texto
 *       - ✅ Envio de mídia (imagens, vídeos, documentos, áudios)
 *       - ✅ Assinatura automática de usuário
 *       - ✅ Fechamento automático de ticket
 *       - ✅ Modo sem registro no sistema
 *       - ✅ Delay configurável
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MessageRequest'
 *           examples:
 *             mensagem_simples:
 *               summary: Mensagem de texto simples
 *               value:
 *                 number: "5585999999999"
 *                 body: "Olá! Como posso ajudar você hoje?"
 *             mensagem_com_assinatura:
 *               summary: Mensagem com assinatura do usuário
 *               value:
 *                 number: "5585999999999"
 *                 body: "Sua solicitação foi processada com sucesso!"
 *                 userId: "123"
 *                 sendSignature: true
 *             mensagem_completa:
 *               summary: Mensagem completa com todos os parâmetros
 *               value:
 *                 number: "5585999999999"
 *                 body: "Olá! Esta é uma mensagem completa com todos os parâmetros disponíveis."
 *                 userId: "123"
 *                 queueId: "456"
 *                 sendSignature: true
 *                 closeTicket: false
 *                 noRegister: false
 *                 msdelay: 1000
 *                 whatsappId: 1
 *                 quotedMsg:
 *                   id: "msg_123456"
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - number
 *             properties:
 *               number:
 *                 type: string
 *                 pattern: '^\\d+$'
 *                 description: 'Número do destinatário no formato DDI+DDD+NÚMERO (apenas números)'
 *                 example: "5585999999999"
 *               body:
 *                 type: string
 *                 description: Legenda para a mídia ou conteúdo da mensagem (opcional)
 *                 example: "Confira este documento importante!"
 *               userId:
 *                 oneOf:
 *                   - type: string
 *                   - type: integer
 *                 description: ID do usuário/atendente (opcional). Aceita string ou número.
 *                 example: "123"
 *               queueId:
 *                 oneOf:
 *                   - type: string
 *                   - type: integer
 *                 description: ID da fila (opcional). Aceita string ou número.
 *                 example: "456"
 *               sendSignature:
 *                 type: boolean
 *                 description: Assinar mensagem com o nome do usuário (true/false)
 *                 example: false
 *               closeTicket:
 *                 type: boolean
 *                 description: Encerrar o ticket automaticamente após envio (true/false)
 *                 example: false
 *               medias:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Arquivos de mídia para envio (imagens, vídeos, documentos, áudios)
 *               msdelay:
 *                 type: integer
 *                 description: Delay em milissegundos antes do envio (opcional)
 *                 example: 1000
 *                 minimum: 0
 *     responses:
 *       200:
 *         description: Mensagem enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send", tokenAuth, upload.array("medias"), ApiController.index);

/**
 * @swagger
 * /api/messages/send/linkImage:
 *   post:
 *     summary: Enviar imagem via URL
 *     description: |
 *       Envia uma imagem através de uma URL diretamente pelo WhatsApp.
 *       
 *       ### Características:
 *       - 🖼️ Envio direto de imagens via URL
 *       - 📝 Suporte a legendas personalizadas
 *       - ⚡ Processamento rápido sem upload
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ImageLinkRequest'
 *           examples:
 *             imagem_com_legenda:
 *               summary: Imagem com legenda personalizada
 *               value:
 *                 number: "5585999999999"
 *                 url: "https://exemplo.com/imagem.jpg"
 *                 caption: "Confira esta promoção imperdível!"
 *     responses:
 *       200:
 *         description: Imagem enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação ou URL inválida
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
ApiRoutes.post("/send/linkImage", tokenAuth, ApiController.indexImage);

/**
 * @swagger
 * /api/messages/checkNumber:
 *   post:
 *     summary: Verificar se número existe no WhatsApp
 *     description: |
 *       Verifica se um número de telefone está registrado no WhatsApp.
 *       
 *       ### Funcionalidades:
 *       - ✅ Validação de números brasileiros e internacionais
 *       - ✅ Formatação automática para padrão WhatsApp
 *       - ✅ Detecção de grupos vs. números individuais
 *       - 📊 Contabilização de uso da API
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CheckNumberRequest'
 *           examples:
 *             numero_brasileiro:
 *               summary: Número brasileiro
 *               value:
 *                 number: "5585999999999"
 *     responses:
 *       200:
 *         description: Número verificado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CheckNumberResponse'
 *       400:
 *         description: Número não existe no WhatsApp
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 existsInWhatsapp:
 *                   type: boolean
 *                   example: false
 *                 number:
 *                   type: string
 *                   example: "5585999999999@s.whatsapp.net"
 *                 error:
 *                   type: string
 *                   example: "Not exists on Whatsapp"
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
ApiRoutes.post("/checkNumber", tokenAuth, ApiController.checkNumber);

/**
 * @swagger
 * /api/messages/send/status:
 *   post:
 *     summary: Enviar Status/Stories
 *     description: |
 *       Envia status/stories no WhatsApp com texto ou mídia.
 *       
 *       ### Características:
 *       - Status de texto com cores personalizadas
 *       - Status com mídia (imagem/vídeo)
 *       - Suportado por Baileys e WhatsMeow providers
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/StatusRequest'
 *           examples:
 *             status_texto:
 *               summary: Status de texto com cor personalizada
 *               value:
 *                 number: "5585999999999"
 *                 body: "Meu status de hoje!"
 *                 backgroundColor: "#FF5733"
 *                 font: 1
 *             status_midia:
 *               summary: Status com mídia
 *               value:
 *                 number: "5585999999999"
 *                 mediaUrl: "https://exemplo.com/imagem.jpg"
 *     responses:
 *       200:
 *         description: Status enviado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/status", tokenAuth, ApiController.sendStatus);

/**
 * @swagger
 * /api/messages/send/sticker:
 *   post:
 *     summary: Enviar Sticker
 *     description: |
 *       Envia stickers via URL ou Base64.
 *       
 *       ### Características:
 *       - Suporta envio via URL ou Base64
 *       - Formato recomendado: WebP
 *       - Suportado por Baileys e WhatsMeow providers
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/StickerRequest'
 *           examples:
 *             sticker_url:
 *               summary: Sticker via URL
 *               value:
 *                 number: "5585999999999"
 *                 stickerUrl: "https://exemplo.com/sticker.webp"
 *             sticker_base64:
 *               summary: Sticker via Base64
 *               value:
 *                 number: "5585999999999"
 *                 stickerBase64: "data:image/webp;base64,UklGRiQAAABXRUJQVlA4..."
 *     responses:
 *       200:
 *         description: Sticker enviado com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/sticker", tokenAuth, ApiController.sendSticker);

/**
 * @swagger
 * /api/messages/send/location:
 *   post:
 *     summary: Enviar Localização
 *     description: |
 *       Envia localização geográfica com coordenadas.
 *       
 *       ### Características:
 *       - Coordenadas obrigatórias (latitude e longitude)
 *       - Nome e endereço opcionais
 *       - Suportado por Baileys e WhatsMeow providers
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LocationRequest'
 *           examples:
 *             localizacao_simples:
 *               summary: Localização com coordenadas
 *               value:
 *                 number: "5585999999999"
 *                 latitude: -3.7172
 *                 longitude: -38.5433
 *             localizacao_completa:
 *               summary: Localização com nome e endereço
 *               value:
 *                 number: "5585999999999"
 *                 latitude: -3.7172
 *                 longitude: -38.5433
 *                 name: "Minha Localização"
 *                 address: "Rua Exemplo, 123 - Fortaleza, CE"
 *     responses:
 *       200:
 *         description: Localização enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/location", tokenAuth, ApiController.sendLocation);

/**
 * @swagger
 * /api/messages/send/poll:
 *   post:
 *     summary: Enviar Enquete
 *     description: |
 *       Envia enquetes interativas com múltiplas opções de resposta.
 *       
 *       ### Características:
 *       - Mínimo de 2 opções, máximo de 12 opções
 *       - Permite definir quantas opções podem ser selecionadas
 *       - Suportado por Baileys e WhatsMeow providers
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PollRequest'
 *           examples:
 *             enquete_simples:
 *               summary: Enquete simples com seleção única
 *               value:
 *                 number: "5585999999999"
 *                 name: "Qual sua cor favorita?"
 *                 options: ["Vermelho", "Azul", "Verde", "Amarelo"]
 *                 selectableCount: 1
 *             enquete_multipla:
 *               summary: Enquete com múltiplas seleções
 *               value:
 *                 number: "5585999999999"
 *                 name: "Quais esportes você pratica?"
 *                 options: ["Futebol", "Basquete", "Natação", "Corrida", "Ciclismo"]
 *                 selectableCount: 2
 *     responses:
 *       200:
 *         description: Enquete enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/poll", tokenAuth, ApiController.sendPoll);

/**
 * @swagger
 * /api/messages/send/reaction:
 *   post:
 *     summary: Enviar Reação
 *     description: |
 *       Envia reações (emojis) para mensagens específicas.
 *       
 *       ### Características:
 *       - Permite reagir a mensagens com emojis
 *       - Para remover reação, envie string vazia
 *       - Suportado por Baileys e WhatsMeow providers
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - number
 *               - messageId
 *               - emoji
 *             properties:
 *               number:
 *                 type: string
 *                 pattern: '^\\d+$'
 *                 description: 'Número do destinatário no formato DDI+DDD+NÚMERO'
 *                 example: '5585999999999'
 *               messageId:
 *                 type: string
 *                 description: 'ID da mensagem a ser reagida'
 *                 example: 'false_5585999999999@s.whatsapp.net_ABCD123456789'
 *               emoji:
 *                 type: string
 *                 description: 'Emoji da reação (ou string vazia para remover)'
 *                 example: '👍'
 *           examples:
 *             reacao_simples:
 *               summary: Reação com emoji
 *               value:
 *                 number: "5585999999999"
 *                 messageId: "false_5585999999999@s.whatsapp.net_ABCD123456789"
 *                 emoji: "👍"
 *             remover_reacao:
 *               summary: Remover reação
 *               value:
 *                 number: "5585999999999"
 *                 messageId: "false_5585999999999@s.whatsapp.net_ABCD123456789"
 *                 emoji: ""
 *     responses:
 *       200:
 *         description: Reação enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/reaction", tokenAuth, ApiController.sendReaction);

/**
 * @swagger
 * /api/messages/send/buttons:
 *   post:
 *     summary: Enviar Mensagem com Botões Interativos
 *     description: |
 *       Envia mensagens com botões interativos de resposta rápida.
 *       
 *       ### Características:
 *       - Mínimo de 1 botão, máximo de 3 botões
 *       - Cada botão tem ID único e texto de exibição
 *       - Suportado por Baileys provider (WhatsMeow retorna NotImplemented)
 *       - Quando usando WhatsMeow, o sistema faz fallback automático para Baileys
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ButtonsRequest'
 *           examples:
 *             botoes_simples:
 *               summary: Mensagem com 2 botões
 *               value:
 *                 number: "5585999999999"
 *                 text: "Escolha uma opção:"
 *                 buttons:
 *                   - id: "btn_1"
 *                     displayText: "Sim"
 *                   - id: "btn_2"
 *                     displayText: "Não"
 *             botoes_completo:
 *               summary: Mensagem com 3 botões e rodapé
 *               value:
 *                 number: "5585999999999"
 *                 text: "Como podemos ajudar você hoje?"
 *                 footer: "Escolha uma das opções acima"
 *                 buttons:
 *                   - id: "btn_suporte"
 *                     displayText: "Suporte"
 *                   - id: "btn_vendas"
 *                     displayText: "Vendas"
 *                   - id: "btn_info"
 *                     displayText: "Informações"
 *     responses:
 *       200:
 *         description: Mensagem com botões enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       501:
 *         description: Funcionalidade não implementada (apenas com WhatsMeow provider)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/buttons", tokenAuth, ApiController.sendButtons);

/**
 * @swagger
 * /api/messages/send/list:
 *   post:
 *     summary: Enviar Mensagem com Lista Interativa
 *     description: |
 *       Envia mensagens com listas interativas de opções.
 *       
 *       ### Características:
 *       - Mínimo de 1 seção, máximo de 10 seções
 *       - Máximo de 10 linhas por seção
 *       - Cada linha pode ter título e descrição
 *       - Suportado por Baileys provider (WhatsMeow retorna NotImplemented)
 *       - Quando usando WhatsMeow, o sistema faz fallback automático para Baileys
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ListRequest'
 *           examples:
 *             lista_simples:
 *               summary: Lista com uma seção
 *               value:
 *                 number: "5585999999999"
 *                 text: "Selecione uma opção:"
 *                 buttonText: "Ver opções"
 *                 sections:
 *                   - title: "Categoria 1"
 *                     rows:
 *                       - id: "row_1"
 *                         title: "Opção 1"
 *                         description: "Descrição da opção 1"
 *                       - id: "row_2"
 *                         title: "Opção 2"
 *                         description: "Descrição da opção 2"
 *             lista_completa:
 *               summary: Lista com múltiplas seções
 *               value:
 *                 number: "5585999999999"
 *                 text: "Escolha uma opção do menu:"
 *                 buttonText: "Abrir Menu"
 *                 title: "Menu Principal"
 *                 footer: "Selecione uma opção"
 *                 sections:
 *                   - title: "Suporte"
 *                     rows:
 *                       - id: "support_1"
 *                         title: "Problemas Técnicos"
 *                         description: "Relatar problemas técnicos"
 *                       - id: "support_2"
 *                         title: "Dúvidas"
 *                         description: "Tirar dúvidas sobre o produto"
 *                   - title: "Vendas"
 *                     rows:
 *                       - id: "sales_1"
 *                         title: "Orçamento"
 *                         description: "Solicitar orçamento"
 *                       - id: "sales_2"
 *                         title: "Demonstração"
 *                         description: "Agendar demonstração"
 *     responses:
 *       200:
 *         description: Mensagem com lista enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       501:
 *         description: Funcionalidade não implementada (apenas com WhatsMeow provider)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/list", tokenAuth, ApiController.sendList);

/**
 * @swagger
 * /api/messages/send/typing:
 *   post:
 *     summary: Enviar status "Digitando" ou "Gravando áudio"
 *     description: |
 *       Envia presença de digitação ou gravação de áudio para um contato no WhatsApp.
 *       
 *       ### Características:
 *       - 💬 Simula "digitando..." no chat do contato
 *       - 🎙️ Simula "gravando áudio..." no chat do contato
 *       - ⏱️ Duração configurável (500ms a 25000ms)
 *       - ⏸️ Pausa automática após a duração especificada
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - number
 *             properties:
 *               number:
 *                 type: string
 *                 pattern: '^\d+$'
 *                 description: 'Número do destinatário no formato DDI+DDD+NÚMERO (apenas números)'
 *                 example: "5585999999999"
 *               duration:
 *                 type: integer
 *                 description: 'Duração em milissegundos (mín: 500, máx: 25000, padrão: 3000)'
 *                 minimum: 500
 *                 maximum: 25000
 *                 default: 3000
 *                 example: 5000
 *               presence:
 *                 type: string
 *                 enum: [composing, recording]
 *                 description: 'Tipo de presença: "composing" (digitando) ou "recording" (gravando áudio)'
 *                 default: composing
 *                 example: "composing"
 *           examples:
 *             digitando:
 *               summary: Enviar status digitando por 3 segundos
 *               value:
 *                 number: "5585999999999"
 *                 duration: 3000
 *                 presence: "composing"
 *             gravando_audio:
 *               summary: Enviar status gravando áudio por 5 segundos
 *               value:
 *                 number: "5585999999999"
 *                 duration: 5000
 *                 presence: "recording"
 *     responses:
 *       200:
 *         description: Presença enviada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "SUCCESS"
 *                 message:
 *                   type: string
 *                   example: "Presence 'composing' sent to 5585999999999 for 3000ms"
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 */
ApiRoutes.post("/send/typing", tokenAuth, ApiController.sendTyping);

/**
 * @swagger
 * /api/messages/send/read:
 *   post:
 *     summary: Marcar mensagens como lidas (✓✓ azul)
 *     description: |
 *       Marca todas as mensagens não lidas de um contato como lidas no WhatsApp (confirmação de visualização).
 *       
 *       ### Características:
 *       - ✅ Envia confirmação de leitura (✓✓ azul) no WhatsApp
 *       - 📊 Atualiza status de leitura no banco de dados
 *       - 🔄 Emite evento Socket.IO para atualizar o frontend
 *       - 📋 Retorna quantidade de mensagens marcadas como lidas
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - number
 *             properties:
 *               number:
 *                 type: string
 *                 pattern: '^\d+$'
 *                 description: 'Número do contato no formato DDI+DDD+NÚMERO (apenas números)'
 *                 example: "5585999999999"
 *           examples:
 *             marcar_lido:
 *               summary: Marcar mensagens como lidas
 *               value:
 *                 number: "5585999999999"
 *     responses:
 *       200:
 *         description: Mensagens marcadas como lidas com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "SUCCESS"
 *                 message:
 *                   type: string
 *                   example: "5 messages marked as read for 5585999999999"
 *                 data:
 *                   type: object
 *                   properties:
 *                     ticketId:
 *                       type: integer
 *                       example: 1234
 *                     messagesRead:
 *                       type: integer
 *                       example: 5
 *       400:
 *         description: Erro na validação dos dados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         $ref: '#/components/responses/ForbiddenError'
 *       404:
 *         description: Contato ou ticket não encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
ApiRoutes.post("/send/read", tokenAuth, ApiController.sendRead);

// Rotas de tickets e contacts movidas para arquivos separados:
// - /api/tickets/* -> api/apiTicketRoutes.ts
// - /api/contacts/* -> api/apiContactTagRoutes.ts

export default ApiRoutes;
