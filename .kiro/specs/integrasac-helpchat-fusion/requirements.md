# Documento de Requisitos — Fusão IntegraSac + HelpChats

## Introdução

Este documento especifica os requisitos para a integração entre os sistemas IntegraSac (CRM Político multi-tenant com NestJS/Next.js 14, PostgreSQL/PostGIS e Redis) e HelpChats (plataforma SaaS de atendimento via WhatsApp com Node.js/Sequelize). O HelpChats será a interface de chat e atendimento, enquanto o IntegraSac será o "cérebro" que gerencia contatos enriquecidos, pipeline político, mapa interativo e inteligência geoespacial. A integração envolve: enriquecimento do cadastro de contatos no HelpChats seguindo a estrutura de 3 abas do IntegraSac (Essenciais, Pessoal, Profissional), geocodificação automática via CEP, sincronização de eventos via webhook, consolidação de identidade por telefone e CPF, dashboard com mapa interativo Leaflet, API de KPIs geográficos, embedding do chat no IntegraSac via iframe e migration segura de dados.

## Glossário

- **HelpChats**: Plataforma SaaS de atendimento ao cliente via WhatsApp (este codebase). Backend em Node.js/TypeScript com Sequelize ORM, frontend React com tema Berry (Material-UI v4 `@material-ui/core: 4.12.3`, `makeStyles`, `createTheme` com paleta customizável light/dark, gradients, shadows, borders, componentes UI próprios como `StandardModal`, `CustomChip`, `IconButtonWithTooltip`).
- **IntegraSac**: CRM Político multi-tenant construído com NestJS (backend), Next.js 14 App Router (frontend), PostgreSQL 15 + PostGIS, Redis 7, EventEmitter2 (Event Bus) e Socket.IO (WebSocket).
- **Contact**: Modelo de contato no HelpChats (tabela `Contacts`). Atualmente possui: name, number, email, profilePicUrl, isGroup, lid, disableBot, acceptAudioMessage, active, channel, remoteJid, lgpdAcceptedAt, companyId, whatsappId.
- **ContactCustomField**: Modelo de campos personalizados genéricos (key-value) vinculados a um Contact no HelpChats.
- **CEP**: Código de Endereçamento Postal brasileiro (8 dígitos numéricos).
- **CPF**: Cadastro de Pessoa Física — documento de identificação brasileiro (11 dígitos, com dígitos verificadores).
- **RG**: Registro Geral — documento de identidade brasileiro.
- **ViaCEP**: API pública gratuita para consulta de endereços brasileiros a partir do CEP (https://viacep.com.br).
- **Geocodificação**: Processo de converter um endereço ou CEP em coordenadas geográficas (latitude/longitude).
- **Zona_Eleitoral**: Divisão geográfica definida pelo TSE para organização do processo eleitoral. Campo de preenchimento manual no cadastro de contato.
- **Seção_Eleitoral**: Subdivisão da Zona Eleitoral onde o eleitor vota. Campo de preenchimento manual no cadastro de contato.
- **Título_de_Eleitor**: Documento de registro eleitoral brasileiro.
- **Pipeline_Político**: Pipeline CRM no IntegraSac com 6 estágios padrão: Novo Contato → Primeiro Contato → Em Relacionamento → Engajado → Conquistado → Fidelizado.
- **Webhook_Dispatcher**: Serviço existente no HelpChats (`DispatchBaileysWebhookService`) que despacha eventos para integrações externas via HTTP com assinatura HMAC-SHA256, retry com backoff e headers X-Webhook-Event, X-Webhook-Timestamp, X-Webhook-Signature.
- **Socket_IO**: Infraestrutura WebSocket do HelpChats para comunicação em tempo real, com suporte a Redis adapter e namespaces por empresa (`io.of(String(companyId))`).
- **Opportunity**: Modelo CRM existente no HelpChats vinculado a Pipeline, PipelineStage, Contact e Ticket. Possui value, status (open/won/lost), priority, source.
- **Mapa_Interativo**: Componente de visualização geográfica usando Leaflet (mesma biblioteca usada pelo IntegraSac) que exibe contatos como marcadores no mapa.
- **Consolidação_de_Identidade**: Processo de identificar e prevenir registros duplicados de contatos usando telefone (chave primária) e CPF (chave secundária).
- **EventEmitter2**: Barramento de eventos do IntegraSac que processa eventos como contact.created, pipeline.contact.moved, chamado.created, whatsapp.message.received.
- **Chamado**: Demanda ou solicitação política registrada por um contato no CRM (equivalente ao "Atendimento" do IntegraSac, renomeado para evitar conflito com o conceito de "Atendimento" do HelpChats que se refere a tickets/conversas WhatsApp). Possui título, descrição, categoria, prioridade, status e vínculo com contato.
- **Leaflet**: Biblioteca JavaScript open-source para mapas interativos, utilizada pelo IntegraSac para geolocalização de contatos com map picker.
- **Tema_Berry**: Sistema de tema do HelpChats baseado em Material-UI v4 (`@material-ui/core: 4.12.3`) com `createTheme`, `makeStyles`, suporte a dark/light mode, paleta customizável (primary, error, warning, success, info), gradients, shadows, borders, borderRadius e componentes UI próprios (`StandardModal`, `CustomChip`, `IconButtonWithTooltip`). Todos os novos componentes frontend DEVEM utilizar este sistema de tema.

## Requisitos

### Requisito 1: Campos Estruturados no Modelo de Contato (3 Abas IntegraSac)

**User Story:** Como operador do CRM político, eu quero que o cadastro de contatos do HelpChats tenha campos estruturados organizados conforme as 3 abas do IntegraSac (Essenciais, Pessoal, Profissional), para que eu possa armazenar informações políticas relevantes sem depender de campos genéricos key-value.

#### Critérios de Aceitação

1. THE Contact SHALL incluir os seguintes campos da aba "Essenciais" no modelo Sequelize: cpf (string, único por companyId), rg (string), birthDate (date), gender (string com valores: Feminino, Masculino, Prefiro não dizer, Personalizado).
2. THE Contact SHALL incluir campos de endereço estruturados: street (string), addressNumber (string), complement (string), neighborhood (string), city (string), state (string, 2 caracteres), cep (string, 8 dígitos).
3. THE Contact SHALL incluir campos geoespaciais: latitude (decimal), longitude (decimal).
4. THE Contact SHALL incluir campos eleitorais de preenchimento manual: zonaEleitoral (string), secaoEleitoral (string), tituloEleitor (string).
5. THE Contact SHALL incluir campos da aba "Profissional": profession (string), workplace (string), worksForPolitician (boolean, default false), functionRole (string).
6. THE Contact SHALL incluir campos de perfil político: politicalParty (string), socialMedia (JSON), observations (text), sourceOrigin (string).
7. WHEN um Contact é criado ou atualizado com um valor de cpf, THE Contact SHALL validar o formato do CPF utilizando o algoritmo de dígitos verificadores (módulo 11).
8. WHEN um Contact é criado ou atualizado com um valor de cep, THE Contact SHALL validar que o CEP possui exatamente 8 dígitos numéricos.
9. WHEN o campo worksForPolitician é definido como true, THE Contact SHALL exigir o preenchimento do campo functionRole.
10. THE Contact SHALL manter compatibilidade retroativa com o modelo ContactCustomField existente para campos genéricos adicionais.

### Requisito 2: Formulário de Contato Enriquecido no Frontend (3 Abas — Tema Berry)

**User Story:** Como operador do CRM político, eu quero um formulário de contato expandido no HelpChats com 3 abas organizadas (Essenciais, Pessoal, Profissional) seguindo o padrão do IntegraSac e respeitando o tema Berry do HelpChats, para que eu possa cadastrar informações completas durante o atendimento com uma interface visual consistente.

#### Critérios de Aceitação

1. THE ContactModal SHALL exibir os campos organizados em 3 abas usando o componente `Tabs` do Material-UI v4: "Essenciais" (nome, número, email, CPF, RG, data de nascimento, gênero), "Pessoal" (endereço completo com CEP, dados eleitorais manuais, observações, redes sociais, origem) e "Profissional" (profissão, local de trabalho, toggle trabalha para o político, função).
2. THE ContactModal SHALL utilizar o componente `StandardModal` existente e estilização via `makeStyles` com acesso ao `theme` do Berry (cores primárias, gradients, shadows, borders, borderRadius, palette.background, palette.text) para manter consistência visual com o restante do HelpChats.
3. WHEN o operador preenche o campo CEP com 8 dígitos válidos, THE ContactModal SHALL buscar automaticamente o endereço via API ViaCEP e preencher os campos de rua (logradouro), bairro, cidade (localidade) e estado (uf).
4. WHEN o operador preenche o campo CPF, THE ContactModal SHALL aplicar máscara de formatação (XXX.XXX.XXX-XX) e validar os dígitos verificadores em tempo real, exibindo mensagem de erro visual usando `theme.palette.error.main` para CPF inválido.
5. WHEN o operador ativa o toggle "Trabalha para o político", THE ContactModal SHALL exibir o campo "Função" como obrigatório.
6. THE ContactModal SHALL exibir o campo gênero com as opções: Feminino, Masculino, Prefiro não dizer, Personalizado (estilo Google, conforme IntegraSac).
7. THE ContactModal SHALL manter todos os campos e funcionalidades existentes (nome, número, email, tags, carteira, desabilitar bot, informações extras) sem alteração de comportamento.
8. WHEN o operador salva o contato com novos campos preenchidos, THE ContactModal SHALL enviar todos os campos estruturados na requisição de criação ou atualização via API.
9. THE ContactModal SHALL respeitar o modo dark/light do tema Berry, utilizando as cores de `theme.palette` para backgrounds, textos, borders e estados hover/selected conforme definido no `createTheme` do App.js.

### Requisito 3: Geocodificação Automática de CEP

**User Story:** Como operador do CRM político, eu quero que o sistema converta automaticamente o CEP em coordenadas geográficas (latitude/longitude), para que os contatos possam ser exibidos no mapa sem entrada manual de coordenadas.

#### Critérios de Aceitação

1. WHEN um Contact é criado ou atualizado com um valor de cep e sem latitude/longitude preenchidos, THE Serviço_de_Geocodificação SHALL converter o CEP em coordenadas geográficas (latitude e longitude) utilizando um serviço de geocodificação externo.
2. WHEN o serviço de geocodificação retorna coordenadas válidas, THE Serviço_de_Geocodificação SHALL armazenar a latitude e longitude no registro do Contact.
3. IF o serviço de geocodificação falha ou retorna erro, THEN THE Serviço_de_Geocodificação SHALL registrar o erro no log, manter o Contact sem coordenadas e permitir que o cadastro seja salvo normalmente.
4. WHEN um Contact já possui latitude e longitude preenchidos manualmente (via map picker ou edição direta), THE Serviço_de_Geocodificação SHALL preservar as coordenadas manuais e não sobrescrevê-las com geocodificação automática.
5. THE Serviço_de_Geocodificação SHALL executar a geocodificação de forma assíncrona para não bloquear a resposta da API de criação/atualização de contato.

### Requisito 4: Sincronização via Webhook — HelpChats para IntegraSac

**User Story:** Como desenvolvedor do IntegraSac, eu quero receber eventos do HelpChats (novos contatos, atualizações de contatos, mudanças de status de tickets) via webhook, para que o CRM político possa reagir em tempo real às interações do WhatsApp e alimentar o EventEmitter2 do IntegraSac.

#### Critérios de Aceitação

1. THE Webhook_Dispatcher SHALL despachar eventos do tipo "contact.created" para integrações configuradas com webhookActive=true WHEN um novo Contact é criado no HelpChats.
2. THE Webhook_Dispatcher SHALL despachar eventos do tipo "contact.updated" para integrações configuradas WHEN um Contact existente é atualizado no HelpChats, incluindo todos os campos estruturados novos (CPF, RG, endereço, dados eleitorais, profissão, coordenadas, perfil político).
3. THE Webhook_Dispatcher SHALL despachar eventos do tipo "ticket.statusChanged" para integrações configuradas WHEN o status de um Ticket muda (open, pending, closed).
4. THE Webhook_Dispatcher SHALL incluir no payload do evento todos os campos estruturados do Contact além dos campos existentes, seguindo o formato JSON: { event, data, timestamp, companyId, whatsappId }.
5. THE Webhook_Dispatcher SHALL utilizar a infraestrutura existente de assinatura HMAC-SHA256 (X-Webhook-Signature), retry com backoff (0s, 1s, 5s) e timeout de 10s para os novos tipos de evento.
6. THE Webhook_Dispatcher SHALL incluir os headers "X-Webhook-Event" com o tipo de evento e "X-Webhook-Timestamp" em cada despacho.

### Requisito 5: Consolidação de Identidade entre Sistemas

**User Story:** Como operador do CRM político, eu quero que o sistema previna contatos duplicados utilizando telefone como chave primária e CPF como chave secundária de matching, para que cada pessoa tenha um único registro consolidado.

#### Critérios de Aceitação

1. WHEN um novo Contact é criado no HelpChats, THE Serviço_de_Consolidação SHALL verificar se já existe um contato com o mesmo número de telefone (chave primária de matching) no banco de dados da mesma company, conforme o comportamento existente do CreateOrUpdateContactService.
2. WHEN um novo Contact é criado com CPF preenchido, THE Serviço_de_Consolidação SHALL verificar se já existe um contato com o mesmo CPF (chave secundária de matching) no banco de dados da mesma company.
3. WHEN uma duplicata é encontrada por número de telefone, THE Serviço_de_Consolidação SHALL atualizar o registro existente com os novos dados ao invés de criar um registro duplicado.
4. WHEN uma duplicata é encontrada por CPF com número de telefone diferente, THE Serviço_de_Consolidação SHALL sinalizar o conflito para revisão manual pelo operador via notificação, sem mesclar automaticamente.
5. THE Serviço_de_Consolidação SHALL registrar no log cada operação de merge ou sinalização de conflito, incluindo os IDs dos registros envolvidos.
6. THE Serviço_de_Consolidação SHALL preservar o histórico de tickets e interações do registro original durante uma operação de merge.

### Requisito 6: Dashboard com Mapa Interativo de Contatos (Leaflet — Tema Berry)

**User Story:** Como gestor de campanha política, eu quero visualizar os contatos em um mapa interativo Leaflet com filtros por bairro, tags e estágio do pipeline, integrado ao dashboard existente do HelpChats respeitando o tema Berry, para que eu possa analisar a distribuição geográfica da base de contatos.

#### Critérios de Aceitação

1. THE Dashboard SHALL exibir uma nova seção "Mapa de Contatos" (controlada por `visibleSections.map`) com um componente de mapa interativo Leaflet que renderiza contatos com coordenadas como marcadores geográficos, seguindo o padrão de `LazySection` existente no Dashboard.
2. THE Mapa_Interativo SHALL codificar os marcadores por cor de acordo com o estágio do pipeline (Opportunity.stageId) do contato.
3. THE Mapa_Interativo SHALL permitir filtrar contatos por: bairro (neighborhood), tags do contato, estágio do pipeline.
4. WHEN o operador clica em um marcador no mapa, THE Mapa_Interativo SHALL exibir um popup com informações resumidas do contato: nome, número, bairro, tags e estágio do pipeline.
5. THE Dashboard SHALL exibir KPIs geográficos usando cards estilizados com `theme.palette`, `theme.borderRadius` e `theme.palette.shadow` do Berry: total de contatos por bairro, percentual de cobertura geográfica (contatos com coordenadas vs total de contatos).
6. WHEN um Contact é criado ou atualizado com coordenadas, THE Dashboard SHALL atualizar o mapa em tempo real via Socket_IO (evento `company-{companyId}-contact`) sem necessidade de recarregar a página.
7. THE Mapa_Interativo SHALL utilizar clustering de marcadores WHEN a quantidade de contatos visíveis excede 100, agrupando marcadores próximos para manter a performance de renderização.
8. THE Mapa_Interativo e seus controles SHALL respeitar o modo dark/light do tema Berry, adaptando tiles do mapa, cores de popups, filtros e KPI cards conforme `theme.palette.type`.

### Requisito 7: API de KPIs Geográficos

**User Story:** Como gestor de campanha política, eu quero acessar métricas agregadas por bairro e por estágio do pipeline via API, para que o dashboard e relatórios possam consumir dados geográficos consolidados.

#### Critérios de Aceitação

1. THE API SHALL expor um endpoint GET que retorna a contagem de contatos agrupados por bairro (neighborhood) para a company autenticada.
2. THE API SHALL expor um endpoint GET que retorna contatos com coordenadas (latitude, longitude, neighborhood, tags, pipelineStage) para renderização no mapa, com suporte a paginação.
3. THE API SHALL aceitar parâmetros de filtro opcionais: neighborhood, tagIds, pipelineStageId.
4. WHEN os parâmetros de filtro são fornecidos, THE API SHALL retornar apenas os registros que correspondem aos filtros aplicados.
5. THE API SHALL exigir autenticação JWT e restringir os resultados à company do usuário autenticado.

### Requisito 8: Embedding do Chat HelpChats no IntegraSac

**User Story:** Como operador do CRM político, eu quero acessar o chat do HelpChats diretamente dentro da interface do IntegraSac via iframe, para que eu não precise alternar entre dois sistemas durante o atendimento.

#### Critérios de Aceitação

1. THE HelpChats SHALL expor uma rota de embedding (/embed/chat) que renderiza a interface de chat sem a barra de navegação principal e menus laterais do HelpChats.
2. WHEN a rota de embedding é carregada dentro de um iframe no IntegraSac, THE HelpChats SHALL autenticar o operador via token JWT passado como parâmetro de query.
3. THE HelpChats SHALL configurar os headers HTTP (X-Frame-Options, Content-Security-Policy frame-ancestors) para permitir embedding apenas de origens autorizadas configuradas via variável de ambiente (ALLOWED_EMBED_ORIGINS).
4. WHEN o operador seleciona um contato no IntegraSac, THE IntegraSac SHALL comunicar o contactId ao iframe do HelpChats via window.postMessage, e THE HelpChats SHALL abrir a conversa correspondente ao contato informado.
5. IF o token JWT é inválido ou expirado, THEN THE HelpChats SHALL exibir uma mensagem de erro na rota de embedding e não carregar a interface de chat.

### Requisito 9: Módulo de Chamados (Demandas Políticas)

**User Story:** Como operador do CRM político, eu quero registrar chamados (demandas políticas) vinculados a contatos diretamente no HelpChats, para que eu possa acompanhar solicitações dos cidadãos sem confundir com os atendimentos/tickets de WhatsApp.

#### Critérios de Aceitação

1. THE Sistema SHALL criar um modelo Chamado (Sequelize) com os campos: title (string, obrigatório), description (text), category (string), priority (string: baixa, média, alta, urgente), status (string: aberto, em_andamento, concluído, cancelado), contactId (FK para Contact), userId (FK para User responsável), companyId (FK para Company).
2. THE Sistema SHALL expor endpoints CRUD para Chamados: POST /chamados (criar), GET /chamados (listar com filtros e paginação), GET /chamados/:id (detalhe), PUT /chamados/:id (atualizar), DELETE /chamados/:id (remover).
3. THE HelpChats SHALL exibir um item "Chamados" na sidebar de navegação, separado do item "Atendimentos" (tickets WhatsApp), usando ícone distinto e estilização do tema Berry.
4. THE Página_de_Chamados SHALL exibir uma tabela com filtros por status, prioridade, categoria e responsável, seguindo o padrão visual das páginas de listagem existentes no HelpChats (MainContainer, MainHeader, Paper, Table com tema Berry).
5. WHEN o operador cria um chamado, THE Sistema SHALL permitir vincular a um contato existente e a um usuário responsável.
6. WHEN o status de um chamado muda, THE Sistema SHALL emitir evento via Socket_IO (`company-{companyId}-chamado`) para atualização em tempo real.
7. THE Migration SHALL criar a tabela Chamados com todas as colunas, índices (contactId, userId, companyId, status) e função "down" para rollback.

### Requisito 10: Migration e Compatibilidade de Dados

**User Story:** Como desenvolvedor, eu quero que a adição dos novos campos ao modelo Contact e a criação da tabela Chamados sejam feitas via migrations Sequelize seguras e reversíveis, para que o deploy não cause perda de dados e possa ser revertido se necessário.

#### Critérios de Aceitação

1. THE Migration SHALL adicionar todas as novas colunas à tabela Contacts com valores default NULL, sem alterar colunas existentes.
2. THE Migration SHALL criar índices para os campos: cpf (único composto com companyId), cep, neighborhood, latitude/longitude (composto).
3. THE Migration SHALL incluir uma função "down" que remove todas as colunas e índices adicionados, permitindo rollback completo.
4. WHEN a migration é executada em um banco com dados existentes, THE Migration SHALL preservar todos os registros e valores de colunas existentes sem modificação.
5. THE Migration SHALL ser compatível com PostgreSQL 15 (banco utilizado pelo HelpChats e IntegraSac).
