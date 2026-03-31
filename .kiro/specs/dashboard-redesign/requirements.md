# Requirements Document

## Introduction

Redesign of the HelpChat Dashboard in the frontend-berry project to eliminate duplicated information, reduce visual clutter from excessive gradient cards, add quick action shortcuts, and introduce attendance status donut charts. The new layout is inspired by competitor analysis of Voto Pro, Gabinett, and SGP systems, prioritizing a clean, organized, and actionable dashboard experience.

## Glossary

- **Dashboard**: The main HelpChat overview page located at `frontend-berry/src/views/helpchat/dashboard/index.jsx`
- **MetricCard**: Existing reusable gradient card component (`components/MetricCard.jsx`) used for top-row KPI display
- **MainCard**: Berry theme wrapper card component from `ui-component/cards/MainCard`
- **Quick_Action_Bar**: A new horizontal row of shortcut buttons for frequent user actions
- **Attendance_Status_Section**: A new section displaying donut/circular charts breaking down ticket statuses
- **Pipeline_Chart**: The existing stacked bar chart showing contacts per pipeline stage
- **Greeting_Header**: The top row displaying time-based greeting, user name, date, and connection status chip
- **Dashboard_API**: The backend endpoint `/dashboard` that returns counters and extended metrics
- **Birthdays_API**: The backend endpoint `/contacts/birthdays/today` returning today's birthday count
- **Schedules_API**: The backend endpoint `/schedules` returning upcoming appointments
- **Visits_API**: The backend endpoint `/visits` returning recent visit records
- **Pipeline_API**: The backend endpoint `/pipeline-stages/contacts-count` returning contacts per stage
- **Connection_Status_Chip**: The MUI Chip component showing real-time socket connection state

## Requirements

### Requirement 1: Greeting Header with Date and Connection Status

**User Story:** As a user, I want to see a personalized greeting with the current date and my connection status when I open the dashboard, so that I have immediate context about the time of day and system connectivity.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting_Header SHALL display a time-based greeting ("Bom dia", "Boa tarde", "Boa noite", "Boa madrugada") followed by the first name of the logged-in user
2. WHEN the Dashboard loads, THE Greeting_Header SHALL display the current date formatted as "Dia da semana, DD de Mês de YYYY" in Portuguese
3. THE Connection_Status_Chip SHALL display "Tempo real ativo" with a green indicator when the socket connection is active
4. THE Connection_Status_Chip SHALL display "Desconectado" with a red indicator when the socket connection is inactive

### Requirement 2: Deduplicated Top-Row Metric Cards

**User Story:** As a user, I want to see each key metric displayed exactly once in a clean top row, so that I can quickly scan my KPIs without confusion from duplicated data.

#### Acceptance Criteria

1. THE Dashboard SHALL display exactly four MetricCard components in a single horizontal row: "Aniversariantes do dia", "Total de atendimentos", "Total pessoas", and "Últimas Visitas"
2. THE Dashboard SHALL NOT display any additional cards (ColoredKpiCard, SmallKpiCard, or gradient cards) that duplicate the same metrics shown in the top-row MetricCards
3. WHEN the Dashboard data is loading, THE Dashboard SHALL display skeleton loading placeholders for each MetricCard position
4. THE "Aniversariantes do dia" MetricCard SHALL fetch data from the Birthdays_API and display the count of today's birthdays
5. THE "Total de atendimentos" MetricCard SHALL display the `supportFinished` counter from the Dashboard_API
6. THE "Total pessoas" MetricCard SHALL display the `contacts` counter from the Dashboard_API and show up to 5 recent contact avatars
7. THE "Últimas Visitas" MetricCard SHALL fetch data from the Visits_API and display a compact table of the 5 most recent visits with name, date, and time columns

### Requirement 3: Quick Action Shortcuts Bar

**User Story:** As a user, I want quick action buttons on the dashboard so that I can start common tasks (new attendance, WhatsApp, new contact) without navigating through menus.

#### Acceptance Criteria

1. THE Quick_Action_Bar SHALL display exactly three shortcut buttons in a horizontal row below the MetricCards
2. THE Quick_Action_Bar SHALL include a "Novo Atendimento" button that navigates the user to the ticket creation flow
3. THE Quick_Action_Bar SHALL include a "WhatsApp" button that navigates the user to the WhatsApp conversations view
4. THE Quick_Action_Bar SHALL include a "Novo Contato" button that navigates the user to the contact creation form
5. WHEN a user clicks a Quick_Action_Bar button, THE Dashboard SHALL navigate to the corresponding route without full page reload
6. THE Quick_Action_Bar buttons SHALL each display an icon and a text label

### Requirement 4: Attendance Status Donut Charts

**User Story:** As a user, I want to see a visual breakdown of my attendance statuses using donut charts, so that I can quickly understand the distribution of open, pending, completed, and other ticket states.

#### Acceptance Criteria

1. THE Attendance_Status_Section SHALL display donut charts representing ticket status distribution using data from the Dashboard_API counters
2. THE Attendance_Status_Section SHALL display the following statuses: "Aguardando Retorno", "Concluído", "Em andamento", "Aguardando Agenda", and "Finalizado"
3. WHEN the Dashboard_API returns zero tickets for all statuses, THE Attendance_Status_Section SHALL display an empty state message "Sem atendimentos"
4. THE Attendance_Status_Section SHALL display the percentage value for each status segment
5. THE Attendance_Status_Section SHALL use distinct colors for each status to ensure visual differentiation
6. THE Attendance_Status_Section SHALL be rendered using the react-apexcharts library with donut chart type

### Requirement 5: Pipeline Chart with Real Data Only

**User Story:** As a user, I want the pipeline chart to show only real data from my pipeline stages, so that I am not misled by sample or fallback data.

#### Acceptance Criteria

1. WHEN the Pipeline_API returns pipeline stage data, THE Pipeline_Chart SHALL render a bar chart with stage names on the x-axis and contact counts on the y-axis
2. WHEN the Pipeline_API returns an empty array, THE Pipeline_Chart SHALL display an empty state with the message "Sem dados" and an icon placeholder
3. IF the Pipeline_API request fails, THEN THE Pipeline_Chart SHALL display the "Sem dados" empty state instead of fallback sample data
4. THE Pipeline_Chart SHALL NOT render hardcoded or sample data series under any circumstance
5. THE Pipeline_Chart SHALL include a period selector (Hoje, Este Mês, Este Ano) that filters the dashboard data

### Requirement 6: Upcoming Appointments Section

**User Story:** As a user, I want to see my upcoming appointments on the dashboard, so that I can stay on top of my schedule without navigating to a separate page.

#### Acceptance Criteria

1. WHEN the Schedules_API returns appointments for today, THE Dashboard SHALL display a list of up to 5 upcoming appointments with title and time
2. WHEN the Schedules_API returns an empty list, THE Dashboard SHALL display an empty state message "Tudo em dia!" with an option to schedule a new appointment
3. IF the Schedules_API request fails, THEN THE Dashboard SHALL display "Sem dados" in the appointments section
4. THE appointments section SHALL be displayed in a MainCard component consistent with the Berry theme

### Requirement 7: Remove Duplicated and Redundant Sections

**User Story:** As a user, I want a clean dashboard without redundant sections, so that I can focus on actionable information without visual overload.

#### Acceptance Criteria

1. THE Dashboard SHALL NOT display the "Contatos Recentes" gradient card (currently showing channel breakdown and sparkline chart), as this information duplicates the "Total pessoas" MetricCard
2. THE Dashboard SHALL NOT display the standalone "WhatsApp" gradient card (currently showing Ativas/Pendentes/Total), as WhatsApp access is provided via the Quick_Action_Bar
3. THE Dashboard SHALL NOT display the standalone "Aniversariantes" gradient card (currently showing next 7 days list), as birthday count is shown in the top-row MetricCard
4. THE Dashboard SHALL NOT display the "Resumo Rápido" gradient card, as its data points are covered by the MetricCards and Attendance_Status_Section
5. THE Dashboard SHALL NOT display the "Contatos por Origem" gradient card, as channel data is secondary information
6. THE Dashboard SHALL NOT display the ColoredKpiCard components ("Total de Contatos", "Atendimentos") that duplicate the top-row MetricCards
7. THE Dashboard SHALL NOT display the SmallKpiCard components ("Proposições", "WhatsApp Ativo") that duplicate information available elsewhere

### Requirement 8: Responsive Layout

**User Story:** As a user, I want the dashboard to work well on different screen sizes, so that I can use it on desktop and tablet devices.

#### Acceptance Criteria

1. THE Dashboard SHALL use MUI Grid with responsive breakpoints so that MetricCards display 4 columns on desktop (md and above) and stack to 2 columns on small screens (sm) and 1 column on extra-small screens (xs)
2. THE Quick_Action_Bar SHALL wrap its buttons responsively, displaying 3 columns on desktop and stacking on smaller screens
3. THE Attendance_Status_Section SHALL adapt its donut chart layout to fit available screen width without horizontal overflow
4. THE Pipeline_Chart and appointments sections SHALL display side by side on desktop (md: 8 + 4 grid) and stack vertically on smaller screens

### Requirement 9: Real-Time Data Refresh

**User Story:** As a user, I want the dashboard to update automatically when new data arrives, so that I always see current information.

#### Acceptance Criteria

1. WHEN the socket emits a "dashboard:viewsRefreshed" event, THE Dashboard SHALL re-fetch data from the Dashboard_API
2. THE Dashboard SHALL fetch all data (Dashboard_API, Birthdays_API, Schedules_API, Visits_API, Pipeline_API) on initial load when the user is authenticated
3. IF any individual API request fails, THEN THE Dashboard SHALL continue displaying data from the other successful API responses without crashing

### Requirement 10: Berry Theme Consistency

**User Story:** As a user, I want the redesigned dashboard to maintain the Berry theme visual identity, so that it feels consistent with the rest of the application.

#### Acceptance Criteria

1. THE Dashboard SHALL use MainCard as the primary card wrapper for all sections
2. THE Dashboard SHALL use the existing MetricCard component with gradient styling for the top-row KPI cards
3. THE Dashboard SHALL use theme colors from `useTheme()` for all non-gradient UI elements
4. THE Dashboard SHALL use the `gridSpacing` constant from `store/constant` for consistent spacing between grid items
5. THE Dashboard SHALL use Tabler icons (`@tabler/icons-react`) consistent with the existing icon set used throughout the application
