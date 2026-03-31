# Documento de Design — Dashboard Financeiro

## Visão Geral

O Dashboard Financeiro é uma nova seção do sistema HelpChat que permite acompanhar a arrecadação, despesas e contribuições financeiras da campanha. A funcionalidade será acessível via item "Doações" na sidebar, seguindo os mesmos padrões de arquitetura e componentes já existentes no projeto (frontend-berry + backend Node.js/Sequelize).

A implementação reutiliza componentes existentes como `MainCard`, `SubCard`, `MetricCard` e `RevenueCard`, além de seguir os padrões de rotas, controllers, models e migrations já estabelecidos no backend.

## Arquitetura

### Visão de Alto Nível

```mermaid
graph TB
    subgraph Frontend ["Frontend (frontend-berry)"]
        Sidebar["Sidebar (helpchat.js)"]
        Router["MainRoutes.jsx"]
        Page["views/helpchat/doacoes/"]
        API["services/api.js (axios)"]
    end

    subgraph Backend ["Backend (Node.js/Express)"]
        Routes["donationRoutes.ts / expenseRoutes.ts / campaignGoalRoutes.ts"]
        Controllers["DonationController.ts / ExpenseController.ts / CampaignGoalController.ts"]
        Services["Services Layer"]
        Models["Sequelize Models"]
    end

    subgraph Database ["PostgreSQL"]
        Tables["Donations / Expenses / CampaignGoals"]
    end

    Sidebar --> Router
    Router --> Page
    Page --> API
    API --> Routes
    Routes --> Controllers
    Controllers --> Services
    Services --> Models
    Models --> Tables
```

### Decisões de Arquitetura

1. **Reutilização de componentes existentes**: Usar `MainCard` (`ui-component/cards/MainCard.jsx`) como container principal da página, `MetricCard` (`views/helpchat/dashboard/components/MetricCard.jsx`) com prop `gradient` para os KPI cards coloridos, e `SubCard` (`ui-component/cards/SubCard.jsx`) para seções internas.

2. **Padrão de rotas do backend**: Seguir o mesmo padrão de `opportunityRoutes.ts` — Express Router com middleware `isAuth`, controllers exportando funções nomeadas (`index`, `store`, `show`, `update`, `remove`).

3. **Padrão de models**: Usar `sequelize-typescript` com decorators (`@Table`, `@Column`, `@ForeignKey`, etc.) como em `Opportunity.ts`.

4. **Padrão de migrations**: Seguir o formato de `20250130000003-create-orders.ts` — `queryInterface.createTable` com índices criados via `.then()`.

5. **API client**: Usar a instância `api` de `services/api.js` (axios com interceptor de baseURL) para todas as chamadas ao backend.

6. **Menu lateral**: Adicionar item "Doações" no grupo `helpchatAdmin` em `menu-items/helpchat.js`, usando `IconCash` (já importado no arquivo).

7. **Rota frontend**: Registrar em `MainRoutes.jsx` como `path: '/helpchat/doacoes'` com lazy loading via `Loadable`.

## Componentes e Interfaces

### Frontend

#### 1. Configuração de Navegação

**Arquivo**: `frontend-berry/src/menu-items/helpchat.js`
- Adicionar item no array `children` de `helpchatAdmin`:
```js
{
  id: 'hc-doacoes',
  title: 'Doações',
  type: 'item',
  url: '/helpchat/doacoes',
  icon: IconCash,  // já importado no arquivo
  breadcrumbs: false
}
```

**Arquivo**: `frontend-berry/src/routes/MainRoutes.jsx`
- Adicionar lazy import e rota:
```js
const HelpChatDoacoes = Loadable(lazy(() => import('views/helpchat/doacoes')));
// Na seção HELPCHAT ROUTES:
{ path: '/helpchat/doacoes', element: <HelpChatDoacoes /> }
```

#### 2. Estrutura da Página Principal

**Arquivo**: `frontend-berry/src/views/helpchat/doacoes/index.jsx`

Componente principal `DoacoesPage` que orquestra toda a página:

```
DoacoesPage
├── Cabeçalho (título + subtítulo + botões "Relatórios", "Nova Doação", "Fluxo de Caixa PDF")
├── Filtro de Período (DatePicker Data Inicial + Data Final)
├── Grid de KPI Cards (4x MetricCard com gradient)
│   ├── Arrecadação Total (verde)
│   ├── Despesas Pagas (vermelho)
│   ├── Saldo Líquido (azul)
│   └── Promessas (amarelo/laranja)
├── Meta de Campanha (SubCard com barra de progresso LinearProgress)
└── Abas (MUI Tabs)
    ├── Receitas (Doações) — Tabela com paginação, busca, CRUD
    ├── Despesas (Gastos) — Tabela com paginação, busca, CRUD
    └── Importar Extrato (OFX) — Upload + preview de transações
```

Componentes reutilizados do projeto:
- `MainCard` de `ui-component/cards/MainCard.jsx` — container da página
- `MetricCard` de `views/helpchat/dashboard/components/MetricCard.jsx` — KPI cards com `gradient`
- `SubCard` de `ui-component/cards/SubCard.jsx` — seções internas (meta, tabelas)
- Padrão de tabela com `Table`, `TablePagination`, `TextField` de busca — mesmo padrão de `views/helpchat/orders/index.jsx`

#### 3. Componentes Internos da Página

**`DonationFormDialog`** — Dialog MUI para criar/editar doação
- Campos: valor (number), status (select: confirmada/promessa/cancelada), data (DatePicker), método de pagamento (text), doador (text), observações (text)
- Validação: valor > 0, doador obrigatório, data obrigatória

**`ExpenseFormDialog`** — Dialog MUI para criar/editar despesa
- Campos: valor (number), status (select: paga/pendente/cancelada), data (DatePicker), categoria (text), fornecedor (text), observações (text)
- Validação: valor > 0, fornecedor obrigatório, data obrigatória

**`OFXImportSection`** — Seção de upload e preview de transações OFX
- Área de upload (input file accept=".ofx")
- Tabela de preview com transações extraídas
- Botão de confirmar importação

**`CampaignGoalSection`** — Seção da meta de campanha
- Exibe valor da meta, valor arrecadado, percentual, valor restante
- `LinearProgress` do MUI para barra de progresso
- Mensagem de orientação quando nenhuma meta cadastrada

### Backend

#### 4. Controllers

Seguindo o padrão de `OpportunityController.ts`:

**`DonationController.ts`** — Funções: `index`, `store`, `show`, `update`, `remove`
- `index`: aceita query params `searchParam`, `pageNumber`, `dataInicial`, `dataFinal`
- Usa `req.user.companyId` para isolamento por empresa

**`ExpenseController.ts`** — Funções: `index`, `store`, `show`, `update`, `remove`
- Mesma estrutura do DonationController

**`CampaignGoalController.ts`** — Funções: `show`, `store`, `update`
- Uma meta por empresa (upsert)

**`FinancialKPIController.ts`** — Função: `index`
- Retorna KPIs agregados (arrecadação, despesas, saldo, promessas) filtrados por período

**`OFXController.ts`** — Função: `upload`
- Recebe arquivo OFX, parseia e retorna transações para preview

**`FinancialReportController.ts`** — Função: `generatePDF`
- Gera PDF com resumo financeiro usando biblioteca como `pdfkit` ou `puppeteer`

#### 5. Routes

Seguindo o padrão de `opportunityRoutes.ts`:

**`donationRoutes.ts`**:
```
GET    /donations          → DonationController.index
POST   /donations          → DonationController.store
GET    /donations/:id      → DonationController.show
PUT    /donations/:id      → DonationController.update
DELETE /donations/:id      → DonationController.remove
```

**`expenseRoutes.ts`**:
```
GET    /expenses           → ExpenseController.index
POST   /expenses           → ExpenseController.store
GET    /expenses/:id       → ExpenseController.show
PUT    /expenses/:id       → ExpenseController.update
DELETE /expenses/:id       → ExpenseController.remove
```

**`campaignGoalRoutes.ts`**:
```
GET    /campaign-goals     → CampaignGoalController.show
POST   /campaign-goals     → CampaignGoalController.store
PUT    /campaign-goals/:id → CampaignGoalController.update
```

**`financialRoutes.ts`** (agrupa KPIs, OFX e PDF):
```
GET    /financial/kpis     → FinancialKPIController.index
POST   /financial/ofx      → OFXController.upload
GET    /financial/report    → FinancialReportController.generatePDF
```

Todas as rotas usam middleware `isAuth` (de `middleware/isAuth`).
Registradas em `routes/index.ts` com `routes.use(donationRoutes)`, etc.

#### 6. Services

Seguindo o padrão de services em `backend/src/services/`:

- `DonationService/` — `ListDonationService`, `CreateDonationService`, `ShowDonationService`, `UpdateDonationService`, `DeleteDonationService`
- `ExpenseService/` — `ListExpenseService`, `CreateExpenseService`, `ShowExpenseService`, `UpdateExpenseService`, `DeleteExpenseService`
- `CampaignGoalService/` — `ShowCampaignGoalService`, `CreateOrUpdateCampaignGoalService`
- `FinancialService/` — `GetFinancialKPIsService`, `ParseOFXService`, `GenerateFinancialPDFService`

## Modelos de Dados

### Donation (Sequelize Model)

```typescript
@Table({ tableName: "Donations" })
class Donation extends Model<Donation> {
  @PrimaryKey @AutoIncrement @Column
  id: number;

  @ForeignKey(() => Company) @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false) @Column(DataType.DECIMAL(10, 2))
  value: number;

  @AllowNull(false) @Default("confirmada")
  @Column(DataType.ENUM("confirmada", "promessa", "cancelada"))
  status: string;

  @AllowNull(false) @Column(DataType.DATEONLY)
  date: string;

  @Column
  paymentMethod: string;

  @AllowNull(false) @Column
  donor: string;

  @Column(DataType.TEXT)
  notes: string;

  @CreatedAt createdAt: Date;
  @UpdatedAt updatedAt: Date;
}
```

### Expense (Sequelize Model)

```typescript
@Table({ tableName: "Expenses" })
class Expense extends Model<Expense> {
  @PrimaryKey @AutoIncrement @Column
  id: number;

  @ForeignKey(() => Company) @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false) @Column(DataType.DECIMAL(10, 2))
  value: number;

  @AllowNull(false) @Default("pendente")
  @Column(DataType.ENUM("paga", "pendente", "cancelada"))
  status: string;

  @AllowNull(false) @Column(DataType.DATEONLY)
  date: string;

  @Column
  category: string;

  @AllowNull(false) @Column
  supplier: string;

  @Column(DataType.TEXT)
  notes: string;

  @CreatedAt createdAt: Date;
  @UpdatedAt updatedAt: Date;
}
```

### CampaignGoal (Sequelize Model)

```typescript
@Table({ tableName: "CampaignGoals" })
class CampaignGoal extends Model<CampaignGoal> {
  @PrimaryKey @AutoIncrement @Column
  id: number;

  @ForeignKey(() => Company) @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false) @Column(DataType.DECIMAL(10, 2))
  goalValue: number;

  @Column(DataType.TEXT)
  description: string;

  @CreatedAt createdAt: Date;
  @UpdatedAt updatedAt: Date;
}
```

### Migrations

Três migrações seguindo o padrão de `20250130000003-create-orders.ts`:

1. **`20260701000001-create-donations.ts`** — Cria tabela `Donations` com campos: `id`, `companyId` (FK → Companies), `value` (DECIMAL 10,2), `status` (ENUM), `date` (DATEONLY), `paymentMethod`, `donor`, `notes` (TEXT), `createdAt`, `updatedAt`. Índices em `companyId`, `status`, `date`, `[companyId, date]`.

2. **`20260701000002-create-expenses.ts`** — Cria tabela `Expenses` com campos: `id`, `companyId` (FK → Companies), `value` (DECIMAL 10,2), `status` (ENUM), `date` (DATEONLY), `category`, `supplier`, `notes` (TEXT), `createdAt`, `updatedAt`. Índices em `companyId`, `status`, `date`, `[companyId, date]`.

3. **`20260701000003-create-campaign-goals.ts`** — Cria tabela `CampaignGoals` com campos: `id`, `companyId` (FK → Companies, unique), `goalValue` (DECIMAL 10,2), `description` (TEXT), `createdAt`, `updatedAt`. Índice em `companyId`.

### Interfaces da API (Request/Response)

**GET /donations?searchParam=&pageNumber=1&dataInicial=&dataFinal=**
```json
{
  "records": [{ "id": 1, "value": 500.00, "status": "confirmada", "date": "2025-07-01", "paymentMethod": "PIX", "donor": "João", "notes": "" }],
  "count": 25,
  "hasMore": true
}
```

**GET /financial/kpis?dataInicial=2025-07-01&dataFinal=2025-07-31**
```json
{
  "totalDonations": 15000.00,
  "totalExpenses": 8000.00,
  "netBalance": 7000.00,
  "totalPromises": 3000.00
}
```

**POST /financial/ofx** (multipart/form-data com arquivo)
```json
{
  "transactions": [
    { "type": "credit", "value": 500.00, "date": "2025-07-01", "description": "TED recebida", "fitId": "202507010001" },
    { "type": "debit", "value": 200.00, "date": "2025-07-02", "description": "Pagamento fornecedor", "fitId": "202507020001" }
  ]
}
```

**GET /financial/report?dataInicial=&dataFinal=**
- Retorna `Content-Type: application/pdf` com o arquivo PDF para download.

## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Cálculo correto dos KPIs financeiros

*Para qualquer* conjunto de doações e despesas dentro de um período, os KPIs retornados devem satisfazer simultaneamente: (a) arrecadação total = soma dos valores de doações com status "confirmada", (b) despesas pagas = soma dos valores de despesas com status "paga", (c) saldo líquido = arrecadação total − despesas pagas, (d) promessas = soma dos valores de doações com status "promessa".

**Valida: Requisitos 4.2, 4.3, 4.4, 4.5**

### Propriedade 2: Filtragem por período retorna apenas registros no intervalo

*Para qualquer* intervalo de datas (dataInicial, dataFinal) e qualquer conjunto de doações e despesas, todos os registros retornados pela API devem ter a data dentro do intervalo [dataInicial, dataFinal], e nenhum registro fora do intervalo deve ser retornado.

**Valida: Requisitos 3.2, 12.4, 12.5**

### Propriedade 3: Round-trip de persistência de registros financeiros

*Para qualquer* doação, despesa ou meta de campanha válida, criar o registro via API e depois consultá-lo deve retornar os mesmos dados (valor, status, data, campos textuais) que foram enviados na criação.

**Valida: Requisitos 7.5, 8.5, 11.1, 11.2, 11.3**

### Propriedade 4: Paginação limita registros por página

*Para qualquer* número de registros de doações ou despesas, a listagem paginada deve retornar no máximo 10 registros por página, e a soma de registros em todas as páginas deve ser igual ao total de registros.

**Valida: Requisitos 7.2, 8.2**

### Propriedade 5: Busca textual retorna apenas resultados correspondentes

*Para qualquer* termo de busca e conjunto de doações (ou despesas), todos os registros retornados devem conter o termo de busca em pelo menos um dos campos pesquisáveis (doador/fornecedor, observações, valor/categoria).

**Valida: Requisitos 7.3, 8.3**

### Propriedade 6: Rejeição de dados inválidos

*Para qualquer* tentativa de criação de doação ou despesa com dados inválidos (valor ≤ 0, doador/fornecedor vazio, data ausente), o sistema deve rejeitar a requisição com erro de validação e não criar nenhum registro.

**Valida: Requisitos 7.6, 8.6**

### Propriedade 7: Cálculo do percentual de progresso da meta

*Para qualquer* valor de meta > 0 e valor arrecadado ≥ 0, o percentual de progresso deve ser igual a min(100, (arrecadado / meta) × 100), arredondado para duas casas decimais.

**Valida: Requisitos 5.2, 5.3**

### Propriedade 8: Parsing de OFX extrai todas as transações

*Para qualquer* arquivo OFX válido contendo N transações, o parser deve retornar exatamente N transações, cada uma com tipo (credit/debit), valor, data e descrição correspondentes ao conteúdo do arquivo.

**Valida: Requisito 9.2**

### Propriedade 9: Mapeamento correto de transações OFX para registros

*Para qualquer* conjunto de transações importadas de um arquivo OFX, transações do tipo "credit" devem gerar registros de Doação e transações do tipo "debit" devem gerar registros de Despesa, com os valores e datas preservados.

**Valida: Requisito 9.3**

### Propriedade 10: Isolamento de dados por empresa

*Para qualquer* requisição autenticada, os registros retornados (doações, despesas, metas) devem pertencer exclusivamente à empresa (companyId) do usuário autenticado, e tentativas de acessar dados de outra empresa devem ser rejeitadas com HTTP 403.

**Valida: Requisitos 11.4, 12.10**

### Propriedade 11: Requisições não autenticadas são rejeitadas

*Para qualquer* endpoint da API financeira, uma requisição sem token de autenticação válido deve retornar HTTP 401.

**Valida: Requisito 12.9**

### Propriedade 12: PDF contém informações obrigatórias do cabeçalho

*Para qualquer* requisição de geração de PDF com período válido, o documento gerado deve conter o nome da campanha, o período selecionado (dataInicial e dataFinal) e a data de geração do relatório.

**Valida: Requisito 10.2**

## Tratamento de Erros

| Cenário | Frontend | Backend |
|---------|----------|---------|
| Falha na API (rede/500) | Snackbar com mensagem genérica de erro | Log do erro, retorna JSON `{ error: "mensagem" }` |
| Validação de formulário | Mensagens inline nos campos inválidos | Retorna HTTP 400 com detalhes dos campos |
| Arquivo OFX inválido/corrompido | Mensagem de erro na área de upload | Retorna HTTP 400 com `{ error: "Arquivo OFX inválido" }` |
| Formato de arquivo não-OFX | Validação no frontend (accept=".ofx") + backend | Retorna HTTP 400 com `{ error: "Apenas arquivos OFX são aceitos" }` |
| Sem autenticação | Redirect para login (interceptor axios existente) | HTTP 401 |
| Acesso cross-company | N/A (companyId vem do token) | HTTP 403 |
| Falha na geração do PDF | Snackbar "Erro ao gerar relatório. Tente novamente." | Retorna HTTP 500 com `{ error: "Falha ao gerar PDF" }` |
| Meta não cadastrada | Exibe mensagem orientando configuração | Retorna HTTP 404 ou `{ goal: null }` |
| Valor monetário com formatação inválida | Validação no input (aceita apenas números) | Rejeita valores não-numéricos |

## Estratégia de Testes

### Abordagem Dual: Testes Unitários + Testes Baseados em Propriedades

A estratégia combina testes unitários (exemplos específicos, edge cases) com testes baseados em propriedades (validação universal com inputs gerados aleatoriamente).

### Biblioteca de Testes Baseados em Propriedades

- **Backend (TypeScript/Node.js)**: `fast-check` com Jest
- **Frontend (React/JSX)**: `fast-check` com Vitest (ou Jest conforme configuração existente em `backend/jest.config.js`)
- Cada teste de propriedade deve executar no mínimo **100 iterações**

### Testes Unitários

Focam em exemplos específicos, edge cases e integrações:

- Renderização dos componentes (KPI cards, tabelas, formulários, abas)
- Inicialização com valores padrão (mês corrente no filtro, aba Receitas ativa)
- Edge cases: meta não cadastrada, lista vazia, arquivo OFX corrompido, valor zero
- Integração: chamadas à API com mock, navegação entre abas
- Migrations: verificar que as tabelas são criadas com os campos corretos

### Testes Baseados em Propriedades

Cada propriedade do design deve ser implementada como um **único teste** com `fast-check`:

- **Tag format**: `Feature: financial-dashboard, Property {N}: {título}`
- Mínimo 100 iterações por teste
- Cada teste referencia a propriedade correspondente do design

Mapeamento:

| Propriedade | Teste |
|-------------|-------|
| 1. KPIs financeiros | Gerar doações/despesas aleatórias, calcular KPIs, verificar fórmulas |
| 2. Filtragem por período | Gerar registros com datas aleatórias, filtrar, verificar que todos estão no intervalo |
| 3. Round-trip persistência | Gerar dados aleatórios, criar via service, consultar, comparar |
| 4. Paginação | Gerar N registros, paginar, verificar max 10 por página e total correto |
| 5. Busca textual | Gerar registros e termos de busca, verificar que resultados contêm o termo |
| 6. Rejeição de inválidos | Gerar dados inválidos (valor ≤ 0, campos vazios), verificar rejeição |
| 7. Progresso da meta | Gerar meta e arrecadação aleatórias, verificar fórmula do percentual |
| 8. Parsing OFX | Gerar transações OFX sintéticas, parsear, verificar extração correta |
| 9. Mapeamento OFX | Gerar transações credit/debit, importar, verificar tipo de registro criado |
| 10. Isolamento por empresa | Gerar dados para múltiplas empresas, verificar que cada uma só vê os seus |
| 11. Auth obrigatória | Testar endpoints sem token, verificar 401 |
| 12. PDF com cabeçalho | Gerar PDFs com períodos aleatórios, verificar presença dos campos obrigatórios |
