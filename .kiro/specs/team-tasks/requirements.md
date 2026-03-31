# Documento de Requisitos — Tarefas da Equipe

## Introdução

O módulo "Tarefas" adiciona um sistema de gerenciamento de tarefas internas da equipe ao CRM político. Este módulo é completamente independente do módulo "Atendimentos" (Chamados), que rastreia demandas de cidadãos. O módulo Tarefas destina-se a ações internas da equipe como follow-ups, entregas, ligações, cobranças e outras atividades operacionais. Cada tarefa pode ser vinculada opcionalmente a um contato, a um atendimento/chamado ou a um evento político, e pode conter uma lista de subtarefas (checklist). O sistema detecta automaticamente tarefas atrasadas e fornece indicadores visuais de notificação.

## Glossário

- **Sistema_Tarefas**: O módulo de Tarefas da Equipe, incluindo frontend (página de listagem e formulários) e backend (API REST, modelos TeamTask e TeamTaskItem)
- **Tarefa**: Um registro no modelo TeamTask representando uma ação interna da equipe com título, descrição, prazo, prioridade, status e responsável
- **Subtarefa**: Um registro no modelo TeamTaskItem representando um item de checklist vinculado a uma Tarefa, com texto e estado de conclusão (checkbox)
- **Prioridade_Tarefa**: Classificação de urgência da tarefa: baixa, média, alta, urgente
- **Status_Tarefa**: Estado da tarefa: pendente, em_andamento, concluída, atrasada
- **Página_Tarefas**: A página de listagem de tarefas acessível pela rota `/helpchat/tarefas`, contendo cards de KPI, filtros e tabela de tarefas
- **Painel_KPI_Tarefas**: O conjunto de cards de indicadores exibidos no topo da Página_Tarefas (total, pendentes, atrasadas, concluídas na semana)
- **Filtro_Tarefas**: Os controles de filtragem (status, prioridade, responsável, período de prazo) disponíveis na Página_Tarefas
- **Modal_Tarefa**: O formulário modal para criação e edição de tarefas
- **Contato**: Um registro existente no modelo Contact do CRM
- **Chamado**: Um registro existente no modelo Chamado do CRM (atendimento ao cidadão)
- **Evento_Político**: Um registro existente no modelo PoliticalEvent do CRM
- **Usuário**: Um registro existente no modelo User do CRM

## Requisitos

### Requisito 1: Modelo de Dados da Tarefa

**User Story:** Como administrador do CRM, eu quero que tarefas internas da equipe sejam armazenadas em um modelo de dados próprio e independente, para que o gerenciamento de tarefas não interfira nos módulos de atendimentos ou agenda política.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL armazenar cada Tarefa com os seguintes campos obrigatórios: título (string, máximo 255 caracteres), prazo (date), prioridade (Prioridade_Tarefa) e status (Status_Tarefa)
2. THE Sistema_Tarefas SHALL armazenar os seguintes campos opcionais em cada Tarefa: descrição (texto longo)
3. THE Sistema_Tarefas SHALL associar cada Tarefa a exatamente um companyId, vinculando a tarefa à empresa do usuário autenticado
4. THE Sistema_Tarefas SHALL associar cada Tarefa a exatamente um Usuário responsável através do campo userId
5. THE Sistema_Tarefas SHALL permitir vincular opcionalmente cada Tarefa a um Contato através do campo contactId (chave estrangeira nullable)
6. THE Sistema_Tarefas SHALL permitir vincular opcionalmente cada Tarefa a um Chamado através do campo chamadoId (chave estrangeira nullable)
7. THE Sistema_Tarefas SHALL permitir vincular opcionalmente cada Tarefa a um Evento_Político através do campo politicalEventId (chave estrangeira nullable)
8. THE Sistema_Tarefas SHALL utilizar um modelo Sequelize chamado TeamTask com tabela "TeamTasks", completamente separado dos modelos Chamado, PoliticalEvent e Schedule
9. THE Sistema_Tarefas SHALL definir o valor padrão do campo status como "pendente" ao criar uma nova Tarefa
10. THE Sistema_Tarefas SHALL registrar automaticamente as datas de criação (createdAt) e atualização (updatedAt) de cada Tarefa

### Requisito 2: Modelo de Dados das Subtarefas (Checklist)

**User Story:** Como usuário do CRM, eu quero adicionar itens de checklist a uma tarefa, para que eu possa decompor ações complexas em passos menores e acompanhar o progresso.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL armazenar cada Subtarefa com os seguintes campos: texto (string, máximo 255 caracteres) e concluída (boolean, padrão false)
2. THE Sistema_Tarefas SHALL associar cada Subtarefa a exatamente uma Tarefa através do campo teamTaskId (chave estrangeira obrigatória)
3. THE Sistema_Tarefas SHALL utilizar um modelo Sequelize chamado TeamTaskItem com tabela "TeamTaskItems"
4. WHEN uma Tarefa é excluída, THE Sistema_Tarefas SHALL remover automaticamente todas as Subtarefas associadas (CASCADE)
5. THE Sistema_Tarefas SHALL manter a ordem de exibição das Subtarefas através de um campo "position" (integer)

### Requisito 3: API REST de Tarefas

**User Story:** Como desenvolvedor frontend, eu quero uma API REST completa para tarefas da equipe, para que a interface possa realizar operações CRUD de forma independente.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL expor um endpoint GET /team-tasks que retorna a lista de tarefas filtradas por companyId do usuário autenticado
2. THE Sistema_Tarefas SHALL expor um endpoint GET /team-tasks/:id que retorna os detalhes de uma Tarefa específica, incluindo as Subtarefas vinculadas e os dados do Contato, Chamado e Evento_Político associados
3. THE Sistema_Tarefas SHALL expor um endpoint POST /team-tasks que cria uma nova Tarefa com os campos fornecidos e as Subtarefas associadas
4. THE Sistema_Tarefas SHALL expor um endpoint PUT /team-tasks/:id que atualiza uma Tarefa existente, incluindo a criação, atualização e remoção de Subtarefas
5. THE Sistema_Tarefas SHALL expor um endpoint DELETE /team-tasks/:id que exclui uma Tarefa e suas Subtarefas
6. THE Sistema_Tarefas SHALL suportar filtros por query parameters: status (Status_Tarefa), priority (Prioridade_Tarefa), userId (responsável), dueDateStart e dueDateEnd (período de prazo)
7. THE Sistema_Tarefas SHALL suportar paginação na listagem através dos parâmetros pageNumber e pageSize, retornando count, records e hasMore
8. IF uma Tarefa solicitada não existir ou não pertencer à empresa do usuário, THEN THE Sistema_Tarefas SHALL retornar um erro HTTP 404 com mensagem descritiva
9. THE Sistema_Tarefas SHALL utilizar rotas (teamTaskRoutes), controller (TeamTaskController) e services próprios, sem modificar arquivos de outros módulos

### Requisito 4: API de KPIs de Tarefas

**User Story:** Como desenvolvedor frontend, eu quero um endpoint que retorne indicadores resumidos das tarefas, para que a interface exiba cards de KPI atualizados.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL expor um endpoint GET /team-tasks/kpis que retorna os seguintes indicadores para a empresa do usuário autenticado: total de tarefas, quantidade de tarefas com status "pendente", quantidade de tarefas com status "atrasada" e quantidade de tarefas com status "concluída" nos últimos 7 dias
2. WHEN os parâmetros userId são fornecidos no endpoint de KPIs, THE Sistema_Tarefas SHALL filtrar os indicadores pelo Usuário responsável especificado

### Requisito 5: Detecção Automática de Tarefas Atrasadas

**User Story:** Como gestor da equipe, eu quero que tarefas com prazo vencido sejam automaticamente marcadas como atrasadas, para que eu identifique rapidamente pendências sem intervenção manual.

#### Critérios de Aceitação

1. WHEN o prazo de uma Tarefa é anterior à data atual e o status da Tarefa é "pendente" ou "em_andamento", THE Sistema_Tarefas SHALL atualizar o status da Tarefa para "atrasada"
2. THE Sistema_Tarefas SHALL executar a verificação de tarefas atrasadas periodicamente através de um job agendado (cron) que roda uma vez por dia
3. THE Sistema_Tarefas SHALL executar a verificação de tarefas atrasadas ao carregar a listagem de tarefas no endpoint GET /team-tasks, atualizando os status antes de retornar os resultados
4. WHEN o status de uma Tarefa é "concluída", THE Sistema_Tarefas SHALL manter o status "concluída" independentemente do prazo

### Requisito 6: Endpoint de Toggle de Subtarefa

**User Story:** Como usuário do CRM, eu quero marcar e desmarcar subtarefas individualmente, para que eu acompanhe o progresso de cada item do checklist de forma rápida.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL expor um endpoint PATCH /team-tasks/:taskId/items/:itemId/toggle que alterna o campo "concluída" da Subtarefa entre true e false
2. IF a Subtarefa solicitada não existir ou não pertencer a uma Tarefa da empresa do usuário, THEN THE Sistema_Tarefas SHALL retornar um erro HTTP 404

### Requisito 7: Página de Listagem de Tarefas

**User Story:** Como usuário do CRM, eu quero visualizar todas as tarefas da equipe em uma página com filtros e indicadores, para que eu gerencie as atividades de forma eficiente.

#### Critérios de Aceitação

1. THE Página_Tarefas SHALL exibir o Painel_KPI_Tarefas no topo da página com quatro cards: total de tarefas, pendentes, atrasadas e concluídas na semana
2. THE Página_Tarefas SHALL exibir o Filtro_Tarefas com campos de seleção para: status (Status_Tarefa), prioridade (Prioridade_Tarefa), responsável (Usuário) e período de prazo (data início e data fim)
3. THE Página_Tarefas SHALL exibir uma tabela de tarefas com as colunas: título, responsável, prazo, prioridade, status e ações (editar, excluir)
4. THE Página_Tarefas SHALL exibir a prioridade de cada tarefa com cores distintas: baixa (cinza), média (azul), alta (laranja), urgente (vermelho)
5. THE Página_Tarefas SHALL exibir o status "atrasada" com destaque visual em vermelho para chamar atenção
6. WHEN o usuário clica no botão "Nova Tarefa", THE Página_Tarefas SHALL abrir o Modal_Tarefa para criação
7. WHEN o usuário clica na ação "editar" de uma tarefa, THE Página_Tarefas SHALL abrir o Modal_Tarefa com os dados da Tarefa para edição
8. WHEN o usuário aplica filtros, THE Página_Tarefas SHALL recarregar a tabela e o Painel_KPI_Tarefas com os dados filtrados
9. THE Página_Tarefas SHALL suportar paginação na tabela de tarefas

### Requisito 8: Modal de Criação e Edição de Tarefas

**User Story:** Como usuário do CRM, eu quero criar e editar tarefas através de um formulário completo com checklist, para que eu registre todas as informações e subtarefas relevantes.

#### Critérios de Aceitação

1. THE Modal_Tarefa SHALL exibir campos para: título, descrição, prazo (date picker), prioridade (select com Prioridade_Tarefa), status (select com Status_Tarefa) e responsável (select de Usuários)
2. THE Modal_Tarefa SHALL exibir campos opcionais de vinculação: contato (select com busca), chamado/atendimento (select com busca) e evento político (select com busca)
3. THE Modal_Tarefa SHALL exibir uma seção de checklist onde o usuário pode adicionar, remover e reordenar Subtarefas
4. WHEN o usuário submete o formulário com campos obrigatórios vazios (título, prazo, prioridade, responsável), THE Modal_Tarefa SHALL exibir mensagens de validação nos campos correspondentes
5. WHEN a operação de criação ou atualização é concluída com sucesso, THE Modal_Tarefa SHALL fechar e a Página_Tarefas SHALL recarregar a listagem
6. WHEN o usuário confirma a exclusão de uma tarefa no modal de edição, THE Sistema_Tarefas SHALL excluir a Tarefa e fechar o modal

### Requisito 9: Navegação e Menu Lateral

**User Story:** Como usuário do CRM, eu quero acessar o módulo de Tarefas pelo menu lateral, para que a navegação seja intuitiva e consistente com o restante do sistema.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL adicionar um item "Tarefas" no grupo "Atendimentos" do menu lateral (helpchat.js), utilizando o ícone IconChecklist ou IconListCheck, posicionado após o item "Agenda"
2. THE Sistema_Tarefas SHALL registrar a rota `/helpchat/tarefas` no sistema de rotas do frontend React
3. WHEN o usuário acessa a rota `/helpchat/tarefas`, THE Sistema_Tarefas SHALL renderizar a Página_Tarefas com o Painel_KPI_Tarefas, Filtro_Tarefas e tabela de tarefas
4. THE Sistema_Tarefas SHALL manter todos os itens existentes do menu lateral inalterados, sem remover ou reordenar itens

### Requisito 10: Integração com Dashboard — Tarefas Atrasadas e Próximas

**User Story:** Como gestor da equipe, eu quero ver tarefas atrasadas e próximas do prazo no dashboard principal, para que eu tenha visibilidade imediata das pendências da equipe.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL fornecer um endpoint GET /team-tasks/dashboard que retorna: a quantidade de tarefas com status "atrasada" e a lista das tarefas com prazo nos próximos 3 dias (status diferente de "concluída")
2. THE Sistema_Tarefas SHALL integrar os dados de tarefas no dashboard principal, exibindo um card ou seção com a contagem de tarefas atrasadas e as próximas tarefas
3. WHEN existem tarefas com status "atrasada", THE dashboard SHALL exibir um indicador visual de alerta (badge ou ícone em vermelho) no card de tarefas

### Requisito 11: Notificação Visual de Tarefas Atrasadas

**User Story:** Como usuário do CRM, eu quero receber indicação visual quando tenho tarefas atrasadas, para que eu não perca prazos importantes.

#### Critérios de Aceitação

1. WHEN o Usuário possui tarefas com status "atrasada" atribuídas a ele, THE Sistema_Tarefas SHALL exibir um badge numérico no item "Tarefas" do menu lateral indicando a quantidade de tarefas atrasadas
2. THE Sistema_Tarefas SHALL atualizar o badge de tarefas atrasadas ao carregar o menu lateral e ao navegar entre páginas
3. WHEN o Usuário não possui tarefas atrasadas, THE Sistema_Tarefas SHALL ocultar o badge do item "Tarefas" no menu lateral

### Requisito 12: Isolamento de Módulos

**User Story:** Como desenvolvedor, eu quero garantir que o módulo de Tarefas seja completamente independente dos módulos de Atendimentos, Agenda Política e Agendamento WhatsApp, para que nenhuma funcionalidade existente seja comprometida.

#### Critérios de Aceitação

1. THE Sistema_Tarefas SHALL utilizar modelos de dados (TeamTask, TeamTaskItem) completamente separados dos modelos Chamado, PoliticalEvent e Schedule
2. THE Sistema_Tarefas SHALL utilizar rotas de API (teamTaskRoutes) completamente separadas das rotas chamadoRoutes, politicalEventRoutes e scheduleRoutes
3. THE Sistema_Tarefas SHALL utilizar um controller (TeamTaskController) completamente separado dos controllers de outros módulos
4. THE Sistema_Tarefas SHALL utilizar uma página frontend própria em `frontend-berry/src/views/helpchat/tarefas/`, sem modificar arquivos de outros módulos
5. THE Sistema_Tarefas SHALL utilizar migrations próprias para criar as tabelas TeamTasks e TeamTaskItems, sem alterar migrations existentes
