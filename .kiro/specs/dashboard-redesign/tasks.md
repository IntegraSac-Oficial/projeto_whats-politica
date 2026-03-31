# Implementation Plan: Dashboard Redesign

## Overview

Redesign the HelpChat Dashboard to eliminate duplicated gradient cards, add a QuickActionBar, AttendanceStatusSection with donut charts, and an UpcomingAppointments sidebar. Refactor `index.jsx` to use a clean 6-row layout with real-data-only rendering. All changes are frontend-only in `frontend-berry/src/views/helpchat/dashboard/`.

## Tasks

- [x] 1. Create QuickActionBar component
  - [x] 1.1 Create `frontend-berry/src/views/helpchat/dashboard/components/QuickActionBar.jsx`
    - Render 3 `AnimateButton`-wrapped MUI Buttons in a horizontal `Grid` row inside a `MainCard`
    - Buttons: "Novo Atendimento" (`IconHeadset`, route `/helpchat/tickets`), "WhatsApp" (`IconBrandWhatsapp`, route `/helpchat/tickets` with WhatsApp filter state), "Novo Contato" (`IconUserPlus`, route `/helpchat/contacts/new`)
    - Use `useNavigate` from react-router for client-side navigation (no full page reload)
    - Each button displays an icon and text label with `variant="outlined"`
    - Responsive: `xs=12, sm=4` per button
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ]* 1.2 Write property test for QuickActionBar (Property 5)
    - **Property 5: Quick action buttons are complete and use client-side navigation**
    - Verify all 3 buttons have both icon and text label, and clicking triggers react-router navigation
    - **Validates: Requirements 3.5, 3.6**

- [x] 2. Create AttendanceStatusSection component
  - [x] 2.1 Create `frontend-berry/src/views/helpchat/dashboard/components/AttendanceStatusSection.jsx`
    - Accept props: `counters` (object with supportPending, supportFinished, supportHappening, supportWaitingSchedule, supportClosed) and `loading` (boolean)
    - Define `ATTENDANCE_STATUSES` array with 5 entries: key, label, color as specified in design
    - Compute percentage for each status as `(statusCount / totalTickets) * 100`
    - Render 5 `react-apexcharts` radialBar charts, each inside its own container within a `MainCard`
    - Use ApexCharts config from design: `radialBar` type, `hollow.size: '60%'`, theme-aware track background
    - When all counters are zero (`totalTickets === 0`), display "Sem atendimentos" empty state
    - Use distinct colors per status: `#ff9800`, `#4caf50`, `#2196f3`, `#9c27b0`, `#607d8b`
    - Responsive grid: `xs=6, sm=4, md=2.4` (use flex wrap for 5 items)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 2.2 Write property test for AttendanceStatusSection (Property 6)
    - **Property 6: All five attendance statuses are always rendered**
    - Generate random counter objects, verify all 5 status labels present (or empty state if all zero)
    - **Validates: Requirements 4.2**

  - [ ]* 2.3 Write property test for percentage sum (Property 7)
    - **Property 7: Attendance status percentages sum to 100**
    - Generate random non-zero counter objects, verify computed percentages sum ≈ 100 (±2 tolerance)
    - **Validates: Requirements 4.4**

- [x] 3. Create UpcomingAppointments component
  - [x] 3.1 Create `frontend-berry/src/views/helpchat/dashboard/components/UpcomingAppointments.jsx`
    - Accept props: `schedules` (array of `{ body?, title?, sendAt? }`), `loading` (boolean), `error` (boolean)
    - Render inside a `MainCard` with title "Próximos Atendimentos"
    - Display up to 5 items with time (formatted via moment `HH:mm`) and title/body
    - Empty state (no schedules, no error): "Tudo em dia!" with a link/button to schedule
    - Error state (`error=true`): "Sem dados"
    - Use `List`, `ListItem`, `ListItemText` from MUI for consistent Berry theme styling
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 3.2 Write property test for UpcomingAppointments (Property 9)
    - **Property 9: Upcoming appointments list cap**
    - Generate random-length schedule arrays (0–20), verify displayed items ≤ 5
    - **Validates: Requirements 6.1**

- [x] 4. Checkpoint - Verify new components
  - Ensure all new components (QuickActionBar, AttendanceStatusSection, UpcomingAppointments) are created and free of syntax/lint errors. Ask the user if questions arise.

- [x] 5. Refactor index.jsx layout and remove duplicates
  - [x] 5.1 Remove `ColoredKpiCard` and `SmallKpiCard` function definitions from `index.jsx`
    - Delete the `ColoredKpiCard` function component (~30 lines)
    - Delete the `SmallKpiCard` function component (~20 lines)
    - _Requirements: 7.6, 7.7_

  - [x] 5.2 Remove duplicated gradient card JSX sections from the render
    - Delete the "TOP KPI CARDS" Grid section that renders `ColoredKpiCard` and `SmallKpiCard`
    - Delete the "Contatos Recentes" gradient card (channel breakdown + sparkline)
    - Delete the "WhatsApp" gradient card (Ativas/Pendentes/Total)
    - Delete the "Agenda de Hoje" gradient card
    - Delete the "Aniversariantes" gradient card
    - Delete the "Contatos por Origem" gradient card (if present in remaining lines)
    - Delete the "Resumo Rápido" gradient card (if present in remaining lines)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 5.3 Remove unused state and computed values from `index.jsx`
    - Remove `channelData` state and its `setChannelData` setter
    - Remove `waStats` computed value
    - Remove channel data computation inside `fetchDashboardData` (the `channels`/`total`/`setChannelData` block)
    - Remove `AVATAR_COLORS` constant if no longer used
    - Clean up unused icon imports (`IconArrowUpRight`, `IconArrowDownRight`, `IconCake`, `IconStarFilled`, etc.)
    - _Requirements: 7.1, 7.2, 7.3, 7.5_

  - [x] 5.4 Remove hardcoded sample data from pipeline chart series
    - In `growthSeries` useMemo, remove the fallback sample data arrays (`[35, 125, 35, ...]`)
    - When `pipelineStages` is empty and no error, return empty series `[]`
    - Keep the error-state branch returning empty series
    - _Requirements: 5.1, 5.4_

  - [x] 5.5 Wire new components into the dashboard layout
    - Import `QuickActionBar`, `AttendanceStatusSection`, `UpcomingAppointments` at the top of `index.jsx`
    - Add Row 3: `<QuickActionBar />` in a `Grid size={12}` after the MetricCards row
    - Add Row 4: `<AttendanceStatusSection counters={counters} loading={loading} />` in a `Grid size={12}`
    - Refactor Row 5: Pipeline Chart in `Grid size={{ xs: 12, md: 8 }}` + `<UpcomingAppointments schedules={schedules} loading={loading} error={schedulesError} />` in `Grid size={{ xs: 12, md: 4 }}`
    - Ensure `gridSpacing` is used for all Grid container spacing
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 8.1, 8.2, 8.3, 8.4, 10.1, 10.4_

  - [ ]* 5.6 Write property test for pipeline chart data fidelity (Property 8)
    - **Property 8: Pipeline chart data matches API data exactly**
    - Generate random pipeline stage arrays, verify chart categories and series match API data with no hardcoded values
    - **Validates: Requirements 5.1, 5.4**

- [x] 6. Checkpoint - Verify refactored dashboard
  - Ensure `index.jsx` renders correctly with the new 6-row layout: Greeting → MetricCards → QuickActionBar → AttendanceStatusSection → PipelineChart + UpcomingAppointments. Ensure all tests pass, ask the user if questions arise.

- [x] 7. Final verification and cleanup
  - [x] 7.1 Verify no duplicate cards remain and all removed components are gone
    - Confirm `ColoredKpiCard` and `SmallKpiCard` are not referenced anywhere in the dashboard
    - Confirm no gradient cards for WhatsApp, Aniversariantes, Contatos Recentes, Resumo Rápido, or Contatos por Origem exist in the render output
    - Verify the dashboard has exactly 4 MetricCards in the top row
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 2.1, 2.2_

  - [ ]* 7.2 Write unit tests for dashboard integration
    - Test exactly 4 MetricCards rendered (Req 2.1)
    - Test absence of ColoredKpiCard/SmallKpiCard (Req 7.6, 7.7)
    - Test skeleton loading state (Req 2.3)
    - Test socket refresh triggers re-fetch (Req 9.1)
    - Test API failure isolation — one failure doesn't crash others (Req 9.3)
    - **Property 10: API failure isolation**
    - **Validates: Requirements 2.1, 2.2, 2.3, 7.6, 7.7, 9.1, 9.3**

- [x] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass and the dashboard renders the clean 6-row layout. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- All changes are frontend-only — no backend modifications needed
- Existing components (BirthdayCard, AttendanceCard, PeopleCard, VisitsCard, MetricCard) are kept as-is
