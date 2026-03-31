# Documento de Requisitos — Relatórios Políticos

## Introdução

Este documento define os requisitos para o módulo "Relatórios Políticos" do CRM político. O módulo fornece dashboards e relatórios visuais baseados nos dados políticos existentes (contatos, chamados, eventos, tarefas, doações, despesas, pipeline de conquista, visitas e metas por zona eleitoral). Este módulo é independente dos relatórios de WhatsApp já existentes.

## Glossário

- **Sistema_Relatorios**: Módulo de relatórios políticos acessível pela rota `/helpchat/relatorios`
- **Painel_Relatorios**: Página principal que exibe todos os gráficos e tabelas do módulo
- **Filtro_Periodo**: Componente de seleção de intervalo de datas (data inicial e data final) usado para filtrar os dados dos relatórios
- **Exportador_PDF**: Componente responsável por gerar e baixar o relatório em formato PDF
- **Contact**: Modelo de contato político com campos de endereço (neighborhood, city), zona eleitoral e dados pessoais
- **Chamado**: Modelo de atendimento/demanda com categoria, status e contato associado
- **PoliticalEvent**: Modelo de evento político com tipo (Reunião, Visita, Comício, etc.) e status (Planejado, Confirmado, Realizado, Cancelado)
- **TeamTask**: Modelo de tarefa da equipe com status (pendente, em_andamento, concluida, atrasada), prioridade e usuário responsável
- **Donation**: Modelo de doação com valor, status (confirmada, promessa, cancelada) e data
- **Expense**: Modelo de despesa com valor, status (paga, pendente, cancelada), categoria e data
- **Pipeline**: Modelo de pipeline de conquista com estágios (PipelineStage) e oportunidades (Opportunity)
- **PipelineStage**: Estágio do pipeline com nome, ordem e flags (isClosed, isWon, isLost)
- **Opportunity**: Oportunidade vinculada a um contato e estágio do pipeline, com histórico de movimentação
- **Visit**: Modelo de visita com data, contato e usuário responsável
- **ZoneGoal**: Meta por zona com nome da zona, polígono geográfico e meta de contatos (targetContacts)
- **ElectoralZone**: Zona eleitoral com nome, número e polígono geográfico

## Requisitos

### Requisito 1: Navegação e Acesso ao Módulo

**User Story:** Como usuário do CRM político, quero acessar o módulo de relatórios políticos pela sidebar, para que eu possa visualizar dados consolidados da operação política.

#### Critérios de Aceitação

1. THE Sistema_Relatorios SHALL exibir um item "Relatórios" no grupo "Atendimentos" da sidebar do helpchat
2. WHEN o usuário clicar no item "Relatórios" da sidebar, THE Sistema_Relatorios SHALL navegar para a rota `/helpchat/relatorios`
3. THE Painel_Relatorios SHALL exibir todos os relatórios em uma única página com rolagem vertical, organizados em cards separados

### Requisito 2: Filtro de Período

**User Story:** Como usuário do CRM político, quero filtrar os dados dos relatórios por período, para que eu possa analisar informações de intervalos específicos.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir o Filtro_Periodo no topo da página com campos de data inicial e data final
2. WHEN o usuário selecionar um intervalo de datas no Filtro_Periodo, THE Painel_Relatorios SHALL atualizar todos os gráficos e tabelas com dados filtrados pelo período selecionado
3. WHEN a página for carregada sem seleção de período, THE Filtro_Periodo SHALL definir o intervalo padrão como os últimos 30 dias
4. IF o usuário selecionar uma data inicial posterior à data final, THEN THE Filtro_Periodo SHALL exibir uma mensagem de erro informando que o intervalo é inválido

### Requisito 3: Relatório de Contatos Conquistados por Período

**User Story:** Como gestor político, quero visualizar a evolução de contatos conquistados ao longo do tempo, para que eu possa medir o crescimento da base de apoiadores.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir um gráfico de barras (react-apexcharts) intitulado "Contatos Conquistados por Período"
2. THE gráfico de Contatos Conquistados SHALL agrupar contatos por semana ou mês, conforme o intervalo selecionado no Filtro_Periodo
3. WHEN o intervalo do Filtro_Periodo for menor ou igual a 60 dias, THE gráfico SHALL agrupar os dados por semana
4. WHEN o intervalo do Filtro_Periodo for maior que 60 dias, THE gráfico SHALL agrupar os dados por mês
5. THE gráfico de Contatos Conquistados SHALL contabilizar contatos com base na data de criação (createdAt) do registro Contact dentro do período selecionado

### Requisito 4: Relatório de Demandas Atendidas por Bairro e Categoria

**User Story:** Como gestor político, quero visualizar as demandas atendidas agrupadas por bairro e categoria, para que eu possa identificar as áreas e temas com maior volume de atendimentos.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir um gráfico de barras (react-apexcharts) intitulado "Demandas Atendidas por Bairro/Categoria"
2. THE gráfico de Demandas SHALL contabilizar registros Chamado com status "resolvido" ou "concluído" dentro do período selecionado no Filtro_Periodo
3. THE gráfico de Demandas SHALL agrupar os dados pelo campo neighborhood do Contact associado ao Chamado
4. THE gráfico de Demandas SHALL utilizar séries empilhadas para representar as diferentes categorias (campo category do Chamado) dentro de cada bairro
5. IF um Chamado não possuir contato associado ou o contato não possuir bairro, THEN THE gráfico SHALL agrupar o registro na categoria "Sem Bairro"

### Requisito 5: Relatório de Evolução do Pipeline

**User Story:** Como gestor político, quero acompanhar a movimentação de contatos pelos estágios do pipeline de conquista ao longo do tempo, para que eu possa avaliar a eficácia da estratégia de conquista.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir um gráfico de linhas (react-apexcharts) intitulado "Evolução do Pipeline"
2. THE gráfico de Evolução do Pipeline SHALL exibir uma linha para cada PipelineStage do pipeline do tipo "political"
3. THE gráfico de Evolução do Pipeline SHALL mostrar a quantidade de Opportunity em cada estágio ao longo do tempo, agrupada por semana ou mês conforme o intervalo do Filtro_Periodo
4. THE gráfico de Evolução do Pipeline SHALL utilizar a cor (campo color) de cada PipelineStage para a respectiva linha

### Requisito 6: Mapa de Calor de Atividade

**User Story:** Como gestor político, quero visualizar um resumo de atividades por bairro/região, para que eu possa identificar áreas com maior e menor engajamento.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma tabela intitulada "Mapa de Calor de Atividade"
2. THE tabela de Mapa de Calor SHALL listar bairros (campo neighborhood do Contact) como linhas
3. THE tabela de Mapa de Calor SHALL exibir colunas para: Visitas, Eventos, Tarefas e Atendimentos
4. THE tabela de Mapa de Calor SHALL contabilizar Visit, PoliticalEvent, TeamTask e Chamado associados a contatos de cada bairro dentro do período do Filtro_Periodo
5. THE tabela de Mapa de Calor SHALL aplicar cores de fundo nas células proporcionais ao valor (gradiente de intensidade), destacando visualmente as áreas mais ativas
6. IF um bairro não possuir nenhuma atividade no período, THEN THE tabela SHALL omitir o bairro da listagem

### Requisito 7: Ranking de Lideranças

**User Story:** Como gestor político, quero visualizar um ranking dos contatos nos estágios "Liderança" e "Fidelizado" do pipeline, para que eu possa identificar os apoiadores mais ativos.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma tabela intitulada "Ranking de Lideranças"
2. THE tabela de Ranking SHALL listar contatos que possuem Opportunity em PipelineStage com nome "Liderança" ou "Fidelizado"
3. THE tabela de Ranking SHALL exibir colunas: Nome do Contato, Estágio, Visitas, Tarefas, Eventos e Pontuação Total
4. THE tabela de Ranking SHALL calcular a Pontuação Total como a soma de Visit, TeamTask e PoliticalEvent associados ao contato dentro do período do Filtro_Periodo
5. THE tabela de Ranking SHALL ordenar os contatos por Pontuação Total em ordem decrescente
6. THE tabela de Ranking SHALL limitar a exibição aos 20 contatos com maior pontuação

### Requisito 8: Comparativo de Metas por Zona Eleitoral

**User Story:** Como gestor político, quero comparar o progresso das metas de contatos por zona eleitoral, para que eu possa identificar zonas que precisam de mais atenção.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma seção intitulada "Comparativo de Metas por Zona Eleitoral"
2. THE seção de Metas SHALL exibir uma barra de progresso para cada ZoneGoal cadastrada
3. THE barra de progresso SHALL calcular o percentual de atingimento dividindo a quantidade de Contact com campo zonaEleitoral correspondente ao zoneName da ZoneGoal pelo campo targetContacts da ZoneGoal
4. THE barra de progresso SHALL exibir o nome da zona, o valor atual de contatos, a meta (targetContacts) e o percentual de atingimento
5. WHEN o percentual de atingimento for igual ou superior a 100%, THE barra de progresso SHALL exibir cor verde
6. WHEN o percentual de atingimento for inferior a 50%, THE barra de progresso SHALL exibir cor vermelha
7. WHEN o percentual de atingimento for entre 50% e 99%, THE barra de progresso SHALL exibir cor amarela

### Requisito 9: Resumo Financeiro

**User Story:** Como gestor político, quero visualizar um resumo financeiro de doações e despesas, para que eu possa acompanhar a saúde financeira da campanha.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma seção intitulada "Resumo Financeiro"
2. THE seção de Resumo Financeiro SHALL exibir o total de Donation com status "confirmada" dentro do período do Filtro_Periodo
3. THE seção de Resumo Financeiro SHALL exibir o total de Expense com status "paga" dentro do período do Filtro_Periodo
4. THE seção de Resumo Financeiro SHALL exibir o saldo (total de doações confirmadas menos total de despesas pagas)
5. THE seção de Resumo Financeiro SHALL exibir um gráfico de barras comparativo com doações e despesas agrupadas por mês dentro do período do Filtro_Periodo
6. WHEN o saldo for negativo, THE seção de Resumo Financeiro SHALL exibir o valor do saldo em cor vermelha
7. WHEN o saldo for positivo ou zero, THE seção de Resumo Financeiro SHALL exibir o valor do saldo em cor verde

### Requisito 10: Tarefas da Equipe

**User Story:** Como gestor político, quero visualizar um resumo das tarefas da equipe por usuário, para que eu possa acompanhar a produtividade e identificar gargalos.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma seção intitulada "Tarefas da Equipe"
2. THE seção de Tarefas SHALL exibir uma tabela agrupando TeamTask por usuário responsável (campo userId)
3. THE tabela de Tarefas SHALL exibir colunas: Nome do Usuário, Concluídas, Em Andamento, Pendentes, Atrasadas e Total
4. THE tabela de Tarefas SHALL contabilizar TeamTask dentro do período do Filtro_Periodo com base no campo dueDate
5. THE tabela de Tarefas SHALL destacar em vermelho a célula de tarefas atrasadas quando o valor for maior que zero

### Requisito 11: Eventos Realizados

**User Story:** Como gestor político, quero visualizar um resumo dos eventos políticos por tipo e status, para que eu possa avaliar a execução da agenda política.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir uma seção intitulada "Eventos Realizados"
2. THE seção de Eventos SHALL exibir um gráfico de barras agrupadas (react-apexcharts) com PoliticalEvent dentro do período do Filtro_Periodo
3. THE gráfico de Eventos SHALL agrupar os eventos pelo campo type (Reunião, Visita, Comício, Audiência Pública, Sessão, Inauguração, Evento Social, Outros)
4. THE gráfico de Eventos SHALL utilizar séries para representar cada status (Planejado, Confirmado, Realizado, Cancelado)
5. THE seção de Eventos SHALL exibir cards de resumo acima do gráfico com o total de eventos por status dentro do período

### Requisito 12: Exportação para PDF

**User Story:** Como usuário do CRM político, quero exportar os relatórios em formato PDF, para que eu possa compartilhar e arquivar os dados.

#### Critérios de Aceitação

1. THE Painel_Relatorios SHALL exibir um botão "Exportar PDF" no topo da página, ao lado do Filtro_Periodo
2. WHEN o usuário clicar no botão "Exportar PDF", THE Exportador_PDF SHALL gerar um arquivo PDF contendo todos os gráficos e tabelas visíveis na página
3. THE Exportador_PDF SHALL incluir o período selecionado no Filtro_Periodo como cabeçalho do PDF
4. THE Exportador_PDF SHALL incluir a data e hora de geração do relatório no rodapé do PDF
5. WHILE o Exportador_PDF estiver gerando o PDF, THE Painel_Relatorios SHALL exibir um indicador de carregamento no botão "Exportar PDF"
6. IF a geração do PDF falhar, THEN THE Painel_Relatorios SHALL exibir uma mensagem de erro informando que a exportação falhou

### Requisito 13: Endpoint de API para Dados dos Relatórios

**User Story:** Como desenvolvedor frontend, quero um endpoint de API que retorne os dados agregados dos relatórios, para que eu possa alimentar os gráficos e tabelas do módulo.

#### Critérios de Aceitação

1. THE Sistema_Relatorios SHALL expor um endpoint GET `/political-reports/dashboard` que retorne todos os dados agregados dos relatórios
2. THE endpoint SHALL aceitar parâmetros de query `startDate` e `endDate` para filtrar os dados por período
3. THE endpoint SHALL filtrar os dados pelo companyId do usuário autenticado
4. THE endpoint SHALL retornar os dados em formato JSON com seções separadas para cada relatório (contactsByPeriod, demandsByNeighborhood, pipelineEvolution, activityHeatmap, leadershipRanking, zoneGoals, financialSummary, teamTasks, eventsSummary)
5. IF os parâmetros startDate ou endDate forem inválidos, THEN THE endpoint SHALL retornar status 400 com mensagem de erro descritiva
6. THE endpoint SHALL exigir autenticação via token JWT válido
