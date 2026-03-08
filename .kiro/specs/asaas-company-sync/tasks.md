# Plano de Implementação: Sincronização Asaas na Gestão de Empresas

## Visão Geral

Implementação incremental da funcionalidade de sincronização com Asaas na página de gestão de empresas. Começa pelos endpoints backend (sync + cobrança), depois adapta o endpoint de assinatura existente, e finaliza com os componentes frontend (coluna de status, botões de ação, dialogs de cobrança e assinatura).

## Tasks

- [x] 1. Implementar endpoints backend de sincronização e cobrança
  - [x] 1.1 Adicionar método `syncAsaas` no `CompanyController`
    - Criar método em `backend/src/controllers/CompanyController.ts`
    - Verificar superadmin buscando User por `req.user.id` e checando `user.super === true`
    - Buscar empresa por `req.params.id`, validar email e documento preenchidos
    - Validar que `asaasCustomerId` está vazio (retornar 400 se já sincronizada)
    - Chamar `AsaasService.createCustomer({ name, email, cpfCnpj })` via `PaymentGatewayFactory`
    - Salvar `asaasCustomerId` retornado na empresa e retornar empresa atualizada
    - Tratar erros: 403 (não superadmin), 404 (empresa não encontrada), 400 (validação), 500 (erro Asaas)
    - _Requisitos: 2.1, 2.2, 2.5, 2.6, 2.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 1.2 Adicionar método `createAsaasPayment` no `CompanyController`
    - Criar método em `backend/src/controllers/CompanyController.ts`
    - Verificar superadmin (mesmo padrão do syncAsaas)
    - Buscar empresa e validar que possui `asaasCustomerId` preenchido
    - Validar `billingType` ∈ ["PIX", "BOLETO", "CREDIT_CARD"], `value > 0`, `dueDate` não no passado
    - Chamar `AsaasService.createPayment()` com os dados e retornar resposta com campos: paymentId, status, billingType, bankSlipUrl, invoiceUrl, pixQrCodeImage, pixCopyPaste
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 1.3 Registrar novas rotas em `companyRoutes.ts`
    - Adicionar `POST /companies/:id/sync-asaas` → `CompanyController.syncAsaas`
    - Adicionar `POST /companies/:id/asaas-payment` → `CompanyController.createAsaasPayment`
    - Ambas com middleware `isAuth`
    - _Requisitos: 5.1, 6.1_

  - [ ]* 1.4 Escrever teste de propriedade para validação de campos obrigatórios na sincronização
    - **Propriedade 3: Validação de campos obrigatórios para sincronização**
    - Gerar empresas com email e/ou documento vazios/nulos e verificar que o endpoint retorna 400
    - **Valida: Requisitos 2.5, 2.6**

  - [ ]* 1.5 Escrever teste de propriedade para idempotência de sincronização
    - **Propriedade 4: Idempotência de sincronização — empresa já sincronizada**
    - Gerar empresas já sincronizadas e verificar que o endpoint retorna 400 sem alterar o ID
    - **Valida: Requisito 5.4**

  - [ ]* 1.6 Escrever teste de propriedade para controle de acesso superadmin
    - **Propriedade 5: Controle de acesso superadmin**
    - Gerar usuários com `super` false/undefined e verificar que os endpoints retornam 403
    - **Valida: Requisitos 5.1, 5.5, 6.1**

  - [ ]* 1.7 Escrever teste de propriedade para empresa não encontrada
    - **Propriedade 6: Empresa não encontrada retorna 404**
    - Gerar IDs aleatórios que não existem no banco e verificar 404
    - **Valida: Requisito 5.6**

  - [ ]* 1.8 Escrever teste de propriedade para validação de valor positivo
    - **Propriedade 7: Validação de valor positivo para cobranças e assinaturas**
    - Gerar valores ≤ 0 (negativos, zero, decimais negativos) e verificar rejeição com 400
    - **Valida: Requisitos 3.6, 4.6, 6.6**

  - [ ]* 1.9 Escrever teste de propriedade para validação de billingType
    - **Propriedade 8: Validação de billingType**
    - Gerar strings aleatórias que não são billingTypes válidos e verificar rejeição com 400
    - **Valida: Requisito 6.5**

  - [ ]* 1.10 Escrever teste de propriedade para validação de data de vencimento
    - **Propriedade 9: Validação de data de vencimento**
    - Gerar datas no passado e verificar rejeição com 400
    - **Valida: Requisito 3.7**

  - [ ]* 1.11 Escrever teste de propriedade para empresa não sincronizada não pode gerar cobrança
    - **Propriedade 10: Empresa não sincronizada não pode gerar cobrança**
    - Gerar empresas sem `asaasCustomerId` e verificar que cobrança retorna 400
    - **Valida: Requisito 6.4**

- [x] 2. Checkpoint — Validar endpoints backend
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 3. Adaptar endpoint de assinatura existente no `AsaasController`
  - [x] 3.1 Modificar `createSubscription` para aceitar `customerId` direto no body
    - Editar `backend/src/controllers/AsaasController.ts`, método `createSubscription`
    - Se `req.body.customerId` estiver presente: usar diretamente (fluxo superadmin), aceitar `value`, `cycle`, `description` e `billingType` do body
    - Caso contrário: manter o fluxo atual (busca empresa do usuário autenticado via `req.user.companyId`)
    - Validar `billingType`, `value > 0`, `cycle`
    - _Requisitos: 4.4, 4.5, 4.6, 4.7_

- [x] 4. Implementar componentes frontend
  - [x] 4.1 Adicionar funções de API no `asaasApi.js`
    - Criar `syncCompanyAsaas(companyId)` → `POST /companies/${companyId}/sync-asaas`
    - Criar `createCompanyPayment(companyId, paymentData)` → `POST /companies/${companyId}/asaas-payment`
    - Criar `createCompanySubscription(subscriptionData)` → `POST /asaas/subscriptions`
    - _Requisitos: 2.1, 3.4, 4.4_

  - [x] 4.2 Adicionar coluna "Asaas" e botões de ação na `CompaniesPage`
    - Editar `frontend-berry/src/views/helpchat/companies/index.jsx`
    - Adicionar coluna "Asaas" na tabela com Chip verde "Sincronizado" ou Chip cinza "Não sincronizado" baseado em `company.asaasCustomerId`
    - Adicionar botão "Criar no Asaas" (desabilitado com texto "Sincronizado ✓" se já sincronizado)
    - Adicionar botão "Gerar Cobrança" (desabilitado com tooltip se empresa não sincronizada)
    - Adicionar botão "Criar Assinatura" (desabilitado com tooltip se empresa não sincronizada)
    - Implementar `handleSyncAsaas(companyId)` que chama a API e atualiza o estado local sem recarregar a página
    - Gerenciar estados dos dialogs (`chargeDialogOpen`, `subscriptionDialogOpen`, `selectedCompany`)
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 2.1, 2.3, 2.4, 3.1, 3.2, 4.1, 4.2_

  - [ ]* 4.3 Escrever teste de propriedade para indicador de sincronização
    - **Propriedade 1: Indicador de sincronização determinado pelo asaasCustomerId**
    - Gerar empresas aleatórias com/sem `asaasCustomerId` e verificar que o estado dos indicadores e botões é determinado exclusivamente pelo campo
    - **Valida: Requisitos 1.2, 1.3, 2.4, 3.1, 3.2, 4.1, 4.2**

  - [x] 4.4 Criar componente `ChargeDialog`
    - Criar `frontend-berry/src/views/helpchat/companies/ChargeDialog.jsx`
    - Props: `open`, `onClose`, `company`, `onSuccess`
    - Campos: `billingType` (Select: PIX/BOLETO/CREDIT_CARD), `value` (TextField numérico em R$), `dueDate` (TextField date), `description` (TextField)
    - Validação frontend: valor > 0, data de vencimento ≥ hoje
    - Chamar `createCompanyPayment(company.id, data)` ao confirmar
    - Exibir snackbar de sucesso com `paymentId` e fechar dialog
    - Exibir erros de API via snackbar
    - Loading state no botão de confirmar
    - _Requisitos: 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x] 4.5 Criar componente `SubscriptionDialog`
    - Criar `frontend-berry/src/views/helpchat/companies/SubscriptionDialog.jsx`
    - Props: `open`, `onClose`, `company`, `onSuccess`
    - Campos: `billingType` (Select: PIX/BOLETO/CREDIT_CARD), `value` (TextField numérico em R$), `cycle` (Select: MONTHLY/WEEKLY/BIWEEKLY/QUARTERLY/SEMIANNUALLY/YEARLY), `description` (TextField)
    - Validação frontend: valor > 0
    - Chamar `createCompanySubscription({ customerId: company.asaasCustomerId, billingType, value, cycle, description })` ao confirmar
    - Exibir snackbar de sucesso com `subscriptionId` e fechar dialog
    - Exibir erros de API via snackbar
    - Loading state no botão de confirmar
    - _Requisitos: 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 5. Integração e wiring final
  - [x] 5.1 Conectar dialogs à CompaniesPage
    - Importar `ChargeDialog` e `SubscriptionDialog` na `CompaniesPage`
    - Renderizar os dialogs com props corretas (`open`, `onClose`, `company`, `onSuccess`)
    - Implementar callbacks `onSuccess` para exibir snackbar e atualizar lista se necessário
    - Garantir que erros de validação de email/documento são exibidos via toast ao tentar sincronizar (Requisitos 2.5, 2.6)
    - _Requisitos: 3.3, 3.5, 4.3, 4.5_

  - [ ]* 5.2 Escrever teste de propriedade para round-trip de sincronização
    - **Propriedade 2: Round-trip de sincronização com Asaas**
    - Gerar empresas com dados válidos, mockar `AsaasService.createCustomer`, chamar sync e verificar que o `asaasCustomerId` é persistido e retornado
    - **Valida: Requisitos 2.1, 2.2, 5.2, 5.3**

  - [ ]* 5.3 Escrever teste de propriedade para resposta de cobrança
    - **Propriedade 11: Resposta de cobrança contém todos os campos obrigatórios**
    - Gerar cobranças com sucesso (mock) e verificar que todos os campos obrigatórios estão presentes na resposta
    - **Valida: Requisito 6.3**

- [x] 6. Checkpoint final — Validar integração completa
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tasks marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada task referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude
- O backend usa TypeScript com Sequelize v5 e o frontend usa JavaScript (JSX) com Material UI (Berry theme)
