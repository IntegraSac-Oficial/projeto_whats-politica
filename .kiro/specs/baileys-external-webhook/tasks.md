# Tarefas de Implementação — Webhook Externo para Eventos Baileys

## Task 1: Migration — Adicionar campos de webhook ao QueueIntegrations

### Description
Criar migration Sequelize para adicionar os campos de webhook ao modelo `QueueIntegrations`.

### Files to Create
- `helpchatsV2/backend/src/database/migrations/20260320000001-add-webhook-fields-to-QueueIntegrations.ts`

### Requirements Addressed
- Requisito 5 (Modelo de Dados e Migração)

### Acceptance Criteria
- [x] Migration adiciona os campos: `webhookUrl` (TEXT), `webhookSecret` (TEXT), `webhookActive` (BOOLEAN default false), `webhookEvents` (JSON), `webhookMediaMethod` (ENUM 'none','base64','url' default 'none'), `webhookMediaMaxSize` (INTEGER default 10485760), `webhookLastStatus` (INTEGER nullable), `webhookLastDispatchAt` (DATE nullable), `webhookDispatchLog` (JSON default [])
- [x] Migration compila sem erros (`npm run build`)
- [x] Migration executa sem erros (`npm run db:migrate`)

---

## Task 2: Atualizar modelo QueueIntegrations com campos de webhook

### Description
Adicionar as colunas de webhook ao modelo Sequelize `QueueIntegrations`.

### Files to Modify
- `helpchatsV2/backend/src/models/QueueIntegrations.ts`

### Requirements Addressed
- Requisito 5 (Modelo de Dados e Migração)

### Acceptance Criteria
- [x] Modelo contém todos os campos de webhook com tipos e defaults corretos
- [x] Compila sem erros

---

## Task 3: Criar MediaProcessingService

### Description
Criar serviço de processamento de mídia que baixa mídia via Baileys, converte áudio para MP3, e retorna como base64 ou URL temporária.

### Files to Create
- `helpchatsV2/backend/src/services/WebhookService/MediaProcessingService.ts`

### Requirements Addressed
- Requisito 3 (Processamento de Mídia para Webhook)

### Acceptance Criteria
- [x] Suporta método 'base64' (retorna mídia inline)
- [x] Suporta método 'url' (salva arquivo temporário, retorna URL de download)
- [x] Converte áudio (ogg/mpeg) para MP3 via ffmpeg
- [x] Respeita limite de tamanho máximo (`webhookMediaMaxSize`)
- [x] Retorna `mediaSkipped: true` se mídia exceder limite
- [x] Limpeza automática de arquivos temporários a cada 30 minutos (TTL 24h)
- [x] Compila sem erros

---

## Task 4: Criar rota de download de mídia temporária

### Description
Criar rota `GET /api/media/temp/:fileId` para download de mídias temporárias geradas pelo MediaProcessingService.

### Files to Create
- `helpchatsV2/backend/src/routes/mediaRoutes.ts`

### Files to Modify
- `helpchatsV2/backend/src/routes/index.ts` (registrar mediaRoutes)

### Requirements Addressed
- Requisito 3.5 (Rota de download de mídia temporária)

### Acceptance Criteria
- [x] Rota valida formato UUID do fileId
- [x] Rota verifica expiração do arquivo
- [x] Rota faz stream do arquivo com Content-Type correto
- [x] Rota registrada no index de rotas
- [x] Compila sem erros

---

## Task 5: Criar DispatchBaileysWebhookService

### Description
Criar o serviço principal de dispatch de webhooks com HMAC-SHA256, retry com backoff exponencial, e log de histórico.

### Files to Create
- `helpchatsV2/backend/src/services/WebhookService/DispatchBaileysWebhookService.ts`

### Requirements Addressed
- Requisito 2 (Dispatch de Eventos via Webhook)
- Requisito 6 (Segurança — HMAC-SHA256)

### Acceptance Criteria
- [x] Busca webhooks ativos para a empresa com o evento habilitado
- [x] Monta payload com event, data, timestamp, companyId, whatsappId
- [x] Assina payload com HMAC-SHA256 se `webhookSecret` configurado
- [x] Envia headers: Content-Type, User-Agent, X-Webhook-Signature, X-Webhook-Event, X-Webhook-Timestamp
- [x] Timeout de 10s por requisição
- [x] Retry com backoff exponencial (0s, 1s, 5s) — 3 tentativas
- [x] Dispatch assíncrono (fire-and-forget com try/catch)
- [x] Atualiza `webhookLastStatus`, `webhookLastDispatchAt`
- [x] Adiciona entrada ao `webhookDispatchLog` (circular, máx 50)
- [x] Enriquece payload de `messages.upsert` com dados do ticket (queueId, userId, tagIds)
- [x] Processa mídia se `webhookMediaMethod !== 'none'`
- [x] Compila sem erros

---

## Task 6: Inserir dispatch nos listeners do Baileys

### Description
Adicionar chamadas ao `DispatchBaileysWebhookService` nos pontos de captura de eventos do Baileys.

### Files to Modify
- `helpchatsV2/backend/src/services/WbotServices/wbotMessageListener.ts` (4 pontos: messages.upsert, messages.update, contacts.update, groups.update)
- `helpchatsV2/backend/src/libs/wbot.ts` (1 ponto: connection.update quando connection === "open")
- `helpchatsV2/backend/src/services/WbotServices/wbotMonitor.ts` (1 ponto: CB:call terminate)

### Requirements Addressed
- Requisito 2 (Dispatch de Eventos via Webhook)

### Acceptance Criteria
- [x] Dispatch em `messages.upsert` após `handleMessage` (com dados da mensagem)
- [x] Dispatch em `messages.update` (com key e update)
- [x] Dispatch em `contacts.update` (com dados do contato)
- [x] Dispatch em `groups.update` (com dados do grupo)
- [x] Dispatch em `connection.update` quando `connection === "open"` (com dados do whatsapp)
- [x] Dispatch em `CB:call` terminate (com dados da chamada)
- [x] Todos os dispatches envolvidos em `try/catch` para não afetar fluxo principal
- [x] Compila sem erros

---

## Task 7: Adicionar endpoint de teste de webhook

### Description
Adicionar método `testWebhook` ao `QueueIntegrationController` e rota correspondente.

### Files to Modify
- `helpchatsV2/backend/src/controllers/QueueIntegrationController.ts`
- `helpchatsV2/backend/src/routes/queueIntegrationRoutes.ts`

### Requirements Addressed
- Requisito 4.1 (Teste de Webhook)

### Acceptance Criteria
- [x] Endpoint `POST /queueIntegration/:integrationId/test-webhook`
- [x] Envia payload `webhook.test` para a URL configurada
- [x] Retorna `{ success, statusCode, responseTime, error? }`
- [x] Valida que a integração pertence à empresa do usuário
- [x] Compila sem erros

---

## Task 8: Atualizar services de Create/Update para suportar campos de webhook

### Description
Atualizar `CreateQueueIntegrationService` e `UpdateQueueIntegrationService` para aceitar e persistir os novos campos de webhook. Mascarar `webhookSecret` na resposta da API.

### Files to Modify
- `helpchatsV2/backend/src/services/QueueIntegrationServices/CreateQueueIntegrationService.ts`
- `helpchatsV2/backend/src/services/QueueIntegrationServices/UpdateQueueIntegrationService.ts`
- `helpchatsV2/backend/src/controllers/QueueIntegrationController.ts` (mascarar secret no show/index)

### Requirements Addressed
- Requisito 1 (Configuração de Webhook Externo)
- Requisito 6.4 (Mascarar webhookSecret na resposta)

### Acceptance Criteria
- [x] Create aceita campos de webhook (webhookUrl, webhookSecret, webhookActive, webhookEvents, webhookMediaMethod, webhookMediaMaxSize)
- [x] Update aceita campos de webhook
- [x] Validação de URL HTTP/HTTPS no webhookUrl
- [x] webhookSecret mascarado na resposta (apenas últimos 4 caracteres)
- [x] Compila sem erros

---

## Task 9: Frontend — Formulário de webhook na página de Integrações

### Description
Adicionar formulário de configuração de webhook na página de integrações do frontend-berry. Quando `type === "webhook"`, exibir campos específicos de webhook.

### Files to Create
- `helpchatsV2/frontend-berry/src/views/helpchat/integrations/WebhookForm.jsx`

### Files to Modify
- `helpchatsV2/frontend-berry/src/views/helpchat/integrations/index.jsx` (ou arquivo equivalente de integrações)

### Requirements Addressed
- Requisito 1 (Configuração de Webhook Externo)

### Acceptance Criteria
- [x] Formulário com campos: webhookUrl (TextField), webhookSecret (password), webhookActive (Switch), webhookEvents (checkboxes), webhookMediaMethod (Select), webhookMediaMaxSize (TextField numérico em MB)
- [x] Validação de URL no frontend
- [x] Opção de tipo "Webhook" no seletor de tipo de integração
- [x] Compila sem erros

---

## Task 10: Frontend — Botão "Testar Webhook" e histórico de dispatches

### Description
Adicionar botão de teste de webhook e seção de histórico de dispatches no formulário de webhook.

### Files to Modify
- `helpchatsV2/frontend-berry/src/views/helpchat/integrations/WebhookForm.jsx`

### Requirements Addressed
- Requisito 4 (Teste e Monitoramento de Webhook)

### Acceptance Criteria
- [x] Botão "Testar Webhook" que chama endpoint de teste e exibe resultado (sucesso/falha, status HTTP, tempo de resposta)
- [x] Seção de histórico com tabela dos últimos dispatches (timestamp, evento, status, tempo)
- [x] Indicador visual (Chip verde/vermelho/cinza) do último status na lista de integrações
- [x] Compila sem erros

---

## Task 11: Build e migração

### Description
Compilar o backend e executar a migração para aplicar os novos campos.

### Commands
```bash
cd helpchatsV2/backend && npm run build
cd helpchatsV2/backend && npm run db:migrate
```

### Acceptance Criteria
- [x] `npm run build` compila sem erros
- [x] `npm run db:migrate` executa sem erros
- [x] Campos de webhook presentes na tabela QueueIntegrations

---

## Task 12*: Testes de propriedade (opcional)

### Description
Testes de propriedade para validar corretude do dispatch, HMAC, retry, filtragem de eventos e log circular.

### Files to Create
- `helpchatsV2/backend/src/__tests__/webhookDispatch.test.ts`

### Requirements Addressed
- Propriedades 1-6 do design

### Acceptance Criteria
- [ ] Teste: dispatch não bloqueia processamento de mensagens
- [ ] Teste: filtragem correta de eventos
- [ ] Teste: assinatura HMAC válida
- [ ] Teste: retry respeita backoff
- [ ] Teste: mídia processada corretamente
- [ ] Teste: log circular de dispatches (máx 50)
