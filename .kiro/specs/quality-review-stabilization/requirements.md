# Documento de Requisitos — Revisão de Qualidade e Estabilização

## Introdução

Este documento define os requisitos para a fase de revisão de qualidade e estabilização do IntegraSac/HelpChat, um CRM político construído sobre a plataforma de helpdesk WhatsApp HelpChats. O sistema gerencia contatos (eleitores/apoiadores), estágios de pipeline, proposições legislativas, visualização geográfica e comunicação via WhatsApp.

A revisão está organizada em três níveis de prioridade: correção de bugs que quebram produção (P1), polimento da experiência do usuário (P2) e funcionalidades de alto valor para o caso de uso político (P3).

O frontend utiliza React com Material-UI (template Berry), MapLibre para mapas e FullCalendar para agendamentos. O backend é Express.js com TypeScript, Sequelize ORM, PostgreSQL, Redis e RabbitMQ. A integração WhatsApp e o FlowBuilder de automação já estão funcionais. Existem 10 contatos de teste com coordenadas reais no banco de dados.

## Glossário

- **IntegraSac**: Nome do CRM político, camada de funcionalidades construída sobre o HelpChats
- **HelpChats**: Plataforma base de helpdesk via WhatsApp sobre a qual o IntegraSac opera
- **CheckContactNumber**: Serviço do backend (`CheckNumber.ts`) que valida se um número de telefone está registrado no WhatsApp via API Baileys (`wbot.onWhatsApp`). Requer uma conexão WhatsApp ativa (wbot) para funcionar
- **Wbot**: Instância da conexão WhatsApp (Baileys) usada para enviar/receber mensagens e validar números
- **Pipeline_de_Conquista**: Kanban de estágios (Novo Contato → Primeiro Contato → Em Relacionamento → Engajado → Conquistado) para acompanhar o relacionamento com eleitores
- **Oportunidade**: Registro que associa um contato a um estágio do Pipeline_de_Conquista
- **Proposição**: Solicitação legislativa ou demanda registrada por um contato, atribuída a um atendente
- **Dashboard**: Tela principal com KPIs (contatos, atendimentos, proposições, WhatsApp ativo) e gráficos
- **Mapa_Interativo**: Visualização geográfica de contatos usando MapLibre com camadas e filtros
- **Zonas_Cegas**: Camada do Mapa_Interativo que deveria identificar regiões geográficas sem cobertura de contatos
- **Metas_por_Zona**: Camada do Mapa_Interativo que deveria exibir metas de conquista por região geográfica
- **GeoKPI_API**: Endpoint do backend (`/geo-kpi/contacts`) que retorna contatos com coordenadas e aceita filtros de bairro, tags e estágio de pipeline
- **Atendente**: Usuário do sistema responsável por atender contatos e resolver proposições
- **Campanha_Segmentada**: Envio de mensagens WhatsApp direcionado a um subconjunto de contatos filtrado por critérios geográficos ou demográficos

## Requisitos

### Requisito 1: Mecanismo de Fallback para Criação de Contatos sem WhatsApp Ativo

**User Story:** Como operador do IntegraSac, eu quero criar contatos pela interface mesmo quando não há conexão WhatsApp ativa, para que o cadastro de eleitores não dependa do status da integração WhatsApp.

#### Critérios de Aceitação

1. WHEN o operador submete o formulário de criação de contato e o CheckContactNumber falha por ausência de Wbot ativo, THEN THE IntegraSac SHALL salvar o contato com o número informado (normalizado) e marcar o campo `isWhatsappValid` como `false`
2. WHEN o operador submete o formulário de criação de contato e o CheckContactNumber retorna sucesso, THE IntegraSac SHALL salvar o contato com o número validado e marcar o campo `isWhatsappValid` como `true`
3. WHEN um contato é criado com `isWhatsappValid` igual a `false` e uma conexão WhatsApp se torna disponível posteriormente, THE IntegraSac SHALL permitir revalidação manual do número via ação na interface
4. THE IntegraSac SHALL exibir um indicador visual no formulário de criação informando que a validação WhatsApp está indisponível quando não há Wbot ativo
5. IF o CheckContactNumber falha por erro de rede ou timeout (diferente de ausência de Wbot), THEN THE IntegraSac SHALL exibir mensagem de erro específica e permitir nova tentativa sem perder os dados preenchidos

### Requisito 2: Verificação de Saúde das Páginas (Sem Erros 500)

**User Story:** Como administrador do IntegraSac, eu quero que todas as páginas do sistema carreguem sem erros HTTP 500, para que os operadores tenham uma experiência estável e confiável.

#### Critérios de Aceitação

1. WHEN um usuário acessa qualquer página do IntegraSac, THE IntegraSac SHALL carregar a página sem retornar erro HTTP 500 ao frontend
2. WHEN uma API do backend retorna erro HTTP 500, THE IntegraSac SHALL exibir uma mensagem de erro amigável na interface em vez de uma tela em branco ou quebrada
3. WHEN uma API secundária falha (agendamentos, aniversariantes, pipeline-stages), THE Dashboard SHALL renderizar os demais componentes normalmente e exibir estado vazio nos componentes afetados
4. THE IntegraSac SHALL registrar em log estruturado todos os erros HTTP 500 com informações de rota, parâmetros e stack trace para diagnóstico

### Requisito 3: Persistência Correta do Pipeline ao Mover Cards

**User Story:** Como operador do IntegraSac, eu quero que ao arrastar um card entre estágios do Pipeline_de_Conquista, a mudança seja salva corretamente, para que o acompanhamento dos eleitores reflita a realidade.

#### Critérios de Aceitação

1. WHEN o operador arrasta um card de um estágio para outro no Pipeline_de_Conquista, THE IntegraSac SHALL atualizar o campo `stageId` da Oportunidade correspondente no banco de dados
2. WHEN o operador arrasta um card entre estágios e a requisição de atualização falha, THE IntegraSac SHALL reverter o card para o estágio original na interface e exibir mensagem de erro
3. WHEN o operador arrasta um card para uma posição diferente dentro do mesmo estágio, THE IntegraSac SHALL atualizar a ordem de exibição da Oportunidade
4. WHEN dois operadores movem o mesmo card simultaneamente, THE IntegraSac SHALL aplicar a última atualização e notificar o operador cuja ação foi sobrescrita via evento de socket

### Requisito 4: Dashboard com Dados Reais das APIs de Métricas

**User Story:** Como gestor político, eu quero que o Dashboard exiba dados reais de contatos, atendimentos e proposições, para que eu possa tomar decisões baseadas em informações atualizadas.

#### Critérios de Aceitação

1. WHEN o Dashboard é carregado, THE IntegraSac SHALL buscar e exibir o total real de contatos cadastrados no campo "Total de Contatos"
2. WHEN o Dashboard é carregado, THE IntegraSac SHALL buscar e exibir o total real de atendimentos finalizados no campo "Atendimentos"
3. WHEN o Dashboard é carregado, THE IntegraSac SHALL buscar e exibir o total real de proposições no campo "Proposições"
4. WHEN o Dashboard é carregado, THE IntegraSac SHALL buscar e exibir a contagem real de contatos por estágio do Pipeline_de_Conquista no gráfico de barras
5. WHEN a API `/dashboard` retorna `extendedMetrics` com valor nulo ou vazio para um campo, THE Dashboard SHALL exibir zero em vez de ocultar o componente
6. WHEN o filtro de período (Hoje, Este Mês, Este Ano) é alterado, THE Dashboard SHALL recarregar os dados da API com o intervalo de datas correspondente


### Requisito 5: Camadas do Mapa com Lógica Real (Zonas Cegas e Metas por Zona)

**User Story:** Como gestor político, eu quero que as camadas "Zonas Cegas" e "Metas por Zona" do Mapa_Interativo reflitam dados reais, para que eu possa identificar regiões sem cobertura e acompanhar metas de conquista por área.

#### Critérios de Aceitação

1. WHEN a camada Zonas_Cegas é ativada, THE Mapa_Interativo SHALL calcular e exibir polígonos representando regiões geográficas que não possuem contatos cadastrados dentro de um raio configurável
2. WHEN a camada Metas_por_Zona é ativada, THE Mapa_Interativo SHALL exibir para cada zona geográfica a quantidade de contatos conquistados versus a meta definida para aquela zona
3. WHEN novos contatos com coordenadas são cadastrados, THE Mapa_Interativo SHALL recalcular as Zonas_Cegas na próxima vez que a camada for ativada
4. WHEN uma zona não possui meta definida, THE Mapa_Interativo SHALL exibir a zona com indicador visual de "meta não configurada"

### Requisito 6: Filtros do Mapa Conectados à API

**User Story:** Como operador do IntegraSac, eu quero que os filtros de status e categoria no Mapa_Interativo filtrem os contatos via API, para que eu veja apenas os contatos relevantes no mapa.

#### Critérios de Aceitação

1. WHEN o operador seleciona um filtro de status (estágio do pipeline) no Mapa_Interativo, THE IntegraSac SHALL enviar o parâmetro `pipelineStageId` para a GeoKPI_API e exibir apenas os contatos do estágio selecionado
2. WHEN o operador seleciona um filtro de categoria (tags) no Mapa_Interativo, THE IntegraSac SHALL enviar o parâmetro `tagIds` para a GeoKPI_API e exibir apenas os contatos com as tags selecionadas
3. WHEN o operador combina filtros de status e categoria, THE IntegraSac SHALL aplicar ambos os filtros simultaneamente na consulta à GeoKPI_API
4. WHEN o operador remove todos os filtros, THE Mapa_Interativo SHALL exibir todos os contatos com coordenadas cadastradas
5. WHEN os filtros são alterados, THE Mapa_Interativo SHALL exibir indicador de carregamento durante a busca e atualizar os marcadores ao receber a resposta

### Requisito 7: Relatório de Produtividade por Atendente

**User Story:** Como gestor político, eu quero visualizar um relatório de produtividade por Atendente mostrando quem resolveu mais proposições, para que eu possa avaliar o desempenho da equipe.

#### Critérios de Aceitação

1. WHEN o gestor acessa a tela de relatório de produtividade, THE IntegraSac SHALL exibir uma lista de Atendentes ordenada por quantidade de proposições resolvidas no período selecionado
2. WHEN o gestor seleciona um período (dia, semana, mês, intervalo personalizado), THE IntegraSac SHALL filtrar as proposições resolvidas dentro do período e recalcular o ranking
3. THE IntegraSac SHALL exibir para cada Atendente: nome, quantidade de proposições resolvidas, quantidade de proposições em andamento e tempo médio de resolução
4. WHEN o gestor clica em um Atendente no relatório, THE IntegraSac SHALL exibir o detalhamento das proposições resolvidas por aquele Atendente no período
5. THE IntegraSac SHALL disponibilizar a exportação do relatório de produtividade em formato CSV

### Requisito 8: Exportação de Contatos por Área Desenhada no Mapa

**User Story:** Como gestor político, eu quero desenhar uma área no Mapa_Interativo e exportar a lista de contatos dentro dessa área, para que eu possa criar Campanhas_Segmentadas por região geográfica.

#### Critérios de Aceitação

1. WHEN o operador ativa a ferramenta de desenho no Mapa_Interativo, THE IntegraSac SHALL permitir desenhar um polígono livre sobre o mapa
2. WHEN o operador finaliza o desenho do polígono, THE IntegraSac SHALL calcular quais contatos possuem coordenadas dentro da área desenhada e exibir a contagem
3. WHEN o operador solicita a exportação dos contatos da área desenhada, THE IntegraSac SHALL gerar um arquivo CSV contendo nome, número de telefone, email, bairro e tags de cada contato dentro do polígono
4. WHEN o operador solicita a exportação dos contatos da área desenhada, THE IntegraSac SHALL oferecer a opção de criar uma lista de contatos no sistema para uso em Campanhas_Segmentadas
5. IF a área desenhada não contém contatos, THEN THE IntegraSac SHALL exibir mensagem informando que nenhum contato foi encontrado na região selecionada

### Requisito 9: Notificação Automática de Aniversário via WhatsApp

**User Story:** Como gestor político, eu quero que o sistema envie automaticamente mensagens de aniversário via WhatsApp para os contatos, para que eu mantenha o relacionamento com os eleitores de forma personalizada e automatizada.

#### Critérios de Aceitação

1. THE IntegraSac SHALL verificar diariamente, em horário configurável, quais contatos fazem aniversário no dia e possuem `birthDate` preenchido
2. WHEN um contato aniversariante é identificado e possui `isWhatsappValid` igual a `true`, THE IntegraSac SHALL enviar a mensagem de aniversário configurada via WhatsApp
3. THE IntegraSac SHALL permitir ao gestor configurar o template da mensagem de aniversário com variáveis de personalização (nome do contato, nome do político)
4. WHEN o envio da mensagem de aniversário falha, THE IntegraSac SHALL registrar a falha em log e marcar o contato para reenvio na próxima execução
5. THE IntegraSac SHALL registrar no histórico do contato que uma mensagem de aniversário foi enviada, incluindo data e status de entrega
6. WHILE a funcionalidade de notificação de aniversário está desativada nas configurações, THE IntegraSac SHALL ignorar a verificação diária de aniversariantes
