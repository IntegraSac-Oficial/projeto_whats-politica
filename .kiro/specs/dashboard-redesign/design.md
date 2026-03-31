# Design Document: Dashboard Redesign

## Overview

This design covers the redesign of the HelpChat Dashboard (`frontend-berry/src/views/helpchat/dashboard/index.jsx`) to eliminate duplicated sections, add quick action shortcuts, introduce attendance status donut charts, and enforce real-data-only rendering for the pipeline chart. The redesign preserves the existing Greeting Header and top-row MetricCards while removing 7+ redundant gradient cards and reorganizing the layout into a clean 6-row structure.

The key changes are:
1. **Keep**: Greeting Header (Row 1) and 4 MetricCards (Row 2) — already implemented as separate components
2. **Add**: Quick Action Shortcuts bar (Row 3) using `AnimateButton`
3. **Add**: Attendance Status Donut Charts section (Row 4) using `react-apexcharts` radialBar
4. **Refactor**: Pipeline Chart to use real data only + Upcoming Appointments sidebar (Row 5)
5. **Remove**: All duplicated gradient cards (ColoredKpiCard, SmallKpiCard, WhatsApp card, Aniversariantes card, Contatos Recentes, Resumo Rápido, Contatos por Origem)

## Architecture

The dashboard follows a single-page component architecture with data fetching at the top level and prop-drilling to child components. The redesign maintains this pattern but simplifies the render tree significantly.

```mermaid
graph TD
    A[HelpChatDashboard] --> B[Greeting Header - inline]
    A --> C[MetricCards Row]
    C --> C1[BirthdayCard]
    C --> C2[AttendanceCard]
    C --> C3[PeopleCard]
    C --> C4[VisitsCard]
    A --> D[QuickActionBar - NEW]
    A --> E[AttendanceStatusSection - NEW]
    A --> F[Bottom Row]
    F --> F1[PipelineChart - REFACTORED]
    F --> F2[UpcomingAppointments - NEW]

    subgraph "Data Sources"
        API1["/dashboard API"]
        API2["/contacts/birthdays/today"]
        API3["/schedules"]
        API4["/visits"]
        API5["/pipeline-stages/contacts-count"]
        SOCK["socket: dashboard:viewsRefreshed"]
    end

    A -.->|fetch| API1
    C1 -.->|fetch| API2
    C4 -.->|fetch| API4
    A -.->|fetch| API3
    A -.->|fetch| API5
    A -.->|listen| SOCK
```

### Data Flow

1. `HelpChatDashboard` fetches `/dashboard` (counters + extendedMetrics) and `/pipeline-stages/contacts-count` and `/schedules` on mount
2. `BirthdayCard` and `VisitsCard` fetch their own data independently (already implemented)
3. Socket event `dashboard:viewsRefreshed` triggers re-fetch of `/dashboard` only
4. Period selector (Hoje/Este Mês/Este Ano) affects only the `/dashboard` API call via `date_from`/`date_to` params
5. All secondary API failures are isolated — one failure doesn't affect other sections

## Components and Interfaces

### Existing Components (Keep As-Is)

| Component | Path | Props | Notes |
|---|---|---|---|
| `BirthdayCard` | `components/BirthdayCard.jsx` | none (self-fetching) | Fetches `/contacts/birthdays/today` |
| `AttendanceCard` | `components/AttendanceCard.jsx` | `counters`, `loading` | Displays `supportFinished` |
| `PeopleCard` | `components/PeopleCard.jsx` | `counters`, `loading` | Displays `contacts` + recent avatars |
| `VisitsCard` | `components/VisitsCard.jsx` | none (self-fetching) | Fetches `/visits`, includes NewVisitDialog |
| `MetricCard` | `components/MetricCard.jsx` | `title`, `value`, `icon`, `action`, `loading`, `children`, `gradient` | Base card with gradient/plain modes |
| `MainCard` | `ui-component/cards/MainCard.jsx` | `border`, `content`, `title`, `sx`, etc. | Berry theme card wrapper |
| `AnimateButton` | `ui-component/extended/AnimateButton.jsx` | `type`, `direction`, `offset`, `scale`, `children` | Wraps children with framer-motion animation |

### New Components

#### 1. `QuickActionBar`

**Path**: `components/QuickActionBar.jsx`

**Purpose**: Horizontal row of 3 shortcut buttons for frequent actions.

```jsx
// Props: none (uses useNavigate internally)
// Renders: 3 AnimateButton-wrapped MUI Buttons inside a Grid row
// Routes:
//   "Novo Atendimento" → /helpchat/tickets (with new ticket action)
//   "WhatsApp" → /helpchat/tickets (with WhatsApp filter)
//   "Novo Contato" → /helpchat/contacts/new
```

**Interface**:
```typescript
// No props — self-contained navigation component
function QuickActionBar(): JSX.Element
```

Each button uses `AnimateButton` (scale type) wrapping a MUI `Button` with `variant="outlined"`, a Tabler icon (`IconHeadset`, `IconBrandWhatsapp`, `IconUserPlus`), and text label. Wrapped in a `MainCard` for Berry theme consistency.

#### 2. `AttendanceStatusSection`

**Path**: `components/AttendanceStatusSection.jsx`

**Purpose**: Displays 5 donut charts showing ticket status distribution.

```typescript
interface AttendanceStatusSectionProps {
  counters: {
    supportPending?: number;
    supportFinished?: number;
    supportHappening?: number;
    supportWaitingSchedule?: number;
    supportClosed?: number;
  };
  loading: boolean;
}
```

Each status is rendered as a `react-apexcharts` radialBar chart inside a `MainCard`. The 5 statuses are:
- **Aguardando Retorno** (`supportPending`) — color: `#ff9800`
- **Concluído** (`supportFinished`) — color: `#4caf50`
- **Em andamento** (`supportHappening`) — color: `#2196f3`
- **Aguardando Agenda** (`supportWaitingSchedule`) — color: `#9c27b0`
- **Finalizado** (`supportClosed`) — color: `#607d8b`

The percentage for each status is calculated as: `(statusCount / totalTickets) * 100`, where `totalTickets` is the sum of all 5 status counts. If `totalTickets === 0`, display "Sem atendimentos" empty state.

**ApexCharts radialBar configuration**:
```javascript
{
  chart: { type: 'radialBar', sparkline: { enabled: true } },
  plotOptions: {
    radialBar: {
      hollow: { size: '60%' },
      track: { background: theme.palette.grey[200] },
      dataLabels: {
        name: { show: true, fontSize: '12px', offsetY: -5 },
        value: { show: true, fontSize: '18px', fontWeight: 700, formatter: (val) => `${Math.round(val)}%` }
      }
    }
  },
  labels: [statusLabel],
  colors: [statusColor]
}
```

#### 3. `PipelineChart` (refactored from inline code)

**Path**: Remains inline in `index.jsx` but refactored.

**Changes**:
- Remove all hardcoded/sample `series` data (the `[35, 125, 35, ...]` fallback arrays)
- When `pipelineStages` is empty or API fails → show "Sem dados" empty state with `IconLayoutKanban` icon
- Keep period selector (Hoje/Este Mês/Este Ano)
- Keep `react-apexcharts` bar chart with theme-aware colors

#### 4. `UpcomingAppointments`

**Path**: `components/UpcomingAppointments.jsx`

**Purpose**: Displays today's schedule in a clean list format.

```typescript
interface UpcomingAppointmentsProps {
  schedules: Array<{ body?: string; title?: string; sendAt?: string }>;
  loading: boolean;
  error: boolean;
}
```

Renders inside a `MainCard` with title "Próximos Atendimentos". Shows up to 5 items with time and title. Empty state: "Tudo em dia!" with a link to schedule. Error state: "Sem dados".

### Components to Remove

The following inline components and JSX blocks will be deleted from `index.jsx`:

| Component/Block | Lines (approx) | Reason |
|---|---|---|
| `ColoredKpiCard` function | ~30 lines | Duplicates MetricCards (Req 7.6) |
| `SmallKpiCard` function | ~20 lines | Duplicates MetricCards (Req 7.7) |
| "TOP KPI CARDS" Grid section | ~20 lines | Renders ColoredKpiCard/SmallKpiCard |
| "Contatos Recentes" gradient card | ~40 lines | Duplicates PeopleCard (Req 7.1) |
| "WhatsApp" gradient card | ~25 lines | Replaced by QuickActionBar (Req 7.2) |
| "Agenda de Hoje" gradient card | ~30 lines | Replaced by UpcomingAppointments (Req 7.4) |
| "Aniversariantes" gradient card | ~30 lines | Duplicates BirthdayCard (Req 7.3) |
| "Contatos por Origem" gradient card | ~25 lines | Secondary info removed (Req 7.5) |
| "Resumo Rápido" gradient card | ~25 lines | Covered by other sections (Req 7.4) |
| `channelData` state + computation | ~10 lines | No longer needed |
| `waStats` computed value | ~5 lines | No longer needed |
| Sample data in `growthSeries` | ~5 lines | Req 5.4 — no hardcoded data |

## Data Models

### API Response: `/dashboard`

```typescript
interface DashboardResponse {
  counters: {
    contacts?: number;
    leads?: number;
    supportPending?: number;
    supportHappening?: number;
    supportFinished?: number;
    supportWaitingSchedule?: number;
    supportClosed?: number;
  };
  extendedMetrics?: {
    propositions?: number;
    openPropositions?: number;
    contactsWithTags?: number;
    ticketsByChannel?: Array<{ channel: string; count: number }>;
  };
}
```

### API Response: `/pipeline-stages/contacts-count`

```typescript
type PipelineStagesResponse = Array<{
  id: number;
  name: string;
  contactsCount?: number;
  count?: number;
}>;
```

### API Response: `/schedules`

```typescript
type SchedulesResponse = Array<{
  id: number;
  body?: string;
  title?: string;
  sendAt?: string; // ISO datetime
}>;
```

### Attendance Status Mapping

```typescript
interface AttendanceStatus {
  key: keyof DashboardResponse['counters'];
  label: string;
  color: string;
}

const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  { key: 'supportPending', label: 'Aguardando Retorno', color: '#ff9800' },
  { key: 'supportFinished', label: 'Concluído', color: '#4caf50' },
  { key: 'supportHappening', label: 'Em andamento', color: '#2196f3' },
  { key: 'supportWaitingSchedule', label: 'Aguardando Agenda', color: '#9c27b0' },
  { key: 'supportClosed', label: 'Finalizado', color: '#607d8b' },
];
```

### Quick Action Routes

```typescript
const QUICK_ACTIONS = [
  { label: 'Novo Atendimento', icon: IconHeadset, route: '/helpchat/tickets' },
  { label: 'WhatsApp', icon: IconBrandWhatsapp, route: '/helpchat/tickets', state: { filter: 'whatsapp' } },
  { label: 'Novo Contato', icon: IconUserPlus, route: '/helpchat/contacts/new' },
];
```

### Responsive Grid Layout

```
Row 1: xs=12                          → Greeting Header
Row 2: xs=12, sm=6, md=3 (×4)        → 4 MetricCards
Row 3: xs=12, sm=4 (×3)              → 3 Quick Action Buttons
Row 4: xs=6, sm=4, md=2.4 (×5)       → 5 Donut Charts (flex wrap)
Row 5: xs=12 md=8 + xs=12 md=4       → Pipeline Chart + Appointments
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting maps to correct time range

*For any* hour value between 0 and 23, the `getGreeting()` function should return the correct greeting: "Bom dia" for hours 5–11, "Boa tarde" for 12–17, "Boa noite" for 18–23, and "Boa madrugada" for 0–4.

**Validates: Requirements 1.1**

### Property 2: Attendance counter display fidelity

*For any* counters object with a non-negative `supportFinished` value, the AttendanceCard should display that exact value.

**Validates: Requirements 2.5**

### Property 3: Recent contacts avatar cap

*For any* list of contacts returned by the API, the PeopleCard should display at most 5 avatar elements (i.e., `min(contacts.length, 5)`).

**Validates: Requirements 2.6**

### Property 4: Visits table row cap

*For any* list of visits returned by the Visits_API, the VisitsCard should display at most 5 table rows (i.e., `min(visits.length, 5)`).

**Validates: Requirements 2.7**

### Property 5: Quick action buttons are complete and use client-side navigation

*For any* quick action button in the QuickActionBar, it should contain both an icon element and a text label, and clicking it should trigger `react-router` navigation (not a full page reload).

**Validates: Requirements 3.5, 3.6**

### Property 6: All five attendance statuses are always rendered

*For any* set of dashboard counters (including all zeros), the AttendanceStatusSection should render labels for all 5 statuses: "Aguardando Retorno", "Concluído", "Em andamento", "Aguardando Agenda", and "Finalizado" — unless all counters are zero, in which case the empty state is shown.

**Validates: Requirements 4.2**

### Property 7: Attendance status percentages sum to 100

*For any* set of non-zero dashboard counters, the computed percentage values for the 5 attendance statuses should sum to approximately 100 (within rounding tolerance of ±2).

**Validates: Requirements 4.4**

### Property 8: Pipeline chart data matches API data exactly

*For any* non-empty array of pipeline stages from the API, the chart series data should contain exactly the contact counts from the API response, and the x-axis categories should match the stage names. No hardcoded or sample data should ever appear in the series.

**Validates: Requirements 5.1, 5.4**

### Property 9: Upcoming appointments list cap

*For any* array of schedules returned by the Schedules_API, the UpcomingAppointments component should display at most 5 items (i.e., `min(schedules.length, 5)`).

**Validates: Requirements 6.1**

### Property 10: API failure isolation

*For any* combination of API successes and failures across the 5 dashboard endpoints, the dashboard should not crash and should correctly display data from all successful responses while showing appropriate error/empty states for failed ones.

**Validates: Requirements 9.3**

## Error Handling

### API Failure Strategy

Each API call is wrapped in its own `try/catch` block with independent error state tracking:

| API Endpoint | Error State Variable | Fallback UI |
|---|---|---|
| `/dashboard` | `loading` stays false, `counters` empty | MetricCards show 0 values |
| `/contacts/birthdays/today` | Handled inside `BirthdayCard` | Shows 0 |
| `/schedules` | `schedulesError: true` | "Sem dados" in UpcomingAppointments |
| `/visits` | Handled inside `VisitsCard` | "Sem dados" |
| `/pipeline-stages/contacts-count` | `pipelineStagesError: true` | "Sem dados" with icon in PipelineChart |

### Key Error Handling Rules

1. **No sample/fallback data**: When an API fails, show "Sem dados" — never show hardcoded sample data
2. **Independent failures**: One API failure must not prevent other sections from rendering (use `Promise.allSettled`)
3. **Console logging**: All errors are logged via `console.error` for debugging
4. **Graceful degradation**: The dashboard remains interactive even when some sections show error states
5. **Socket disconnection**: The Connection_Status_Chip reflects the socket state; data fetching continues to work via manual refresh or reconnection

### Empty State Handling

| Section | Condition | Display |
|---|---|---|
| AttendanceStatusSection | All counters = 0 | "Sem atendimentos" message |
| PipelineChart | Empty stages array or API error | "Sem dados" + `IconLayoutKanban` |
| UpcomingAppointments | Empty schedules | "Tudo em dia!" + schedule link |
| UpcomingAppointments | API error | "Sem dados" |
| VisitsCard | No visits | "Sem dados" |
| BirthdayCard | No birthdays | Shows 0 |

## Testing Strategy

### Dual Testing Approach

Testing uses both unit tests (specific examples/edge cases) and property-based tests (universal properties across generated inputs). Both are complementary and required for comprehensive coverage.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) — the standard PBT library for JavaScript/TypeScript.

**Configuration**:
- Minimum 100 iterations per property test (`{ numRuns: 100 }`)
- Each test tagged with: `Feature: dashboard-redesign, Property {N}: {title}`

**Properties to implement**:

1. **Greeting time mapping** (Property 1): Generate random hours 0–23, verify `getGreeting()` output matches expected mapping.
2. **Attendance counter fidelity** (Property 2): Generate random non-negative integers for `supportFinished`, render `AttendanceCard`, verify displayed value.
3. **Avatar cap** (Property 3): Generate random-length contact arrays (0–20), render `PeopleCard`, verify avatar count ≤ 5.
4. **Visits row cap** (Property 4): Generate random-length visit arrays (0–20), verify displayed rows ≤ 5.
5. **Quick action completeness** (Property 5): For each of the 3 actions, verify icon + label presence and router navigation.
6. **All statuses rendered** (Property 6): Generate random counter objects, verify all 5 labels present (or empty state if all zero).
7. **Percentage sum** (Property 7): Generate random non-zero counter objects, verify percentage sum ≈ 100.
8. **Pipeline data fidelity** (Property 8): Generate random pipeline stage arrays, verify chart categories and series match exactly.
9. **Appointments cap** (Property 9): Generate random-length schedule arrays, verify displayed count ≤ 5.
10. **API failure isolation** (Property 10): Generate random success/failure combinations for 5 APIs, verify no crash and correct partial rendering.

### Unit Tests (Examples and Edge Cases)

- **Connection status chip**: Verify "Tempo real ativo" when connected, "Desconectado" when not (Req 1.3, 1.4)
- **Exactly 4 MetricCards**: Render dashboard, count MetricCard instances = 4 (Req 2.1)
- **No duplicate cards**: Verify absence of ColoredKpiCard, SmallKpiCard, and all 5 removed gradient cards (Req 7.1–7.7)
- **Skeleton loading**: When loading=true, verify skeleton placeholders render (Req 2.3)
- **3 quick action buttons**: Count buttons in QuickActionBar = 3 (Req 3.1)
- **Navigation routes**: Click each button, verify correct route (Req 3.2, 3.3, 3.4)
- **Zero tickets empty state**: All counters = 0 → "Sem atendimentos" (Req 4.3)
- **Empty pipeline**: Empty stages → "Sem dados" (Req 5.2)
- **Pipeline API failure**: Mock failure → "Sem dados", no sample data (Req 5.3)
- **Period selector options**: Verify 3 options exist (Req 5.5)
- **Empty schedules**: Empty list → "Tudo em dia!" (Req 6.2)
- **Schedules API failure**: Mock failure → "Sem dados" (Req 6.3)
- **MainCard wrapper**: Verify appointments section uses MainCard (Req 6.4)
- **Socket refresh**: Emit event, verify API re-fetch (Req 9.1)
- **Initial data fetch**: On mount with authenticated user, verify all 5 API calls (Req 9.2)
- **Grid breakpoints**: Verify MetricCards Grid has `xs=12, sm=6, md=3` (Req 8.1)
- **Berry theme consistency**: Verify gridSpacing usage, MainCard wrappers, MetricCard gradient props (Req 10.1, 10.2, 10.4)

### Test File Structure

```
frontend-berry/src/views/helpchat/dashboard/
├── __tests__/
│   ├── dashboard.test.jsx          # Unit tests for HelpChatDashboard
│   ├── dashboard.property.test.jsx # Property-based tests (fast-check)
│   ├── QuickActionBar.test.jsx     # Unit tests for QuickActionBar
│   └── AttendanceStatusSection.test.jsx # Unit + property tests
├── components/
│   ├── __tests__/
│   │   └── UpcomingAppointments.test.jsx
```
