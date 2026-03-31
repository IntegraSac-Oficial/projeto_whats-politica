# Plano de Implementação: Integração SMTP de Email

## Visão Geral

Implementação incremental do sistema de envio de emails via SMTP por empresa, cobrindo: migrations, modelos, serviços backend, endpoint de teste, extensão do job de aniversário, processamento de campanhas por email, e componentes frontend (aba SMTP e extensão do formulário de campanha).

## Tarefas

- [x] 1. Migrations de banco de dados
  - [x] 1.1 Criar migration para colunas SMTP em CompaniesSettings
    - Criar arquivo `backend/src/database/migrations/20260501000001-add-smtp-columns-to-CompaniesSettings.ts`
    - Adicionar colunas: smtpHost, smtpPort (default "587"), smtpUser, smtpPass, smtpSecure (default "false"), smtpFromName, smtpFromEmail, smtpEnabled (default "false"), smtpNotificationsEnabled (default "false"), smtpBirthdayTemplate (TEXT), smtpRateLimitDelay (default "1000")
    - Incluir método `down` que remove todas as colunas adicionadas
    - _Requisitos: 11.1, 11.2, 11.3_

  - [x] 1.2 Criar migration para colunas de email no Campaign
    - Criar arquivo `backend/src/database/migrations/20260501000002-add-email-channel-to-Campaigns.ts`
    - Adicionar coluna `channel` (STRING, default "whatsapp") e `emailSubject` (STRING, nullable)
    - Incluir método `down` para rollback
    - _Requisitos: 12.1, 12.2_

- [x] 2. Atualização dos modelos Sequelize
  - [x] 2.1 Adicionar colunas SMTP ao modelo CompaniesSettings
    - Modificar `backend/src/models/CompaniesSettings.ts`
    - Adicionar propriedades: smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFromName, smtpFromEmail, smtpEnabled, smtpNotificationsEnabled, smtpBirthdayTemplate, smtpRateLimitDelay
    - Usar decorators `@Column` e `@Default` conforme padrão existente
    - _Requisitos: 1.1_

  - [x] 2.2 Adicionar colunas channel e emailSubject ao modelo Campaign
    - Modificar `backend/src/models/Campaign.ts`
    - Adicionar `channel` (default "whatsapp") e `emailSubject` (nullable)
    - _Requisitos: 12.3_

- [x] 3. Atualização dos serviços de CompaniesSettings
  - [x] 3.1 Adicionar colunas SMTP ao validColumns do UpdateCompanySettingsService
    - Modificar `backend/src/services/CompaniesSettings/UpdateCompanySettingService.ts`
    - Adicionar à lista validColumns: "smtpHost", "smtpPort", "smtpUser", "smtpPass", "smtpSecure", "smtpFromName", "smtpFromEmail", "smtpEnabled", "smtpNotificationsEnabled", "smtpBirthdayTemplate", "smtpRateLimitDelay"
    - _Requisitos: 1.5_

  - [x] 3.2 Adicionar smtpPass ao IsSensitiveCompanySetting
    - Modificar `backend/src/services/CompaniesSettings/IsSensitiveCompanySetting.ts`
    - Adicionar case `"smtpPass"` retornando `true`
    - _Requisitos: 1.3_

  - [x] 3.3 Adicionar descriptografia de smtpPass ao DecryptSensitiveSettingsOnCompanySettingsService
    - Modificar `backend/src/services/CompaniesSettings/DecryptSensitiveSettingsOnCompanySettingsService.ts`
    - Adicionar bloco de descriptografia para `smtpPass` seguindo o padrão existente das API keys
    - _Requisitos: 1.4_


- [x] 4. Checkpoint — Verificar migrations e modelos
  - Garantir que todas as migrations rodam sem erro, modelos compilam corretamente e os serviços de CompaniesSettings reconhecem as novas colunas. Perguntar ao usuário se há dúvidas.

- [x] 5. Refatorar o serviço SendMail para usar configurações SMTP do banco
  - [x] 5.1 Refatorar SendMail.ts com suporte a companyId
    - Modificar `backend/src/helpers/SendMail.ts`
    - Criar interface `SendMailOptions` com campos: companyId, to, subject, html
    - Criar interface `SmtpConfig` com campos: smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFromName, smtpFromEmail
    - Implementar função `getSmtpConfig(companyId)` que busca config SMTP do CompaniesSettings e descriptografa smtpPass via CryptoService
    - Refatorar `SendMail` para aceitar `SendMailOptions`, criar transporter nodemailer com config do banco
    - Se empresa não possuir config SMTP, logar erro e não enviar
    - Manter fallback para variáveis de ambiente em modo development
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 5.2 Escrever teste de propriedade para round-trip de configurações SMTP
    - **Propriedade 1: Round-trip de configurações SMTP**
    - **Valida: Requisitos 1.1, 1.2**

  - [ ]* 5.3 Escrever teste de propriedade para round-trip de criptografia de senha SMTP
    - **Propriedade 2: Round-trip de criptografia de senha SMTP**
    - **Valida: Requisitos 1.3, 1.4, 4.6**

- [x] 6. Endpoint de teste de conexão SMTP
  - [x] 6.1 Criar SmtpTestController
    - Criar arquivo `backend/src/controllers/SmtpTestController.ts`
    - Implementar `testSmtpConnection(req, res)` que busca config SMTP da empresa do usuário autenticado, cria transporter e envia email de teste para smtpFromEmail
    - Retornar `{ success: true, message: "..." }` ou `{ success: false, error: "..." }` com status 400 em caso de falha
    - _Requisitos: 3.2, 3.3, 3.4_

  - [x] 6.2 Criar rota SMTP e registrar no routes/index.ts
    - Criar arquivo `backend/src/routes/smtpRoutes.ts` com rota `POST /smtp/test` protegida por `isAuth`
    - Registrar `smtpRoutes` em `backend/src/routes/index.ts`
    - _Requisitos: 3.1, 3.2_

- [x] 7. Estender BirthdayNotificationJob para envio de email
  - [x] 7.1 Adicionar envio de email ao BirthdayNotificationJob
    - Modificar `backend/src/jobs/BirthdayNotificationJob.ts`
    - Após envio WhatsApp, verificar: `smtpNotificationsEnabled === "true"` (buscar de CompaniesSettings), contato possui campo `email` preenchido, e `smtpBirthdayTemplate` configurado
    - Se todas as condições atendidas, renderizar template com `renderTemplate()` e chamar `SendMail` com companyId
    - Em caso de sucesso, registrar nas observações do contato
    - Em caso de falha, logar erro e continuar processando
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 6.2, 6.3, 7.3, 7.4_

  - [ ]* 7.2 Escrever teste de propriedade para substituição de variáveis no template
    - **Propriedade 3: Substituição de variáveis no template de email**
    - **Valida: Requisitos 5.2, 7.3**

  - [ ]* 7.3 Escrever teste de propriedade para filtro de contatos por email
    - **Propriedade 5: Birthday job filtra contatos por presença de email**
    - **Valida: Requisito 5.1**

  - [ ]* 7.4 Escrever teste de propriedade para toggle de notificações
    - **Propriedade 6: Toggle de notificações controla envio de email**
    - **Valida: Requisitos 6.2, 6.3**

- [x] 8. Checkpoint — Verificar backend completo
  - Garantir que SendMail refatorado, endpoint de teste SMTP e BirthdayNotificationJob compilam e todos os testes passam. Perguntar ao usuário se há dúvidas.

- [x] 9. Processamento de campanhas de email
  - [x] 9.1 Estender processamento de campanha para canal email
    - Modificar `backend/src/queues.ts` — funções `handleProcessCampaign` e `handlePrepareContact`
    - Quando `campaign.channel === "email"`, ao invés de publicar no RabbitMQ para WhatsApp, chamar `SendMail` diretamente com companyId, email do contato, subject da campanha e corpo HTML
    - Filtrar apenas ContactListItem com campo `email` preenchido (ao invés de `isWhatsappValid`)
    - Aplicar `smtpRateLimitDelay` entre envios consecutivos via `await new Promise(resolve => setTimeout(resolve, delay))`
    - Atualizar `CampaignShipping.deliveredAt` em caso de sucesso, ou `error = true` e `errorMessage` em caso de falha
    - Chamar `verifyAndFinalizeCampaign` ao final
    - _Requisitos: 8.1, 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.3_

  - [x] 9.2 Adicionar validação de SMTP na criação de campanha de email
    - Modificar o serviço/controller de criação de campanha para validar que a empresa possui `smtpEnabled === "true"` e `smtpHost` preenchido quando `channel === "email"`
    - Retornar erro 400 se SMTP não estiver configurado
    - _Requisitos: 8.3_

  - [ ]* 9.3 Escrever teste de propriedade para validação SMTP em campanha
    - **Propriedade 7: Campanha de email exige SMTP válido**
    - **Valida: Requisito 8.3**

  - [ ]* 9.4 Escrever teste de propriedade para filtro de contatos em campanha
    - **Propriedade 8: Campanha de email envia apenas para contatos com email**
    - **Valida: Requisito 9.1**

  - [ ]* 9.5 Escrever teste de propriedade para atualização de CampaignShipping
    - **Propriedade 9: Sucesso de envio atualiza CampaignShipping corretamente**
    - **Valida: Requisito 9.2**

  - [ ]* 9.6 Escrever teste de propriedade para finalização de campanha
    - **Propriedade 10: Finalização de campanha após processamento completo**
    - **Valida: Requisito 9.4**

  - [ ]* 9.7 Escrever teste de propriedade para rate limiting
    - **Propriedade 11: Rate limiting impõe intervalo mínimo entre envios**
    - **Valida: Requisito 10.1**

- [x] 10. Checkpoint — Verificar processamento de campanhas
  - Garantir que campanhas de email são processadas corretamente, rate limiting funciona e CampaignShipping é atualizado. Perguntar ao usuário se há dúvidas.


- [x] 11. Frontend — Aba de configurações SMTP
  - [x] 11.1 Criar componente SmtpSettingsTab
    - Criar arquivo `frontend-berry/src/views/helpchat/settings/SmtpSettingsTab.jsx`
    - Implementar formulário com campos: Host SMTP (TextField), Porta (TextField), Usuário (TextField), Senha (TextField type=password), toggle TLS/SSL (Switch), Nome do Remetente (TextField), Email do Remetente (TextField)
    - Toggle "Ativar SMTP" (`smtpEnabled`)
    - Toggle "Ativar notificações por email" (`smtpNotificationsEnabled`)
    - Campo de rate limit delay (`smtpRateLimitDelay`)
    - Textarea para template HTML de aniversário (`smtpBirthdayTemplate`)
    - Botão "Testar Conexão" com loading state (CircularProgress) e desabilitação durante teste
    - Validação: Host obrigatório ao salvar — exibir mensagem de erro se vazio
    - Usar `api.put("/companySettings")` para salvar cada campo e `api.post("/smtp/test")` para testar conexão
    - Exibir Snackbar de sucesso/erro após teste de conexão
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.3, 3.4, 3.5, 6.1, 7.1, 7.2, 10.2, 10.4_

  - [ ]* 11.2 Escrever teste de propriedade para validação de Host SMTP obrigatório
    - **Propriedade 4: Validação de Host SMTP obrigatório**
    - **Valida: Requisito 2.5**

  - [x] 11.3 Integrar SmtpSettingsTab na página de configurações
    - Modificar `frontend-berry/src/views/helpchat/settings/index.jsx`
    - Importar `SmtpSettingsTab` e ícone de email (ex: `EmailTwoToneIcon`)
    - Adicionar nova aba "Email / SMTP" no componente `Tabs` com ícone
    - Adicionar `TabPanel` correspondente renderizando `SmtpSettingsTab` com props `settings` e `onChange`
    - _Requisitos: 2.1_

- [x] 12. Frontend — Extensão do formulário de campanha
  - [x] 12.1 Adicionar seleção de canal e campo de assunto ao formulário de campanha
    - Identificar e modificar o componente de formulário de criação de campanha no frontend
    - Adicionar Select de canal: "WhatsApp" (padrão) ou "Email"
    - Adicionar campo "Assunto do Email" (`emailSubject`) — visível apenas quando canal = "email"
    - Validação: se canal = "email", verificar que empresa possui SMTP configurado (smtpEnabled) antes de permitir criação
    - Enviar `channel` e `emailSubject` no payload de criação da campanha
    - _Requisitos: 8.1, 8.2, 8.3, 8.4_

- [x] 13. Checkpoint final — Verificação completa
  - Garantir que todos os testes passam, frontend compila sem erros, e o fluxo completo funciona: configuração SMTP → teste de conexão → notificação de aniversário por email → campanha de email. Perguntar ao usuário se há dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude
- Testes unitários validam exemplos específicos e edge cases
