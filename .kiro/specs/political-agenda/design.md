# Design — Agenda Política

## Visão Geral

A Agenda Política é um módulo independente de calendário e gerenciamento de eventos políticos para o CRM. Utiliza o FullCalendar (já instalado) para visualização, segue os padrões existentes do projeto (Sequelize-TypeScript models, Express controllers, Yup validation, serviços isolados) e reutiliza componentes Berry (MainCard, SubCard, MetricCard).

O módulo é completamente separado do sistema de agendamento WhatsApp (Schedule/ScheduleMessageModal). Possui modelo próprio (`PoliticalEvent`), tabela associativa (`PoliticalEventContacts`), rotas, controller e serviços independentes.

### Decisões de Design

1. **Modelo Sequelize-TypeScript**: Seguir exatamente o padrão do `Donation` model — decorators `@Table`, `@Column`, `@ForeignKey`, `@BelongsTo`, etc.
2. **Serviços isolados**: Um serviço por operação (Create, List, Show, Update, Delete) no diretório `backend/src/services/PoliticalEventService/`.
3. **Validação Yup**: Validação no serviço (não no controller), seguindo o padrão de `CreateDonationService`.
4. **Frontend**: Página única em `frontend-berry/src/views/helpchat/agenda/index.jsx` com FullCalendar, KPIs (MetricCard) e filtros.
5. **Rota no menu**: Item "Agenda" adicionado ao grupo "Atendimentos" em `helpchat.js`.

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (React + Berry)"]
        Menu["Menu Lateral<br/>helpchat.js → Atendimentos"]
        Route["MainRoutes.jsx<br/>/helpchat/agenda"]
        Page["AgendaPage<br/>views/helpchat/agenda/index.jsx"]
        Modal["EventModal<br/>Dialog de criação/edição"]
        KPI["MetricCard x4<br/>KPIs da agenda"]
        Calendar["FullCalendar<br/>dayGridMonth, timeGridWeek,<br/>timeGridDay, listWeek"]
        Filters["Filtros<br/>tipo, status, período, responsável"]
        API["api.js (axios)"]
    end

    subgraph Backend["Backend (Express + Sequelize)"]
        Routes["politicalEventRoutes.ts"]
        Controller["PoliticalEventController.ts"]
        Services["PoliticalEventService/<br/>Create, List, Show,<br/>Update, Delete, ListUpcoming"]
        Models["PoliticalEvent model<br/>PoliticalEventContact model"]
        DB[(PostgreSQL)]
    end

    Menu --> Route --> Page
    Page --> KPI
    Page --> Filters
    Page --> Calendar
    Page --> Modal
    Page --> API
    API --> Routes --> Controller --> Services --> Models --> DB
```

## Componentes e Interfaces

### Backend

#### Rotas — `backend/src/routes/politicalEventRoutes.ts`

Registradas em `backend/src/routes/index.ts` com `routes.use(politicalEventRoutes)`.

| Método | Rota | Controller | Descrição |
|--------|------|------------|-----------|
| GET | `/political-events` | `index` | Lista eventos (filtros via query params) |
| GET | `/political-events/upcoming` | `upcoming` | Próximos eventos (hoje + próximos dias) |
| GET | `/political-events/:id` | `show` | Detalhes de um evento + contatos |
| POST | `/political-events` | `store` | Cria evento + vínculos de contatos |
| PUT | `/political-events/:id` | `update` | Atualiza evento + vínculos de contatos |
| DELETE | `/political-events/:id` | `remove` | Exclui evento e vínculos |

Todas as rotas protegidas por `isAuth`.

#### Controller — `backend/src/controllers/PoliticalEventController.ts`

Segue o padrão exato do `DonationController`:

```typescript
// index — query params: type, status, startDate, endDate, userId
export const index = async (req: Request, res: Response): Promise<Response> => {
  const { type, status, startDate, endDate, userId } = req.query;
  const { companyId } = req.user;
  const result = await ListPoliticalEventService({ companyId, type, status, startDate, endDate, userId });
  return res.json(result);
};

// store — body: { title, type, startDate, endDate, status, description, location, notes, userId, contactIds }
export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const record = await CreatePoliticalEventService({ ...req.body, companyId });
  return res.status(200).json(record);
};

// show — params: id
export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const record = await ShowPoliticalEventService({ id, companyId });
  return res.status(200).json(record);
};

// update — params: id, body: campos atualizáveis + contactIds
export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  const record = await UpdatePoliticalEventService({ ...req.body, id, companyId });
  return res.status(200).json(record);
};

// remove — params: id
export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;
  await DeletePoliticalEventService({ id, companyId });
  return res.status(200).json({ message: "Evento removido" });
};

// upcoming — retorna eventos de hoje + próximos dias com status Planejado/Confirmado
export const upcoming = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const records = await ListUpcomingPoliticalEventService({ companyId });
  return res.json(records);
};
```

#### Serviços — `backend/src/services/PoliticalEventService/`

| Serviço | Responsabilidade |
|---------|-----------------|
| `CreatePoliticalEventService.ts` | Valida com Yup, cria PoliticalEvent, cria vínculos em PoliticalEventContact |
| `ListPoliticalEventService.ts` | Lista eventos por companyId com filtros (type, status, startDate, endDate, userId) |
| `ShowPoliticalEventService.ts` | Busca evento por id + companyId, inclui contatos vinculados |
| `UpdatePoliticalEventService.ts` | Valida com Yup, atualiza evento, recria vínculos de contatos |
| `DeletePoliticalEventService.ts` | Busca evento por id + companyId, destrói (CASCADE remove vínculos) |
| `ListUpcomingPoliticalEventService.ts` | Lista eventos com startDate >= hoje e status IN ('Planejado', 'Confirmado'), ordenados por startDate ASC, limit 10 |

##### Interface de Request — CreatePoliticalEventService

```typescript
interface Request {
  companyId: number;
  title: string;
  type: string;        // Tipo_Evento enum
  startDate: string;   // ISO datetime
  endDate: string;     // ISO datetime
  status?: string;     // Status_Evento enum, default "Planejado"
  description?: string;
  location?: string;
  notes?: string;
  userId?: number;     // responsável
  contactIds?: number[]; // contatos vinculados
}
```

##### Validação Yup — CreatePoliticalEventService

```typescript
const schema = Yup.object().shape({
  companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
  title: Yup.string().trim().min(1).required("ERR_EVENT_TITLE_REQUIRED"),
  type: Yup.string()
    .oneOf(["Reunião", "Visita", "Comício", "Audiência Pública", "Sessão", "Inauguração", "Evento Social", "Outros"])
    .required("ERR_EVENT_TYPE_REQUIRED"),
  startDate: Yup.date().required("ERR_EVENT_START_DATE_REQUIRED"),
  endDate: Yup.date()
    .min(Yup.ref("startDate"), "ERR_EVENT_END_BEFORE_START")
    .required("ERR_EVENT_END_DATE_REQUIRED"),
  status: Yup.string()
    .oneOf(["Planejado", "Confirmado", "Realizado", "Cancelado"])
    .nullable(),
  description: Yup.string().nullable(),
  location: Yup.string().nullable(),
  notes: Yup.string().nullable(),
  userId: Yup.number().nullable(),
  contactIds: Yup.array().of(Yup.number()).nullable()
});
```

##### Interface de Request — ListPoliticalEventService

```typescript
interface Request {
  companyId: number | string;
  type?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  userId?: string;
}

interface Response {
  records: PoliticalEvent[];
  count: number;
}
```

### Frontend

#### Página — `frontend-berry/src/views/helpchat/agenda/index.jsx`

Componente `AgendaPage` com a seguinte estrutura:

```
MainCard (título "Agenda Política" + botão "Novo Evento")
├── Grid de MetricCard x4 (KPIs)
│   ├── Total do Mês
│   ├── Eventos Hoje
│   ├── Eventos da Semana
│   └── Realizados no Mês
├── SubCard (Filtros)
│   ├── Select múltiplo: Tipo
│   ├── Select múltiplo: Status
│   ├── DatePicker: Período (início/fim)
│   └── Select: Responsável (usuários)
└── CalendarStyled (FullCalendar)
    ├── CalendarToolbar (navegação mês/semana/dia/lista)
    └── FullCalendar
        ├── plugins: dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin
        ├── views: dayGridMonth, timeGridWeek, timeGridDay, listWeek
        ├── locale: pt-br
        ├── editable: true (drag & drop)
        └── eventos coloridos por Tipo_Evento
```

#### Modal de Evento — `EventModal` (componente interno)

Dialog MUI com formulário:

```
Dialog (maxWidth="sm", fullWidth)
├── DialogTitle: "Novo Evento" / "Editar Evento"
├── DialogContent
│   ├── TextField: Título *
│   ├── TextField multiline: Descrição
│   ├── Select: Tipo * (Tipo_Evento)
│   ├── DateTimePicker: Data/Hora Início *
│   ├── DateTimePicker: Data/Hora Fim *
│   ├── TextField: Localização
│   ├── Select: Responsável (lista de usuários)
│   ├── Select: Status (Status_Evento)
│   ├── Autocomplete múltiplo: Contatos (busca por nome via API)
│   └── TextField multiline: Notas
└── DialogActions
    ├── Button "Excluir" (vermelho, só em edição)
    ├── Button "Cancelar"
    └── Button "Salvar"
```

#### Cores por Tipo de Evento

```javascript
const EVENT_TYPE_COLORS = {
  'Reunião':          '#1976d2', // azul
  'Visita':           '#388e3c', // verde
  'Comício':          '#d32f2f', // vermelho
  'Audiência Pública':'#f57c00', // laranja
  'Sessão':           '#7b1fa2', // roxo
  'Inauguração':      '#00796b', // teal
  'Evento Social':    '#c2185b', // rosa
  'Outros':           '#616161', // cinza
};
```

#### Rota — `frontend-berry/src/routes/MainRoutes.jsx`

```javascript
const HelpChatAgenda = Loadable(lazy(() => import('views/helpchat/agenda')));

// Na lista de children:
{ path: '/helpchat/agenda', element: <HelpChatAgenda /> }
```

#### Menu — `frontend-berry/src/menu-items/helpchat.js`

Adicionar no array `children` de `helpchatTickets` (grupo Atendimentos):

```javascript
{
  id: 'hc-agenda',
  title: 'Agenda',
  type: 'item',
  url: '/helpchat/agenda',
  icon: IconCalendarEvent,
  breadcrumbs: false
}
```

## Modelos de Dados

### PoliticalEvent — `backend/src/models/PoliticalEvent.ts`

```typescript
import {
  Table, Column, CreatedAt, UpdatedAt, Model, PrimaryKey,
  AutoIncrement, ForeignKey, BelongsTo, BelongsToMany,
  Default, AllowNull, DataType
} from "sequelize-typescript";
import Company from "./Company";
import User from "./User";
import Contact from "./Contact";
import PoliticalEventContact from "./PoliticalEventContact";

@Table({ tableName: "PoliticalEvents" })
class PoliticalEvent extends Model<PoliticalEvent> {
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
  @AllowNull(true)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column
  title: string;

  @AllowNull(false)
  @Column(DataType.ENUM(
    "Reunião", "Visita", "Comício", "Audiência Pública",
    "Sessão", "Inauguração", "Evento Social", "Outros"
  ))
  type: string;

  @AllowNull(false)
  @Column(DataType.DATE)
  startDate: Date;

  @AllowNull(false)
  @Column(DataType.DATE)
  endDate: Date;

  @AllowNull(false)
  @Default("Planejado")
  @Column(DataType.ENUM("Planejado", "Confirmado", "Realizado", "Cancelado"))
  status: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  description: string;

  @AllowNull(true)
  @Column
  location: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  notes: string;

  @BelongsToMany(() => Contact, () => PoliticalEventContact)
  contacts: Contact[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default PoliticalEvent;
```

### PoliticalEventContact — `backend/src/models/PoliticalEventContact.ts`

```typescript
import {
  Table, Column, Model, ForeignKey, PrimaryKey, AutoIncrement
} from "sequelize-typescript";
import PoliticalEvent from "./PoliticalEvent";
import Contact from "./Contact";

@Table({ tableName: "PoliticalEventContacts" })
class PoliticalEventContact extends Model<PoliticalEventContact> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => PoliticalEvent)
  @Column
  politicalEventId: number;

  @ForeignKey(() => Contact)
  @Column
  contactId: number;
}

export default PoliticalEventContact;
```

### Migration — `backend/src/database/migrations/20260710000001-create-political-events.ts`

Cria tabela `PoliticalEvents` com todos os campos e índices, seguida da tabela `PoliticalEventContacts` com foreign keys CASCADE.

```typescript
// up: createTable("PoliticalEvents", { ... })
//     createTable("PoliticalEventContacts", { ... })
//     addIndex em companyId, type, status, startDate, [companyId, startDate]
// down: dropTable("PoliticalEventContacts"), dropTable("PoliticalEvents")
```

### Interfaces de API — Request/Response

#### GET /political-events

**Query Params:**
```typescript
{
  type?: string;       // "Reunião" | "Visita" | ...
  status?: string;     // "Planejado" | "Confirmado" | ...
  startDate?: string;  // ISO date "2025-01-01"
  endDate?: string;    // ISO date "2025-12-31"
  userId?: string;     // ID do responsável
}
```

**Response:**
```typescript
{
  records: PoliticalEvent[];  // inclui user (name) e contacts (id, name)
  count: number;
}
```

#### POST /political-events

**Request Body:**
```typescript
{
  title: string;
  type: string;
  startDate: string;     // ISO datetime
  endDate: string;       // ISO datetime
  status?: string;       // default "Planejado"
  description?: string;
  location?: string;
  notes?: string;
  userId?: number;
  contactIds?: number[];
}
```

**Response:** `PoliticalEvent` (com contacts incluídos)

#### PUT /political-events/:id

**Request Body:** Mesmos campos do POST (todos opcionais exceto os obrigatórios na validação).

**Response:** `PoliticalEvent` atualizado

#### DELETE /political-events/:id

**Response:** `{ message: "Evento removido" }`

#### GET /political-events/upcoming

**Response:** `PoliticalEvent[]` (máximo 10, ordenados por startDate ASC, status IN ('Planejado', 'Confirmado'), startDate >= hoje)

## Tratamento de Erros

| Cenário | HTTP Status | Mensagem | Ação |
|---------|-------------|----------|------|
| Campos obrigatórios ausentes (título, tipo, datas) | 400 | Mensagem Yup específica (ex: "ERR_EVENT_TITLE_REQUIRED") | Rejeitar requisição |
| endDate <= startDate | 400 | "ERR_EVENT_END_BEFORE_START" | Rejeitar requisição |
| Tipo de evento inválido | 400 | Mensagem Yup oneOf | Rejeitar requisição |
| Status inválido | 400 | Mensagem Yup oneOf | Rejeitar requisição |
| Evento não encontrado (GET/PUT/DELETE) | 404 | "ERR_NO_POLITICAL_EVENT_FOUND" | Retornar 404 |
| Evento de outra empresa | 404 | "ERR_NO_POLITICAL_EVENT_FOUND" | Retornar 404 (sem vazar info) |
| Erro interno do servidor | 500 | Mensagem genérica | Log + resposta genérica |
| Falha de rede no frontend | — | Snackbar com "Erro ao carregar eventos" | Exibir botão "Tentar Novamente" |

## Estratégia de Testes

### Abordagem Dual: Testes Unitários + Testes Baseados em Propriedades

O módulo utiliza duas abordagens complementares de teste:

- **Testes unitários**: Verificam exemplos específicos, edge cases e condições de erro
- **Testes baseados em propriedades (PBT)**: Verificam propriedades universais com inputs gerados aleatoriamente

### Biblioteca de PBT

Utilizar **fast-check** (`fc`) para testes baseados em propriedades no backend (TypeScript/Jest).

### Configuração

- Mínimo de **100 iterações** por teste de propriedade
- Cada teste de propriedade deve referenciar a propriedade do design com tag no formato:
  `Feature: political-agenda, Property {N}: {título}`

### Testes Unitários (Jest)

| Teste | Tipo | Cobertura |
|-------|------|-----------|
| Criar evento com dados válidos | Exemplo | Req 1.1, 3.3 |
| Criar evento sem título → erro | Edge case | Req 3.6 |
| Criar evento com endDate < startDate → erro | Edge case | Req 3.6 |
| Buscar evento inexistente → 404 | Edge case | Req 3.7 |
| Excluir evento e verificar CASCADE nos contatos | Exemplo | Req 2.4 |
| Excluir contato e verificar CASCADE nos vínculos | Exemplo | Req 2.3 |
| Endpoint upcoming sem eventos → array vazio | Edge case | Req 9.1 |

### Testes Baseados em Propriedades (fast-check)

Cada propriedade de corretude (seção anterior) deve ser implementada como **um único teste de propriedade**:

| Teste PBT | Propriedade | Tag |
|-----------|-------------|-----|
| Round-trip criação | Propriedade 1 | `Feature: political-agenda, Property 1: Round-trip de criação de evento` |
| Round-trip atualização | Propriedade 2 | `Feature: political-agenda, Property 2: Round-trip de atualização de evento` |
| Exclusão remove evento | Propriedade 3 | `Feature: political-agenda, Property 3: Exclusão remove evento` |
| Validação de período | Propriedade 4 | `Feature: political-agenda, Property 4: Validação de período` |
| Isolamento por empresa | Propriedade 5 | `Feature: political-agenda, Property 5: Isolamento por empresa` |
| Corretude dos filtros | Propriedade 6 | `Feature: political-agenda, Property 6: Corretude dos filtros` |
| Upcoming filtra corretamente | Propriedade 7 | `Feature: political-agenda, Property 7: Upcoming retorna apenas futuros planejados/confirmados` |
| Cores únicas por tipo | Propriedade 8 | `Feature: political-agenda, Property 8: Cores únicas por tipo de evento` |
| KPIs corretos | Propriedade 9 | `Feature: political-agenda, Property 9: Corretude dos KPIs` |

### Geradores (fast-check Arbitraries)

```typescript
// Gerador de evento político válido
const politicalEventArb = fc.record({
  title: fc.string({ minLength: 1, maxLength: 100 }),
  type: fc.constantFrom("Reunião", "Visita", "Comício", "Audiência Pública", "Sessão", "Inauguração", "Evento Social", "Outros"),
  startDate: fc.date({ min: new Date("2024-01-01"), max: new Date("2026-12-31") }),
  status: fc.constantFrom("Planejado", "Confirmado", "Realizado", "Cancelado"),
  description: fc.option(fc.string({ maxLength: 500 })),
  location: fc.option(fc.string({ maxLength: 200 })),
  notes: fc.option(fc.string({ maxLength: 500 })),
}).map(e => ({
  ...e,
  startDate: e.startDate.toISOString(),
  endDate: new Date(e.startDate.getTime() + 3600000).toISOString(), // +1h
}));
```
