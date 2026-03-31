# Plano de Implementação: Dashboard Financeiro

## Visão Geral

Implementação incremental do Dashboard Financeiro, começando pela camada de dados (migrations, models), passando pela camada de serviços e API (services, controllers, routes), e finalizando com o frontend (navegação, página, componentes). Cada fase é validada por um checkpoint antes de avançar.

## Tarefas

- [x] 1. Criar migrações do banco de dados
  - [x] 1.1 Criar migração `20260701000001-create-donations.ts`
    - Criar tabela `Donations` com campos: `id`, `companyId` (FK → Companies), `value` (DECIMAL 10,2), `status` (ENUM: confirmada, promessa, cancelada), `date` (DATEONLY), `paymentMethod`, `donor`, `notes` (TEXT), `createdAt`, `updatedAt`
    - Criar índices em `companyId`, `status`, `date` e índice composto `[companyId, date]`
    - Seguir padrão de `20250130000003-create-orders.ts`
    - _Requisitos: 11.1, 13.1, 13.4_

  - [x] 1.2 Criar migração `20260701000002-create-expenses.ts`
    - Criar tabela `Expenses` com campos: `id`, `companyId` (FK → Companies), `value` (DECIMAL 10,2), `status` (ENUM: paga, pendente, cancelada), `date` (DATEONLY), `category`, `supplier`, `notes` (TEXT), `createdAt`, `updatedAt`
    - Criar índices em `companyId`, `status`, `date` e índice composto `[companyId, date]`
    - _Requisitos: 11.2, 13.2, 13.4_

  - [x] 1.3 Criar migração `20260701000003-create-campaign-goals.ts`
    - Criar tabela `CampaignGoals` com campos: `id`, `companyId` (FK → Companies, unique), `goalValue` (DECIMAL 10,2), `description` (TEXT), `createdAt`, `updatedAt`
    - Criar índice em `companyId`
    - _Requisitos: 11.3, 13.3, 13.4_

- [x] 2. Criar modelos Sequelize
  - [x] 2.1 Criar modelo `Donation.ts` em `backend/src/models/`
    - Usar `sequelize-typescript` com decorators (`@Table`, `@Column`, `@ForeignKey`, `@BelongsTo`)
    - Definir campos conforme design: `id`, `companyId`, `value`, `status`, `date`, `paymentMethod`, `donor`, `notes`
    - Associar com `Company` via `@BelongsTo`
    - Seguir padrão de `Opportunity.ts`
    - _Requisitos: 11.1, 11.4_

  - [x] 2.2 Criar modelo `Expense.ts` em `backend/src/models/`
    - Mesma estrutura do `Donation.ts` com campos: `value`, `status` (paga/pendente/cancelada), `date`, `category`, `supplier`, `notes`
    - _Requisitos: 11.2, 11.4_

  - [x] 2.3 Criar modelo `CampaignGoal.ts` em `backend/src/models/`
    - Campos: `id`, `companyId`, `goalValue`, `description`
    - Constraint unique em `companyId` (uma meta por empresa)
    - _Requisitos: 11.3, 11.4_

  - [x] 2.4 Registrar os três modelos no arquivo de inicialização do Sequelize (`backend/src/database/index.ts`)
    - _Requisitos: 11.1, 11.2, 11.3_

- [x] 3. Checkpoint — Validar camada de dados
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implementar services de Doações
  - [x] 4.1 Criar `ListDonationService.ts` em `backend/src/services/DonationService/`
    - Aceitar parâmetros: `companyId`, `searchParam`, `pageNumber`, `dataInicial`, `dataFinal`
    - Implementar paginação (10 por página), busca textual (doador, observações, valor) e filtro por período
    - Retornar `{ records, count, hasMore }`
    - _Requisitos: 7.1, 7.2, 7.3, 12.4_

  - [x] 4.2 Criar `CreateDonationService.ts`
    - Validar: valor > 0, doador obrigatório, data obrigatória
    - Rejeitar dados inválidos com erro de validação
    - _Requisitos: 7.4, 7.5, 7.6_

  - [x] 4.3 Criar `ShowDonationService.ts`, `UpdateDonationService.ts` e `DeleteDonationService.ts`
    - Verificar que o registro pertence ao `companyId` do usuário
    - _Requisitos: 7.7, 12.1, 12.10_

  - [ ]* 4.4 Escrever teste de propriedade para filtragem por período de doações
    - **Propriedade 2: Filtragem por período retorna apenas registros no intervalo**
    - **Valida: Requisitos 3.2, 12.4, 12.5**

  - [ ]* 4.5 Escrever teste de propriedade para paginação de doações
    - **Propriedade 4: Paginação limita registros por página**
    - **Valida: Requisitos 7.2, 8.2**

  - [ ]* 4.6 Escrever teste de propriedade para busca textual de doações
    - **Propriedade 5: Busca textual retorna apenas resultados correspondentes**
    - **Valida: Requisitos 7.3, 8.3**

  - [ ]* 4.7 Escrever teste de propriedade para rejeição de dados inválidos (doações)
    - **Propriedade 6: Rejeição de dados inválidos**
    - **Valida: Requisitos 7.6, 8.6**

- [x] 5. Implementar services de Despesas
  - [x] 5.1 Criar `ListExpenseService.ts` em `backend/src/services/ExpenseService/`
    - Mesma estrutura do `ListDonationService` com busca por fornecedor, categoria, valor
    - _Requisitos: 8.1, 8.2, 8.3, 12.5_

  - [x] 5.2 Criar `CreateExpenseService.ts`
    - Validar: valor > 0, fornecedor obrigatório, data obrigatória
    - _Requisitos: 8.4, 8.5, 8.6_

  - [x] 5.3 Criar `ShowExpenseService.ts`, `UpdateExpenseService.ts` e `DeleteExpenseService.ts`
    - _Requisitos: 8.7, 12.2, 12.10_

- [x] 6. Implementar services de Meta de Campanha e KPIs
  - [x] 6.1 Criar `ShowCampaignGoalService.ts` e `CreateOrUpdateCampaignGoalService.ts` em `backend/src/services/CampaignGoalService/`
    - Lógica de upsert: uma meta por empresa
    - _Requisitos: 5.1, 5.4, 12.3_

  - [x] 6.2 Criar `GetFinancialKPIsService.ts` em `backend/src/services/FinancialService/`
    - Calcular: arrecadação total (doações confirmadas), despesas pagas, saldo líquido (arrecadação − despesas), promessas
    - Filtrar por período (dataInicial, dataFinal) e companyId
    - _Requisitos: 4.2, 4.3, 4.4, 4.5, 12.6_

  - [ ]* 6.3 Escrever teste de propriedade para cálculo de KPIs
    - **Propriedade 1: Cálculo correto dos KPIs financeiros**
    - **Valida: Requisitos 4.2, 4.3, 4.4, 4.5**

  - [ ]* 6.4 Escrever teste de propriedade para progresso da meta
    - **Propriedade 7: Cálculo do percentual de progresso da meta**
    - **Valida: Requisitos 5.2, 5.3**

  - [ ]* 6.5 Escrever teste de propriedade para round-trip de persistência
    - **Propriedade 3: Round-trip de persistência de registros financeiros**
    - **Valida: Requisitos 7.5, 8.5, 11.1, 11.2, 11.3**

- [x] 7. Implementar services de OFX e PDF
  - [x] 7.1 Criar `ParseOFXService.ts` em `backend/src/services/FinancialService/`
    - Parsear arquivo OFX e extrair transações (tipo credit/debit, valor, data, descrição, fitId)
    - Validar formato do arquivo e retornar erro para arquivos inválidos/corrompidos
    - _Requisitos: 9.1, 9.2, 9.4, 9.5_

  - [x] 7.2 Criar `GenerateFinancialPDFService.ts` em `backend/src/services/FinancialService/`
    - Gerar PDF com cabeçalho (nome da campanha, período, data de geração), KPIs, meta e listas de doações/despesas
    - Usar `pdfkit` ou biblioteca similar
    - _Requisitos: 10.1, 10.2_

  - [ ]* 7.3 Escrever teste de propriedade para parsing de OFX
    - **Propriedade 8: Parsing de OFX extrai todas as transações**
    - **Valida: Requisito 9.2**

  - [ ]* 7.4 Escrever teste de propriedade para mapeamento OFX → registros
    - **Propriedade 9: Mapeamento correto de transações OFX para registros**
    - **Valida: Requisito 9.3**

  - [ ]* 7.5 Escrever teste de propriedade para PDF com cabeçalho
    - **Propriedade 12: PDF contém informações obrigatórias do cabeçalho**
    - **Valida: Requisito 10.2**

- [x] 8. Checkpoint — Validar camada de serviços
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Criar controllers
  - [x] 9.1 Criar `DonationController.ts` em `backend/src/controllers/`
    - Funções: `index`, `store`, `show`, `update`, `remove`
    - Extrair `companyId` de `req.user.companyId`
    - Seguir padrão de `OpportunityController.ts`
    - _Requisitos: 12.1, 12.4_

  - [x] 9.2 Criar `ExpenseController.ts` em `backend/src/controllers/`
    - Mesma estrutura do `DonationController`
    - _Requisitos: 12.2, 12.5_

  - [x] 9.3 Criar `CampaignGoalController.ts` em `backend/src/controllers/`
    - Funções: `show`, `store`, `update`
    - _Requisitos: 12.3_

  - [x] 9.4 Criar `FinancialKPIController.ts` em `backend/src/controllers/`
    - Função: `index` — retorna KPIs filtrados por período
    - _Requisitos: 12.6_

  - [x] 9.5 Criar `OFXController.ts` em `backend/src/controllers/`
    - Função: `upload` — recebe arquivo OFX via multipart, retorna transações parseadas
    - _Requisitos: 12.7_

  - [x] 9.6 Criar `FinancialReportController.ts` em `backend/src/controllers/`
    - Função: `generatePDF` — retorna PDF como download
    - _Requisitos: 12.8_

- [x] 10. Criar rotas e registrar no index
  - [x] 10.1 Criar `donationRoutes.ts` em `backend/src/routes/`
    - CRUD completo: GET, POST, GET/:id, PUT/:id, DELETE/:id
    - Middleware `isAuth` em todas as rotas
    - _Requisitos: 12.1, 12.9_

  - [x] 10.2 Criar `expenseRoutes.ts` em `backend/src/routes/`
    - CRUD completo com middleware `isAuth`
    - _Requisitos: 12.2, 12.9_

  - [x] 10.3 Criar `campaignGoalRoutes.ts` em `backend/src/routes/`
    - GET, POST, PUT/:id com middleware `isAuth`
    - _Requisitos: 12.3, 12.9_

  - [x] 10.4 Criar `financialRoutes.ts` em `backend/src/routes/`
    - GET /financial/kpis, POST /financial/ofx, GET /financial/report
    - Middleware `isAuth`
    - _Requisitos: 12.6, 12.7, 12.8, 12.9_

  - [x] 10.5 Registrar as quatro rotas em `backend/src/routes/index.ts`
    - Importar e usar `donationRoutes`, `expenseRoutes`, `campaignGoalRoutes`, `financialRoutes`
    - _Requisitos: 12.1, 12.2, 12.3, 12.6, 12.7, 12.8_

  - [ ]* 10.6 Escrever teste de propriedade para isolamento por empresa
    - **Propriedade 10: Isolamento de dados por empresa**
    - **Valida: Requisitos 11.4, 12.10**

  - [ ]* 10.7 Escrever teste de propriedade para autenticação obrigatória
    - **Propriedade 11: Requisições não autenticadas são rejeitadas**
    - **Valida: Requisito 12.9**

- [x] 11. Checkpoint — Validar API backend completa
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Configurar navegação e rota no frontend
  - [x] 12.1 Adicionar item "Doações" na sidebar em `frontend-berry/src/menu-items/helpchat.js`
    - Adicionar no array `children` de `helpchatAdmin` com `id: 'hc-doacoes'`, `url: '/helpchat/doacoes'`, `icon: IconCash`
    - _Requisitos: 1.1, 1.2, 1.3_

  - [x] 12.2 Adicionar rota em `frontend-berry/src/routes/MainRoutes.jsx`
    - Lazy import com `Loadable` para `views/helpchat/doacoes`
    - Path: `/helpchat/doacoes`
    - _Requisitos: 1.2_

- [x] 13. Implementar página principal do Dashboard Financeiro
  - [x] 13.1 Criar `frontend-berry/src/views/helpchat/doacoes/index.jsx` — componente `DoacoesPage`
    - Estrutura: cabeçalho (título, subtítulo, botões), filtro de período, grid de KPI cards, meta de campanha, abas
    - Usar `MainCard` como container principal
    - Estado: período (mês corrente como padrão), aba ativa (Receitas como padrão), dados de KPIs, doações, despesas, meta
    - Chamadas à API via `services/api.js` para carregar dados ao montar e ao alterar filtro
    - _Requisitos: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 4.1, 6.1, 6.2, 6.3_

  - [x] 13.2 Implementar seção de KPI Cards com `MetricCard`
    - 4 cards em grid responsivo: Arrecadação Total (verde), Despesas Pagas (vermelho), Saldo Líquido (azul), Promessas (amarelo/laranja)
    - Formatação em moeda brasileira (R$)
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 13.3 Implementar `CampaignGoalSection` — seção da meta de campanha
    - Exibir valor da meta, valor arrecadado, percentual, valor restante
    - `LinearProgress` do MUI para barra de progresso
    - Limitar percentual a 100% quando meta atingida
    - Mensagem de orientação quando nenhuma meta cadastrada
    - _Requisitos: 5.1, 5.2, 5.3, 5.4_

  - [x] 13.4 Implementar aba "Receitas (Doações)" — tabela com paginação e busca
    - Colunas: Valor, Status, Data, Método, Doador, Observações, Ações (editar/excluir)
    - Paginação com `TablePagination`, busca com `TextField`
    - Seguir padrão de tabela de `views/helpchat/orders/index.jsx`
    - _Requisitos: 7.1, 7.2, 7.3, 7.7_

  - [x] 13.5 Implementar `DonationFormDialog` — dialog para criar/editar doação
    - Campos: valor, status, data, método de pagamento, doador, observações
    - Validação inline: valor > 0, doador obrigatório, data obrigatória
    - Ao salvar: chamar API, atualizar tabela e KPIs
    - _Requisitos: 7.4, 7.5, 7.6_

  - [x] 13.6 Implementar aba "Despesas (Gastos)" — tabela com paginação e busca
    - Colunas: Valor, Status, Data, Categoria, Fornecedor, Observações, Ações
    - _Requisitos: 8.1, 8.2, 8.3, 8.7_

  - [x] 13.7 Implementar `ExpenseFormDialog` — dialog para criar/editar despesa
    - Campos: valor, status, data, categoria, fornecedor, observações
    - Validação inline: valor > 0, fornecedor obrigatório, data obrigatória
    - _Requisitos: 8.4, 8.5, 8.6_

  - [x] 13.8 Implementar aba "Importar Extrato (OFX)" — `OFXImportSection`
    - Área de upload (input file accept=".ofx")
    - Tabela de preview com transações extraídas do OFX
    - Botão de confirmar importação que cria doações/despesas conforme tipo
    - Tratamento de erros: arquivo inválido, formato incorreto, arquivo corrompido
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 13.9 Implementar botão "Fluxo de Caixa PDF" — download do relatório
    - Chamar GET /financial/report com período selecionado
    - Iniciar download automático do PDF
    - Exibir snackbar de erro em caso de falha
    - _Requisitos: 10.1, 10.2, 10.3, 10.4_

- [x] 14. Checkpoint final — Validar integração completa
  - Ensure all tests pass, ask the user if questions arise.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental entre fases
- Testes de propriedade validam propriedades universais de corretude usando `fast-check`
- Testes unitários validam exemplos específicos e edge cases
