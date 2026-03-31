# Plano de Implementação: Dashboard Metrics Cards

## Visão Geral

Implementação incremental dos 4 cards de métricas no Dashboard do HelpChat. Começa pelo modelo de dados e serviços no backend, depois endpoints/rotas, e finaliza com os componentes frontend e integração no Dashboard.

## Tarefas

- [x] 1. Criar modelo Visit e migration
  - [x] 1.1 Criar migration `backend/src/database/migrations/20260415000001-create-visits.ts` com tabela `Visits` (campos: id, contactId, companyId, userId, visitDate, visitTime, observations, createdAt, updatedAt) e índice `idx_visits_company_date`
    - _Requisitos: 6.1, 6.6_
  - [x] 1.2 Criar modelo Sequelize `backend/src/models/Visit.ts` com decorators `@Table`, `@ForeignKey`, `@BelongsTo` para Contact, Company e User, e tipos corretos (DATEONLY, TIME, TEXT)
    - _Requisitos: 6.1_
  - [x] 1.3 Registrar modelo `Visit` no array de modelos em `backend/src/database/index.ts`
    - _Requisitos: 6.1_

- [x] 2. Implementar BirthdayService e endpoint de aniversariantes
  - [x] 2.1 Criar `backend/src/services/BirthdayService.ts` com função `getBirthdaysToday(companyId)` que reutiliza a lógica de `selectBirthdayContacts` do `BirthdayNotificationJob`, removendo o filtro `isWhatsappValid = true` e retornando `{ contacts, count }` com campos id, name, profilePicUrl, birthDate, number
    - _Requisitos: 5.1, 5.2, 5.3, 5.4_
  - [x] 2.2 Adicionar método `birthdaysToday` ao `backend/src/controllers/ContactController.ts` que chama `BirthdayService.getBirthdaysToday` e retorna JSON com `{ contacts, count }`, tratando erros com status 500
    - _Requisitos: 5.1, 5.3, 5.5_
  - [x] 2.3 Adicionar rota `GET /contacts/birthdays/today` em `backend/src/routes/contactRoutes.ts` apontando para `ContactController.birthdaysToday`
    - _Requisitos: 5.1_
  - [ ]* 2.4 Escrever teste de propriedade para filtragem de aniversariantes
    - **Propriedade 1: Filtragem de aniversariantes por mês e dia**
    - **Valida: Requisitos 1.1, 5.1**
  - [ ]* 2.5 Escrever teste de propriedade para estrutura da resposta
    - **Propriedade 2: Estrutura da resposta de aniversariantes**
    - **Valida: Requisitos 5.2, 5.3**

- [x] 3. Implementar VisitService, VisitController e rotas de visitas
  - [x] 3.1 Criar `backend/src/services/VisitService.ts` com funções `createVisit(data)` e `listVisits(params)`, incluindo validação de contactId/companyId, join com Contact para retornar contactName, ordenação por visitDate/visitTime DESC e paginação (limit/offset)
    - _Requisitos: 6.2, 6.3, 6.4, 6.5_
  - [x] 3.2 Criar `backend/src/controllers/VisitController.ts` com métodos `store` (POST) e `index` (GET), validando campos obrigatórios (contactId, visitDate, visitTime) e tratando erros HTTP 400/404/500
    - _Requisitos: 6.2, 6.3, 6.5_
  - [x] 3.3 Criar `backend/src/routes/visitRoutes.ts` com rotas `POST /visits` e `GET /visits` com middleware de autenticação
    - _Requisitos: 6.2, 6.3_
  - [x] 3.4 Registrar `visitRoutes` em `backend/src/routes/index.ts`
    - _Requisitos: 6.2, 6.3_
  - [ ]* 3.5 Escrever teste de propriedade para round-trip de criação de visita
    - **Propriedade 4: Round-trip de criação de visita**
    - **Valida: Requisitos 4.5, 6.2**
  - [ ]* 3.6 Escrever teste de propriedade para listagem de visitas
    - **Propriedade 5: Listagem de visitas com ordenação, paginação e nome do contato**
    - **Valida: Requisitos 4.1, 6.3, 6.4**

- [x] 4. Checkpoint — Verificar backend
  - Garantir que todos os testes passam e que os endpoints respondem corretamente. Perguntar ao usuário se há dúvidas.


- [x] 5. Criar componente base MetricCard e card de Aniversariantes
  - [x] 5.1 Criar `frontend-berry/src/views/helpchat/dashboard/components/MetricCard.jsx` — componente genérico reutilizável usando `MainCard` do Berry, com props: title, value, icon, action, loading, children. Exibir `Skeleton` quando loading=true
    - _Requisitos: 7.6_
  - [x] 5.2 Criar `frontend-berry/src/views/helpchat/dashboard/components/BirthdayCard.jsx` — chama `GET /contacts/birthdays/today`, exibe ícone de bolo, título "Aniversariantes do dia", contagem, botão "Ver Todos". Em caso de erro exibe "0" e loga no console
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [ ]* 5.3 Escrever testes unitários para BirthdayCard
    - Testar renderização com dados, lista vazia, e erro de API
    - _Requisitos: 1.2, 1.4, 1.5_

- [x] 6. Criar cards de Atendimentos e Pessoas
  - [x] 6.1 Criar `frontend-berry/src/views/helpchat/dashboard/components/AttendanceCard.jsx` — usa dados de `counters.supportFinished` já carregados pelo Dashboard, exibe ícone de headset, título "Total de atendimentos", contagem, botão "Ver Todos". Reage à mudança de período
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [x] 6.2 Criar `frontend-berry/src/views/helpchat/dashboard/components/PeopleCard.jsx` — usa `counters.contacts` para total, chama `GET /contacts?sortBy=createdAt&sortOrder=DESC&limit=5` para últimos cadastrados, exibe avatares circulares com inicial/foto, clique navega para detalhes do contato
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  - [ ]* 6.3 Escrever teste de propriedade para ordenação dos contatos recentes
    - **Propriedade 3: Ordenação dos contatos mais recentes**
    - **Valida: Requisitos 3.3**
  - [ ]* 6.4 Escrever testes unitários para AttendanceCard e PeopleCard
    - Testar renderização, mudança de período, erro de API, navegação
    - _Requisitos: 2.2, 2.5, 3.2, 3.6_

- [x] 7. Criar card de Últimas Visitas
  - [x] 7.1 Criar `frontend-berry/src/views/helpchat/dashboard/components/VisitsCard.jsx` — chama `GET /visits?limit=5`, exibe tabela com Nome/Data/Horário, formata data DD/MM/YYYY e horário HH:mm, botão "Nova visita" abre dialog com formulário (Autocomplete contato, DatePicker, TimePicker), submissão chama `POST /visits` e atualiza lista
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_
  - [ ]* 7.2 Escrever teste de propriedade para formatação de data e horário
    - **Propriedade 6: Formatação de data e horário**
    - **Valida: Requisitos 4.3**
  - [ ]* 7.3 Escrever testes unitários para VisitsCard
    - Testar renderização da tabela, formulário de nova visita, validação de campo obrigatório, erro de API
    - _Requisitos: 4.2, 4.4, 4.6_

- [x] 8. Integrar cards no Dashboard
  - [x] 8.1 Modificar `frontend-berry/src/views/helpchat/dashboard/index.jsx` para importar e renderizar os 4 cards (BirthdayCard, AttendanceCard, PeopleCard, VisitsCard) em um `Grid` container responsivo acima dos KPI cards existentes. Layout: 4 colunas em md+, 2 colunas em sm, 1 coluna em xs. Passar props necessárias (counters, period, loading) para AttendanceCard e PeopleCard
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 9. Checkpoint final — Verificar integração completa
  - Garantir que todos os testes passam, que os 4 cards aparecem corretamente no Dashboard e que a responsividade funciona. Perguntar ao usuário se há dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude
- Testes unitários validam exemplos específicos e edge cases
