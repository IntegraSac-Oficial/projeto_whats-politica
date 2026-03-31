# Design — Tarefas da Equipe

## Visão Geral

O módulo "Tarefas da Equipe" adiciona um sistema de gerenciamento de tarefas internas ao CRM político. O módulo é completamente isolado dos módulos existentes (Chamados, Agenda Política, Agendamentos WhatsApp), utilizando modelos, rotas, controllers e services próprios.

A arquitetura segue os padrões já estabelecidos no projeto:
- **Backend**: Sequelize-typescript models, Express controllers, Yup validation, services separados por operação (padrão Donation)
- **Frontend**: React com Material UI (Berry template), componentes `MainCard`, `SubCard`, `MetricCard`, lazy loading via `Loadable`
- **API**: REST com autenticação via middleware `isAuth`, filtragem por `companyId` do usuário autenticado

### Decisões de Design

1. **Detecção de atraso híbrida**: O status "atrasada" é atualizado tanto por um cron job diário quanto no momento da listagem (endpoint GET), garantindo dados sempre atualizados sem depender exclusivamente do cron.
2. **Subtarefas inline**: Subtarefas (TeamTaskItem) são criadas/atualizadas junto com a tarefa pai nos endpoints POST/PUT, simplificando a API. O toggle individual de subtarefa tem endpoint PATCH dedicado.
3. **Badge no menu lateral**: A contagem de tarefas atrasadas é obtida via endpoint dedicado `/team-tasks/overdue-count` para evitar chamadas pesadas ao carregar o menu.

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (frontend-berry)"]
        Menu["helpchat.js<br/>Item 'Tarefas'"]
        Routes["MainRoutes.jsx<br/>Rota /helpchat/tarefas"]
        Page["views/helpchat/tarefas/index.jsx"]
        Modal["TaskFormDialog"]
        KPI["MetricCard x4"]
        Table["Tabela de Tarefas"]
    end

    subgraph Backend["Backend (Express + Sequelize)"]
        Router["teamTaskRoutes.ts"]
        Controller["TeamTaskController.ts"]
        Services["Services"]
        Models["TeamTask + TeamTaskItem"]
        Cron["CronJob: CheckOverdueTasks"]
    end

    subgraph DB["PostgreSQL"]
        TeamTasks["TeamTasks"]
        TeamTaskItems["TeamTaskItems"]
    end

    Menu --> Routes
    Routes --> Page
    Page --> KPI
    Page --> Table
    Page --> Modal

    Page -->|API calls| Router
    Router -->|isAuth| Controller
    Controller --> Services
    Services --> Models
    Models --> TeamTasks
    Models --> TeamTaskItems
    Cron --> Services
```

## Componentes e Interfaces

### Backend

#### Rotas (`backend/src/routes/teamTaskRoutes.ts`)

Segue o padrão de `donationRoutes.ts`:

```typescript
// Endpoints
GET    /team-tasks              // Listagem paginada com filtros
GET    /team-tasks/kpis         // Indicadores KPI
GET    /team-tasks/dashboard    // Dados para dashboard (atrasadas + próximas)
GET    /team-tasks/overdue-count // Contagem de atrasadas do usuário (para badge)
GET    /team-tasks/:id          // Detalhes com subtarefas e associações
POST   /team-tasks              // Criar tarefa com subtarefas
PUT    /team-tasks/:id          // Atualizar tarefa e subtarefas
DELETE /team-tasks/:id          // Excluir tarefa (cascade subtarefas)
PATCH  /team-tasks/:taskId/items/:itemId/toggle  // Toggle subtarefa
```

Todas as rotas protegidas pelo middleware `isAuth`.

#### Controller (`backend/src/controllers/TeamTaskController.ts`)

Segue o padrão de `DonationController.ts` — funções exportadas `index`, `store`, `show`, `update`, `remove`, `kpis`, `dashboard`, `overdueCount`, `toggleItem`.

```typescript
// Interfaces de Query
interface IndexQuery {
  searchParam?: string;
  pageNumber?: string;
  status?: string;
  priority?: string;
  userId?: string;
  dueDateStart?: string;
  dueDateEnd?: string;
}
```

#### Services (`backend/src/services/TeamTaskService/`)

| Service | Descrição |
|---------|-----------|
| `ListTeamTaskService.ts` | Listagem paginada com filtros (status, priority, userId, período). Atualiza tarefas atrasadas antes de retornar. |
| `CreateTeamTaskService.ts` | Criação com validação Yup. Cria subtarefas em transação. |
| `ShowTeamTaskService.ts` | Busca por id com includes (TeamTaskItem, User, Contact, Chamado, PoliticalEvent). |
| `UpdateTeamTaskService.ts` | Atualização com sync de subtarefas (cria novas, atualiza existentes, remove ausentes). |
| `DeleteTeamTaskService.ts` | Exclusão por id + companyId. CASCADE remove subtarefas. |
| `GetTeamTaskKPIsService.ts` | Retorna contadores: total, pendentes, atrasadas, concluídas nos últimos 7 dias. |
| `GetTeamTaskDashboardService.ts` | Retorna atrasadas count + tarefas com prazo nos próximos 3 dias. |
| `GetOverdueCountService.ts` | Contagem de atrasadas por userId (para badge do menu). |
| `ToggleTeamTaskItemService.ts` | Alterna campo `completed` de um TeamTaskItem. |
| `CheckOverdueTasksService.ts` | Atualiza status para "atrasada" onde dueDate < hoje e status in ("pendente", "em_andamento"). |

### Frontend

#### Página (`frontend-berry/src/views/helpchat/tarefas/index.jsx`)

Segue o padrão da página `doacoes/index.jsx`:

```
┌─────────────────────────────────────────────────────┐
│ MainCard: Header "Tarefas da Equipe" + Filtros      │
│   [Status ▼] [Prioridade ▼] [Responsável ▼]        │
│   [Data Início] [Data Fim] [+ Nova Tarefa]          │
├─────────────────────────────────────────────────────┤
│ Grid 4x MetricCard (KPIs)                           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │ Total    │ │Pendentes │ │Atrasadas │ │Concl.  │ │
│  │   42     │ │   15     │ │    8     │ │  12    │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────┘ │
├─────────────────────────────────────────────────────┤
│ SubCard: Tabela de Tarefas                          │
│  Título | Responsável | Prazo | Prioridade | Status │
│  ─────────────────────────────────────────────────  │
│  ...rows...                                         │
│  TablePagination                                    │
└─────────────────────────────────────────────────────┘
```

Componentes utilizados:
- `MainCard` — card principal com header e filtros
- `SubCard` — wrapper da tabela
- `MetricCard` — 4 cards de KPI com gradientes coloridos
- `Dialog` (MUI) — modal de criação/edição (`TaskFormDialog`)

#### Modal de Tarefa (`TaskFormDialog`)

Campos:
- Título (TextField, obrigatório)
- Descrição (TextField multiline)
- Prazo (DatePicker, obrigatório)
- Prioridade (Select: baixa/média/alta/urgente, obrigatório)
- Status (Select: pendente/em_andamento/concluída/atrasada)
- Responsável (Select de usuários, obrigatório)
- Contato (Autocomplete com busca, opcional)
- Chamado (Autocomplete com busca, opcional)
- Evento Político (Autocomplete com busca, opcional)
- Seção Checklist: lista de subtarefas com add/remove/reorder

#### Navegação

- **helpchat.js**: Novo item `hc-tarefas` no grupo `helpchatTickets`, após "Agenda", com ícone `IconChecklist`
- **MainRoutes.jsx**: Nova rota `{ path: '/helpchat/tarefas', element: <HelpChatTarefas /> }`


#### Interfaces de Request/Response da API

```typescript
// POST /team-tasks — Request Body
interface CreateTeamTaskRequest {
  title: string;              // obrigatório, max 255
  description?: string;       // opcional, texto longo
  dueDate: string;            // obrigatório, formato YYYY-MM-DD
  priority: "baixa" | "media" | "alta" | "urgente";  // obrigatório
  status?: "pendente" | "em_andamento" | "concluida" | "atrasada"; // default "pendente"
  userId: number;             // obrigatório, responsável
  contactId?: number | null;  // opcional
  chamadoId?: number | null;  // opcional
  politicalEventId?: number | null; // opcional
  items?: Array<{             // subtarefas
    text: string;             // max 255
    completed?: boolean;      // default false
    position: number;
  }>;
}

// PUT /team-tasks/:id — Request Body
interface UpdateTeamTaskRequest extends CreateTeamTaskRequest {
  items?: Array<{
    id?: number;              // se presente, atualiza; se ausente, cria novo
    text: string;
    completed?: boolean;
    position: number;
  }>;
}

// GET /team-tasks — Response
interface ListTeamTaskResponse {
  records: TeamTask[];        // com user incluído
  count: number;
  hasMore: boolean;
}

// GET /team-tasks/:id — Response
interface ShowTeamTaskResponse {
  id: number;
  title: string;
  description: string | null;
  dueDate: string;
  priority: string;
  status: string;
  userId: number;
  user: { id: number; name: string };
  contactId: number | null;
  contact: { id: number; name: string } | null;
  chamadoId: number | null;
  chamado: { id: number; title: string } | null;
  politicalEventId: number | null;
  politicalEvent: { id: number; title: string } | null;
  items: TeamTaskItem[];
  createdAt: string;
  updatedAt: string;
}

// GET /team-tasks/kpis — Response
interface TeamTaskKPIsResponse {
  total: number;
  pending: number;
  overdue: number;
  completedThisWeek: number;
}

// GET /team-tasks/dashboard — Response
interface TeamTaskDashboardResponse {
  overdueCount: number;
  upcoming: TeamTask[];       // tarefas com prazo nos próximos 3 dias
}

// GET /team-tasks/overdue-count — Response
interface OverdueCountResponse {
  count: number;
}
```

## Modelos de Dados

### TeamTask

Segue o padrão de `Donation.ts` e `PoliticalEvent.ts` com decorators sequelize-typescript.

```typescript
@Table({ tableName: "TeamTasks" })
class TeamTask extends Model<TeamTask> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  title: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  description: string;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  dueDate: string;

  @AllowNull(false)
  @Default("media")
  @Column(DataType.ENUM("baixa", "media", "alta", "urgente"))
  priority: string;

  @AllowNull(false)
  @Default("pendente")
  @Column(DataType.ENUM("pendente", "em_andamento", "concluida", "atrasada"))
  status: string;

  @ForeignKey(() => Contact)
  @AllowNull(true)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Chamado)
  @AllowNull(true)
  @Column
  chamadoId: number;

  @BelongsTo(() => Chamado)
  chamado: Chamado;

  @ForeignKey(() => PoliticalEvent)
  @AllowNull(true)
  @Column
  politicalEventId: number;

  @BelongsTo(() => PoliticalEvent)
  politicalEvent: PoliticalEvent;

  @HasMany(() => TeamTaskItem)
  items: TeamTaskItem[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### TeamTaskItem

```typescript
@Table({ tableName: "TeamTaskItems" })
class TeamTaskItem extends Model<TeamTaskItem> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => TeamTask)
  @AllowNull(false)
  @Column
  teamTaskId: number;

  @BelongsTo(() => TeamTask, { onDelete: "CASCADE" })
  teamTask: TeamTask;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  text: string;

  @AllowNull(false)
  @Default(false)
  @Column
  completed: boolean;

  @AllowNull(false)
  @Default(0)
  @Column
  position: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### Migrations

Duas migrations independentes:

1. **`XXXXXX-create-team-tasks.ts`**: Cria tabela `TeamTasks` com todos os campos e foreign keys
2. **`XXXXXX-create-team-task-items.ts`**: Cria tabela `TeamTaskItems` com foreign key `teamTaskId` e `ON DELETE CASCADE`

### Diagrama ER

```mermaid
erDiagram
    TeamTask ||--o{ TeamTaskItem : "has many"
    TeamTask }o--|| Company : "belongs to"
    TeamTask }o--|| User : "assigned to"
    TeamTask }o--o| Contact : "optionally linked"
    TeamTask }o--o| Chamado : "optionally linked"
    TeamTask }o--o| PoliticalEvent : "optionally linked"

    TeamTask {
        int id PK
        int companyId FK
        int userId FK
        string title
        text description
        date dueDate
        enum priority
        enum status
        int contactId FK
        int chamadoId FK
        int politicalEventId FK
        datetime createdAt
        datetime updatedAt
    }

    TeamTaskItem {
        int id PK
        int teamTaskId FK
        string text
        boolean completed
        int position
        datetime createdAt
        datetime updatedAt
    }
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Round-trip de criação de tarefa

*Para qualquer* dados válidos de tarefa (título não-vazio ≤255 chars, dueDate válido, prioridade em {baixa, media, alta, urgente}, userId válido, e campos opcionais contactId/chamadoId/politicalEventId/description), criar a tarefa via POST e depois buscar via GET /:id deve retornar um registro com todos os campos equivalentes aos enviados, status padrão "pendente" quando não especificado, e timestamps createdAt/updatedAt não-nulos.

**Valida: Requisitos 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 1.10, 3.3**

### Propriedade 2: Subtarefas preservam dados e ordem

*Para qualquer* tarefa com uma lista de subtarefas (cada uma com texto ≤255 chars e position inteiro), ao criar a tarefa e buscar via GET /:id, as subtarefas retornadas devem ter o mesmo texto, completed padrão false quando não especificado, e devem estar ordenadas pelo campo position.

**Valida: Requisitos 2.1, 2.2, 2.5**

### Propriedade 3: Isolamento de dados por empresa

*Para qualquer* tarefa pertencente a uma empresa A, um usuário autenticado da empresa B não deve conseguir acessar essa tarefa — o endpoint GET /:id deve retornar 404, e o endpoint GET /team-tasks deve retornar apenas tarefas da empresa do usuário autenticado.

**Valida: Requisitos 3.1, 3.8**

### Propriedade 4: Corretude de filtros e paginação

*Para qualquer* conjunto de tarefas e qualquer combinação de filtros (status, priority, userId, dueDateStart, dueDateEnd), todos os registros retornados devem satisfazer todos os filtros aplicados. O campo `count` deve ser igual ao total de registros que satisfazem os filtros, e `hasMore` deve ser true se e somente se existem mais registros além da página atual.

**Valida: Requisitos 3.6, 3.7**

### Propriedade 5: Precisão dos KPIs

*Para qualquer* conjunto de tarefas de uma empresa e qualquer filtro opcional de userId, os valores retornados pelo endpoint GET /team-tasks/kpis devem ser: `total` = contagem de todas as tarefas (filtradas), `pending` = contagem de tarefas com status "pendente", `overdue` = contagem de tarefas com status "atrasada", `completedThisWeek` = contagem de tarefas com status "concluida" e updatedAt nos últimos 7 dias.

**Valida: Requisitos 4.1, 4.2**

### Propriedade 6: Detecção de tarefas atrasadas

*Para qualquer* tarefa, após executar a verificação de atraso: se dueDate < data atual e status é "pendente" ou "em_andamento", o status deve ser atualizado para "atrasada"; se o status é "concluida", o status deve permanecer "concluida" independentemente do prazo.

**Valida: Requisitos 5.1, 5.3, 5.4**

### Propriedade 7: Toggle de subtarefa é involutivo

*Para qualquer* subtarefa, executar o toggle (PATCH) uma vez deve inverter o campo `completed`, e executar o toggle duas vezes deve retornar ao valor original. Ou seja, toggle(toggle(x)) == x.

**Valida: Requisitos 6.1**

### Propriedade 8: Exclusão em cascata

*Para qualquer* tarefa com N subtarefas, ao excluir a tarefa via DELETE, a tarefa não deve mais existir (GET /:id retorna 404) e todas as N subtarefas associadas devem ser removidas do banco de dados.

**Valida: Requisitos 2.4, 3.5**

### Propriedade 9: Round-trip de atualização de tarefa

*Para qualquer* tarefa existente e qualquer conjunto de novos dados válidos (incluindo adição, remoção e atualização de subtarefas), atualizar via PUT e depois buscar via GET /:id deve retornar um registro com todos os campos refletindo as alterações enviadas.

**Valida: Requisitos 3.4**

### Propriedade 10: Mapeamento de cores de prioridade é determinístico

*Para qualquer* valor de prioridade, a função de mapeamento de cores deve retornar sempre a mesma cor: baixa→cinza, media→azul, alta→laranja, urgente→vermelho. A função deve ser total (definida para todos os valores válidos de prioridade).

**Valida: Requisitos 7.4**

### Propriedade 11: Validação do formulário rejeita campos obrigatórios vazios

*Para qualquer* combinação de campos do formulário onde pelo menos um campo obrigatório (título, prazo, prioridade, responsável) está vazio ou ausente, a validação deve falhar e retornar erro(s) correspondente(s) aos campos inválidos.

**Valida: Requisitos 8.4**

### Propriedade 12: Dados do dashboard são precisos

*Para qualquer* conjunto de tarefas de uma empresa, o endpoint GET /team-tasks/dashboard deve retornar: `overdueCount` igual à contagem de tarefas com status "atrasada", e `upcoming` contendo exatamente as tarefas com dueDate nos próximos 3 dias e status diferente de "concluida".

**Valida: Requisitos 10.1**

## Tratamento de Erros

| Cenário | Código HTTP | Resposta |
|---------|-------------|----------|
| Tarefa não encontrada ou de outra empresa | 404 | `{ error: "Tarefa não encontrada" }` |
| Subtarefa não encontrada ou de outra empresa | 404 | `{ error: "Subtarefa não encontrada" }` |
| Validação falha (campos obrigatórios) | 400 | `{ error: "<mensagem Yup>" }` |
| Título excede 255 caracteres | 400 | `{ error: "ERR_TITLE_TOO_LONG" }` |
| Prioridade inválida | 400 | `{ error: "ERR_INVALID_PRIORITY" }` |
| Status inválido | 400 | `{ error: "ERR_INVALID_STATUS" }` |
| userId inválido (usuário não existe) | 400 | `{ error: "ERR_USER_NOT_FOUND" }` |
| Erro interno do servidor | 500 | `{ error: "ERR_INTERNAL" }` |

### Validação Yup (CreateTeamTaskService)

```typescript
const schema = Yup.object().shape({
  companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
  title: Yup.string()
    .trim()
    .max(255, "ERR_TITLE_TOO_LONG")
    .required("ERR_TITLE_REQUIRED"),
  dueDate: Yup.string().required("ERR_DUE_DATE_REQUIRED"),
  priority: Yup.string()
    .oneOf(["baixa", "media", "alta", "urgente"], "ERR_INVALID_PRIORITY")
    .required("ERR_PRIORITY_REQUIRED"),
  status: Yup.string()
    .oneOf(["pendente", "em_andamento", "concluida", "atrasada"], "ERR_INVALID_STATUS")
    .nullable(),
  userId: Yup.number().required("ERR_USER_ID_REQUIRED"),
  description: Yup.string().nullable(),
  contactId: Yup.number().nullable(),
  chamadoId: Yup.number().nullable(),
  politicalEventId: Yup.number().nullable()
});
```

## Estratégia de Testes

### Abordagem Dual

O módulo utiliza duas abordagens complementares de testes:

1. **Testes unitários**: Verificam exemplos específicos, edge cases e condições de erro
2. **Testes de propriedade (PBT)**: Verificam propriedades universais com inputs gerados aleatoriamente

### Biblioteca de Testes de Propriedade

- **Framework**: Jest (já utilizado no projeto)
- **Biblioteca PBT**: `fast-check` — biblioteca de property-based testing para JavaScript/TypeScript
- **Configuração**: Mínimo de 100 iterações por teste de propriedade

### Testes de Propriedade

Cada propriedade de corretude será implementada como um único teste de propriedade usando `fast-check`:

| Propriedade | Arquivo de Teste | Tag |
|-------------|-----------------|-----|
| P1: Round-trip criação | `CreateTeamTaskService.spec.ts` | Feature: team-tasks, Property 1: Task creation round-trip |
| P2: Subtarefas preservam dados | `CreateTeamTaskService.spec.ts` | Feature: team-tasks, Property 2: Subtask data and order preservation |
| P3: Isolamento por empresa | `ListTeamTaskService.spec.ts` | Feature: team-tasks, Property 3: Company data isolation |
| P4: Filtros e paginação | `ListTeamTaskService.spec.ts` | Feature: team-tasks, Property 4: Filter and pagination correctness |
| P5: KPIs | `GetTeamTaskKPIsService.spec.ts` | Feature: team-tasks, Property 5: KPI accuracy |
| P6: Detecção de atraso | `CheckOverdueTasksService.spec.ts` | Feature: team-tasks, Property 6: Overdue detection |
| P7: Toggle involutivo | `ToggleTeamTaskItemService.spec.ts` | Feature: team-tasks, Property 7: Toggle is involutory |
| P8: Exclusão cascata | `DeleteTeamTaskService.spec.ts` | Feature: team-tasks, Property 8: Cascade delete |
| P9: Round-trip atualização | `UpdateTeamTaskService.spec.ts` | Feature: team-tasks, Property 9: Update round-trip |
| P10: Cores de prioridade | `priorityColorMap.spec.ts` | Feature: team-tasks, Property 10: Priority color mapping |
| P11: Validação formulário | `TaskFormDialog.spec.ts` | Feature: team-tasks, Property 11: Form validation |
| P12: Dashboard | `GetTeamTaskDashboardService.spec.ts` | Feature: team-tasks, Property 12: Dashboard accuracy |

### Testes Unitários

Focados em exemplos específicos e edge cases:

- Criação de tarefa com dados mínimos (apenas campos obrigatórios)
- Criação de tarefa com todos os campos preenchidos
- Tentativa de criar tarefa sem título → erro de validação
- Tentativa de acessar tarefa de outra empresa → 404
- Toggle de subtarefa inexistente → 404
- Listagem com filtros combinados retorna resultados corretos
- KPIs com empresa sem tarefas retorna zeros
- Cron job de atraso não altera tarefas concluídas
- Atualização de tarefa com remoção de subtarefas
- Exclusão de tarefa remove subtarefas em cascata
