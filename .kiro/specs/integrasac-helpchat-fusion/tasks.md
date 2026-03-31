# Plano de Implementação: Fusão IntegraSac + HelpChats

## Visão Geral

Implementação incremental da integração IntegraSac no codebase HelpChats. Cada tarefa constrói sobre a anterior, começando pela camada de dados (migrations + modelos), passando por utilitários e serviços backend, depois controllers/rotas, e finalizando com o frontend. Testes de propriedade e unitários acompanham cada etapa.

## Tarefas

- [x] 1. Migrations e Modelo Contact Enriquecido
  - [x] 1.1 Criar migration para adicionar campos IntegraSac à tabela Contacts
    - Criar `backend/src/database/migrations/20260401000001-add-integrasac-fields-to-contacts.ts`
    - Adicionar todas as colunas: cpf, rg, birthDate, gender, street, addressNumber, complement, neighborhood, city, state, cep, latitude (DECIMAL 10,8), longitude (DECIMAL 11,8), zonaEleitoral, secaoEleitoral, tituloEleitor, profession, workplace, worksForPolitician (default false), functionRole, politicalParty, socialMedia (JSONB), observations (TEXT), sourceOrigin
    - Usar padrão `describeTable` + `addColumn` condicional (mesmo padrão da migration `20260320000001-add-webhook-fields-to-QueueIntegrations.ts`)
    - Criar índices: cpf+companyId (unique composto), cep, neighborhood, latitude+longitude (composto)
    - Implementar função `down` que remove todas as colunas e índices
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x] 1.2 Criar migration para tabela Chamados
    - Criar `backend/src/database/migrations/20260401000002-create-chamados.ts`
    - Criar tabela com colunas: id, title, description (TEXT), category, priority, status, contactId (FK → Contacts), userId (FK → Users), companyId (FK → Companies), createdAt, updatedAt
    - Criar índices: contactId, userId, companyId, status
    - Implementar função `down` com `dropTable`
    - _Requisitos: 9.1, 9.7, 10.5_

  - [x] 1.3 Estender modelo Contact com novos campos Sequelize
    - Adicionar todos os novos campos com decorators `@Column`, `@Default`, `@AllowNull` em `backend/src/models/Contact.ts`
    - Adicionar associação `HasMany(() => Chamado)` ao Contact
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.10_

  - [x] 1.4 Criar modelo Chamado
    - Criar `backend/src/models/Chamado.ts` com decorators Sequelize (`@Table`, `@Column`, `@ForeignKey`, `@BelongsTo`)
    - Campos: id, title, description, category, priority, status, contactId, userId, companyId
    - Associações: BelongsTo Contact, BelongsTo User, BelongsTo Company
    - Registrar modelo no loader de modelos do Sequelize
    - _Requisitos: 9.1_

  - [ ]* 1.5 Escrever teste de propriedade para migration reversível
    - **Propriedade 20: Migration reversível**
    - **Valida: Requisitos 9.7, 10.1, 10.3, 10.4**

- [x] 2. Utilitários de Validação (CPF e CEP)
  - [x] 2.1 Criar validador de CPF
    - Criar `backend/src/utils/cpfValidator.ts` com funções `isValidCPF`, `formatCPF`, `stripCPF`
    - Algoritmo módulo 11 com dois dígitos verificadores
    - Rejeitar CPFs com todos os dígitos iguais
    - _Requisitos: 1.7_

  - [x] 2.2 Criar validador de CEP
    - Criar `backend/src/utils/cepValidator.ts` com funções `isValidCEP`, `stripCEP`
    - Validar exatamente 8 dígitos numéricos após remoção de formatação
    - _Requisitos: 1.8_

  - [ ]* 2.3 Escrever teste de propriedade para validação de CPF
    - **Propriedade 2: Validação de CPF por módulo 11**
    - **Valida: Requisito 1.7**

  - [ ]* 2.4 Escrever teste de propriedade para validação de CEP
    - **Propriedade 3: Validação de CEP**
    - **Valida: Requisito 1.8**

  - [ ]* 2.5 Escrever teste de propriedade para formatação round-trip de CPF
    - **Propriedade 4: Formatação de CPF é round-trip**
    - **Valida: Requisito 2.4**

- [x] 3. Checkpoint — Garantir que migrations e validadores funcionam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 4. GeocodingService
  - [x] 4.1 Implementar serviço de geocodificação
    - Criar `backend/src/services/GeocodingService/GeocodingService.ts`
    - Implementar `geocodeByCEP`: consulta ViaCEP → endereço textual → Nominatim/OpenStreetMap → lat/lng
    - Execução assíncrona (fire-and-forget), timeout de 5s por chamada externa
    - Não sobrescrever coordenadas preenchidas manualmente
    - Log de erros com `logger.warn`, contato salvo sem coordenadas em caso de falha
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 4.2 Escrever teste de propriedade para geocodificação não sobrescrever coordenadas manuais
    - **Propriedade 6: Geocodificação não sobrescreve coordenadas manuais**
    - **Valida: Requisito 3.4**

  - [ ]* 4.3 Escrever teste de propriedade para acionamento da geocodificação
    - **Propriedade 7: Geocodificação é acionada quando CEP presente e coordenadas ausentes**
    - **Valida: Requisitos 3.1, 3.2**

- [x] 5. Serviços de Contact Atualizados e Consolidação de Identidade
  - [x] 5.1 Estender UpdateContactService para aceitar novos campos
    - Atualizar interface `ContactData` em `backend/src/services/ContactServices/UpdateContactService.ts` com todos os novos campos
    - Adicionar validação de CPF (módulo 11) e CEP (8 dígitos) antes de salvar
    - Adicionar validação condicional: worksForPolitician=true exige functionRole
    - Disparar geocodificação assíncrona quando CEP presente e coordenadas ausentes
    - _Requisitos: 1.7, 1.8, 1.9, 3.1_

  - [x] 5.2 Estender CreateContactService para aceitar novos campos
    - Atualizar interface `Request` em `backend/src/services/ContactServices/CreateContactService.ts`
    - Adicionar mesmas validações de CPF, CEP e worksForPolitician
    - Disparar geocodificação assíncrona
    - _Requisitos: 1.7, 1.8, 1.9, 3.1_

  - [x] 5.3 Implementar consolidação de identidade por CPF
    - Estender `backend/src/services/ContactServices/CreateOrUpdateContactService.ts`
    - Adicionar matching secundário por cpf + companyId
    - Se match por CPF com telefone diferente → emitir `company-{companyId}-contact-conflict` via Socket.IO
    - Log de cada operação de merge ou conflito
    - Preservar histórico de tickets durante merge
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 5.4 Escrever teste de propriedade para validação worksForPolitician
    - **Propriedade 5: worksForPolitician exige functionRole**
    - **Valida: Requisito 1.9**

  - [ ]* 5.5 Escrever teste de propriedade para round-trip dos campos do Contact
    - **Propriedade 1: Round-trip dos campos estruturados do Contact**
    - **Valida: Requisitos 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**

  - [ ]* 5.6 Escrever teste de propriedade para deduplicação por telefone
    - **Propriedade 10: Deduplicação por telefone (merge)**
    - **Valida: Requisitos 5.1, 5.3**

  - [ ]* 5.7 Escrever teste de propriedade para conflito por CPF
    - **Propriedade 11: Conflito por CPF com telefone diferente**
    - **Valida: Requisito 5.4**

  - [ ]* 5.8 Escrever teste de propriedade para preservação de tickets no merge
    - **Propriedade 12: Merge preserva histórico de tickets**
    - **Valida: Requisito 5.6**

- [x] 6. Checkpoint — Garantir que serviços backend funcionam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 7. Estender ContactController e Webhook Dispatcher
  - [x] 7.1 Atualizar ContactController para novos campos
    - Atualizar interface `ContactData` em `backend/src/controllers/ContactController.ts`
    - Adicionar novos campos ao schema Yup de validação nos métodos `store` e `update`
    - _Requisitos: 1.7, 1.8, 1.9_

  - [x] 7.2 Estender Webhook Dispatcher com novos eventos
    - Adicionar dispatch de `contact.created` no `store` do ContactController
    - Adicionar dispatch de `contact.updated` no `update` do ContactController
    - Adicionar dispatch de `ticket.statusChanged` no fluxo de mudança de status de tickets
    - Payload inclui todos os campos estruturados do contato
    - Reutilizar infraestrutura existente de `DispatchBaileysWebhookService` (HMAC-SHA256, retry, headers)
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 7.3 Escrever teste de propriedade para webhook dispatch
    - **Propriedade 8: Webhook dispatch para eventos de contato e ticket**
    - **Valida: Requisitos 4.1, 4.2, 4.3, 4.4, 4.6**

  - [ ]* 7.4 Escrever teste de propriedade para assinatura HMAC-SHA256
    - **Propriedade 9: Assinatura HMAC-SHA256 do webhook**
    - **Valida: Requisito 4.5**

- [x] 8. CRUD de Chamados (Backend)
  - [x] 8.1 Criar services de Chamado
    - Criar `backend/src/services/ChamadoServices/CreateChamadoService.ts`
    - Criar `backend/src/services/ChamadoServices/ListChamadoService.ts` (com filtros: status, priority, category, userId + paginação)
    - Criar `backend/src/services/ChamadoServices/ShowChamadoService.ts`
    - Criar `backend/src/services/ChamadoServices/UpdateChamadoService.ts`
    - Criar `backend/src/services/ChamadoServices/DeleteChamadoService.ts`
    - Emitir `company-{companyId}-chamado` via Socket.IO em cada operação CRUD
    - _Requisitos: 9.1, 9.2, 9.4, 9.5, 9.6_

  - [x] 8.2 Criar ChamadoController e rotas
    - Criar `backend/src/controllers/ChamadoController.ts` com métodos store, index, show, update, remove
    - Criar `backend/src/routes/chamadoRoutes.ts` com endpoints: POST /chamados, GET /chamados, GET /chamados/:id, PUT /chamados/:id, DELETE /chamados/:id
    - Registrar rotas em `backend/src/routes/index.ts`
    - Autenticação JWT obrigatória, isolamento por companyId
    - _Requisitos: 9.2_

  - [ ]* 8.3 Escrever teste de propriedade para CRUD round-trip de Chamado
    - **Propriedade 18: Chamado CRUD round-trip**
    - **Valida: Requisitos 9.1, 9.2**

  - [ ]* 8.4 Escrever teste de propriedade para filtros de Chamado
    - **Propriedade 19: Chamado — filtros retornam apenas registros correspondentes**
    - **Valida: Requisito 9.4**

- [x] 9. API de KPIs Geográficos (Backend)
  - [x] 9.1 Criar GeoKPIController e rotas
    - Criar `backend/src/controllers/GeoKPIController.ts`
    - Criar `backend/src/routes/geoKPIRoutes.ts`
    - Endpoint GET /geo-kpis/by-neighborhood: contagem por bairro com filtros opcionais
    - Endpoint GET /geo-kpis/map-contacts: contatos com coordenadas para mapa, com paginação
    - Filtros: neighborhood, tagIds, pipelineStageId
    - Autenticação JWT, resultados filtrados por companyId
    - Registrar rotas em `backend/src/routes/index.ts`
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ]* 9.2 Escrever teste de propriedade para contagem por bairro
    - **Propriedade 13: API de KPIs — contagem por bairro**
    - **Valida: Requisito 7.1**

  - [ ]* 9.3 Escrever teste de propriedade para filtros de KPI
    - **Propriedade 14: API de KPIs — filtros retornam apenas registros correspondentes**
    - **Valida: Requisitos 7.3, 7.4**

  - [ ]* 9.4 Escrever teste de propriedade para isolamento por company
    - **Propriedade 15: API de KPIs — isolamento por company**
    - **Valida: Requisito 7.5**

- [x] 10. Embedding do Chat (Backend + Frontend)
  - [x] 10.1 Criar middleware de autenticação embed
    - Criar `backend/src/middleware/embedAuth.ts`
    - Validar JWT de query param
    - Configurar headers `X-Frame-Options` e `Content-Security-Policy: frame-ancestors` com origens de `ALLOWED_EMBED_ORIGINS`
    - _Requisitos: 8.2, 8.3_

  - [x] 10.2 Criar rota e controller embed
    - Criar `backend/src/controllers/EmbedController.ts` e rota `/embed/chat`
    - Servir frontend em modo embed (sem navbar/sidebar)
    - _Requisitos: 8.1_

  - [x] 10.3 Criar rota frontend /embed/chat
    - Adicionar rota `/embed/chat` no React Router (`frontend/src/routes/index.js`)
    - Renderizar componente de chat sem navbar/sidebar
    - Implementar listener `window.addEventListener('message', ...)` para receber `contactId` via `postMessage`
    - Ao receber contactId, abrir conversa correspondente
    - _Requisitos: 8.1, 8.4_

  - [ ]* 10.4 Escrever teste de propriedade para autenticação JWT embed
    - **Propriedade 16: Embed — autenticação JWT**
    - **Valida: Requisito 8.2**

  - [ ]* 10.5 Escrever teste de propriedade para headers de segurança embed
    - **Propriedade 17: Embed — headers de segurança**
    - **Valida: Requisito 8.3**

- [x] 11. Checkpoint — Garantir que todo o backend funciona
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 12. Frontend — ContactModal com 3 Abas (Tema Berry)
  - [x] 12.1 Refatorar ContactModal com abas Material-UI
    - Modificar `frontend/src/components/ContactModal/index.js`
    - Adicionar componente `Tabs` do MUI v4 com 3 abas: "Essenciais", "Pessoal", "Profissional"
    - Aba Essenciais: campos existentes (nome, número, email) + CPF (com máscara XXX.XXX.XXX-XX e validação em tempo real), RG, data de nascimento, gênero (select: Feminino, Masculino, Prefiro não dizer, Personalizado)
    - Aba Pessoal: endereço completo com auto-preenchimento via ViaCEP ao digitar CEP, dados eleitorais, observações, redes sociais, origem
    - Aba Profissional: profissão, local de trabalho, toggle "Trabalha para o político" (exibe campo Função como obrigatório), partido político
    - Manter todos os campos e funcionalidades existentes (tags, carteira, desabilitar bot, informações extras)
    - Usar `StandardModal`, `makeStyles` com `theme.palette`, respeitar dark/light mode
    - Enviar todos os campos estruturados na requisição de criação/atualização
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_

- [x] 13. Frontend — Página de Chamados
  - [x] 13.1 Criar página de Chamados
    - Criar `frontend/src/pages/Chamados/index.js`
    - Tabela com filtros por status, prioridade, categoria e responsável
    - Seguir padrão visual: `MainContainer`, `MainHeader`, `Paper`, `Table` com tema Berry
    - Atualização em tempo real via Socket.IO (`company-{companyId}-chamado`)
    - _Requisitos: 9.3, 9.4_

  - [x] 13.2 Criar ChamadoModal
    - Criar `frontend/src/components/ChamadoModal/index.js`
    - Formulário com `StandardModal` + `Formik`: título, descrição, categoria, prioridade, status, contato vinculado, responsável
    - _Requisitos: 9.1, 9.5_

  - [x] 13.3 Adicionar item "Chamados" na sidebar
    - Modificar `frontend/src/layout/MainListItems.js`
    - Adicionar item "Chamados" com ícone distinto (ex: `Assignment` do MUI icons), separado de "Atendimentos"
    - Adicionar rota `/chamados` em `frontend/src/routes/index.js`
    - _Requisitos: 9.3_

- [x] 14. Frontend — Dashboard com Mapa Interativo Leaflet
  - [x] 14.1 Criar componentes do mapa
    - Criar `frontend/src/components/Dashboard/ContactsMapSection.js` — seção principal com `LazySection`
    - Criar `frontend/src/components/Dashboard/ContactsMap.js` — mapa Leaflet com react-leaflet + leaflet.markercluster
    - Criar `frontend/src/components/Dashboard/MapFilters.js` — filtros por bairro, tags, estágio pipeline
    - Criar `frontend/src/components/Dashboard/GeoKPICards.js` — cards de KPIs geográficos
    - Marcadores coloridos por estágio do pipeline (Opportunity.stageId → stage.color)
    - Clustering quando > 100 marcadores visíveis
    - Popup ao clicar: nome, número, bairro, tags, estágio
    - Tiles dark/light, estilização com `theme.palette`, `theme.borderRadius`, `theme.palette.shadow`
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7, 6.8_

  - [x] 14.2 Integrar mapa no Dashboard existente
    - Modificar `frontend/src/pages/Dashboard/index.js`
    - Adicionar `map: true` ao `visibleSections`
    - Adicionar nova `LazySection` com `ContactsMapSection`
    - Escutar evento Socket.IO `company-{companyId}-contact` para atualização em tempo real
    - _Requisitos: 6.1, 6.6_

  - [ ]* 14.3 Escrever teste de propriedade para clustering de marcadores
    - **Propriedade 21: Clustering de marcadores no mapa**
    - **Valida: Requisito 6.7**

  - [ ]* 14.4 Escrever teste de propriedade para cor do marcador por estágio
    - **Propriedade 22: Cor do marcador corresponde ao estágio do pipeline**
    - **Valida: Requisito 6.2**

  - [ ]* 14.5 Escrever teste de propriedade para filtros do mapa
    - **Propriedade 23: Filtros do mapa**
    - **Valida: Requisito 6.3**

- [x] 15. Checkpoint Final — Garantir que tudo funciona integrado
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude usando fast-check
- Testes unitários validam exemplos específicos e edge cases
- Dependências npm necessárias: `react-leaflet`, `leaflet`, `leaflet.markercluster` (frontend)
