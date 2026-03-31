# Dashboard i18n Fix - Bugfix Design

## Overview

Os componentes do Dashboard utilizam textos hardcoded em português diretamente no JSX, ignorando completamente o sistema i18next já configurado no projeto. Além disso, o `GreetingHeader.js` formata a data com `date-fns` usando locale `ptBR` fixo, mas o formato de string contém literais em português (`'de'`) que produzem saída mista quando o locale não é aplicado corretamente. A correção consiste em: (1) criar chaves de tradução para todos os textos do Dashboard nos arquivos `pt.js`, `en.js` e `es.js`, (2) substituir todos os textos hardcoded por chamadas `i18n.t()`, e (3) tornar a formatação de data no `GreetingHeader` sensível ao idioma ativo do i18n.

## Glossary

- **Bug_Condition (C)**: Componentes do Dashboard renderizam textos sem usar o sistema i18n — textos hardcoded em português ou formatação de data com locale fixo `ptBR`
- **Property (P)**: Todos os textos visíveis do Dashboard devem ser obtidos via `i18n.t()` com chaves correspondentes nos arquivos de tradução, e a data deve ser formatada com o locale correto para o idioma ativo
- **Preservation**: Dados dinâmicos da API (contadores, nomes de contatos, métricas), layout visual, chamadas de API, e funcionalidade de outras páginas que já usam i18n devem permanecer inalterados
- **GreetingHeader**: Componente em `frontend/src/components/Dashboard/GreetingHeader.js` que exibe saudação e data formatada
- **i18next**: Sistema de internacionalização configurado em `frontend/src/translate/i18n.js` com fallbackLng "pt"
- **Translation files**: Arquivos `pt.js`, `en.js`, `es.js` em `frontend/src/translate/languages/`

## Bug Details

### Bug Condition

O bug se manifesta quando qualquer componente do Dashboard renderiza texto visível ao usuário. Os 12 componentes afetados usam strings literais em português diretamente no JSX ao invés de chamar `i18n.t()`. Adicionalmente, o `GreetingHeader` usa `format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })` com locale fixo, que pode falhar em produzir saída totalmente em português dependendo do ambiente de build/runtime.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { component: DashboardComponent, textElement: RenderedText }
  OUTPUT: boolean

  RETURN input.textElement.source === "HARDCODED_STRING"
         OR (input.component === "GreetingHeader"
             AND input.textElement.type === "DATE_FORMAT"
             AND input.textElement.localeSource === "FIXED_IMPORT"
             AND NOT usesI18nDrivenLocale(input.textElement))
END FUNCTION
```

### Examples

- **GreetingHeader greeting**: Exibe "Bom dia" hardcoded → deveria usar `i18n.t("dashboardHome.greeting.morning")`
- **GreetingHeader date**: Usa `format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })` → pode produzir "Saturday, 28 de March de 2026" se locale falhar; deveria selecionar locale e formato baseado no idioma i18n ativo
- **GreetingHeader status chip**: Exibe "Tempo real ativo" / "Desconectado" hardcoded → deveria usar `i18n.t()`
- **KPICards labels**: "Total de Contatos", "Atendimentos", "Proposições", "Taxa de Conversão" hardcoded → deveria usar `i18n.t()`
- **KPICards subtitles**: "novos este mês", "pendentes", "em aberto", "estágios" hardcoded → deveria usar `i18n.t()`
- **TodayAgendaCard title**: "Agenda de Hoje" hardcoded → deveria usar `i18n.t()`
- **TodayAgendaCard empty**: "Nenhum compromisso para hoje" hardcoded → deveria usar `i18n.t()`
- **BirthdaysCard title**: "Aniversariantes" hardcoded → deveria usar `i18n.t()`
- **BirthdaysCard subtitle**: "Próximos 7 dias" hardcoded → deveria usar `i18n.t()`
- **WhatsAppStatusCard labels**: "Conversas ativas", "Não lidas", "Total conversas" hardcoded → deveria usar `i18n.t()`
- **PipelineStagesChart title**: "Contatos por Estágio do Pipeline" hardcoded → deveria usar `i18n.t()`
- **PipelineStagesChart tooltip**: "contatos" hardcoded no tooltip → deveria usar `i18n.t()`
- **UrgentItemsCard titles**: "Urgente", "Para Hoje", "Nenhum item urgente", "Nenhum item para hoje" hardcoded → deveria usar `i18n.t()`
- **PriorityAttendanceCard title**: "Atendimentos por Prioridade" hardcoded → deveria usar `i18n.t()`
- **KanbanColumnsCard title**: "Cards por Coluna Kanban" hardcoded → deveria usar `i18n.t()`
- **ContactsByOriginCard title**: "Contatos por Origem" hardcoded → deveria usar `i18n.t()`
- **RecentActivitiesCard title**: "Atividades Recentes" hardcoded → deveria usar `i18n.t()`
- **Dashboard index section labels**: "KPIs em Tempo Real" hardcoded → deveria usar `i18n.t()`
- **Dashboard index error toast**: "Erro ao buscar dados", "Erro ao atualizar dados" hardcoded → deveria usar `i18n.t()`

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Dados dinâmicos da API (contadores, nomes de contatos, métricas, estágios do pipeline) devem continuar sendo exibidos corretamente
- Layout visual, estilos CSS, espaçamentos e cores de todos os componentes do Dashboard devem permanecer idênticos
- Chamadas de API (endpoints, parâmetros, tratamento de erros) não devem ser alteradas
- Componentes fora do Dashboard que já usam `i18n.t()` devem continuar funcionando normalmente
- A lógica de permissão (ForbiddenPage para user com showDashboard disabled) deve permanecer inalterada
- Socket listeners e refresh automático do Dashboard devem continuar funcionando
- Chaves de tradução existentes no namespace `dashboard.*` (já presentes em pt.js) não devem ser removidas ou alteradas

**Scope:**
Todas as funcionalidades que NÃO envolvem renderização de texto estático nos componentes do Dashboard devem ser completamente inalteradas. Isso inclui:
- Lógica de fetch de dados e state management
- Interações de usuário (cliques, navegação)
- Renderização de dados dinâmicos vindos da API
- Comportamento de outros módulos/páginas do sistema

## Hypothesized Root Cause

Based on the bug analysis, the root causes are:

1. **Textos hardcoded no JSX**: Todos os 12 componentes do Dashboard foram implementados com strings literais em português diretamente no JSX, sem utilizar o sistema i18n já disponível no projeto. Isso indica que os componentes foram criados sem considerar internacionalização.

2. **Ausência de chaves de tradução**: Os arquivos de tradução (`pt.js`, `en.js`, `es.js`) não possuem chaves para os textos específicos dos componentes do Dashboard (como `dashboardHome.greeting.*`, `dashboardHome.kpi.*`, etc.). Existem chaves no namespace `dashboard.*` mas são para a versão anterior/diferente do Dashboard.

3. **Locale fixo no GreetingHeader**: O `GreetingHeader.js` importa `ptBR` de `date-fns/locale` e usa diretamente no `format()`, sem considerar o idioma ativo do i18n. O formato de string `"EEEE, dd 'de' MMMM 'de' yyyy"` contém literais em português (`'de'`) que não fazem sentido em outros idiomas.

4. **Falta de import do i18n**: Nenhum dos componentes do Dashboard (exceto `Dashboard/index.js`) importa o módulo `i18n` de `../../translate/i18n`, impossibilitando o uso de `i18n.t()`.

## Correctness Properties

Property 1: Bug Condition - All Dashboard static texts use i18n

_For any_ Dashboard component that renders static text visible to the user, the fixed component SHALL obtain that text via `i18n.t()` with a corresponding translation key that exists in the `pt.js` translation file, ensuring no hardcoded Portuguese strings remain in the JSX.

**Validates: Requirements 2.2, 2.3**

Property 2: Bug Condition - GreetingHeader date formatting respects i18n locale

_For any_ rendering of the GreetingHeader component, the date formatting SHALL use a locale derived from the active i18n language (e.g., `ptBR` for "pt", `enUS` for "en", `es` for "es"), and the date format string SHALL be appropriate for the active language, producing output entirely in the target language.

**Validates: Requirements 2.1, 2.4**

Property 3: Preservation - API data and dynamic content unchanged

_For any_ Dashboard component that displays data fetched from the API (counters, contact names, metrics, pipeline stages), the fixed component SHALL render that dynamic data identically to the original component, with no changes to API calls, data processing, or dynamic content rendering.

**Validates: Requirements 3.1, 3.3, 3.5**

Property 4: Preservation - Existing i18n keys and other pages unaffected

_For any_ page or component outside the Dashboard that uses `i18n.t()` with existing translation keys, the fix SHALL NOT alter, remove, or conflict with those existing keys, and the components SHALL continue to display correctly in all supported languages.

**Validates: Requirements 3.1, 3.2**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File**: `frontend/src/translate/languages/pt.js`

**Specific Changes**:
1. **Add `dashboardHome` namespace**: Add a new `dashboardHome` key under `translations` with all Dashboard component text keys in Portuguese:
   - `greeting.morning`, `greeting.afternoon`, `greeting.evening`, `greeting.dawn`
   - `greeting.dateFormat` (format string for date-fns)
   - `greeting.realtimeActive`, `greeting.disconnected`
   - `kpi.totalContacts`, `kpi.attendances`, `kpi.propositions`, `kpi.conversionRate`
   - `kpi.newThisMonth`, `kpi.pending`, `kpi.open`, `kpi.stages`
   - `kpi.completedThisMonth`, `kpi.resolvedThisMonth`, `kpi.ofPipeline`, `kpi.vsLastMonth`
   - `whatsapp.title`, `whatsapp.open`, `whatsapp.activeConversations`, `whatsapp.unread`, `whatsapp.totalConversations`
   - `agenda.title`, `agenda.viewFull`, `agenda.noAppointments`, `agenda.appointment`
   - `birthdays.title`, `birthdays.next7days`, `birthdays.noUpcoming`
   - `pipeline.title`, `pipeline.noStages`, `pipeline.contacts`, `pipeline.noName`
   - `urgent.title`, `urgent.noItems`, `today.title`, `today.noItems`
   - `priority.title`, `priority.noData`
   - `kanban.title`, `kanban.noData`
   - `origin.title`, `origin.noData`, `origin.other`
   - `activities.title`, `activities.noRecent`, `activities.hint`
   - `sections.kpiRealtime`
   - `errors.fetchData`, `errors.refreshData`

**File**: `frontend/src/translate/languages/en.js`

**Specific Changes**:
2. **Add `dashboardHome` namespace**: Add equivalent English translations for all keys above.

**File**: `frontend/src/translate/languages/es.js`

**Specific Changes**:
3. **Add `dashboardHome` namespace**: Add equivalent Spanish translations for all keys above.

**File**: `frontend/src/components/Dashboard/GreetingHeader.js`

**Specific Changes**:
4. **Import i18n**: Add `import { i18n } from "../../translate/i18n";`
5. **Dynamic locale selection**: Import `enUS` and `es` locales from date-fns alongside `ptBR`, and select the correct locale based on `i18n.language`
6. **Replace hardcoded greetings**: Replace `"Bom dia"`, `"Boa tarde"`, `"Boa noite"`, `"Boa madrugada"` with `i18n.t("dashboardHome.greeting.morning")`, etc.
7. **Dynamic date format**: Use `i18n.t("dashboardHome.greeting.dateFormat")` for the format string, allowing each language to define its own date format
8. **Replace status chip text**: Replace `"Tempo real ativo"` and `"Desconectado"` with `i18n.t()` calls

**Files**: All other Dashboard components (`KPICards.js`, `BirthdaysCard.js`, `TodayAgendaCard.js`, `WhatsAppStatusCard.js`, `PipelineStagesChart.js`, `UrgentItemsCard.js`, `PriorityAttendanceCard.js`, `KanbanColumnsCard.js`, `ContactsByOriginCard.js`, `RecentActivitiesCard.js`)

**Specific Changes**:
9. **Import i18n**: Add `import { i18n } from "../../translate/i18n";` to each component
10. **Replace all hardcoded strings**: Replace every Portuguese string literal with the corresponding `i18n.t()` call

**File**: `frontend/src/pages/Dashboard/index.js`

**Specific Changes**:
11. **Replace section label**: Replace `"KPIs em Tempo Real"` with `i18n.t("dashboardHome.sections.kpiRealtime")`
12. **Replace error toasts**: Replace `"Erro ao buscar dados"` and `"Erro ao atualizar dados"` with `i18n.t()` calls

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Write tests that render each Dashboard component and inspect the rendered text to verify whether it comes from `i18n.t()` or is hardcoded. Run these tests on the UNFIXED code to observe failures.

**Test Cases**:
1. **GreetingHeader Greeting Test**: Render GreetingHeader with i18n set to "en", verify greeting text is in English (will fail on unfixed code — will show "Bom dia" etc.)
2. **GreetingHeader Date Test**: Render GreetingHeader with i18n set to "en", verify date string contains English day/month names (will fail on unfixed code — will show Portuguese date)
3. **KPICards Labels Test**: Render KPICards with i18n set to "en", verify labels are in English (will fail — will show "Total de Contatos" etc.)
4. **All Components Hardcoded String Scan**: Grep all Dashboard component source files for Portuguese string literals not wrapped in `i18n.t()` (will find many matches on unfixed code)

**Expected Counterexamples**:
- All components render Portuguese text regardless of i18n language setting
- GreetingHeader date contains Portuguese day/month names even when i18n is set to English
- Possible causes: missing i18n import, hardcoded strings, fixed locale import

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL component IN DashboardComponents DO
  FOR ALL language IN ["pt", "en", "es"] DO
    setI18nLanguage(language)
    rendered := render(component)
    FOR ALL textElement IN rendered.staticTexts DO
      ASSERT textElement.value === i18n.t(textElement.expectedKey)
      ASSERT translationKeyExists(textElement.expectedKey, language)
    END FOR
  END FOR
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL component IN DashboardComponents DO
  FOR ALL apiData IN generateRandomApiData() DO
    renderedOriginal := renderOriginal(component, apiData)
    renderedFixed := renderFixed(component, apiData)
    ASSERT renderedOriginal.dynamicContent === renderedFixed.dynamicContent
    ASSERT renderedOriginal.apiCalls === renderedFixed.apiCalls
    ASSERT renderedOriginal.layout === renderedFixed.layout
  END FOR
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many combinations of API data (counters, metrics, contact lists) automatically
- It catches edge cases where dynamic content might accidentally be affected by i18n changes
- It provides strong guarantees that API data rendering is unchanged across all data shapes

**Test Plan**: Observe behavior on UNFIXED code first for dynamic data rendering, then write property-based tests capturing that behavior.

**Test Cases**:
1. **KPICards Dynamic Data Preservation**: Verify that counter values (contacts, supportFinished, supportPending) render identically before and after fix for any combination of counter values
2. **WhatsAppStatusCard Counters Preservation**: Verify that activeConversations, unread, totalConversations calculations remain identical
3. **BirthdaysCard Contact Data Preservation**: Verify that contact names, avatars, and date formatting of birthday data remain identical
4. **PipelineStagesChart Data Preservation**: Verify that chart data, colors, and tooltip values render identically
5. **Dashboard API Calls Preservation**: Verify that all API endpoints called and parameters passed remain identical

### Unit Tests

- Test that each Dashboard component renders correct translated text when i18n language is set to "pt"
- Test that each Dashboard component renders correct translated text when i18n language is set to "en"
- Test that GreetingHeader selects correct date-fns locale based on i18n language
- Test that all `dashboardHome.*` translation keys exist in pt.js, en.js, and es.js
- Test edge cases: missing translation key falls back to Portuguese (fallbackLng: "pt")

### Property-Based Tests

- Generate random counter objects and verify KPICards renders dynamic values identically before/after fix
- Generate random contact lists and verify BirthdaysCard renders contact data identically
- Generate random pipeline stage data and verify PipelineStagesChart renders chart data identically
- Generate random i18n language settings and verify all Dashboard texts come from translation files

### Integration Tests

- Test full Dashboard page render with i18n set to each supported language
- Test that switching language dynamically updates all Dashboard texts
- Test that Dashboard data loading, socket refresh, and permission checks work identically after fix
