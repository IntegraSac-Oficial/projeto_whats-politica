# Plano de Implementação: Integração Asaas como Gateway de Pagamento

## Visão Geral

Implementação incremental da integração com o Asaas como gateway de pagamento no helpchatsV2. O plano segue a ordem: migrations e models → interface e serviços → controllers e rotas → webhooks → frontend. Cada etapa constrói sobre a anterior, garantindo que não haja código órfão.

## Tarefas

- [x] 1. Migrations e atualização dos models existentes
  - [x] 1.1 Criar migration `add-asaasCustomerId-to-companies`
    - Adicionar coluna `asaasCustomerId` (STRING, allowNull: true) à tabela `Companies`
    - Arquivo: `backend/src/database/migrations/`
    - _Requisitos: 2.2_

  - [x] 1.2 Criar migration `add-asaas-fields-to-invoices`
    - Adicionar colunas `asaasPaymentId` (STRING, allowNull: true), `paymentGateway` (STRING, allowNull: true, defaultValue: "gerencianet"), `billingType` (STRING, allowNull: true) à tabela `Invoices`
    - Arquivo: `backend/src/database/migrations/`
    - _Requisitos: 3.5, 9.3_

  - [x] 1.3 Criar migration `add-asaasSubscriptionId-to-subscriptions`
    - Adicionar coluna `asaasSubscriptionId` (STRING, allowNull: true) à tabela `Subscriptions`
    - Arquivo: `backend/src/database/migrations/`
    - _Requisitos: 5.2_

  - [x] 1.4 Atualizar models Sequelize (Company, Invoices, Subscriptions)
    - Adicionar `asaasCustomerId` ao model `Company` em `backend/src/models/Company.ts`
    - Adicionar `asaasPaymentId`, `paymentGateway`, `billingType` ao model `Invoices` em `backend/src/models/Invoices.ts`
    - Adicionar `asaasSubscriptionId` ao model `Subscriptions` em `backend/src/models/Subscriptions.ts`
    - _Requisitos: 2.2, 3.5, 5.2, 9.3_

- [x] 2. Interface IPaymentGateway e PaymentGatewayFactory
  - [x] 2.1 Criar interface `IPaymentGateway` e tipos auxiliares
    - Criar diretório `backend/src/services/PaymentGatewayService/`
    - Criar `IPaymentGateway.ts` com interfaces: `CreateCustomerData`, `CustomerResult`, `CreatePaymentData`, `PaymentResult`, `CreateSubscriptionData`, `SubscriptionResult`, `WebhookResult` e a interface `IPaymentGateway`
    - Seguir exatamente as definições do documento de design
    - _Requisitos: 8.4, 9.2_

  - [x] 2.2 Criar `PaymentGatewayFactory`
    - Criar `backend/src/services/PaymentGatewayService/PaymentGatewayFactory.ts`
    - Ler a setting `activePaymentGateway` do model `Setting` (companyId = 1)
    - Retornar instância de `AsaasService` ou `GerencianetService` conforme configuração
    - _Requisitos: 8.4, 9.2_

  - [ ]* 2.3 Escrever teste de propriedade para PaymentGatewayFactory
    - **Propriedade 20: Factory retorna implementação correta do gateway**
    - **Valida: Requisitos 8.4**

- [x] 3. Implementar AsaasService
  - [x] 3.1 Criar `AsaasService` com método privado `request()`
    - Criar `backend/src/services/PaymentGatewayService/AsaasService.ts`
    - Implementar método privado `request(method, path, body)` que centraliza chamadas HTTP via axios com header `access_token`
    - Ler `asaasApiKey` e `asaasEnvironment` do model `Setting` para configurar baseUrl e autenticação
    - Implementar tratamento de erros HTTP (400, 401, timeout) conforme tabela de erros do design
    - _Requisitos: 8.1, 8.2, 8.3_

  - [x] 3.2 Implementar `createCustomer()` e `createPayment()`
    - `createCustomer`: POST `/customers` com name, email, cpfCnpj
    - `createPayment`: POST `/payments` com customer, billingType, value, dueDate, description, externalReference, dados de cartão opcionais
    - Validar que `billingType` está na lista de `enabledPaymentMethods`
    - _Requisitos: 2.1, 2.4, 3.1, 3.2, 3.3, 3.4, 1.6_

  - [x] 3.3 Implementar `createSubscription()`, `updateSubscription()`, `cancelSubscription()`
    - `createSubscription`: POST `/subscriptions` com customer, billingType, value, cycle, description
    - `updateSubscription`: PUT `/subscriptions/{id}` com novos dados (valor do plano)
    - `cancelSubscription`: DELETE `/subscriptions/{id}`
    - _Requisitos: 5.1, 5.4, 5.5_

  - [x] 3.4 Implementar `handleWebhook()` e método de validação de conectividade
    - `handleWebhook`: parsear payload do Asaas, extrair event, paymentId, status, externalReference
    - Método `validateConnection()`: chamada GET `/finance/balance` para validar API Key
    - _Requisitos: 4.1, 4.2, 4.4, 1.3_

  - [ ]* 3.5 Escrever testes de propriedade para AsaasService
    - **Propriedade 3: Filtragem de métodos de pagamento** — Valida: Requisitos 1.6
    - **Propriedade 6: Mapeamento de erros do Asaas para mensagens descritivas** — Valida: Requisitos 2.4, 8.2
    - **Propriedade 7: Criação de cobrança com valor correto e resposta específica por tipo** — Valida: Requisitos 3.1, 3.2, 3.3, 3.4, 3.5
    - **Propriedade 19: Erro de rede produz mensagem amigável** — Valida: Requisitos 8.1

  - [ ]* 3.6 Escrever testes unitários para AsaasService
    - Testar criação de cliente com dados válidos e inválidos
    - Testar criação de cobrança para cada billingType (PIX, BOLETO, CREDIT_CARD)
    - Testar tratamento de erros HTTP 400, 401, timeout
    - Testar validação de conectividade com sucesso e falha
    - _Requisitos: 2.1, 2.4, 3.1, 8.1, 8.2, 8.3_

- [x] 4. Encapsular Gerencianet existente em GerencianetService
  - [x] 4.1 Criar `GerencianetService` implementando `IPaymentGateway`
    - Criar `backend/src/services/PaymentGatewayService/GerencianetService.ts`
    - Encapsular a lógica existente do `SubscriptionController` para PIX no formato da interface
    - Métodos não suportados (cartão, boleto, assinaturas) devem lançar erro descritivo
    - Manter compatibilidade com o fluxo existente de webhooks Gerencianet
    - _Requisitos: 9.1, 9.4_

- [x] 5. Checkpoint — Verificar camada de serviços
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 6. Implementar GatewaySettingsController e rotas
  - [x] 6.1 Criar `GatewaySettingsController`
    - Criar `backend/src/controllers/GatewaySettingsController.ts`
    - `show()`: buscar settings do gateway (asaasApiKey mascarada, asaasEnvironment, activePaymentGateway, enabledPaymentMethods, asaasWebhookToken)
    - `update()`: validar conectividade com Asaas antes de salvar; se falhar, manter configurações anteriores; salvar no model `Setting` com companyId = 1
    - `validate()`: chamar `AsaasService.validateConnection()` e retornar resultado
    - Proteger todos os endpoints com `isAuth` + `isSuper`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 6.2 Criar arquivo de rotas `gatewaySettingsRoutes.ts` e registrar no `routes/index.ts`
    - `GET /gateway-settings` → `GatewaySettingsController.show`
    - `PUT /gateway-settings` → `GatewaySettingsController.update`
    - `POST /gateway-settings/validate` → `GatewaySettingsController.validate`
    - Registrar no `backend/src/routes/index.ts`
    - _Requisitos: 1.1, 1.2, 1.3_

  - [ ]* 6.3 Escrever testes de propriedade para GatewaySettingsController
    - **Propriedade 1: Round-trip de persistência de configurações do gateway** — Valida: Requisitos 1.2
    - **Propriedade 2: Validação bloqueia persistência de credenciais inválidas** — Valida: Requisitos 1.3, 1.4
    - **Propriedade 22: Controle de acesso superadmin** — Valida: Requisitos 1.1

- [x] 7. Implementar AsaasController e rotas de pagamento
  - [x] 7.1 Criar `AsaasController`
    - Criar `backend/src/controllers/AsaasController.ts`
    - `createPayment()`: buscar Company, Plan, Invoice; criar cliente no Asaas se não existir (salvar asaasCustomerId); criar cobrança; salvar asaasPaymentId e paymentGateway na Invoice; retornar dados de pagamento
    - `getPaymentStatus()`: buscar Invoice por id, retornar status e dados de pagamento
    - `createSubscription()`: criar assinatura no Asaas, salvar asaasSubscriptionId
    - `updateSubscription()`: atualizar valor da assinatura no Asaas (troca de plano)
    - `cancelSubscription()`: cancelar assinatura no Asaas, atualizar status local para inativo
    - _Requisitos: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 5.1, 5.2, 5.4, 5.5_

  - [x] 7.2 Criar arquivo de rotas `asaasRoutes.ts` e registrar no `routes/index.ts`
    - `POST /asaas/payments` → `AsaasController.createPayment` (isAuth)
    - `GET /asaas/payments/:invoiceId` → `AsaasController.getPaymentStatus` (isAuth)
    - `POST /asaas/subscriptions` → `AsaasController.createSubscription` (isAuth)
    - `PUT /asaas/subscriptions/:id` → `AsaasController.updateSubscription` (isAuth)
    - `DELETE /asaas/subscriptions/:id` → `AsaasController.cancelSubscription` (isAuth)
    - _Requisitos: 3.1, 5.1, 5.4, 5.5_

  - [ ]* 7.3 Escrever testes de propriedade para AsaasController
    - **Propriedade 4: Criação e armazenamento de cliente no primeiro pagamento** — Valida: Requisitos 2.1, 2.2
    - **Propriedade 5: Reutilização de cliente existente** — Valida: Requisitos 2.3
    - **Propriedade 12: Criação de assinatura e armazenamento do ID** — Valida: Requisitos 5.1, 5.2
    - **Propriedade 14: Troca de plano atualiza valor da assinatura** — Valida: Requisitos 5.4
    - **Propriedade 15: Cancelamento de assinatura** — Valida: Requisitos 5.5

- [x] 8. Implementar AsaasWebhookController
  - [x] 8.1 Criar `AsaasWebhookController`
    - Criar `backend/src/controllers/AsaasWebhookController.ts`
    - Validar token do webhook contra `asaasWebhookToken` do Setting; rejeitar com HTTP 401 se inválido
    - Tratar eventos `PAYMENT_CONFIRMED`/`PAYMENT_RECEIVED`: atualizar Invoice.status = "paid", estender Company.dueDate + 30 dias
    - Tratar evento `PAYMENT_OVERDUE`: atualizar Invoice.status = "overdue"
    - Tratar evento `PAYMENT_CREATED` (de assinatura): criar nova Invoice com dados da cobrança
    - Se paymentId não encontrado: log warning, retornar HTTP 200
    - Emitir evento WebSocket `company-{companyId}-payment` após atualização de status
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.3_

  - [x] 8.2 Criar rota de webhook e registrar no `routes/index.ts`
    - `POST /webhook/asaas` → `AsaasWebhookController.handle` (público, sem isAuth)
    - Registrar antes das rotas autenticadas no index
    - _Requisitos: 4.1, 4.6_

  - [ ]* 8.3 Escrever testes de propriedade para AsaasWebhookController
    - **Propriedade 8: Mapeamento de eventos de webhook para status de fatura** — Valida: Requisitos 4.2, 4.4
    - **Propriedade 9: Pagamento confirmado estende dueDate em 30 dias** — Valida: Requisitos 4.3, 7.3
    - **Propriedade 10: Validação de token de webhook** — Valida: Requisitos 4.6
    - **Propriedade 11: Notificação WebSocket após atualização de pagamento** — Valida: Requisitos 4.7
    - **Propriedade 13: Webhook de assinatura cria nova fatura** — Valida: Requisitos 5.3

- [x] 9. Implementar sincronização de dados do tenant com Asaas
  - [x] 9.1 Adicionar hook de atualização no CompanyController
    - No `CompanyController.update()` existente (`backend/src/controllers/CompanyController.ts`), após atualizar a Company, verificar se `asaasCustomerId` existe
    - Se existir, chamar `AsaasService.updateCustomer()` com os dados atualizados (nome, email, cpfCnpj)
    - Adicionar método `updateCustomer()` ao `AsaasService` e à interface `IPaymentGateway`
    - _Requisitos: 2.5_

  - [ ]* 9.2 Escrever teste de propriedade para sincronização
    - **Propriedade 23: Sincronização de dados do tenant com Asaas** — Valida: Requisitos 2.5

- [x] 10. Checkpoint — Verificar backend completo
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 11. Implementar página de assinatura do tenant (frontend)
  - [x] 11.1 Criar serviço de API para Asaas no frontend
    - Criar `frontend-berry/src/services/asaasApi.js`
    - Funções: `createPayment(invoiceId, billingType, creditCardData?)`, `getPaymentStatus(invoiceId)`, `createSubscription(planId, billingType)`, `cancelSubscription(subscriptionId)`, `getGatewaySettings()`, `updateGatewaySettings(data)`, `validateGatewayConnection()`, `getInvoices(filters?)`, `markInvoiceAsPaid(invoiceId)`
    - Usar instância axios existente do projeto
    - _Requisitos: 3.1, 6.2, 6.3_

  - [x] 11.2 Implementar página de assinatura (`/helpchat/subscription`)
    - Substituir placeholder em `frontend-berry/src/views/helpchat/` (ou criar novo componente)
    - Card com plano atual, status da assinatura, próxima data de vencimento
    - Tabela de histórico de faturas com colunas: data, valor, status (paga/pendente/vencida), ação
    - Botão "Pagar" em faturas pendentes que abre modal de pagamento
    - _Requisitos: 6.1, 6.2_

  - [x] 11.3 Implementar modal de seleção de método de pagamento
    - Modal com opções de pagamento (PIX, boleto, cartão) filtradas conforme `enabledPaymentMethods`
    - Componente QR Code para PIX (usar `qrcode.react`) com código copia-e-cola
    - Componente de visualização de boleto com linha digitável e botão "Abrir boleto"
    - Formulário de cartão de crédito com campos: nome, número, validade, CVV, CPF/CNPJ, CEP, telefone
    - _Requisitos: 6.3, 6.4, 6.5, 3.2, 3.3, 3.4_

  - [x] 11.4 Implementar redirecionamento por assinatura vencida
    - No contexto de autenticação do frontend, verificar `dueDate` da company
    - Se vencida (e companyId !== 1), redirecionar para `/helpchat/subscription`
    - Bloquear navegação para outras rotas enquanto vencida
    - _Requisitos: 6.6_

  - [ ]* 11.5 Escrever teste de propriedade para lógica de redirecionamento
    - **Propriedade 17: Assinatura vencida redireciona no login** — Valida: Requisitos 6.6

- [x] 12. Implementar painel de configuração do gateway (frontend superadmin)
  - [x] 12.1 Criar página de configuração do gateway no painel superadmin
    - Nova seção/página acessível apenas por superadmins
    - Campo para API Key do Asaas (com máscara, exibir apenas últimos 4 caracteres)
    - Seletor de ambiente: sandbox / produção
    - Seletor de gateway ativo: Asaas / Gerencianet
    - Checkboxes para métodos de pagamento habilitados (PIX, boleto, cartão)
    - Campo para token de webhook
    - Botão "Validar Conexão" que chama `POST /gateway-settings/validate` e exibe resultado
    - Botão "Salvar" que chama `PUT /gateway-settings`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 13. Implementar painel de faturas do superadmin (frontend)
  - [x] 13.1 Criar página de gestão de faturas para superadmin
    - Tabela de todas as faturas de todos os tenants
    - Filtros por: status (paga/pendente/vencida), empresa, período (data início/fim)
    - Colunas: empresa, valor, data vencimento, status, método de pagamento, ID Asaas
    - Ação para visualizar detalhes da fatura
    - Ação para marcar fatura como paga manualmente (chama endpoint existente + estende dueDate)
    - _Requisitos: 7.1, 7.2, 7.3_

  - [x] 13.2 Implementar resumo financeiro no painel de faturas
    - Cards com totais: faturas pagas, pendentes e vencidas no período selecionado
    - Cálculo baseado na soma dos valores das faturas filtradas por status
    - _Requisitos: 7.4_

  - [ ]* 13.3 Escrever teste de propriedade para agregação do resumo financeiro
    - **Propriedade 18: Corretude da agregação do resumo financeiro** — Valida: Requisitos 7.4

- [x] 14. Integrar notificações WebSocket no frontend
  - [x] 14.1 Escutar eventos de pagamento via WebSocket
    - No componente de assinatura do tenant, escutar evento `company-{companyId}-payment`
    - Ao receber evento, atualizar automaticamente a lista de faturas e status da assinatura
    - Exibir notificação toast ao tenant quando pagamento for confirmado
    - _Requisitos: 4.7_

- [x] 15. Implementar coexistência Gerencianet — garantir que webhooks existentes continuam funcionando
  - [x] 15.1 Verificar e ajustar rota de webhook do Gerencianet
    - Garantir que a rota existente `POST /subscription/return/.../pix` continua funcionando independentemente do gateway ativo
    - Garantir que faturas existentes com `paymentGateway = "gerencianet"` não são afetadas pela mudança de gateway
    - _Requisitos: 9.1, 9.2, 9.4_

  - [ ]* 15.2 Escrever teste de propriedade para coexistência
    - **Propriedade 21: Mudança de gateway afeta apenas novas cobranças** — Valida: Requisitos 9.2, 9.3

  - [ ]* 15.3 Escrever teste de propriedade para detalhes da fatura
    - **Propriedade 24: Detalhes da fatura contêm todos os campos obrigatórios** — Valida: Requisitos 6.2, 7.2

  - [ ]* 15.4 Escrever teste de propriedade para métodos de pagamento disponíveis
    - **Propriedade 16: Métodos de pagamento disponíveis conforme configuração** — Valida: Requisitos 6.3

- [x] 16. Checkpoint final — Validação completa
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude definidas no design
- Testes unitários validam exemplos específicos e edge cases
- A implementação usa TypeScript no backend e JavaScript (JSX) no frontend, conforme o projeto existente
