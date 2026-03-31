# Design — Relatórios Políticos

## Visão Geral

O módulo de Relatórios Políticos é uma página de dashboard única (`/helpchat/relatorios`) que consolida dados de múltiplos modelos existentes (Contact, Chamado, PoliticalEvent, TeamTask, Donation, Expense, Pipeline, PipelineStage, Opportunity, Visit, ZoneGoal) em gráficos e tabelas interativos. A arquitetura segue o padrão existente do projeto: um endpoint backend que agrega todos os dados e um frontend React com react-apexcharts para visualização.

### Decisões de Design

1. **Endpoint único de agregação**: Um único `GET /political-reports/dashboard` retorna todos os dados necessários, evitando múltiplas chamadas do frontend e simplificando o gerenciamento de estado.
2. **Agrupamento temporal dinâmico**: O backend decide se agrupa por semana (≤60 dias) ou mês (>60 dias) com base no intervalo de datas, conforme requisito 3.3/3.4.
3. **PDF via html2canvas + jsPDF**: Captura a página renderizada como imagem e gera PDF, reutilizando dependências já instaladas no projeto.
4. **Componentes Berry existentes**: MainCard, SubCard para layout; react-apexcharts para gráficos; MUI Grid/Table para tabelas.

## Arquitetura

```mermaid
graph TD
    subgraph Frontend ["Frontend (React - Berry)"]
        A[PoliticalReportsPage] --> B[DateRangeFilter]
        A --> C[ContactsChart]
        A --> D[DemandsChart]
        A --> E[PipelineChart]
        A --> F[ActivityHeatmap]
        A --> G[LeadershipRanking]
        A --> H[ZoneGoalsProgress]
        A --> I[FinancialSummary]
        A --> J[TeamTasksSummary]
        A --> K[EventsSummary]
        A --> L[ExportPdfButton]
    end

    subgraph Backend ["Backend (Express + Sequelize)"]
        M[PoliticalReportController] --> N[GetPoliticalReportDashboardService]
        N --> O[(Contact)]
        N --> P[(Chamado)]
        N --> Q[(PoliticalEvent)]
        N --> R[(TeamTask)]
        N --> S[(Donation)]
        N --> T[(Expense)]
        N --> U[(Pipeline / PipelineStage / Opportunity)]
        N --> V[(Visit)]
        N --> W[(ZoneGoal)]
    end

    A -->|GET /political-reports/dashboard| M
```

## Componentes e Interfaces

### Backend

#### Rota: `GET /political-reports/dashboard`

- **Arquivo**: `backend/src/routes/politicalReportRoutes.ts`
- **Controller**: `backend/src/controllers/PoliticalReportController.ts`
- **Service**: `backend/src/services/PoliticalReportService/GetPoliticalReportDashboardService.ts`
- **Middleware**: `isAuth` (autenticação JWT, padrão existente)

**Query Parameters**:
| Parâmetro | Tipo | Obrigatório | Descrição |
|-----------|------|-------------|-----------|
| startDate | string (YYYY-MM-DD) | Sim | Data inicial do filtro |
| endDate | string (YYYY-MM-DD) | Sim | Data final do filtro |

**Response** (JSON):
```typescript
interface PoliticalReportDashboard {
  contactsByPeriod: {
    labels: string[];           // ex: ["2025-W01", "2025-W02"] ou ["2025-01", "2025-02"]
    data: number[];             // contagem de contatos por período
    groupBy: "week" | "month";
  };
  demandsByNeighborhood: {
    neighborhoods: string[];    // nomes dos bairros
    categories: string[];       // nomes das categorias
    series: { name: string; data: number[] }[];  // séries empilhadas
  };
  pipelineEvolution: {
    labels: string[];           // períodos (semana/mês)
    stages: {
      name: string;
      color: string;
      data: number[];
    }[];
  };
  activityHeatmap: {
    neighborhoods: string[];
    visits: number[];
    events: number[];
    tasks: number[];
    demands: number[];
  };
  leadershipRanking: {
    contactId: number;
    contactName: string;
    stageName: string;
    visits: number;
    tasks: number;
    events: number;
    totalScore: number;
  }[];
  zoneGoals: {
    zoneName: string;
    targetContacts: number;
    currentContacts: number;
    percentage: number;
  }[];
  financialSummary: {
    totalDonations: number;
    totalExpenses: number;
    balance: number;
    monthlyData: {
      labels: string[];
      donations: number[];
      expenses: number[];
    };
  };
  teamTasks: {
    userId: number;
    userName: string;
    completed: number;
    inProgress: number;
    pending: number;
    overdue: number;
    total: number;
  }[];
  eventsSummary: {
    byStatus: { planned: number; confirmed: number; done: number; cancelled: number };
    byType: {
      types: string[];
      series: { name: string; data: number[] }[];
    };
  };
}
```

### Frontend

#### Página Principal: `PoliticalReportsPage`
- **Arquivo**: `frontend-berry/src/views/helpchat/relatorios/index.jsx`
- **Rota**: `/helpchat/relatorios` (registrada em `MainRoutes.jsx`)
- **Layout**: MainCard com título "Relatórios Políticos", filtro de período no topo, seções em Grid vertical

#### Componentes internos (todos no mesmo diretório `relatorios/`):

| Componente | Tipo de Gráfico | Biblioteca |
|------------|----------------|------------|
| `ContactsChart` | Barras | react-apexcharts |
| `DemandsChart` | Barras empilhadas | react-apexcharts |
| `PipelineChart` | Linhas | react-apexcharts |
| `ActivityHeatmap` | Tabela com cores | MUI Table |
| `LeadershipRanking` | Tabela | MUI Table |
| `ZoneGoalsProgress` | Barras de progresso | MUI LinearProgress |
| `FinancialSummary` | Cards + Barras | react-apexcharts + MUI |
| `TeamTasksSummary` | Tabela | MUI Table |
| `EventsSummary` | Cards + Barras agrupadas | react-apexcharts + MUI |
| `ExportPdfButton` | Botão | html2canvas + jsPDF |

#### Sidebar
- **Arquivo**: `frontend-berry/src/menu-items/helpchat.js`
- Adicionar item `hc-relatorios-politicos` no grupo `helpchatTickets` (Atendimentos)


## Modelos de Dados

### Modelos Existentes Utilizados (sem alterações)

Os modelos abaixo já existem no projeto e serão consultados pelo service de agregação:

| Modelo | Tabela | Campos-chave para relatórios |
|--------|--------|------------------------------|
| `Contact` | Contacts | `id`, `name`, `neighborhood`, `city`, `zonaEleitoral`, `companyId`, `createdAt` |
| `Chamado` | Chamados | `id`, `title`, `category`, `status`, `contactId`, `companyId`, `createdAt` |
| `PoliticalEvent` | PoliticalEvents | `id`, `type`, `status`, `startDate`, `companyId` |
| `TeamTask` | TeamTasks | `id`, `userId`, `status`, `dueDate`, `contactId`, `companyId` |
| `Visit` | Visits | `id`, `contactId`, `userId`, `visitDate`, `companyId` |
| `ZoneGoal` | ZoneGoals | `id`, `zoneName`, `targetContacts`, `companyId` |
| `Pipeline` | Pipelines | `id`, `type`, `companyId` |
| `PipelineStage` | PipelineStages | `id`, `name`, `color`, `order`, `pipelineId` |
| `Opportunity` | Opportunities | `id`, `contactId`, `stageId`, `pipelineId`, `companyId`, `createdAt` |
| `OpportunityHistory` | OpportunityHistories | `id`, `opportunityId`, `stageId`, `createdAt` |
| `Donation` | Donations | `id`, `value`, `status`, `date`, `companyId` |
| `Expense` | Expenses | `id`, `value`, `status`, `date`, `category`, `companyId` |
| `User` | Users | `id`, `name`, `companyId` |

### Nenhum modelo novo é necessário

Todos os dados são derivados de consultas de agregação (COUNT, SUM, GROUP BY) sobre os modelos existentes.

### Lógica de Agregação do Service

O `GetPoliticalReportDashboardService` executa as seguintes queries em paralelo via `Promise.all`:

1. **contactsByPeriod**: `Contact.findAll` com `GROUP BY DATE_TRUNC('week'|'month', "createdAt")` filtrado por `createdAt BETWEEN startDate AND endDate` e `companyId`
2. **demandsByNeighborhood**: `Chamado.findAll` com JOIN em Contact, `GROUP BY Contact.neighborhood, Chamado.category`, filtrado por `status IN ('resolvido', 'concluído')` e período
3. **pipelineEvolution**: `OpportunityHistory.findAll` com JOIN em PipelineStage e Pipeline (type='political'), agrupado por período e stageId
4. **activityHeatmap**: Quatro queries paralelas (Visit, PoliticalEvent, TeamTask, Chamado) com JOIN em Contact, agrupadas por `Contact.neighborhood`
5. **leadershipRanking**: `Opportunity.findAll` com JOIN em Contact e PipelineStage (name IN ['Liderança', 'Fidelizado']), com subqueries para contar Visit, TeamTask e PoliticalEvent por contato
6. **zoneGoals**: `ZoneGoal.findAll` com subquery para contar Contact por `zonaEleitoral`
7. **financialSummary**: Reutiliza padrão do `GetFinancialKPIsService` existente, adicionando agrupamento mensal
8. **teamTasks**: `TeamTask.findAll` com JOIN em User, `GROUP BY userId, status`, filtrado por `dueDate BETWEEN startDate AND endDate`
9. **eventsSummary**: `PoliticalEvent.findAll` com `GROUP BY type, status`, filtrado por `startDate BETWEEN startDate AND endDate`


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Agrupamento temporal dinâmico

*Para qualquer* intervalo de datas (startDate, endDate), se a diferença em dias for ≤ 60, o campo `groupBy` retornado pelo endpoint deve ser `"week"`; caso contrário, deve ser `"month"`. Os labels retornados devem corresponder ao agrupamento escolhido.

**Valida: Requisitos 3.2, 3.3, 3.4**

### Propriedade 2: Validação de intervalo de datas inválido

*Para qualquer* par de datas onde startDate > endDate, o endpoint deve retornar status HTTP 400 com mensagem de erro descritiva, e o frontend deve exibir mensagem de erro ao usuário.

**Valida: Requisitos 2.4, 13.5**

### Propriedade 3: Contagem de contatos por período

*Para qualquer* conjunto de contatos e intervalo de datas, a soma de todos os valores em `contactsByPeriod.data` deve ser igual à contagem de contatos com `createdAt` dentro do intervalo [startDate, endDate] e pertencentes ao `companyId` do usuário.

**Valida: Requisitos 3.5, 13.3**

### Propriedade 4: Filtragem de demandas por status

*Para qualquer* conjunto de chamados, apenas aqueles com `status` em `['resolvido', 'concluído']` e `createdAt` dentro do período devem ser contabilizados no `demandsByNeighborhood`. A soma de todos os valores nas séries deve ser igual à contagem de chamados que atendem esses critérios.

**Valida: Requisitos 4.2**

### Propriedade 5: Agrupamento de demandas por bairro

*Para qualquer* chamado contabilizado no relatório de demandas, ele deve ser agrupado pelo campo `neighborhood` do seu Contact associado. Se o Contact não existir ou não possuir `neighborhood`, o chamado deve aparecer no grupo "Sem Bairro".

**Valida: Requisitos 4.3, 4.5**

### Propriedade 6: Pipeline filtra apenas tipo político

*Para qualquer* resultado de `pipelineEvolution`, todos os estágios listados devem pertencer a um Pipeline com `type = 'political'`. Nenhum estágio de pipelines de outros tipos deve aparecer.

**Valida: Requisitos 5.2**

### Propriedade 7: Cores dos estágios do pipeline

*Para qualquer* estágio retornado em `pipelineEvolution.stages`, o campo `color` deve ser igual ao campo `color` do respectivo `PipelineStage` no banco de dados.

**Valida: Requisitos 5.4**

### Propriedade 8: Contagem de atividades por bairro no heatmap

*Para qualquer* bairro listado no `activityHeatmap`, a contagem de visitas, eventos, tarefas e atendimentos deve ser igual à contagem real de Visit, PoliticalEvent, TeamTask e Chamado cujo Contact associado possui aquele `neighborhood`, dentro do período filtrado.

**Valida: Requisitos 6.4**

### Propriedade 9: Intensidade de cor proporcional ao valor no heatmap

*Para qualquer* par de células no heatmap, se o valor da célula A for maior que o valor da célula B, a intensidade da cor de fundo de A deve ser maior ou igual à de B (função monotonicamente não-decrescente).

**Valida: Requisitos 6.5**

### Propriedade 10: Ranking filtra apenas estágios Liderança/Fidelizado

*Para qualquer* contato listado no `leadershipRanking`, ele deve possuir pelo menos uma Opportunity em um PipelineStage com nome "Liderança" ou "Fidelizado".

**Valida: Requisitos 7.2**

### Propriedade 11: Pontuação total é soma das atividades

*Para qualquer* entrada no `leadershipRanking`, o campo `totalScore` deve ser igual a `visits + tasks + events`.

**Valida: Requisitos 7.4**

### Propriedade 12: Ranking ordenado e limitado

*Para qualquer* resultado de `leadershipRanking`, a lista deve estar ordenada por `totalScore` em ordem decrescente, e o comprimento da lista deve ser no máximo 20.

**Valida: Requisitos 7.5, 7.6**

### Propriedade 13: Cálculo de percentual de metas por zona

*Para qualquer* zona em `zoneGoals`, o campo `percentage` deve ser igual a `(currentContacts / targetContacts) * 100`, onde `currentContacts` é a contagem de Contact com `zonaEleitoral` correspondente ao `zoneName`.

**Valida: Requisitos 8.3**

### Propriedade 14: Cor da barra de progresso por faixa de percentual

*Para qualquer* zona em `zoneGoals`, a cor da barra de progresso deve ser: verde se `percentage >= 100`, amarela se `50 <= percentage < 100`, vermelha se `percentage < 50`.

**Valida: Requisitos 8.5, 8.6, 8.7**

### Propriedade 15: Filtragem financeira por status

*Para qualquer* resultado de `financialSummary`, `totalDonations` deve ser igual à soma dos `value` de Donation com `status = 'confirmada'` e `date` no período, e `totalExpenses` deve ser igual à soma dos `value` de Expense com `status = 'paga'` e `date` no período.

**Valida: Requisitos 9.2, 9.3**

### Propriedade 16: Saldo financeiro é diferença entre doações e despesas

*Para qualquer* resultado de `financialSummary`, `balance` deve ser igual a `totalDonations - totalExpenses`.

**Valida: Requisitos 9.4**

### Propriedade 17: Cor do saldo financeiro

*Para qualquer* valor de `balance`, a cor exibida deve ser vermelha se `balance < 0`, verde se `balance >= 0`.

**Valida: Requisitos 9.6, 9.7**

### Propriedade 18: Agregação de tarefas por usuário e período

*Para qualquer* resultado de `teamTasks`, as contagens (`completed`, `inProgress`, `pending`, `overdue`) devem somar ao `total`, e apenas TeamTask com `dueDate` dentro do período devem ser contabilizadas. Cada entrada deve corresponder a um userId único.

**Valida: Requisitos 10.2, 10.4**

### Propriedade 19: Agregação de eventos por tipo e status

*Para qualquer* resultado de `eventsSummary.byType`, os eventos devem estar agrupados pelo campo `type`, com séries representando cada `status` (Planejado, Confirmado, Realizado, Cancelado). A soma de todos os valores nas séries por tipo deve ser igual ao total de eventos daquele tipo no período.

**Valida: Requisitos 11.3, 11.4**

### Propriedade 20: Totais de eventos por status são consistentes

*Para qualquer* resultado de `eventsSummary`, a soma de `byStatus.planned + byStatus.confirmed + byStatus.done + byStatus.cancelled` deve ser igual ao total de PoliticalEvent com `startDate` dentro do período.

**Valida: Requisitos 11.5**

### Propriedade 21: Resposta do endpoint contém todas as seções

*Para qualquer* resposta válida do endpoint `/political-reports/dashboard`, o JSON deve conter todas as chaves: `contactsByPeriod`, `demandsByNeighborhood`, `pipelineEvolution`, `activityHeatmap`, `leadershipRanking`, `zoneGoals`, `financialSummary`, `teamTasks`, `eventsSummary`.

**Valida: Requisitos 13.4**


## Tratamento de Erros

### Backend

| Cenário | Código HTTP | Resposta |
|---------|-------------|----------|
| `startDate` ou `endDate` ausente ou inválida | 400 | `{ error: "Parâmetros startDate e endDate são obrigatórios e devem estar no formato YYYY-MM-DD" }` |
| `startDate` > `endDate` | 400 | `{ error: "A data inicial não pode ser posterior à data final" }` |
| Token JWT ausente ou inválido | 401 | `{ error: "Token inválido" }` (tratado pelo middleware `isAuth` existente) |
| Erro interno na agregação de dados | 500 | `{ error: "Erro ao gerar relatórios" }` com log detalhado no servidor |

### Frontend

| Cenário | Comportamento |
|---------|---------------|
| Erro na chamada API (rede/servidor) | Exibe toast de erro "Erro ao carregar relatórios. Tente novamente." via snackbar |
| Data inicial > data final | Exibe mensagem inline no filtro, bloqueia a requisição |
| Dados vazios para um relatório | Exibe mensagem "Sem dados para o período selecionado" dentro do card correspondente |
| Falha na exportação PDF | Exibe toast de erro "Falha ao exportar PDF. Tente novamente." |
| Loading state | Exibe `LinearProgress` no topo da página e skeletons nos cards durante carregamento |

## Estratégia de Testes

### Abordagem Dual: Testes Unitários + Testes Baseados em Propriedades

O módulo utiliza duas abordagens complementares de teste:

- **Testes unitários**: Verificam exemplos específicos, edge cases e condições de erro
- **Testes baseados em propriedades**: Verificam propriedades universais com entradas geradas aleatoriamente

### Biblioteca de Testes Baseados em Propriedades

- **Backend**: `fast-check` com Jest (já configurado no projeto via `jest.config.js`)
- **Frontend**: `fast-check` com o framework de testes existente
- Cada teste de propriedade deve executar no mínimo **100 iterações**
- Cada teste deve referenciar a propriedade do design com o formato: `Feature: political-reports, Property {N}: {título}`

### Testes Unitários (Backend)

| Teste | Descrição |
|-------|-----------|
| Endpoint retorna 400 para datas inválidas | Verifica que parâmetros malformados retornam erro |
| Endpoint retorna 401 sem autenticação | Verifica que o middleware isAuth bloqueia acesso |
| Endpoint retorna JSON com todas as seções | Verifica estrutura da resposta |
| Agrupamento por semana para intervalo ≤ 60 dias | Exemplo específico com datas fixas |
| Agrupamento por mês para intervalo > 60 dias | Exemplo específico com datas fixas |
| Chamados sem bairro agrupados em "Sem Bairro" | Edge case para demandas |
| Ranking limitado a 20 resultados | Edge case com mais de 20 contatos |
| Bairros sem atividade omitidos do heatmap | Edge case para heatmap |
| Saldo negativo formatado em vermelho | Exemplo específico |
| Falha na geração de PDF exibe erro | Edge case para exportação |

### Testes Baseados em Propriedades (Backend)

Cada propriedade de corretude (1-21) deve ser implementada como um **único** teste baseado em propriedades usando `fast-check`. Os testes geram dados aleatórios (datas, contatos, chamados, etc.) e verificam que as invariantes são mantidas.

Exemplos de geradores necessários:
- `arbitraryDateRange()`: Gera pares (startDate, endDate) válidos
- `arbitraryContact()`: Gera contatos com neighborhood e zonaEleitoral aleatórios
- `arbitraryChamado()`: Gera chamados com status e categoria aleatórios
- `arbitraryDonation()`: Gera doações com valor e status aleatórios
- `arbitraryExpense()`: Gera despesas com valor e status aleatórios
- `arbitraryTeamTask()`: Gera tarefas com status e dueDate aleatórios
- `arbitraryPoliticalEvent()`: Gera eventos com type e status aleatórios

### Testes Frontend

| Teste | Tipo |
|-------|------|
| Página renderiza todas as seções | Unitário |
| Filtro de período com valores padrão (últimos 30 dias) | Unitário |
| Filtro bloqueia requisição quando startDate > endDate | Unitário |
| Função de cor do heatmap é monotônica | Propriedade |
| Função de cor da barra de progresso por faixa | Propriedade |
| Função de cor do saldo financeiro | Propriedade |
| Botão Exportar PDF exibe loading durante geração | Unitário |
