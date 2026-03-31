# Design Técnico — Dashboard Metrics Cards

## Visão Geral

Esta feature adiciona 4 cards de métricas ao topo do Dashboard do HelpChat:

1. **Aniversariantes do dia** — contagem de contatos com `birthDate` igual à data atual
2. **Total de atendimentos** — contagem de tickets no período selecionado
3. **Total de pessoas** — contagem total de contatos + avatares dos 5 mais recentes
4. **Últimas visitas** — tabela com as 5 visitas mais recentes + formulário para nova visita

A implementação envolve:
- Novo modelo `Visit` (backend) com migration Sequelize
- Novo endpoint `GET /contacts/birthdays/today` reutilizando lógica do `BirthdayNotificationJob`
- Novos endpoints `GET /visits` e `POST /visits`
- 4 novos componentes de card no frontend (React + MUI)
- Integração com dados já existentes do `DashboardDataService` (contatos, tickets)

## Arquitetura

```mermaid
graph TD
    subgraph Frontend - Berry
        DC[Dashboard index.jsx]
        BC[BirthdayCard]
        AC[AttendanceCard]
        PC[PeopleCard]
        VC[VisitsCard]
        DC --> BC
        DC --> AC
        DC --> PC
        DC --> VC
    end

    subgraph Backend - Express
        CR[contactRoutes]
        VR[visitRoutes]
        DR[dashboardRoutes]
        CC[ContactController]
        VCtrl[VisitController]
        BS[BirthdayService]
        VS[VisitService]
        DDS[DashboardDataService]
    end

    subgraph Database - PostgreSQL
        CT[(Contacts)]
        TK[(Tickets)]
        VT[(Visits)]
    end

    BC -->|GET /contacts/birthdays/today| CR
    AC -->|GET /dashboard| DR
    PC -->|GET /dashboard + GET /contacts?recent=true| DR
    VC -->|GET /visits| VR
    VC -->|POST /visits| VR

    CR --> CC --> BS --> CT
    VR --> VCtrl --> VS --> VT
    DR --> DDS --> TK
    DR --> DDS --> CT
```

### Fluxo de Dados

1. O Dashboard carrega e dispara chamadas paralelas para os endpoints necessários
2. `GET /contacts/birthdays/today` retorna aniversariantes do dia (reutiliza lógica do `selectBirthdayContacts` sem filtro `isWhatsappValid`)
3. `GET /dashboard` já retorna `counters.contacts` (total de contatos) e `counters.supportFinished` (total de atendimentos)
4. Os 5 contatos mais recentes são obtidos via `GET /contacts?sortBy=createdAt&sortOrder=DESC&limit=5`
5. `GET /visits` retorna as últimas visitas com join em `Contacts`
6. `POST /visits` cria uma nova visita e retorna o registro criado

## Componentes e Interfaces

### Backend

#### 1. BirthdayService (novo serviço)

Arquivo: `backend/src/services/BirthdayService.ts`

Extrai e generaliza a lógica de `selectBirthdayContacts` do `BirthdayNotificationJob`, removendo o filtro `isWhatsappValid = true`.

```typescript
interface BirthdayTodayResult {
  contacts: Array<{
    id: number;
    name: string;
    profilePicUrl: string;
    birthDate: string;
    number: string;
  }>;
  count: number;
}

async function getBirthdaysToday(companyId: number): Promise<BirthdayTodayResult>
```

#### 2. VisitService (novo serviço)

Arquivo: `backend/src/services/VisitService.ts`

```typescript
interface CreateVisitDTO {
  contactId: number;
  companyId: number;
  userId: number;
  visitDate: string;    // YYYY-MM-DD
  visitTime: string;    // HH:mm
  observations?: string;
}

interface ListVisitsParams {
  companyId: number;
  limit?: number;
  offset?: number;
}

interface VisitWithContact {
  id: number;
  contactId: number;
  contactName: string;
  visitDate: string;
  visitTime: string;
  observations?: string;
  createdAt: string;
}

async function createVisit(data: CreateVisitDTO): Promise<Visit>
async function listVisits(params: ListVisitsParams): Promise<{ visits: VisitWithContact[]; count: number }>
```

#### 3. ContactController — novo método `birthdaysToday`

Adicionado ao `ContactController.ts` existente:

```typescript
// GET /contacts/birthdays/today
export const birthdaysToday = async (req: Request, res: Response): Promise<Response>
```

#### 4. VisitController (novo controller)

Arquivo: `backend/src/controllers/VisitController.ts`

```typescript
// POST /visits
export const store = async (req: Request, res: Response): Promise<Response>
// GET /visits
export const index = async (req: Request, res: Response): Promise<Response>
```

#### 5. Rotas

Arquivo `backend/src/routes/contactRoutes.ts` — adicionar:
```
GET /contacts/birthdays/today → ContactController.birthdaysToday
```

Novo arquivo `backend/src/routes/visitRoutes.ts`:
```
POST /visits → VisitController.store
GET  /visits → VisitController.index
```

Registrar `visitRoutes` em `backend/src/routes/index.ts`.

### Frontend

#### 1. MetricCard (componente genérico)

Arquivo: `frontend-berry/src/views/helpchat/dashboard/components/MetricCard.jsx`

Componente base reutilizável para os 4 cards, usando `MainCard` do Berry. Props:
- `title: string`
- `value: number | string`
- `icon: React.ElementType`
- `action?: { label: string, onClick: () => void }`
- `loading: boolean`
- `children?: React.ReactNode` (conteúdo extra como avatares ou tabela)

#### 2. BirthdayCard

Arquivo: `frontend-berry/src/views/helpchat/dashboard/components/BirthdayCard.jsx`

- Chama `GET /contacts/birthdays/today`
- Exibe ícone de bolo, título "Aniversariantes do dia", contagem
- Botão "Ver Todos" navega para listagem de aniversariantes

#### 3. AttendanceCard

Arquivo: `frontend-berry/src/views/helpchat/dashboard/components/AttendanceCard.jsx`

- Usa dados já carregados do `GET /dashboard` (`counters.supportFinished`)
- Exibe ícone de headset, título "Total de atendimentos", contagem
- Reage à mudança de período (Hoje/Mês/Ano)
- Botão "Ver Todos" navega para listagem de tickets

#### 4. PeopleCard

Arquivo: `frontend-berry/src/views/helpchat/dashboard/components/PeopleCard.jsx`

- Usa `counters.contacts` do `GET /dashboard` para total
- Chama `GET /contacts?sortBy=createdAt&sortOrder=DESC&limit=5` para últimos cadastrados
- Exibe avatares circulares com inicial do nome / foto de perfil
- Clique no avatar navega para detalhes do contato

#### 5. VisitsCard

Arquivo: `frontend-berry/src/views/helpchat/dashboard/components/VisitsCard.jsx`

- Chama `GET /visits?limit=5`
- Exibe tabela com Nome, Data (DD/MM/YYYY), Horário (HH:mm)
- Botão "Nova visita" abre dialog com formulário
- Formulário: Autocomplete de contato, DatePicker, TimePicker
- Ao submeter, chama `POST /visits` e atualiza a lista

#### 6. Dashboard (index.jsx) — modificação

Adicionar os 4 cards em um `Grid` container acima dos KPI cards existentes:
```jsx
<Grid container spacing={gridSpacing}>
  {/* === METRIC CARDS (novos) === */}
  <Grid size={{ xs: 12, sm: 6, md: 3 }}><BirthdayCard /></Grid>
  <Grid size={{ xs: 12, sm: 6, md: 3 }}><AttendanceCard /></Grid>
  <Grid size={{ xs: 12, sm: 6, md: 3 }}><PeopleCard /></Grid>
  <Grid size={{ xs: 12, sm: 6, md: 3 }}><VisitsCard /></Grid>

  {/* === KPI CARDS existentes === */}
  ...
</Grid>
```


## Modelos de Dados

### Visit (novo modelo)

Arquivo: `backend/src/models/Visit.ts`

```typescript
@Table({ tableName: "Visits" })
class Visit extends Model<Visit> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Contact)
  @AllowNull(false)
  @Column
  contactId: number;

  @BelongsTo(() => Contact)
  contact: Contact;

  @ForeignKey(() => Company)
  @AllowNull(false)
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
  @Column(DataType.DATEONLY)
  visitDate: Date;

  @AllowNull(false)
  @Column(DataType.TIME)
  visitTime: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  observations: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### Migration

Arquivo: `backend/src/database/migrations/20260415000001-create-visits.ts`

```sql
CREATE TABLE "Visits" (
  "id"           SERIAL PRIMARY KEY,
  "contactId"    INTEGER NOT NULL REFERENCES "Contacts"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "companyId"    INTEGER NOT NULL REFERENCES "Companies"("id") ON UPDATE CASCADE ON DELETE CASCADE,
  "userId"       INTEGER NOT NULL REFERENCES "Users"("id") ON UPDATE CASCADE ON DELETE SET NULL,
  "visitDate"    DATE NOT NULL,
  "visitTime"    TIME NOT NULL,
  "observations" TEXT,
  "createdAt"    TIMESTAMP NOT NULL,
  "updatedAt"    TIMESTAMP NOT NULL
);

CREATE INDEX "idx_visits_company_date" ON "Visits" ("companyId", "visitDate" DESC);
```

### Registro do Modelo

Adicionar `Visit` ao array de modelos em `backend/src/database/index.ts`.

### Diagrama ER (parcial)

```mermaid
erDiagram
    Contacts ||--o{ Visits : "tem"
    Companies ||--o{ Visits : "pertence"
    Users ||--o{ Visits : "registra"

    Visits {
        int id PK
        int contactId FK
        int companyId FK
        int userId FK
        date visitDate
        time visitTime
        text observations
        timestamp createdAt
        timestamp updatedAt
    }

    Contacts {
        int id PK
        string name
        date birthDate
        string profilePicUrl
        string number
        int companyId FK
    }
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Filtragem de aniversariantes por mês e dia

*Para qualquer* conjunto de contatos com datas de nascimento variadas e *para qualquer* data alvo, o endpoint de aniversariantes do dia deve retornar exatamente os contatos cujo mês e dia do campo `birthDate` coincidem com o mês e dia da data alvo, filtrados pelo `companyId`. Contatos sem `birthDate` preenchido nunca devem ser incluídos.

**Validates: Requirements 1.1, 5.1**

### Propriedade 2: Estrutura da resposta de aniversariantes

*Para qualquer* resposta do endpoint `GET /contacts/birthdays/today`, o campo `count` deve ser igual ao comprimento do array `contacts`, e cada contato no array deve conter os campos `id`, `name`, `profilePicUrl`, `birthDate` e `number`.

**Validates: Requirements 5.2, 5.3**

### Propriedade 3: Ordenação dos contatos mais recentes

*Para qualquer* conjunto de contatos pertencentes a um `companyId`, ao solicitar os 5 mais recentes, a lista retornada deve estar ordenada por `createdAt` decrescente, conter no máximo 5 elementos, e todos os contatos devem pertencer ao `companyId` solicitado.

**Validates: Requirements 3.3**

### Propriedade 4: Round-trip de criação de visita

*Para qualquer* dados válidos de visita (com `contactId` existente, `visitDate` e `visitTime` preenchidos), ao criar via `POST /visits` e em seguida consultar via `GET /visits`, a visita criada deve aparecer na listagem com os mesmos valores de `contactId`, `visitDate` e `visitTime` informados.

**Validates: Requirements 4.5, 6.2**

### Propriedade 5: Listagem de visitas com ordenação, paginação e nome do contato

*Para qualquer* conjunto de visitas pertencentes a um `companyId` e *para quaisquer* parâmetros de paginação (`limit`, `offset`), o endpoint `GET /visits` deve retornar visitas ordenadas por `visitDate` e `visitTime` decrescentes, respeitando os limites de paginação, e cada visita retornada deve incluir o campo `contactName` correspondente ao contato associado.

**Validates: Requirements 4.1, 6.3, 6.4**

### Propriedade 6: Formatação de data e horário

*Para qualquer* data válida no formato ISO (YYYY-MM-DD) e *para qualquer* horário válido (HH:mm:ss), a função de formatação do frontend deve produzir a data no padrão "DD/MM/YYYY" e o horário no padrão "HH:mm", preservando os valores originais de dia, mês, ano, hora e minuto.

**Validates: Requirements 4.3**

## Tratamento de Erros

### Backend

| Cenário | Código HTTP | Resposta |
|---------|-------------|----------|
| `GET /contacts/birthdays/today` — erro interno | 500 | `{ error: "Erro ao buscar aniversariantes" }` |
| `GET /contacts/birthdays/today` — sem aniversariantes | 200 | `{ contacts: [], count: 0 }` |
| `POST /visits` — `contactId` inexistente ou de outro `companyId` | 404 | `{ error: "Contato não encontrado" }` |
| `POST /visits` — campos obrigatórios ausentes (`contactId`, `visitDate`, `visitTime`) | 400 | `{ error: "Campos obrigatórios: contactId, visitDate, visitTime" }` |
| `POST /visits` — erro interno | 500 | `{ error: "Erro ao criar visita" }` |
| `GET /visits` — erro interno | 500 | `{ error: "Erro ao listar visitas" }` |
| `GET /visits` — sem visitas | 200 | `{ visits: [], count: 0 }` |

### Frontend

| Cenário | Comportamento |
|---------|---------------|
| Erro na API de aniversariantes | Card exibe valor "0", `console.error` com detalhes |
| Erro na API de dashboard (tickets/contatos) | Cards de atendimentos e pessoas exibem "0" |
| Erro na API de contatos recentes | Card de pessoas exibe apenas contagem total, sem avatares |
| Erro na API de visitas | Card de visitas exibe "Sem dados" |
| Erro ao criar visita | Snackbar com mensagem de erro, formulário permanece aberto |
| Loading | Todos os 4 cards exibem `Skeleton` durante carregamento |

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários (exemplos específicos) com testes baseados em propriedades (validação universal):

- **Testes unitários**: Verificam exemplos concretos, edge cases e condições de erro
- **Testes de propriedade**: Verificam propriedades universais com inputs gerados aleatoriamente
- Ambos são complementares e necessários para cobertura abrangente

### Testes Unitários

Focados em:
- Exemplos específicos de renderização dos cards (títulos, valores, ícones)
- Edge cases: API retornando erro, listas vazias, contatos sem `birthDate`
- Navegação ao clicar em "Ver Todos" e avatares
- Validação do formulário de nova visita (campo obrigatório vazio)
- Integração: criação de visita e atualização da lista

### Testes de Propriedade (PBT)

Biblioteca: **fast-check** (já compatível com o ecossistema Jest/TypeScript do projeto)

Configuração:
- Mínimo de 100 iterações por teste de propriedade
- Cada teste deve referenciar a propriedade do design com tag no formato:
  `Feature: dashboard-metrics-cards, Property {N}: {título}`

Propriedades a implementar:

1. **Feature: dashboard-metrics-cards, Property 1: Filtragem de aniversariantes por mês e dia**
   - Gerar contatos aleatórios com birthDates variadas + uma data alvo
   - Executar a função de filtragem e verificar que apenas contatos com mês/dia corretos são retornados

2. **Feature: dashboard-metrics-cards, Property 2: Estrutura da resposta de aniversariantes**
   - Gerar respostas aleatórias do serviço de aniversariantes
   - Verificar que `count === contacts.length` e que cada contato tem os campos obrigatórios

3. **Feature: dashboard-metrics-cards, Property 3: Ordenação dos contatos mais recentes**
   - Gerar listas aleatórias de contatos com `createdAt` variados
   - Verificar que o resultado está ordenado por `createdAt` DESC e tem no máximo 5 itens

4. **Feature: dashboard-metrics-cards, Property 4: Round-trip de criação de visita**
   - Gerar dados aleatórios de visita válidos
   - Criar e depois consultar, verificando que os dados persistidos correspondem aos enviados

5. **Feature: dashboard-metrics-cards, Property 5: Listagem de visitas com ordenação, paginação e nome do contato**
   - Gerar conjuntos aleatórios de visitas com parâmetros de paginação
   - Verificar ordenação, limites de paginação e presença do `contactName`

6. **Feature: dashboard-metrics-cards, Property 6: Formatação de data e horário**
   - Gerar datas e horários aleatórios válidos
   - Verificar que a formatação produz strings no padrão correto e preserva os valores

### Estrutura de Arquivos de Teste

```
backend/src/__tests__/
  services/
    BirthdayService.test.ts        (unit + PBT)
    VisitService.test.ts           (unit + PBT)
  controllers/
    VisitController.test.ts        (unit)

frontend-berry/src/views/helpchat/dashboard/
  components/__tests__/
    BirthdayCard.test.jsx          (unit)
    AttendanceCard.test.jsx        (unit)
    PeopleCard.test.jsx            (unit)
    VisitsCard.test.jsx            (unit + PBT para formatação)
```
