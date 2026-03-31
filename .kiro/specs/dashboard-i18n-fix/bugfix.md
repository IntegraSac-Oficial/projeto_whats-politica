# Bugfix Requirements Document

## Introduction

A página de Dashboard exibe textos em inglês quando o idioma configurado é português. O problema ocorre porque os componentes do Dashboard utilizam textos hardcoded em português diretamente no JSX, sem passar pelo sistema de internacionalização (i18next). Quando o browser language detector do i18next detecta o idioma do navegador como inglês (ou qualquer idioma diferente de português), o fallback deveria garantir português, mas os componentes que usam hardcoded text não são afetados por isso — e os poucos que usam i18n podem exibir chaves em inglês. Além disso, o `GreetingHeader.js` usa `date-fns` com locale `ptBR` para formatar a data, mas o formato `"EEEE, dd 'de' MMMM 'de' yyyy"` pode produzir saída mista (ex: "Saturday, 28 de March de 2026") se o locale não for aplicado corretamente em todos os ambientes.

O impacto é que o usuário vê uma mistura de inglês e português na Dashboard, quebrando a experiência de uso para usuários lusófonos.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN o idioma do navegador é inglês e o sistema i18n detecta "en" como idioma THEN o `GreetingHeader.js` pode exibir a data com dia da semana e mês em inglês (ex: "Saturday, 28 de March de 2026") misturado com o formato português, pois o locale `ptBR` do date-fns pode não ser aplicado corretamente em todas as situações de build/runtime

1.2 WHEN o idioma do navegador é inglês e o sistema i18n detecta "en" como idioma THEN os componentes do Dashboard que usam textos hardcoded em português (KPICards, BirthdaysCard, TodayAgendaCard, WhatsAppStatusCard, PipelineStagesChart, UrgentItemsCard, PriorityAttendanceCard, KanbanColumnsCard, ContactsByOriginCard, RecentActivitiesCard) não respondem à troca de idioma e permanecem em português fixo, impossibilitando internacionalização futura

1.3 WHEN qualquer componente do Dashboard utiliza `i18n.t()` para buscar uma chave que não existe no arquivo de tradução do idioma ativo THEN o sistema exibe a chave de tradução bruta ou o texto de fallback em inglês ao invés do texto em português

1.4 WHEN o `GreetingHeader.js` formata a data usando `format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })` THEN o resultado pode conter nomes de dia/mês em inglês se a importação do locale `ptBR` falhar silenciosamente ou se houver incompatibilidade de versão do date-fns

### Expected Behavior (Correct)

2.1 WHEN o idioma do sistema é português (fallback ou selecionado) THEN o sistema SHALL exibir a data no `GreetingHeader` completamente em português (ex: "Sábado, 28 de Março de 2026"), garantindo que o locale ptBR do date-fns seja aplicado corretamente

2.2 WHEN o idioma do sistema é português THEN todos os componentes do Dashboard SHALL utilizar o sistema i18n (`i18n.t()`) para exibir textos, com chaves de tradução correspondentes no arquivo `pt.js`, eliminando textos hardcoded

2.3 WHEN uma chave de tradução do Dashboard é solicitada via `i18n.t()` THEN o sistema SHALL retornar o texto em português a partir do arquivo `pt.js`, pois o fallbackLng está configurado como "pt"

2.4 WHEN o locale ptBR é importado e utilizado no `GreetingHeader.js` THEN o sistema SHALL garantir que a formatação de data produza nomes de dia da semana e mês exclusivamente em português, independentemente do idioma do navegador

### Unchanged Behavior (Regression Prevention)

3.1 WHEN outros componentes fora do Dashboard utilizam `i18n.t()` com chaves existentes THEN o sistema SHALL CONTINUE TO exibir os textos traduzidos corretamente conforme o idioma ativo

3.2 WHEN o idioma do sistema é alterado para inglês ou espanhol THEN o sistema SHALL CONTINUE TO funcionar corretamente nas demais páginas que já utilizam o sistema i18n

3.3 WHEN os componentes do Dashboard recebem dados da API (contadores, métricas, nomes de contatos, etc.) THEN o sistema SHALL CONTINUE TO exibir esses dados dinâmicos corretamente sem alteração

3.4 WHEN o usuário acessa o Dashboard com perfil "user" e showDashboard "disabled" THEN o sistema SHALL CONTINUE TO exibir a página ForbiddenPage

3.5 WHEN o Dashboard carrega dados via API (counters, extendedMetrics, birthdays, schedules, etc.) THEN o sistema SHALL CONTINUE TO buscar e exibir os dados corretamente sem impacto no comportamento das chamadas de API
