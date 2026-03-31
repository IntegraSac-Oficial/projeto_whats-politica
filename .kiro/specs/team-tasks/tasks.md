# Plano de Implementação: Tarefas da Equipe

## Visão Geral

Implementação incremental do módulo Tarefas da Equipe, começando pela camada de dados (migrations, models), passando pela camada de serviços e API (services, controller, routes), cron job de detecção de atraso, frontend (navegação, rota, página com KPIs/filtros/tabela, modal com checklist), integração com dashboard e badge de notificação no menu lateral. Cada fase é validada por um checkpoint. O módulo é completamente independente dos módulos Chamados, Agenda Política e Agendamento WhatsApp.

## Tarefas

- [x] 1. Criar migrations e modelos do banco de dados
  - [x] 1.1 Criar migration `20260715000001-create-team-tasks.ts` em `backend/src/database/migrations/`
    - Criar tabela `TeamTasks` com campos: `id` (PK auto-increment), `companyId` (FK → Companies, not null), `userId` (FK → Users, not null), `title` (STRING(255), not null), `description` (TEXT, nullable), `dueDate` (DATEONLY, not null), `priority` (ENUM: baixa, media, alta, urgente, default "media"), `status` (ENUM: pendente, em_andamento, concluida, atrasada, default "pendente"), `contactId` (FK → Contacts, nullable), `chamadoId` (FK → Chamados, nullable), `politicalEventId` (FK → PoliticalEvents, nullable), `createdAt`, `updatedAt`
    - Criar índices em `companyId`, `userId`, `status`, `priority`, `dueDate`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 12.5_

  - [x] 1.2 Criar migration `20260715000002-create-team-task-items.ts` em `backend/src/database/migrations/`
    - Criar tabela `TeamTaskItems` com campos: `id` (PK auto-increment), `teamTaskId` (FK → TeamTasks, not null, ON DELETE CASCADE), `text` (STRING(255), not null), `completed` (BOOLEAN, default false), `position` (INTEGER, default 0), `createdAt`, `updatedAt`
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 12.5_

  - [x] 1.3 Criar modelo `TeamTask.ts` em `backend/src/models/`
    - Usar `sequelize-typescript` com decorators conforme design: `id`, `companyId`, `userId`, `title`, `description`, `dueDate`, `priority` (ENUM), `status` (ENUM, default "pendente"), `contactId`, `chamadoId`, `politicalEventId`
    - Associações: `@BelongsTo(() => Company)`, `@BelongsTo(() => User)`, `@BelongsTo(() => Contact)`, `@BelongsTo(() => Chamado)`, `@BelongsTo(() => PoliticalEvent)`, `@HasMany(() => TeamTaskItem)`
    - Seguir padrão do modelo `Donation.ts`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 12.1_

  - [x] 1.4 Criar modelo `TeamTaskItem.ts` em `backend/src/models/`
    - Campos: `id`, `teamTaskId` (FK), `text`, `completed` (default false), `position` (default 0)
    - Associação: `@BelongsTo(() => TeamTask, { onDelete: "CASCADE" })`
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 12.1_

  - [x] 1.5 Registrar os dois modelos no arquivo de inicialização do Sequelize (`backend/src/database/index.ts`)
    - Adicionar `TeamTask` e `TeamTaskItem` ao array de modelos
    - _Requisitos: 1.8, 12.1_

- [x] 2. Checkpoint — Validar camada de dados
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Implementar serviços backend de Tarefas
  - [x] 3.1 Criar `CreateTeamTaskService.ts` em `backend/src/services/TeamTaskService/`
    - Validar com Yup: title (string, required, max 255), dueDate (required), priority (oneOf baixa/media/alta/urgente, required), status (oneOf pendente/em_andamento/concluida/atrasada, nullable), userId (number, required), description/contactId/chamadoId/politicalEventId (nullable)
    - Criar TeamTask e TeamTaskItems em transação Sequelize
    - Retornar tarefa criada com items incluídos
    - _Requisitos: 1.1, 1.2, 1.9, 3.3, 12.3_

  - [x] 3.2 Criar `ListTeamTaskService.ts` em `backend/src/services/TeamTaskService/`
    - Aceitar parâmetros: companyId, status, priority, userId, dueDateStart, dueDateEnd, pageNumber, pageSize
    - Antes de retornar, chamar lógica de detecção de atraso (atualizar tarefas onde dueDate < hoje e status in pendente/em_andamento)
    - Construir where dinâmico com filtros opcionais, incluir User (name)
    - Retornar `{ records, count, hasMore }`
    - _Requisitos: 3.1, 3.6, 3.7, 5.3, 12.2_

  - [x] 3.3 Criar `ShowTeamTaskService.ts` em `backend/src/services/TeamTaskService/`
    - Buscar por id + companyId, incluir TeamTaskItem (ordenado por position), User, Contact, Chamado, PoliticalEvent
    - Lançar AppError 404 se não encontrado
    - _Requisitos: 3.2, 3.8_

  - [x] 3.4 Criar `UpdateTeamTaskService.ts` em `backend/src/services/TeamTaskService/`
    - Validar com Yup (mesmas regras do Create)
    - Buscar tarefa por id + companyId, atualizar campos
    - Sync de subtarefas em transação: criar novas (sem id), atualizar existentes (com id), remover ausentes
    - _Requisitos: 3.4_

  - [x] 3.5 Criar `DeleteTeamTaskService.ts` em `backend/src/services/TeamTaskService/`
    - Buscar por id + companyId, lançar 404 se não encontrado
    - Destruir tarefa (CASCADE remove subtarefas automaticamente)
    - _Requisitos: 2.4, 3.5_

  - [x] 3.6 Criar `GetTeamTaskKPIsService.ts` em `backend/src/services/TeamTaskService/`
    - Aceitar companyId e userId opcional
    - Retornar: total, pending (status pendente), overdue (status atrasada), completedThisWeek (status concluida com updatedAt nos últimos 7 dias)
    - _Requisitos: 4.1, 4.2_

  - [x] 3.7 Criar `GetTeamTaskDashboardService.ts` em `backend/src/services/TeamTaskService/`
    - Retornar: overdueCount (tarefas atrasadas) e upcoming (tarefas com dueDate nos próximos 3 dias e status != concluida)
    - Incluir User (name) nas tarefas upcoming
    - _Requisitos: 10.1_

  - [x] 3.8 Criar `GetOverdueCountService.ts` em `backend/src/services/TeamTaskService/`
    - Contar tarefas com status "atrasada" filtradas por companyId e userId
    - Retornar `{ count }`
    - _Requisitos: 11.1_

  - [x] 3.9 Criar `ToggleTeamTaskItemService.ts` em `backend/src/services/TeamTaskService/`
    - Buscar TeamTaskItem por itemId, verificar que pertence a uma tarefa da empresa do usuário
    - Alternar campo `completed` (true↔false)
    - Lançar 404 se não encontrado
    - _Requisitos: 6.1, 6.2_

  - [x] 3.10 Criar `CheckOverdueTasksService.ts` em `backend/src/services/TeamTaskService/`
    - Atualizar status para "atrasada" em todas as tarefas onde dueDate < hoje e status IN ("pendente", "em_andamento")
    - Não alterar tarefas com status "concluida"
    - _Requisitos: 5.1, 5.2, 5.4_

  - [ ]* 3.11 Escrever teste de propriedade para round-trip de criação
    - **Propriedade 1: Round-trip de criação de tarefa**
    - **Valida: Requisitos 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 1.10, 3.3**

  - [ ]* 3.12 Escrever teste de propriedade para subtarefas preservam dados e ordem
    - **Propriedade 2: Subtarefas preservam dados e ordem**
    - **Valida: Requisitos 2.1, 2.2, 2.5**

  - [ ]* 3.13 Escrever teste de propriedade para isolamento de dados por empresa
    - **Propriedade 3: Isolamento de dados por empresa**
    - **Valida: Requisitos 3.1, 3.8**

  - [ ]* 3.14 Escrever teste de propriedade para corretude de filtros e paginação
    - **Propriedade 4: Corretude de filtros e paginação**
    - **Valida: Requisitos 3.6, 3.7**

  - [ ]* 3.15 Escrever teste de propriedade para precisão dos KPIs
    - **Propriedade 5: Precisão dos KPIs**
    - **Valida: Requisitos 4.1, 4.2**

  - [ ]* 3.16 Escrever teste de propriedade para detecção de tarefas atrasadas
    - **Propriedade 6: Detecção de tarefas atrasadas**
    - **Valida: Requisitos 5.1, 5.3, 5.4**

  - [ ]* 3.17 Escrever teste de propriedade para toggle involutivo
    - **Propriedade 7: Toggle de subtarefa é involutivo**
    - **Valida: Requisitos 6.1**

  - [ ]* 3.18 Escrever teste de propriedade para exclusão em cascata
    - **Propriedade 8: Exclusão em cascata**
    - **Valida: Requisitos 2.4, 3.5**

  - [ ]* 3.19 Escrever teste de propriedade para round-trip de atualização
    - **Propriedade 9: Round-trip de atualização de tarefa**
    - **Valida: Requisitos 3.4**

- [x] 4. Checkpoint — Validar camada de serviços
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Criar controller e rotas da API
  - [x] 5.1 Criar `TeamTaskController.ts` em `backend/src/controllers/`
    - Funções exportadas: `index` (listagem com filtros via query params), `show` (detalhes por id), `store` (criar tarefa), `update` (atualizar tarefa), `remove` (excluir tarefa), `kpis` (indicadores), `dashboard` (dados dashboard), `overdueCount` (contagem atrasadas para badge), `toggleItem` (toggle subtarefa)
    - Extrair `companyId` de `req.user.companyId` e `userId` de `req.user.id`
    - Seguir padrão do `DonationController.ts`
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 6.1, 10.1, 11.1, 12.3_

  - [x] 5.2 Criar `teamTaskRoutes.ts` em `backend/src/routes/`
    - GET `/team-tasks` → `index`
    - GET `/team-tasks/kpis` → `kpis` (ANTES de `:id` para evitar conflito)
    - GET `/team-tasks/dashboard` → `dashboard`
    - GET `/team-tasks/overdue-count` → `overdueCount`
    - GET `/team-tasks/:id` → `show`
    - POST `/team-tasks` → `store`
    - PUT `/team-tasks/:id` → `update`
    - DELETE `/team-tasks/:id` → `remove`
    - PATCH `/team-tasks/:taskId/items/:itemId/toggle` → `toggleItem`
    - Middleware `isAuth` em todas as rotas
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 3.9, 4.1, 6.1, 10.1, 11.1, 12.2_

  - [x] 5.3 Registrar rotas em `backend/src/routes/index.ts`
    - Importar e usar `teamTaskRoutes`
    - _Requisitos: 3.9, 12.2_

- [ ] 6. Criar cron job de detecção de tarefas atrasadas
  - [ ] 6.1 Criar `CheckOverdueTasksJob.ts` em `backend/src/jobs/`
    - Agendar execução diária (cron: `0 0 * * *` — meia-noite)
    - Chamar `CheckOverdueTasksService` para cada empresa ativa
    - Seguir padrão dos jobs existentes (ex: `BirthdayNotificationJob.ts`)
    - _Requisitos: 5.1, 5.2_

  - [ ] 6.2 Registrar o job em `backend/src/jobs/index.ts`
    - Importar e inicializar `CheckOverdueTasksJob`
    - _Requisitos: 5.2_

- [ ] 7. Checkpoint — Validar API backend e cron job completos
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Configurar navegação e rota no frontend
  - [x] 8.1 Adicionar item "Tarefas" no menu lateral em `frontend-berry/src/menu-items/helpchat.js`
    - Adicionar no array `children` do grupo "Atendimentos" (`helpchatTickets`), após o item "Agenda", com `id: 'hc-tarefas'`, `title: 'Tarefas'`, `url: '/helpchat/tarefas'`, `icon: IconChecklist` (ou `IconListCheck`)
    - Manter todos os itens existentes inalterados
    - _Requisitos: 9.1, 9.4_

  - [x] 8.2 Adicionar rota em `frontend-berry/src/routes/MainRoutes.jsx`
    - Lazy import com `Loadable` para `views/helpchat/tarefas`
    - Path: `/helpchat/tarefas`
    - _Requisitos: 9.2, 9.3_

- [x] 9. Implementar página de Tarefas da Equipe
  - [x] 9.1 Criar `frontend-berry/src/views/helpchat/tarefas/index.jsx` — componente `TarefasPage`
    - Estrutura: `MainCard` com título "Tarefas da Equipe", filtros e botão "Nova Tarefa"
    - Estado: tarefas (array), filtros (status, priority, userId, dueDateStart, dueDateEnd), kpis (objeto), paginação (page, rowsPerPage, count, hasMore), modal aberto/fechado, tarefa selecionada
    - Chamada à API GET `/team-tasks` com filtros e paginação ao montar e ao alterar filtros
    - Chamada à API GET `/team-tasks/kpis` para carregar indicadores
    - Usar `services/api.js` (axios) para chamadas à API
    - _Requisitos: 7.1, 7.2, 7.3, 7.6, 7.8, 7.9, 9.3, 12.4_

  - [x] 9.2 Implementar seção de KPI Cards com `MetricCard`
    - 4 cards em grid responsivo: Total de Tarefas, Pendentes, Atrasadas (destaque vermelho), Concluídas na Semana
    - Dados vindos do endpoint GET `/team-tasks/kpis`
    - Recarregar ao aplicar filtros
    - _Requisitos: 7.1, 7.8_

  - [x] 9.3 Implementar seção de Filtros
    - Select: Status (pendente, em_andamento, concluída, atrasada)
    - Select: Prioridade (baixa, média, alta, urgente)
    - Select: Responsável (lista de usuários via API)
    - DatePicker: Data início e Data fim (período de prazo)
    - Ao aplicar filtros, recarregar tabela e KPIs via API com query params
    - _Requisitos: 7.2, 7.8_

  - [x] 9.4 Implementar tabela de tarefas com paginação
    - Colunas: Título, Responsável, Prazo, Prioridade, Status, Ações (editar, excluir)
    - Prioridade com cores: baixa (cinza), média (azul), alta (laranja), urgente (vermelho) — usar Chip colorido
    - Status "atrasada" com destaque visual em vermelho
    - Botão editar abre Modal_Tarefa com dados da tarefa
    - Botão excluir com confirmação, chama API DELETE
    - `TablePagination` do MUI com controle de página e linhas por página
    - _Requisitos: 7.3, 7.4, 7.5, 7.6, 7.7, 7.9_

  - [x] 9.5 Implementar `TaskFormDialog` — Modal de criação/edição de tarefas
    - Dialog MUI (maxWidth="sm", fullWidth) com título dinâmico "Nova Tarefa" / "Editar Tarefa"
    - Campos: título (TextField *), descrição (TextField multiline), prazo (DatePicker *), prioridade (Select *: baixa/média/alta/urgente), status (Select: pendente/em_andamento/concluída/atrasada), responsável (Select * de usuários)
    - Campos opcionais de vinculação: contato (Autocomplete com busca), chamado (Autocomplete com busca), evento político (Autocomplete com busca)
    - Seção Checklist: lista de subtarefas com TextField + botão adicionar, botão remover por item, checkbox de conclusão, drag-and-drop ou botões para reordenar
    - Validação inline: campos obrigatórios (título, prazo, prioridade, responsável) — exibir mensagens de erro
    - Ao salvar: chamar API POST (criação) ou PUT (edição), fechar modal, recarregar listagem e KPIs
    - Em modo edição: botão "Excluir" (vermelho) com confirmação
    - _Requisitos: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [ ]* 9.6 Escrever teste de propriedade para mapeamento de cores de prioridade
    - **Propriedade 10: Mapeamento de cores de prioridade é determinístico**
    - **Valida: Requisitos 7.4**

  - [ ]* 9.7 Escrever teste de propriedade para validação do formulário
    - **Propriedade 11: Validação do formulário rejeita campos obrigatórios vazios**
    - **Valida: Requisitos 8.4**

- [ ] 10. Checkpoint — Validar página de Tarefas completa
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Integração com Dashboard — Tarefas Atrasadas e Próximas
  - [ ] 11.1 Integrar dados de tarefas no dashboard principal
    - Chamar API GET `/team-tasks/dashboard` no componente de dashboard
    - Exibir card/seção com contagem de tarefas atrasadas (badge vermelho) e lista das próximas tarefas (prazo nos próximos 3 dias)
    - Quando não existem tarefas pendentes, exibir mensagem "Tudo em dia!" com link para `/helpchat/tarefas`
    - _Requisitos: 10.1, 10.2, 10.3_

  - [ ]* 11.2 Escrever teste de propriedade para dados do dashboard
    - **Propriedade 12: Dados do dashboard são precisos**
    - **Valida: Requisitos 10.1**

- [ ] 12. Implementar badge de notificação no menu lateral
  - [ ] 12.1 Adicionar lógica de badge no item "Tarefas" do menu lateral
    - Chamar API GET `/team-tasks/overdue-count` ao carregar o menu lateral
    - Exibir badge numérico (MUI Badge) no item "Tarefas" quando count > 0
    - Ocultar badge quando count === 0
    - Atualizar badge ao navegar entre páginas (useEffect no componente de menu ou contexto global)
    - _Requisitos: 11.1, 11.2, 11.3_

- [ ] 13. Checkpoint final — Validar integração completa
  - Ensure all tests pass, ask the user if questions arise.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental entre fases
- Testes de propriedade validam propriedades universais de corretude usando `fast-check`
- O módulo é completamente independente dos módulos Chamados, Agenda Política e Agendamento WhatsApp — nenhum arquivo desses módulos deve ser modificado (Requisito 12)
- Backend usa TypeScript (sequelize-typescript, Express, Yup), frontend usa JSX (React, Material UI Berry)
