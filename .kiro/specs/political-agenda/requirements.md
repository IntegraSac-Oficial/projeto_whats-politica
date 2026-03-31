# Documento de Requisitos — Agenda Política

## Introdução

A funcionalidade "Agenda Política" adiciona um sistema de calendário e agendamento de eventos políticos presenciais ao CRM político existente. Este sistema é completamente independente do sistema de agendamento de mensagens WhatsApp já existente (Schedules/ScheduleMessageModal). A Agenda Política permite que usuários do CRM criem, visualizem, editem e excluam eventos como reuniões, visitas de campo, comícios, audiências públicas, sessões legislativas, inaugurações e eventos sociais, vinculando contatos e responsáveis a cada evento.

## Glossário

- **Sistema_Agenda**: O módulo de Agenda Política, incluindo frontend (página de calendário) e backend (API REST, modelo PoliticalEvent)
- **Evento_Político**: Um registro no modelo PoliticalEvent representando um compromisso ou evento político agendado (reunião, visita, comício, etc.)
- **Calendário**: A visualização FullCalendar exibida na página `/helpchat/agenda` com vistas de mês, semana, dia e lista
- **Painel_KPI**: O conjunto de cards de indicadores exibidos acima do calendário na página da Agenda
- **Filtro_Agenda**: Os controles de filtragem (tipo, status, período, responsável) disponíveis na página da Agenda
- **Modal_Evento**: O formulário modal para criação e edição de eventos políticos
- **Contato**: Um registro existente no modelo Contact do CRM
- **Usuário**: Um registro existente no modelo User do CRM
- **Tipo_Evento**: Classificação do evento: Reunião, Visita, Comício, Audiência Pública, Sessão, Inauguração, Evento Social, Outros
- **Status_Evento**: Estado do evento: Planejado, Confirmado, Realizado, Cancelado
- **Sistema_WhatsApp**: O sistema existente de agendamento de mensagens WhatsApp (Schedule, ScheduleMessageModal, scheduleRoutes) que NÃO deve ser modificado

## Requisitos

### Requisito 1: Modelo de Dados do Evento Político

**User Story:** Como administrador do CRM, eu quero que eventos políticos sejam armazenados em um modelo de dados próprio e independente, para que a agenda política não interfira no sistema de agendamento de mensagens WhatsApp existente.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL armazenar cada Evento_Político com os seguintes campos obrigatórios: título (string), tipo (Tipo_Evento), data/hora de início (datetime), data/hora de fim (datetime) e status (Status_Evento)
2. THE Sistema_Agenda SHALL armazenar os seguintes campos opcionais em cada Evento_Político: descrição (texto), localização/endereço (string), notas (texto)
3. THE Sistema_Agenda SHALL associar cada Evento_Político a exatamente um companyId, vinculando o evento à empresa do usuário
4. THE Sistema_Agenda SHALL associar cada Evento_Político a exatamente um Usuário responsável através do campo userId
5. THE Sistema_Agenda SHALL utilizar um modelo Sequelize chamado PoliticalEvent com tabela própria, completamente separado do modelo Schedule existente
6. THE Sistema_Agenda SHALL registrar automaticamente as datas de criação (createdAt) e atualização (updatedAt) de cada Evento_Político

### Requisito 2: Vinculação de Contatos a Eventos

**User Story:** Como usuário do CRM, eu quero vincular múltiplos contatos a um evento político, para que eu saiba quem foi convidado ou participou de cada compromisso.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL permitir vincular zero ou mais Contatos a um Evento_Político através de uma tabela associativa (PoliticalEventContacts)
2. WHEN um Evento_Político é exibido, THE Sistema_Agenda SHALL listar todos os Contatos vinculados ao evento
3. WHEN um Contato é excluído do CRM, THE Sistema_Agenda SHALL remover automaticamente os vínculos desse Contato com eventos políticos (CASCADE)
4. WHEN um Evento_Político é excluído, THE Sistema_Agenda SHALL remover automaticamente todos os vínculos de contatos associados ao evento (CASCADE)

### Requisito 3: API REST de Eventos Políticos

**User Story:** Como desenvolvedor frontend, eu quero uma API REST completa para eventos políticos, para que a interface possa realizar operações CRUD de forma independente.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL expor um endpoint GET /political-events que retorna a lista de eventos filtrados por companyId do usuário autenticado
2. THE Sistema_Agenda SHALL expor um endpoint GET /political-events/:id que retorna os detalhes de um Evento_Político específico, incluindo os Contatos vinculados
3. THE Sistema_Agenda SHALL expor um endpoint POST /political-events que cria um novo Evento_Político com os campos fornecidos e os vínculos de contatos
4. THE Sistema_Agenda SHALL expor um endpoint PUT /political-events/:id que atualiza um Evento_Político existente, incluindo a atualização dos vínculos de contatos
5. THE Sistema_Agenda SHALL expor um endpoint DELETE /political-events/:id que exclui um Evento_Político e seus vínculos de contatos
6. THE Sistema_Agenda SHALL validar que a data/hora de fim é posterior à data/hora de início antes de criar ou atualizar um Evento_Político
7. IF um Evento_Político solicitado não existir ou não pertencer à empresa do usuário, THEN THE Sistema_Agenda SHALL retornar um erro HTTP 404 com mensagem descritiva
8. THE Sistema_Agenda SHALL suportar filtros por query parameters: type (Tipo_Evento), status (Status_Evento), startDate, endDate e userId (responsável)
9. THE Sistema_Agenda SHALL utilizar rotas, controller e services próprios, sem modificar os arquivos scheduleRoutes, ScheduleController ou qualquer componente do Sistema_WhatsApp

### Requisito 4: Visualização de Calendário

**User Story:** Como usuário do CRM, eu quero visualizar meus eventos políticos em um calendário interativo, para que eu tenha uma visão clara da minha agenda.

#### Critérios de Aceitação

1. THE Calendário SHALL renderizar eventos políticos utilizando a biblioteca FullCalendar já instalada no projeto
2. THE Calendário SHALL oferecer quatro modos de visualização: mês (dayGridMonth), semana (timeGridWeek), dia (timeGridDay) e lista (listWeek)
3. WHEN o usuário clica em uma data vazia no Calendário, THE Sistema_Agenda SHALL abrir o Modal_Evento pré-preenchido com a data selecionada
4. WHEN o usuário clica em um evento existente no Calendário, THE Sistema_Agenda SHALL abrir o Modal_Evento com os dados do Evento_Político para visualização ou edição
5. WHEN o usuário arrasta um evento para outra data/hora no Calendário, THE Sistema_Agenda SHALL atualizar a data/hora do Evento_Político via API
6. THE Calendário SHALL exibir cada Tipo_Evento com uma cor distinta para diferenciação visual
7. THE Calendário SHALL exibir textos e rótulos em português (pt-BR)

### Requisito 5: Modal de Criação e Edição de Eventos

**User Story:** Como usuário do CRM, eu quero criar e editar eventos políticos através de um formulário completo, para que eu registre todas as informações relevantes de cada compromisso.

#### Critérios de Aceitação

1. THE Modal_Evento SHALL exibir campos para: título, descrição, tipo (select com Tipo_Evento), data/hora início, data/hora fim, localização, responsável (select de Usuários), status (select com Status_Evento) e notas
2. THE Modal_Evento SHALL exibir um campo de seleção múltipla de Contatos com busca por nome para vincular contatos ao evento
3. WHEN o usuário submete o formulário com campos obrigatórios vazios (título, tipo, data/hora início, data/hora fim), THE Modal_Evento SHALL exibir mensagens de validação nos campos correspondentes
4. WHEN o usuário submete o formulário com data/hora de fim anterior à data/hora de início, THE Modal_Evento SHALL exibir uma mensagem de erro informando que o período é inválido
5. WHEN o usuário confirma a exclusão de um evento, THE Sistema_Agenda SHALL excluir o Evento_Político e fechar o modal
6. WHEN a operação de criação ou atualização é concluída com sucesso, THE Modal_Evento SHALL fechar e o Calendário SHALL atualizar a lista de eventos

### Requisito 6: Cards de KPI da Agenda

**User Story:** Como usuário do CRM, eu quero ver indicadores resumidos da minha agenda, para que eu tenha uma visão rápida dos meus compromissos.

#### Critérios de Aceitação

1. THE Painel_KPI SHALL exibir o total de eventos do mês corrente
2. THE Painel_KPI SHALL exibir a quantidade de eventos agendados para o dia atual (próximos eventos hoje)
3. THE Painel_KPI SHALL exibir a quantidade de eventos agendados para a semana corrente
4. THE Painel_KPI SHALL exibir a quantidade de eventos com status "Realizado" no mês corrente
5. WHEN os dados de eventos são carregados ou atualizados, THE Painel_KPI SHALL recalcular os indicadores automaticamente

### Requisito 7: Filtros da Agenda

**User Story:** Como usuário do CRM, eu quero filtrar os eventos da agenda por diferentes critérios, para que eu encontre rapidamente os compromissos que procuro.

#### Critérios de Aceitação

1. THE Filtro_Agenda SHALL permitir filtrar eventos por Tipo_Evento (seleção múltipla)
2. THE Filtro_Agenda SHALL permitir filtrar eventos por Status_Evento (seleção múltipla)
3. THE Filtro_Agenda SHALL permitir filtrar eventos por período (data início e data fim)
4. THE Filtro_Agenda SHALL permitir filtrar eventos por Usuário responsável
5. WHEN o usuário aplica filtros, THE Calendário SHALL exibir apenas os eventos que correspondem aos critérios selecionados
6. WHEN o usuário limpa os filtros, THE Calendário SHALL exibir todos os eventos do período visível

### Requisito 8: Navegação e Menu Lateral

**User Story:** Como usuário do CRM, eu quero acessar a Agenda Política pelo menu lateral, para que a navegação seja intuitiva e consistente com o restante do sistema.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL adicionar um item "Agenda" no grupo "Atendimentos" do menu lateral (helpchat.js), utilizando o ícone IconCalendarEvent
2. THE Sistema_Agenda SHALL registrar a rota `/helpchat/agenda` no sistema de rotas do frontend React
3. WHEN o usuário acessa a rota `/helpchat/agenda`, THE Sistema_Agenda SHALL renderizar a página da Agenda Política com o Painel_KPI, Filtro_Agenda e Calendário
4. THE Sistema_Agenda SHALL manter todos os itens existentes do menu lateral inalterados, sem remover ou reordenar itens

### Requisito 9: Integração com Dashboard — Próximos Compromissos

**User Story:** Como usuário do CRM, eu quero ver meus próximos eventos políticos no dashboard principal, para que eu não perca compromissos importantes.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL fornecer um endpoint GET /political-events/upcoming que retorna os eventos políticos do dia atual e dos próximos dias com status "Planejado" ou "Confirmado"
2. THE Sistema_Agenda SHALL integrar os dados de eventos políticos no componente UpcomingAppointments do dashboard, exibindo-os junto ou em substituição aos dados atuais de agendamentos
3. WHEN não existem eventos políticos próximos, THE componente UpcomingAppointments SHALL exibir a mensagem "Tudo em dia!" com link para a página `/helpchat/agenda`

### Requisito 10: Isolamento do Sistema WhatsApp

**User Story:** Como desenvolvedor, eu quero garantir que a Agenda Política seja completamente independente do sistema de agendamento WhatsApp, para que nenhuma funcionalidade existente seja comprometida.

#### Critérios de Aceitação

1. THE Sistema_Agenda SHALL utilizar um modelo de dados (PoliticalEvent) completamente separado do modelo Schedule
2. THE Sistema_Agenda SHALL utilizar rotas de API (politicalEventRoutes) completamente separadas das rotas scheduleRoutes e ScheduledMessagesRoutes
3. THE Sistema_Agenda SHALL utilizar um controller (PoliticalEventController) completamente separado do ScheduleController e ScheduledMessagesController
4. THE Sistema_Agenda SHALL utilizar uma página frontend própria, sem modificar os arquivos em `frontend-berry/src/views/helpchat/schedules/`
5. THE Sistema_Agenda SHALL utilizar uma migration própria para criar a tabela PoliticalEvents e a tabela associativa PoliticalEventContacts, sem alterar migrations existentes
