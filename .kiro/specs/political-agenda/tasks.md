# Plano de Implementação: Agenda Política

## Visão Geral

Implementação incremental do módulo Agenda Política, começando pela camada de dados (migration, models), passando pela camada de serviços e API (services, controller, routes), e finalizando com o frontend (navegação, rota, página com FullCalendar, modal, KPIs, filtros) e integração com o dashboard. Cada fase é validada por um checkpoint. O módulo é completamente independente do sistema de agendamento WhatsApp.

## Tarefas

- [x] 1. Criar migration e modelos do banco de dados
  - [x] 1.1 Criar migration `20260710000001-create-political-events.ts` em `backend/src/database/migrations/`
    - Criar tabela `PoliticalEvents` com campos: `id` (PK auto-increment), `companyId` (FK → Companies), `userId` (FK → Users, nullable), `title` (STRING, not null), `type` (ENUM: Reunião, Visita, Comício, Audiência Pública, Sessão, Inauguração, Evento Social, Outros), `startDate` (DATE, not null), `endDate` (DATE, not null), `status` (ENUM: Planejado, Confirmado, Realizado, Cancelado, default Planejado), `description` (TEXT, nullable), `location` (STRING, nullable), `notes` (TEXT, nullable), `createdAt`, `updatedAt`
    - Criar tabela `PoliticalEventContacts` com campos: `id` (PK auto-increment), `politicalEventId` (FK → PoliticalEvents, CASCADE), `contactId` (FK → Contacts, CASCADE)
    - Criar índices em `companyId`, `type`, `status`, `startDate` e índice composto `[companyId, startDate]`
    - _Requisitos: 1.1, 1.2, 1.3, 1.5, 1.6, 2.1, 10.5_

  - [x] 1.2 Criar modelo `PoliticalEvent.ts` em `backend/src/models/`
    - Usar `sequelize-typescript` com decorators (`@Table`, `@Column`, `@ForeignKey`, `@BelongsTo`, `@BelongsToMany`)
    - Definir campos conforme design: `id`, `companyId`, `userId`, `title`, `type` (ENUM), `startDate`, `endDate`, `status` (ENUM, default "Planejado"), `description`, `location`, `notes`
    - Associar com `Company` via `@BelongsTo`, `User` via `@BelongsTo`, `Contact` via `@BelongsToMany` através de `PoliticalEventContact`
    - Seguir padrão exato do modelo `Donation.ts`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 10.1_

  - [x] 1.3 Criar modelo `PoliticalEventContact.ts` em `backend/src/models/`
    - Tabela associativa com campos: `id`, `politicalEventId` (FK), `contactId` (FK)
    - _Requisitos: 2.1, 2.3, 2.4_

  - [x] 1.4 Registrar os dois modelos no arquivo de inicialização do Sequelize (`backend/src/database/index.ts`)
    - _Requisitos: 1.5, 10.1_

- [x] 2. Checkpoint — Validar camada de dados
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Implementar serviços de Eventos Políticos
  - [x] 3.1 Criar `CreatePoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Validar com Yup: título obrigatório, tipo (oneOf Tipo_Evento), startDate obrigatório, endDate obrigatório e posterior a startDate, status (oneOf Status_Evento, nullable), description/location/notes nullable, userId nullable, contactIds array de números nullable
    - Criar registro PoliticalEvent e vínculos em PoliticalEventContact (bulk create)
    - Retornar evento criado com contatos incluídos
    - _Requisitos: 1.1, 1.2, 2.1, 3.3, 3.6_

  - [x] 3.2 Criar `ListPoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Aceitar parâmetros: `companyId`, `type`, `status`, `startDate`, `endDate`, `userId`
    - Construir where dinâmico com filtros opcionais (Op.eq para type/status/userId, Op.between/Op.gte/Op.lte para datas)
    - Incluir associações: User (name) e Contacts (id, name)
    - Retornar `{ records, count }`
    - _Requisitos: 3.1, 3.8, 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 3.3 Criar `ShowPoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Buscar evento por id + companyId, incluir contatos vinculados
    - Lançar AppError 404 "ERR_NO_POLITICAL_EVENT_FOUND" se não encontrado
    - _Requisitos: 2.2, 3.2, 3.7_

  - [x] 3.4 Criar `UpdatePoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Validar com Yup (mesmas regras do Create)
    - Buscar evento por id + companyId, atualizar campos
    - Recriar vínculos de contatos: deletar existentes e criar novos (se contactIds fornecido)
    - _Requisitos: 3.4, 3.6_

  - [x] 3.5 Criar `DeletePoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Buscar evento por id + companyId, lançar 404 se não encontrado
    - Destruir evento (CASCADE remove vínculos automaticamente)
    - _Requisitos: 2.4, 3.5, 3.7_

  - [x] 3.6 Criar `ListUpcomingPoliticalEventService.ts` em `backend/src/services/PoliticalEventService/`
    - Filtrar por companyId, startDate >= hoje, status IN ('Planejado', 'Confirmado')
    - Ordenar por startDate ASC, limit 10
    - Incluir User (name)
    - _Requisitos: 9.1_

  - [ ]* 3.7 Escrever teste de propriedade para round-trip de criação
    - **Propriedade 1: Round-trip de criação de evento**
    - **Valida: Requisitos 1.1, 1.2, 3.3**

  - [ ]* 3.8 Escrever teste de propriedade para round-trip de atualização
    - **Propriedade 2: Round-trip de atualização de evento**
    - **Valida: Requisitos 3.4**

  - [ ]* 3.9 Escrever teste de propriedade para exclusão
    - **Propriedade 3: Exclusão remove evento**
    - **Valida: Requisitos 2.4, 3.5**

  - [ ]* 3.10 Escrever teste de propriedade para validação de período
    - **Propriedade 4: Validação de período**
    - **Valida: Requisitos 3.6**

  - [ ]* 3.11 Escrever teste de propriedade para corretude dos filtros
    - **Propriedade 6: Corretude dos filtros**
    - **Valida: Requisitos 3.8, 7.1, 7.2, 7.3, 7.4**

  - [ ]* 3.12 Escrever teste de propriedade para upcoming
    - **Propriedade 7: Upcoming retorna apenas futuros planejados/confirmados**
    - **Valida: Requisitos 9.1**

- [x] 4. Checkpoint — Validar camada de serviços
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Criar controller e rotas da API
  - [x] 5.1 Criar `PoliticalEventController.ts` em `backend/src/controllers/`
    - Funções: `index` (lista com filtros via query params), `show` (detalhes por id), `store` (cria evento), `update` (atualiza evento), `remove` (exclui evento), `upcoming` (próximos eventos)
    - Extrair `companyId` de `req.user.companyId`
    - Seguir padrão exato do `DonationController.ts`
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 3.9, 10.3_

  - [x] 5.2 Criar `politicalEventRoutes.ts` em `backend/src/routes/`
    - GET `/political-events` → `index`
    - GET `/political-events/upcoming` → `upcoming` (ANTES de `:id` para evitar conflito)
    - GET `/political-events/:id` → `show`
    - POST `/political-events` → `store`
    - PUT `/political-events/:id` → `update`
    - DELETE `/political-events/:id` → `remove`
    - Middleware `isAuth` em todas as rotas
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 9.1, 10.2_

  - [x] 5.3 Registrar rotas em `backend/src/routes/index.ts`
    - Importar e usar `politicalEventRoutes`
    - _Requisitos: 3.9, 10.2_

  - [ ]* 5.4 Escrever teste de propriedade para isolamento por empresa
    - **Propriedade 5: Isolamento por empresa**
    - **Valida: Requisitos 1.3, 3.7**

- [x] 6. Checkpoint — Validar API backend completa
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Configurar navegação e rota no frontend
  - [x] 7.1 Adicionar item "Agenda" no menu lateral em `frontend-berry/src/menu-items/helpchat.js`
    - Adicionar no array `children` do grupo "Atendimentos" (`helpchatTickets`) com `id: 'hc-agenda'`, `title: 'Agenda'`, `url: '/helpchat/agenda'`, `icon: IconCalendarEvent`
    - Manter todos os itens existentes inalterados
    - _Requisitos: 8.1, 8.4_

  - [x] 7.2 Adicionar rota em `frontend-berry/src/routes/MainRoutes.jsx`
    - Lazy import com `Loadable` para `views/helpchat/agenda`
    - Path: `/helpchat/agenda`
    - _Requisitos: 8.2, 8.3_

- [x] 8. Implementar página da Agenda Política
  - [x] 8.1 Criar `frontend-berry/src/views/helpchat/agenda/index.jsx` — componente `AgendaPage`
    - Estrutura: `MainCard` com título "Agenda Política" e botão "Novo Evento"
    - Estado: eventos (array), filtros (type, status, startDate, endDate, userId), modal aberto/fechado, evento selecionado
    - Chamada à API GET `/political-events` com filtros ao montar e ao alterar filtros
    - Usar `services/api.js` (axios) para chamadas à API
    - _Requisitos: 4.1, 8.3_

  - [x] 8.2 Implementar seção de KPI Cards com `MetricCard`
    - 4 cards em grid responsivo: Total do Mês, Eventos Hoje, Eventos da Semana, Realizados no Mês
    - Calcular KPIs a partir dos eventos carregados (filtrar por datas do mês/semana/dia corrente e status)
    - Recalcular automaticamente quando eventos são carregados ou atualizados
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 8.3 Implementar seção de Filtros em `SubCard`
    - Select múltiplo: Tipo (Tipo_Evento)
    - Select múltiplo: Status (Status_Evento)
    - DatePicker: Período (data início e data fim)
    - Select: Responsável (lista de usuários via API)
    - Botão "Limpar Filtros" que reseta todos os filtros
    - Ao aplicar filtros, recarregar eventos via API com query params
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 8.4 Implementar FullCalendar com visualizações e interações
    - Plugins: dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin
    - Vistas: dayGridMonth, timeGridWeek, timeGridDay, listWeek
    - Locale: pt-br
    - Editable: true (drag & drop para atualizar datas via API PUT)
    - Mapear eventos para formato FullCalendar com cores por Tipo_Evento (EVENT_TYPE_COLORS do design)
    - Ao clicar em data vazia: abrir modal pré-preenchido com data selecionada
    - Ao clicar em evento existente: abrir modal com dados do evento para edição
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 8.5 Implementar `EventModal` — Dialog de criação/edição de eventos
    - Dialog MUI (maxWidth="sm", fullWidth) com título dinâmico "Novo Evento" / "Editar Evento"
    - Campos: título (TextField *), descrição (TextField multiline), tipo (Select * com Tipo_Evento), data/hora início (DateTimePicker *), data/hora fim (DateTimePicker *), localização (TextField), responsável (Select com lista de usuários), status (Select com Status_Evento), contatos (Autocomplete múltiplo com busca por nome via API), notas (TextField multiline)
    - Validação inline: campos obrigatórios (título, tipo, datas), endDate > startDate
    - Botões: "Excluir" (vermelho, só em edição com confirmação), "Cancelar", "Salvar"
    - Ao salvar: chamar API POST (criação) ou PUT (edição), fechar modal, recarregar eventos e KPIs
    - Ao excluir: chamar API DELETE, fechar modal, recarregar eventos e KPIs
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 8.6 Escrever teste de propriedade para cores únicas por tipo
    - **Propriedade 8: Cores únicas por tipo de evento**
    - **Valida: Requisitos 4.6**

  - [ ]* 8.7 Escrever teste de propriedade para corretude dos KPIs
    - **Propriedade 9: Corretude dos KPIs**
    - **Valida: Requisitos 6.1, 6.2, 6.3, 6.4, 6.5**

- [x] 9. Checkpoint — Validar página da Agenda completa
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Integração com Dashboard — Próximos Compromissos
  - [x] 10.1 Integrar dados de eventos políticos no componente `UpcomingAppointments` do dashboard
    - Chamar API GET `/political-events/upcoming` no dashboard
    - Exibir eventos políticos próximos (título, data/hora, tipo) junto ou em substituição aos dados atuais
    - Quando não existem eventos próximos, exibir "Tudo em dia!" com link para `/helpchat/agenda`
    - _Requisitos: 9.1, 9.2, 9.3_

- [x] 11. Checkpoint final — Validar integração completa
  - Ensure all tests pass, ask the user if questions arise.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental entre fases
- Testes de propriedade validam propriedades universais de corretude usando `fast-check`
- O módulo é completamente independente do sistema WhatsApp — nenhum arquivo de Schedule/ScheduleMessageModal deve ser modificado (Requisito 10)
