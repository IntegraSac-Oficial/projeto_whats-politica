# Documento de Requisitos — Dashboard Metrics Cards

## Introdução

Este documento especifica os requisitos para a implementação de 4 cards de métricas no Dashboard do sistema HelpChat (CRM político). Os cards exibem: aniversariantes do dia, total de atendimentos, total de pessoas (contatos) e últimas visitas. O objetivo é fornecer ao usuário uma visão rápida e acionável das métricas mais relevantes do CRM diretamente na tela principal.

## Glossário

- **Dashboard**: Tela principal do sistema HelpChat, localizada em `frontend-berry/src/views/helpchat/dashboard/index.jsx`
- **Card_Metrica**: Componente visual (MUI Card) que exibe um indicador numérico com título, valor e ação opcional
- **Contato**: Registro de pessoa no sistema, representado pelo modelo `Contact` no backend (tabela `Contacts`)
- **Atendimento**: Registro de ticket/conversa no sistema, representado pelo modelo `Ticket` (tabela `Tickets`)
- **Visita**: Registro de visita presencial a um contato, com data e horário. Entidade nova a ser criada no sistema
- **API_Dashboard**: Conjunto de endpoints REST sob `/dashboard` que fornecem dados agregados ao frontend
- **API_Contatos**: Conjunto de endpoints REST sob `/contacts` para operações com contatos
- **BirthdayService**: Serviço que consulta contatos cujo campo `birthDate` corresponde ao dia atual

## Requisitos

### Requisito 1: Card de Aniversariantes do Dia

**User Story:** Como um usuário do CRM político, eu quero ver quantos contatos fazem aniversário hoje diretamente no Dashboard, para que eu possa parabenizá-los e fortalecer o relacionamento.

#### Critérios de Aceitação

1. WHEN o Dashboard é carregado, THE API_Dashboard SHALL retornar a contagem de contatos cujo campo `birthDate` possui mês e dia iguais à data atual, filtrados pelo `companyId` do usuário autenticado
2. WHEN o Dashboard é carregado, THE Card_Metrica SHALL exibir o título "Aniversariantes do dia" e o valor numérico da contagem retornada pela API_Dashboard
3. WHEN o usuário clica no botão "Ver Todos" do card de aniversariantes, THE Dashboard SHALL navegar para a listagem completa de contatos aniversariantes do dia
4. IF a API_Dashboard retornar erro ao buscar aniversariantes, THEN THE Card_Metrica SHALL exibir o valor "0" e registrar o erro no console do navegador
5. WHILE não existirem contatos com `birthDate` preenchido para o dia atual, THE Card_Metrica SHALL exibir o valor "0"

### Requisito 2: Card de Total de Atendimentos

**User Story:** Como um usuário do CRM político, eu quero ver o total de atendimentos no Dashboard, para que eu tenha uma visão geral do volume de interações.

#### Critérios de Aceitação

1. WHEN o Dashboard é carregado, THE API_Dashboard SHALL retornar a contagem total de tickets (atendimentos) para o `companyId` do usuário autenticado, considerando o período selecionado no filtro do Dashboard
2. WHEN o Dashboard é carregado, THE Card_Metrica SHALL exibir o título "Total de atendimentos" e o valor numérico da contagem de tickets retornada pela API_Dashboard
3. WHEN o usuário clica no botão "Ver Todos" do card de atendimentos, THE Dashboard SHALL navegar para a listagem de tickets/atendimentos
4. WHEN o usuário altera o filtro de período (Hoje, Este Mês, Este Ano), THE Card_Metrica SHALL atualizar o valor exibido de acordo com o novo período selecionado
5. IF a API_Dashboard retornar erro ao buscar atendimentos, THEN THE Card_Metrica SHALL exibir o valor "0" e registrar o erro no console do navegador

### Requisito 3: Card de Total de Pessoas

**User Story:** Como um usuário do CRM político, eu quero ver o total de contatos cadastrados e os últimos cadastrados no Dashboard, para que eu acompanhe o crescimento da base de contatos.

#### Critérios de Aceitação

1. WHEN o Dashboard é carregado, THE API_Dashboard SHALL retornar a contagem total de contatos para o `companyId` do usuário autenticado
2. WHEN o Dashboard é carregado, THE Card_Metrica SHALL exibir o título "Total pessoas" e o valor numérico da contagem de contatos retornada pela API_Dashboard
3. WHEN o Dashboard é carregado, THE API_Contatos SHALL retornar os 5 contatos mais recentemente cadastrados (ordenados por `createdAt` decrescente) para o `companyId` do usuário autenticado
4. THE Card_Metrica SHALL exibir a seção "Últimos cadastrados" contendo avatares circulares dos 5 contatos mais recentes, utilizando a inicial do nome e a foto de perfil quando disponível
5. WHEN o usuário clica em um avatar de contato na seção "Últimos cadastrados", THE Dashboard SHALL navegar para a página de detalhes do contato correspondente
6. IF a API_Contatos retornar erro ao buscar contatos recentes, THEN THE Card_Metrica SHALL exibir apenas a contagem total sem a seção de avatares

### Requisito 4: Card de Últimas Visitas

**User Story:** Como um usuário do CRM político, eu quero ver as últimas visitas registradas no Dashboard, para que eu acompanhe a atividade de campo da equipe.

#### Critérios de Aceitação

1. WHEN o Dashboard é carregado, THE API_Dashboard SHALL retornar as 5 visitas mais recentes (ordenadas por data decrescente) para o `companyId` do usuário autenticado
2. THE Card_Metrica SHALL exibir o título "Últimas Visitas" e uma tabela com as colunas: Nome, Data e Horário
3. THE Card_Metrica SHALL formatar a coluna Data no padrão "DD/MM/YYYY" e a coluna Horário no padrão "HH:mm"
4. WHEN o usuário clica no botão "Nova visita", THE Dashboard SHALL abrir um formulário para registrar uma nova visita, contendo campos para selecionar o contato, data e horário
5. WHEN o usuário submete o formulário de nova visita com dados válidos, THE API_Dashboard SHALL criar o registro de visita e retornar os dados da visita criada
6. IF o usuário submeter o formulário de nova visita sem preencher o contato, THEN THE Dashboard SHALL exibir uma mensagem de validação indicando que o campo contato é obrigatório
7. WHEN uma nova visita é registrada com sucesso, THE Card_Metrica SHALL atualizar a lista de últimas visitas para incluir o novo registro

### Requisito 5: Endpoint de Aniversariantes do Dia

**User Story:** Como desenvolvedor do sistema, eu quero um endpoint dedicado para buscar aniversariantes do dia, para que o Dashboard consuma dados de aniversariantes de forma eficiente.

#### Critérios de Aceitação

1. THE API_Contatos SHALL expor o endpoint `GET /contacts/birthdays/today` que retorna a lista de contatos cujo `birthDate` possui mês e dia iguais à data atual, filtrados pelo `companyId` do usuário autenticado
2. THE API_Contatos SHALL retornar para cada contato aniversariante os campos: `id`, `name`, `profilePicUrl`, `birthDate` e `number`
3. THE API_Contatos SHALL retornar o campo `count` com a contagem total de aniversariantes do dia
4. THE API_Contatos SHALL reutilizar a lógica de consulta existente no BirthdayService (filtro por `EXTRACT(MONTH)` e `EXTRACT(DAY)` sobre `birthDate`) sem exigir `isWhatsappValid = true`
5. IF não existirem contatos aniversariantes para o dia atual, THEN THE API_Contatos SHALL retornar uma lista vazia e `count` igual a 0

### Requisito 6: Modelo e Endpoints de Visitas

**User Story:** Como desenvolvedor do sistema, eu quero um modelo de dados e endpoints CRUD para visitas, para que o sistema possa registrar e consultar visitas presenciais.

#### Critérios de Aceitação

1. THE API_Dashboard SHALL criar o modelo `Visit` com os campos: `id` (PK auto-increment), `contactId` (FK para Contacts), `companyId` (FK para Companies), `userId` (FK para Users), `visitDate` (DATE), `visitTime` (TIME), `observations` (TEXT, opcional), `createdAt` e `updatedAt`
2. THE API_Dashboard SHALL expor o endpoint `POST /visits` que cria um novo registro de visita, exigindo autenticação e os campos obrigatórios: `contactId`, `visitDate` e `visitTime`
3. THE API_Dashboard SHALL expor o endpoint `GET /visits` que retorna visitas filtradas por `companyId` do usuário autenticado, ordenadas por `visitDate` e `visitTime` decrescentes, com paginação
4. THE API_Dashboard SHALL incluir o nome do contato associado (join com tabela `Contacts`) em cada registro de visita retornado pelo endpoint `GET /visits`
5. IF o `contactId` informado no `POST /visits` não existir ou não pertencer ao `companyId` do usuário, THEN THE API_Dashboard SHALL retornar erro HTTP 404 com mensagem descritiva
6. THE API_Dashboard SHALL criar a migration correspondente para a tabela `Visits` no PostgreSQL via Sequelize

### Requisito 7: Layout dos Cards no Dashboard

**User Story:** Como um usuário do CRM político, eu quero que os 4 cards de métricas sejam exibidos de forma organizada no topo do Dashboard, para que eu tenha acesso rápido às informações mais importantes.

#### Critérios de Aceitação

1. THE Dashboard SHALL exibir os 4 cards de métricas (Aniversariantes do dia, Total de atendimentos, Total pessoas, Últimas Visitas) em uma grade responsiva utilizando o componente `Grid` do MUI
2. WHILE a largura da tela for maior ou igual a 960px (breakpoint `md`), THE Dashboard SHALL exibir os cards em uma linha com 4 colunas de largura igual
3. WHILE a largura da tela for menor que 960px e maior ou igual a 600px (breakpoint `sm`), THE Dashboard SHALL exibir os cards em 2 colunas por linha
4. WHILE a largura da tela for menor que 600px (breakpoint `xs`), THE Dashboard SHALL exibir os cards empilhados em uma única coluna
5. THE Dashboard SHALL exibir os 4 cards de métricas acima dos cards de KPI existentes (Total de Contatos, Atendimentos, Proposições, WhatsApp Ativo)
6. WHILE os dados dos cards estiverem sendo carregados, THE Dashboard SHALL exibir componentes skeleton (placeholder de carregamento) no lugar dos cards
