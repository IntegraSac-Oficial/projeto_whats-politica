# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Dashboard Components Render Hardcoded Portuguese Instead of i18n Translations
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to concrete failing cases: set i18n language to "en", render Dashboard components, and assert that rendered text matches English translation keys instead of hardcoded Portuguese
  - **Bug Condition from design**: `isBugCondition(input)` returns true when `input.textElement.source === "HARDCODED_STRING"` OR when GreetingHeader date uses `FIXED_IMPORT` locale instead of i18n-driven locale
  - Test case 1: Set i18n language to "en", render GreetingHeader, assert greeting text is NOT "Bom dia"/"Boa tarde"/"Boa noite"/"Boa madrugada" (hardcoded Portuguese)
  - Test case 2: Set i18n language to "en", render GreetingHeader, assert status chip text is NOT "Tempo real ativo"/"Desconectado"
  - Test case 3: Set i18n language to "en", render KPICards with sample counters, assert labels are NOT "Total de Contatos"/"Atendimentos"/"Proposições"/"Taxa de Conversão"
  - Test case 4: Set i18n language to "en", render TodayAgendaCard, assert title is NOT "Agenda de Hoje"
  - Test case 5: Set i18n language to "en", render BirthdaysCard, assert title is NOT "Aniversariantes"
  - Test case 6: Set i18n language to "en", render WhatsAppStatusCard, assert labels are NOT "Conversas ativas"/"Não lidas"/"Total conversas"
  - Test case 7: Set i18n language to "en", render PipelineStagesChart, assert title is NOT "Contatos por Estágio do Pipeline"
  - Test case 8: Set i18n language to "en", render UrgentItemsCard, assert title is NOT "Urgente"/"Para Hoje"
  - Test case 9: Set i18n language to "en", render PriorityAttendanceCard, assert title is NOT "Atendimentos por Prioridade"
  - Test case 10: Set i18n language to "en", render KanbanColumnsCard, assert title is NOT "Cards por Coluna Kanban"
  - Test case 11: Set i18n language to "en", render ContactsByOriginCard, assert title is NOT "Contatos por Origem"
  - Test case 12: Set i18n language to "en", render RecentActivitiesCard, assert title is NOT "Atividades Recentes"
  - Run test on UNFIXED code - expect FAILURE (this confirms the bug exists: all components render hardcoded Portuguese regardless of i18n language)
  - Document counterexamples found (e.g., "KPICards renders 'Total de Contatos' when i18n is set to 'en'")
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - API Data and Dynamic Content Rendering Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - **IMPORTANT**: Write and run these tests BEFORE implementing the fix
  - Observe on UNFIXED code: KPICards renders counter values (contacts=42, supportFinished=15, supportPending=3) as "42", "15", "3" in the DOM
  - Observe on UNFIXED code: WhatsAppStatusCard computes activeConversations from `counters.supportHappening`, unread from `counters.supportPending`, totalConversations from `supportHappening + supportFinished`
  - Observe on UNFIXED code: BirthdaysCard renders contact names and date formatted as "dd/MM" from API data
  - Observe on UNFIXED code: ContactsByOriginCard renders channel labels and percentage calculations from channelData prop
  - Observe on UNFIXED code: Dashboard/index.js calls `/dashboard` API with date_from/date_to params and renders ForbiddenPage for user with showDashboard=disabled
  - Write property-based test: for any valid counters object `{ contacts: N, supportFinished: M, supportPending: P, supportHappening: Q, leads: L }`, KPICards renders the numeric values N, M identically
  - Write property-based test: for any valid counters object, WhatsAppStatusCard renders `supportHappening` as active conversations, `supportPending` as unread, and `supportHappening + supportFinished` as total
  - Write property-based test: for any valid channelData array, ContactsByOriginCard computes percentages and renders channel labels identically
  - Verify all preservation tests PASS on UNFIXED code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 3. Add dashboardHome translation keys to language files

  - [x] 3.1 Add dashboardHome namespace to pt.js
    - Add `dashboardHome` key under `translations` in `frontend/src/translate/languages/pt.js`
    - Include all keys: greeting (morning, afternoon, evening, dawn, dateFormat, realtimeActive, disconnected), kpi (totalContacts, attendances, propositions, conversionRate, newThisMonth, pending, open, stages, completedThisMonth, resolvedThisMonth, ofPipeline, vsLastMonth), whatsapp (title, open, activeConversations, unread, totalConversations), agenda (title, viewFull, noAppointments, appointment), birthdays (title, next7days, noUpcoming), pipeline (title, noStages, contacts, noName), urgent (title, noItems), today (title, noItems), priority (title, noData), kanban (title, noData), origin (title, noData, other), activities (title, noRecent, hint), sections (kpiRealtime), errors (fetchData, refreshData)
    - Values must match the current hardcoded Portuguese strings exactly
    - Do NOT modify or remove any existing translation keys
    - _Bug_Condition: isBugCondition(input) where input.textElement.source === "HARDCODED_STRING"_
    - _Expected_Behavior: All static texts obtained via i18n.t() with keys in pt.js_
    - _Preservation: Existing translation keys in pt.js must remain unchanged_
    - _Requirements: 2.2, 2.3, 3.1_

  - [x] 3.2 Add dashboardHome namespace to en.js
    - Add `dashboardHome` key under `translations` in `frontend/src/translate/languages/en.js`
    - Include all the same keys as pt.js with English translations
    - dateFormat should use English-appropriate format: `"EEEE, MMMM dd, yyyy"`
    - _Requirements: 2.2, 2.3, 3.1_

  - [x] 3.3 Add dashboardHome namespace to es.js
    - Add `dashboardHome` key under `translations` in `frontend/src/translate/languages/es.js`
    - Include all the same keys as pt.js with Spanish translations
    - dateFormat should use Spanish-appropriate format: `"EEEE, dd 'de' MMMM 'de' yyyy"`
    - _Requirements: 2.2, 2.3, 3.1_

- [x] 4. Update GreetingHeader.js with dynamic locale and i18n

  - [x] 4.1 Implement dynamic locale selection and i18n in GreetingHeader
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Import `enUS` and `es` locales from `date-fns/locale` alongside existing `ptBR`
    - Create locale map: `{ pt: ptBR, en: enUS, es: es }`
    - Select locale based on `i18n.language` (with fallback to `ptBR`)
    - Replace hardcoded greetings: "Bom dia" → `i18n.t("dashboardHome.greeting.morning")`, "Boa tarde" → `i18n.t("dashboardHome.greeting.afternoon")`, "Boa noite" → `i18n.t("dashboardHome.greeting.evening")`, "Boa madrugada" → `i18n.t("dashboardHome.greeting.dawn")`
    - Replace date format string with `i18n.t("dashboardHome.greeting.dateFormat")` so each language defines its own format
    - Replace "Tempo real ativo" → `i18n.t("dashboardHome.greeting.realtimeActive")`, "Desconectado" → `i18n.t("dashboardHome.greeting.disconnected")`
    - _Bug_Condition: component === "GreetingHeader" AND textElement.localeSource === "FIXED_IMPORT" AND NOT usesI18nDrivenLocale_
    - _Expected_Behavior: Date formatted with locale matching i18n.language; all text via i18n.t()_
    - _Preservation: Layout, styles, icon logic, and userName display unchanged_
    - _Requirements: 2.1, 2.2, 2.4, 3.3_

- [x] 5. Replace hardcoded strings in Dashboard components with i18n.t()

  - [x] 5.1 Update KPICards.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Total de Contatos" → `i18n.t("dashboardHome.kpi.totalContacts")`, "Atendimentos" → `i18n.t("dashboardHome.kpi.attendances")`, "Proposições" → `i18n.t("dashboardHome.kpi.propositions")`, "Taxa de Conversão" → `i18n.t("dashboardHome.kpi.conversionRate")`
    - Replace subtitles: template literals using "novos este mês", "pendentes", "em aberto", "estágios" with i18n.t() calls
    - Replace changeLabel: "concluídos este mês", "resolvidos este mês", "do pipeline", "vs mês anterior" with i18n.t() calls
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in KPICards_
    - _Preservation: Counter values, change percentages, colors, and layout unchanged_
    - _Requirements: 2.2, 2.3, 3.3_

  - [x] 5.2 Update TodayAgendaCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Agenda de Hoje" → `i18n.t("dashboardHome.agenda.title")`, "Ver agenda completa →" → `i18n.t("dashboardHome.agenda.viewFull")`, "Nenhum compromisso para hoje" → `i18n.t("dashboardHome.agenda.noAppointments")`, "Compromisso" → `i18n.t("dashboardHome.agenda.appointment")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in TodayAgendaCard_
    - _Preservation: Schedule data from API, list rendering, and date formatting unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.5_

  - [x] 5.3 Update BirthdaysCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Aniversariantes" → `i18n.t("dashboardHome.birthdays.title")`, "Próximos 7 dias" → `i18n.t("dashboardHome.birthdays.next7days")`, "Nenhum aniversariante nos próximos dias" → `i18n.t("dashboardHome.birthdays.noUpcoming")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in BirthdaysCard_
    - _Preservation: Contact names, avatars, birthday dates, and API call unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.5_

  - [x] 5.4 Update WhatsAppStatusCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Abrir →" → `i18n.t("dashboardHome.whatsapp.open")`, "Conversas ativas" → `i18n.t("dashboardHome.whatsapp.activeConversations")`, "Não lidas" → `i18n.t("dashboardHome.whatsapp.unread")`, "Total conversas" → `i18n.t("dashboardHome.whatsapp.totalConversations")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in WhatsAppStatusCard_
    - _Preservation: Counter calculations (supportHappening, supportPending, supportFinished) unchanged_
    - _Requirements: 2.2, 2.3, 3.3_

  - [x] 5.5 Update PipelineStagesChart.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Contatos por Estágio do Pipeline" → `i18n.t("dashboardHome.pipeline.title")` (both occurrences), "Nenhum estágio configurado" → `i18n.t("dashboardHome.pipeline.noStages")`, "Sem nome" → `i18n.t("dashboardHome.pipeline.noName")`, tooltip `contatos` → `i18n.t("dashboardHome.pipeline.contacts")`, series name "Contatos" → `i18n.t("dashboardHome.pipeline.contacts")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in PipelineStagesChart_
    - _Preservation: Chart data, colors, API call to /pipeline-stages/contacts-count unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.5_

  - [x] 5.6 Update UrgentItemsCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Urgente" → `i18n.t("dashboardHome.urgent.title")`, "Para Hoje" → `i18n.t("dashboardHome.today.title")`, "Nenhum item urgente" → `i18n.t("dashboardHome.urgent.noItems")`, "Nenhum item para hoje" → `i18n.t("dashboardHome.today.noItems")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in UrgentItemsCard_
    - _Preservation: Ticket data from API, item count, and type-based styling unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.5_

  - [x] 5.7 Update PriorityAttendanceCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace default prop: `"Atendimentos por Prioridade"` → `i18n.t("dashboardHome.priority.title")`, "Nenhum atendimento cadastrado" → `i18n.t("dashboardHome.priority.noData")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in PriorityAttendanceCard_
    - _Preservation: Data prop rendering unchanged_
    - _Requirements: 2.2, 2.3, 3.3_

  - [x] 5.8 Update KanbanColumnsCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace default prop: `"Cards por Coluna Kanban"` → `i18n.t("dashboardHome.kanban.title")`, "Nenhum atendimento cadastrado" → `i18n.t("dashboardHome.kanban.noData")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in KanbanColumnsCard_
    - _Preservation: Data prop rendering unchanged_
    - _Requirements: 2.2, 2.3, 3.3_

  - [x] 5.9 Update ContactsByOriginCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Contatos por Origem" → `i18n.t("dashboardHome.origin.title")`, "Sem dados de origem" → `i18n.t("dashboardHome.origin.noData")`, "Outro" → `i18n.t("dashboardHome.origin.other")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in ContactsByOriginCard_
    - _Preservation: Channel data calculations, percentages, and bar rendering unchanged_
    - _Requirements: 2.2, 2.3, 3.3_

  - [x] 5.10 Update RecentActivitiesCard.js
    - Import `{ i18n }` from `"../../translate/i18n"`
    - Replace: "Atividades Recentes" → `i18n.t("dashboardHome.activities.title")`, "Nenhuma atividade recente" → `i18n.t("dashboardHome.activities.noRecent")`, "As atividades aparecerão aqui conforme você usar o sistema" → `i18n.t("dashboardHome.activities.hint")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in RecentActivitiesCard_
    - _Preservation: Activity data from API and list rendering unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.5_

- [x] 6. Update Dashboard/index.js section labels and error toasts

  - [x] 6.1 Replace hardcoded strings in Dashboard/index.js
    - Replace: "KPIs em Tempo Real" → `i18n.t("dashboardHome.sections.kpiRealtime")`
    - Replace: "Erro ao buscar dados" → `i18n.t("dashboardHome.errors.fetchData")`
    - Replace: "Erro ao atualizar dados" → `i18n.t("dashboardHome.errors.refreshData")`
    - _Bug_Condition: textElement.source === "HARDCODED_STRING" in Dashboard/index.js_
    - _Preservation: API calls, socket listeners, permission checks, and data flow unchanged_
    - _Requirements: 2.2, 2.3, 3.3, 3.4, 3.5_

- [x] 7. Verify bug condition exploration test now passes

  - [x] 7.1 Re-run bug condition exploration test
    - **Property 1: Expected Behavior** - Dashboard Components Render Translated Text Based on i18n Language
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior: when i18n is set to "en", all Dashboard components should render English text from translation keys
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms all hardcoded Portuguese strings have been replaced with i18n.t() calls and English translations exist)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 7.2 Verify preservation tests still pass
    - **Property 2: Preservation** - API Data and Dynamic Content Rendering Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms dynamic data rendering, API calls, and counter calculations are unchanged)
    - Confirm all tests still pass after fix (no regressions)

- [x] 8. Checkpoint - Ensure all tests pass
  - Run full test suite to verify no regressions
  - Verify all dashboardHome translation keys exist in pt.js, en.js, and es.js
  - Verify no hardcoded Portuguese strings remain in Dashboard components
  - Ensure all tests pass, ask the user if questions arise
