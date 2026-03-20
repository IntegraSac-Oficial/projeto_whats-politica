# Documento de Requisitos — Webhook Externo para Eventos Baileys

## Introdução

Esta funcionalidade permite que o helpchatsV2 emita eventos do Baileys (mensagens recebidas/enviadas, atualizações de status, conexão, etc.) via HTTP POST para URLs externas configuráveis. Isso possibilita integração com sistemas externos como n8n, Make, aplicações próprias, sem necessidade de alterar o código do helpchatsV2.

A implementação é inspirada no helpchats09-main (`DispatchBaileysWebhookService`) e na Evolution API, com melhorias de segurança, resiliência e observabilidade.

## Glossário

- **Sistema**: A aplicação helpchatsV2 (backend + frontend)
- **Webhook_Externo**: Configuração que define uma URL de destino, eventos habilitados e opções de mídia para receber eventos do Baileys via HTTP POST
- **Evento_Baileys**: Evento emitido pelo socket Baileys (messages.upsert, messages.update, contacts.update, groups.update, connection.update, call)
- **Payload**: Corpo JSON enviado via HTTP POST para a URL do webhook
- **Secret_Token**: Token HMAC-SHA256 usado para assinar o payload, permitindo que o destino valide a autenticidade
- **Integração**: Registro no modelo `QueueIntegrations` com `type = "webhook"` e campos de configuração de webhook
- **Superadmin**: Usuário com `super === true`
- **Admin**: Usuário com `profile = "admin"` dentro de uma empresa

## Melhorias em relação ao helpchats09

1. **Assinatura HMAC-SHA256** — Header `X-Webhook-Signature` com HMAC do payload, para o destino validar autenticidade (helpchats09 não tem)
2. **Retry com backoff exponencial** — 3 tentativas com delays de 1s, 5s, 15s em caso de falha (helpchats09 é fire-and-forget)
3. **Log de histórico** — Registro dos últimos dispatches (sucesso/falha) para debugging via API (helpchats09 não tem)
4. **Botão "Testar Webhook"** — Envia um evento de teste para validar a URL antes de ativar (helpchats09 não tem)
5. **Dispatch assíncrono via fila** — Usa BullMQ para não bloquear o processamento de mensagens (helpchats09 faz dispatch síncrono no handler)
6. **Campo `webhookUrl` dedicado** — Em vez de reutilizar `urlN8N` (confuso), usa campo próprio

## Requisitos

### Requisito 1: Configuração de Webhook Externo

**User Story:** Como admin, eu quero configurar uma URL de webhook para receber eventos do WhatsApp em tempo real, para que eu possa integrar com sistemas externos.

#### Critérios de Aceitação

1. WHEN o admin acessar a página de Integrações e criar uma nova integração do tipo "Webhook", THE Sistema SHALL exibir um formulário com os campos: nome, URL de destino, token secreto (opcional), eventos habilitados, e opções de mídia.
2. THE Sistema SHALL validar que a URL de destino é uma URL HTTP/HTTPS válida antes de salvar.
3. THE Sistema SHALL permitir selecionar quais eventos Baileys o webhook deve receber, com checkboxes para: `messages.upsert`, `messages.update`, `contacts.update`, `groups.update`, `connection.update`, `call`.
4. THE Sistema SHALL permitir configurar o método de entrega de mídia: "Nenhum" (sem mídia), "Base64" (inline no payload), ou "URL temporária" (link de download válido por 24h).
5. THE Sistema SHALL permitir configurar o tamanho máximo de mídia a processar (padrão 10MB).
6. THE Sistema SHALL permitir ativar/desativar o webhook sem excluir a configuração.
7. IF o admin informar um token secreto, THEN THE Sistema SHALL armazená-lo de forma segura e usá-lo para assinar os payloads via HMAC-SHA256.

### Requisito 2: Dispatch de Eventos via Webhook

**User Story:** Como sistema externo, eu quero receber eventos do WhatsApp via HTTP POST em tempo real, para que eu possa reagir a mensagens, atualizações de status e mudanças de conexão.

#### Critérios de Aceitação

1. WHEN um evento Baileys ocorrer (messages.upsert, messages.update, etc.), THE Sistema SHALL verificar se existem webhooks ativos para a empresa com aquele evento habilitado.
2. WHEN existirem webhooks ativos para o evento, THE Sistema SHALL enviar um HTTP POST para cada URL configurada com o payload do evento.
3. THE Sistema SHALL incluir no payload: tipo do evento, dados do evento, timestamp, companyId e whatsappId.
4. THE Sistema SHALL incluir o header `X-Webhook-Signature` com a assinatura HMAC-SHA256 do body usando o token secreto configurado (se houver).
5. THE Sistema SHALL incluir o header `User-Agent: HelpchatsV2-Webhook/1.0`.
6. THE Sistema SHALL usar timeout de 10 segundos para cada requisição HTTP.
7. IF a requisição falhar (timeout, erro de rede, status >= 400), THEN THE Sistema SHALL tentar novamente até 3 vezes com backoff exponencial (1s, 5s, 15s).
8. THE Sistema SHALL processar o dispatch de forma assíncrona para não bloquear o processamento de mensagens.
9. WHEN o evento for `messages.upsert`, THE Sistema SHALL enriquecer o payload com dados do ticket (queueId, userId, tagIds do contato).

### Requisito 3: Processamento de Mídia para Webhook

**User Story:** Como sistema externo, eu quero receber o conteúdo de mídia (imagens, áudios, vídeos, documentos) junto com o evento de mensagem, para que eu possa processar o conteúdo sem precisar acessar o WhatsApp.

#### Critérios de Aceitação

1. WHEN o método de mídia for "Base64" e a mensagem contiver mídia, THE Sistema SHALL baixar a mídia via Baileys, converter para base64 e incluir no campo `processedMedia` do payload.
2. WHEN o método de mídia for "URL temporária" e a mensagem contiver mídia, THE Sistema SHALL salvar a mídia em arquivo temporário e incluir uma URL de download no campo `processedMedia` do payload.
3. THE Sistema SHALL converter áudios (ogg/mpeg) para MP3 antes de incluir no payload.
4. IF o tamanho da mídia exceder o limite configurado, THEN THE Sistema SHALL omitir a mídia e incluir um campo `mediaSkipped: true` com o motivo.
5. THE Sistema SHALL expor uma rota `GET /api/media/temp/:fileId` para download de mídias temporárias, com validação de UUID e expiração de 24h.
6. THE Sistema SHALL limpar arquivos temporários expirados automaticamente a cada 30 minutos.

### Requisito 4: Teste e Monitoramento de Webhook

**User Story:** Como admin, eu quero testar meu webhook e ver o histórico de dispatches, para que eu possa validar a configuração e diagnosticar problemas.

#### Critérios de Aceitação

1. WHEN o admin clicar em "Testar Webhook", THE Sistema SHALL enviar um evento de teste (`webhook.test`) para a URL configurada e exibir o resultado (sucesso/falha + status HTTP + tempo de resposta).
2. THE Sistema SHALL registrar os últimos 50 dispatches por webhook (timestamp, evento, status HTTP, tempo de resposta, erro se houver).
3. WHEN o admin acessar os detalhes do webhook, THE Sistema SHALL exibir o histórico de dispatches recentes.
4. THE Sistema SHALL exibir um indicador visual (verde/vermelho) do último status de dispatch na lista de integrações.

### Requisito 5: Modelo de Dados e Migração

**User Story:** Como desenvolvedor, eu quero que os campos de webhook sejam adicionados ao modelo existente de integrações, para manter a consistência do sistema.

#### Critérios de Aceitação

1. THE Sistema SHALL adicionar os seguintes campos ao modelo `QueueIntegrations`: `webhookUrl` (TEXT), `webhookSecret` (TEXT), `webhookActive` (BOOLEAN default false), `webhookEvents` (JSON), `webhookMediaMethod` (ENUM: 'none', 'base64', 'url' default 'none'), `webhookMediaMaxSize` (INTEGER default 10485760), `webhookLastStatus` (INTEGER nullable), `webhookLastDispatchAt` (DATE nullable).
2. THE Sistema SHALL criar uma migration para adicionar esses campos.
3. THE Sistema SHALL usar o campo `webhookUrl` dedicado em vez de reutilizar `urlN8N`.

### Requisito 6: Segurança

**User Story:** Como admin, eu quero que meus webhooks sejam seguros, para que apenas o meu sistema possa validar que os eventos são legítimos.

#### Critérios de Aceitação

1. THE Sistema SHALL assinar cada payload com HMAC-SHA256 usando o `webhookSecret` configurado.
2. THE Sistema SHALL enviar a assinatura no header `X-Webhook-Signature` no formato `sha256=<hex_digest>`.
3. IF o webhook não tiver `webhookSecret` configurado, THEN THE Sistema SHALL enviar o payload sem o header de assinatura.
4. THE Sistema SHALL mascarar o `webhookSecret` na resposta da API (exibir apenas os últimos 4 caracteres).
5. THE Sistema SHALL validar que apenas admins da empresa podem criar/editar/excluir webhooks.
