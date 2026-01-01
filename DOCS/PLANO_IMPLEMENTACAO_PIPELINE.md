# 📋 PLANO DE IMPLEMENTAÇÃO: SISTEMA DE PIPELINE (CRM)

## 🎯 OBJETIVO

Implementar módulo completo de Pipeline/CRM no HelpChatsV2, permitindo:
- Gestão de funis de vendas com múltiplos pipelines
- Acompanhamento de oportunidades (leads)
- Acompanhamento de pedidos do sistema de vendas
- Integração com tickets e contatos
- Histórico completo de movimentações
- Dashboard com métricas e relatórios
- Controle de permissões por plano e usuário

---

## 📊 DECISÕES DE ARQUITETURA

### Sistemas Coexistentes:
| Sistema | Propósito | Base |
|---------|-----------|------|
| **Kanban atual** | Triagem de atendimentos | Tags do Ticket |
| **Pipeline novo** | CRM de vendas + Acompanhamento de pedidos | Entidades próprias |

### Integração com Sistema de Vendas (Orders):
```
┌─────────────────────────────────────────────────────────────────┐
│                    FLUXO INTEGRADO                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  TICKET ──→ OPORTUNIDADE ──→ PEDIDO ──→ PIPELINE DE PEDIDOS    │
│    │              │              │                               │
│    └──────────────┴──────────────┴── Tudo vinculado ao CONTATO  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Modelos de Dados:
| Modelo | Descrição | Integração |
|--------|-----------|------------|
| **Pipeline** | Funil (ex: Vendas, Pedidos, Suporte) | `companyId` |
| **PipelineStage** | Etapas do funil | `pipelineId` |
| **Opportunity** | Oportunidades/Leads | `ticketId`, `contactId`, `orderId` |
| **OpportunityHistory** | Histórico de ações | `opportunityId`, `userId` |

---

## 🗂️ ESTRUTURA DE TASKS

---

# FASE 1: BACKEND - MODELOS E BANCO DE DADOS
**Prioridade: CRÍTICA** | **Estimativa Total: 12h**

---

## Task 1.1: Migration - Pipeline
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-pipelines.ts`

**Campos:**
```typescript
{
  id: INTEGER (PK, AUTO_INCREMENT),
  name: STRING (NOT NULL),
  description: TEXT,
  color: STRING (DEFAULT '#3F51B5'),
  icon: STRING, // Novo: ícone do pipeline
  type: ENUM('sales', 'orders', 'support', 'custom'), // Novo: tipo do pipeline
  isDefault: BOOLEAN (DEFAULT false), // Novo: pipeline padrão para tipo
  status: BOOLEAN (DEFAULT true),
  companyId: INTEGER (FK → Companies),
  createdAt: DATE,
  updatedAt: DATE
}
```

**Índices:** `companyId`, `status`, `type`

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Constraint unique: (name, companyId)
- [ ] Relacionamento com Company funcionando

**Estimativa:** 1.5h

---

## Task 1.2: Migration - PipelineStage
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-pipeline-stages.ts`

**Campos:**
```typescript
{
  id: INTEGER (PK, AUTO_INCREMENT),
  name: STRING (NOT NULL),
  description: TEXT,
  color: STRING (DEFAULT '#64B5F6'),
  order: INTEGER (DEFAULT 0),
  status: BOOLEAN (DEFAULT true),
  isClosed: BOOLEAN (DEFAULT false), // Estágio final
  isWon: BOOLEAN (DEFAULT false),    // Ganho
  isLost: BOOLEAN (DEFAULT false),   // Perdido
  autoMoveOnOrderStatus: STRING,     // Novo: auto-move quando Order muda status
  pipelineId: INTEGER (FK → Pipelines),
  companyId: INTEGER (FK → Companies),
  createdAt: DATE,
  updatedAt: DATE
}
```

**Índices:** `pipelineId`, `companyId`, `order`, `status`

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Relacionamentos funcionando
- [ ] Campo autoMoveOnOrderStatus para integração com Orders

**Estimativa:** 1.5h

---

## Task 1.3: Migration - Opportunity
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-opportunities.ts`

**Campos:**
```typescript
{
  id: INTEGER (PK, AUTO_INCREMENT),
  title: STRING (NOT NULL),
  description: TEXT,
  value: DECIMAL(10,2) (DEFAULT 0),
  expectedCloseDate: DATE,
  closedAt: DATE,
  status: ENUM('open', 'won', 'lost') (DEFAULT 'open'),
  lossReason: STRING,
  probabilityRate: INTEGER, // 0-100%
  priority: ENUM('low', 'medium', 'high', 'urgent'), // Novo
  source: STRING, // Novo: origem do lead (whatsapp, site, indicação)
  pipelineId: INTEGER (FK → Pipelines),
  stageId: INTEGER (FK → PipelineStages),
  contactId: INTEGER (FK → Contacts),
  ticketId: INTEGER (FK → Tickets, NULLABLE),
  orderId: INTEGER (FK → Orders, NULLABLE), // Novo: vínculo com pedido
  userId: INTEGER (FK → Users),
  companyId: INTEGER (FK → Companies),
  createdAt: DATE,
  updatedAt: DATE
}
```

**Índices:** `pipelineId`, `stageId`, `contactId`, `ticketId`, `orderId`, `companyId`, `status`

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Relacionamento opcional com Order funcionando
- [ ] Todos os índices criados

**Estimativa:** 2h

---

## Task 1.4: Migration - OpportunityHistory
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-opportunity-histories.ts`

**Campos:**
```typescript
{
  id: INTEGER (PK, AUTO_INCREMENT),
  action: STRING (NOT NULL), // 'create', 'update', 'stage_change', 'value_change', 'status_change'
  description: TEXT,
  details: JSONB, // Detalhes da mudança (from/to)
  fromStageId: INTEGER, // Novo: estágio anterior
  toStageId: INTEGER,   // Novo: estágio novo
  opportunityId: INTEGER (FK → Opportunities),
  userId: INTEGER (FK → Users, NULLABLE), // Quem fez a mudança
  companyId: INTEGER (FK → Companies),
  createdAt: DATE,
  updatedAt: DATE
}
```

**Índices:** `opportunityId`, `action`, `createdAt`

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Campos fromStageId/toStageId para análise de funil

**Estimativa:** 1.5h

---

## Task 1.5: Migration - Adicionar campos no Plan
**Arquivo:** `backend/src/database/migrations/XXXXXX-add-pipeline-to-plans.ts`

**Alterações:**
```typescript
// Adicionar ao modelo Plan
usePipeline: BOOLEAN (DEFAULT false)
maxPipelines: INTEGER (DEFAULT 3)
```

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Valores padrão definidos

**Estimativa:** 0.5h

---

## Task 1.6: Migration - Adicionar campos no User
**Arquivo:** `backend/src/database/migrations/XXXXXX-add-pipeline-permissions-to-users.ts`

**Alterações:**
```typescript
// Adicionar ao modelo User
allowPipeline: ENUM('enabled', 'disabled') (DEFAULT 'disabled')
```

**Critérios de Aceitação:**
- [ ] Migration criada e testada
- [ ] Compatível com sistema de permissões existente

**Estimativa:** 0.5h

---

## Task 1.7: Model - Pipeline
**Arquivo:** `backend/src/models/Pipeline.ts`

**Relacionamentos:**
- `belongsTo Company`
- `hasMany PipelineStage`
- `hasMany Opportunity`

**Critérios de Aceitação:**
- [ ] Model criado seguindo padrão existente
- [ ] Todos os relacionamentos configurados
- [ ] Adicionado ao index.ts do database

**Estimativa:** 1h

---

## Task 1.8: Model - PipelineStage
**Arquivo:** `backend/src/models/PipelineStage.ts`

**Relacionamentos:**
- `belongsTo Pipeline`
- `belongsTo Company`
- `hasMany Opportunity`

**Critérios de Aceitação:**
- [ ] Model criado
- [ ] Relacionamentos configurados
- [ ] Validação: apenas um isWon e um isLost por pipeline

**Estimativa:** 1h

---

## Task 1.9: Model - Opportunity
**Arquivo:** `backend/src/models/Opportunity.ts`

**Relacionamentos:**
- `belongsTo Pipeline`
- `belongsTo PipelineStage`
- `belongsTo Contact`
- `belongsTo Ticket`
- `belongsTo Order` (NOVO)
- `belongsTo User`
- `belongsTo Company`
- `hasMany OpportunityHistory`

**Hooks:**
- `beforeUpdate`: Registrar mudanças de estágio automaticamente

**Critérios de Aceitação:**
- [ ] Model criado
- [ ] Todos os relacionamentos configurados
- [ ] Hook de histórico funcionando

**Estimativa:** 1.5h

---

## Task 1.10: Model - OpportunityHistory
**Arquivo:** `backend/src/models/OpportunityHistory.ts`

**Relacionamentos:**
- `belongsTo Opportunity`
- `belongsTo User`
- `belongsTo Company`

**Critérios de Aceitação:**
- [ ] Model criado
- [ ] Relacionamentos configurados

**Estimativa:** 1h

---

# FASE 2: BACKEND - SERVICES
**Prioridade: CRÍTICA** | **Estimativa Total: 28h**

---

## Task 2.1: PipelineService - List
**Arquivo:** `backend/src/services/PipelineService/ListPipelineService.ts`

**Funcionalidades:**
- Listar pipelines da empresa
- Filtros: type, status
- Incluir contagem de oportunidades por pipeline
- Incluir stages

**Critérios de Aceitação:**
- [ ] Lista apenas da empresa do usuário
- [ ] Contagem de oportunidades incluída
- [ ] Ordenação por createdAt ASC

**Estimativa:** 1.5h

---

## Task 2.2: PipelineService - Show
**Arquivo:** `backend/src/services/PipelineService/ShowPipelineService.ts`

**Funcionalidades:**
- Buscar pipeline por ID
- Incluir stages ordenados
- Incluir estatísticas (total de oportunidades, valor total)

**Estimativa:** 1h

---

## Task 2.3: PipelineService - Create
**Arquivo:** `backend/src/services/PipelineService/CreatePipelineService.ts`

**Funcionalidades:**
- Criar pipeline
- Criar estágios padrão baseado no tipo
- Validar limite do plano (maxPipelines)
- Emitir evento socket

**Estágios padrão por tipo:**
```
sales: Prospecção → Qualificação → Proposta → Negociação → Ganho → Perdido
orders: Novo Pedido → Em Preparo → Enviado → Entregue → Cancelado
support: Novo → Em Análise → Aguardando → Resolvido → Fechado
```

**Estimativa:** 2h

---

## Task 2.4: PipelineService - Update
**Arquivo:** `backend/src/services/PipelineService/UpdatePipelineService.ts`

**Funcionalidades:**
- Atualizar pipeline
- Validar propriedade
- Emitir evento socket

**Estimativa:** 1h

---

## Task 2.5: PipelineService - Delete
**Arquivo:** `backend/src/services/PipelineService/DeletePipelineService.ts`

**Funcionalidades:**
- Soft delete (status = false)
- Validar se há oportunidades ativas
- Opção: mover oportunidades para outro pipeline

**Estimativa:** 1.5h

---

## Task 2.6: PipelineStageService - List
**Arquivo:** `backend/src/services/PipelineStageService/ListPipelineStageService.ts`

**Funcionalidades:**
- Listar estágios de um pipeline
- Incluir contagem de oportunidades
- Ordenar por `order`

**Estimativa:** 1h

---

## Task 2.7: PipelineStageService - Create
**Arquivo:** `backend/src/services/PipelineStageService/CreatePipelineStageService.ts`

**Funcionalidades:**
- Criar estágio
- Auto-incrementar order
- Validar flags isClosed/isWon/isLost

**Estimativa:** 1.5h

---

## Task 2.8: PipelineStageService - Update
**Arquivo:** `backend/src/services/PipelineStageService/UpdatePipelineStageService.ts`

**Estimativa:** 1h

---

## Task 2.9: PipelineStageService - Delete
**Arquivo:** `backend/src/services/PipelineStageService/DeletePipelineStageService.ts`

**Funcionalidades:**
- Validar se há oportunidades
- Opção: transferir para outro estágio
- Reorganizar order dos restantes

**Estimativa:** 1.5h

---

## Task 2.10: PipelineStageService - Reorder
**Arquivo:** `backend/src/services/PipelineStageService/ReorderPipelineStageService.ts`

**Funcionalidades:**
- Receber array de IDs na nova ordem
- Atualizar campo order de cada estágio

**Estimativa:** 1h

---

## Task 2.11: OpportunityService - List
**Arquivo:** `backend/src/services/OpportunityService/ListOpportunityService.ts`

**Funcionalidades:**
- Listar com paginação
- Filtros: pipelineId, stageId, userId, contactId, status, dateRange, valueRange
- Busca por título/descrição
- Incluir: contact, user, stage, pipeline, ticket, order
- Ordenação configurável

**Estimativa:** 2.5h

---

## Task 2.12: OpportunityService - Show
**Arquivo:** `backend/src/services/OpportunityService/ShowOpportunityService.ts`

**Funcionalidades:**
- Buscar por ID
- Incluir todos os relacionamentos
- Incluir histórico

**Estimativa:** 1h

---

## Task 2.13: OpportunityService - Create
**Arquivo:** `backend/src/services/OpportunityService/CreateOpportunityService.ts`

**Funcionalidades:**
- Criar oportunidade
- Validar pipeline e stage
- Registrar no histórico
- Emitir evento socket

**Estimativa:** 2h

---

## Task 2.14: OpportunityService - Update
**Arquivo:** `backend/src/services/OpportunityService/UpdateOpportunityService.ts`

**Funcionalidades:**
- Atualizar oportunidade
- Detectar mudança de estágio e registrar
- Auto-atualizar status baseado em isClosed/isWon/isLost
- Emitir evento socket

**Estimativa:** 2h

---

## Task 2.15: OpportunityService - UpdateStage (Move)
**Arquivo:** `backend/src/services/OpportunityService/UpdateOpportunityStageService.ts`

**Funcionalidades:**
- Mover para outro estágio (drag-and-drop)
- Registrar no histórico com from/to
- Atualizar status se estágio final
- Emitir evento socket

**Estimativa:** 1.5h

---

## Task 2.16: OpportunityService - Delete
**Arquivo:** `backend/src/services/OpportunityService/DeleteOpportunityService.ts`

**Funcionalidades:**
- Deletar oportunidade
- Registrar no histórico antes de deletar
- Emitir evento socket

**Estimativa:** 1h

---

## Task 2.17: OpportunityService - CreateFromOrder (INTEGRAÇÃO)
**Arquivo:** `backend/src/services/OpportunityService/CreateOpportunityFromOrderService.ts`

**Funcionalidades:**
- Criar oportunidade automaticamente quando Order é criado
- Vincular ao pipeline de pedidos (type: 'orders')
- Copiar dados do pedido (valor, contato)
- Posicionar no primeiro estágio

**Critérios de Aceitação:**
- [ ] Cria oportunidade ao criar Order
- [ ] Vincula contact e ticket do Order
- [ ] Usa pipeline padrão de pedidos

**Estimativa:** 2h

---

## Task 2.18: OpportunityService - SyncWithOrder (INTEGRAÇÃO)
**Arquivo:** `backend/src/services/OpportunityService/SyncOpportunityWithOrderService.ts`

**Funcionalidades:**
- Quando Order muda de status, mover oportunidade
- Mapear status do Order para estágio do pipeline
- Atualizar valor se Order mudar

**Mapeamento exemplo:**
```
Order.status    → PipelineStage.autoMoveOnOrderStatus
'pending'       → 'Novo Pedido'
'confirmed'     → 'Em Preparo'
'cancelled'     → 'Cancelado'
```

**Estimativa:** 2h

---

## Task 2.19: OpportunityHistoryService - List
**Arquivo:** `backend/src/services/OpportunityHistoryService/ListOpportunityHistoryService.ts`

**Funcionalidades:**
- Listar histórico de uma oportunidade
- Ordenar por createdAt DESC
- Incluir user que fez a ação

**Estimativa:** 1h

---

## Task 2.20: StatisticsService - Pipeline
**Arquivo:** `backend/src/services/StatisticsService/PipelineStatisticsService.ts`

**Funcionalidades:**
- Total de oportunidades por estágio
- Valor total por estágio
- Taxa de conversão entre estágios
- Tempo médio por estágio
- Previsão de receita (oportunidades abertas × probabilidade)
- Filtros por período

**Retorno:**
```typescript
{
  totalOpportunities: number,
  totalValue: number,
  wonValue: number,
  lostValue: number,
  conversionRate: number, // won / total
  stageMetrics: [{
    stageId: number,
    stageName: string,
    count: number,
    value: number,
    avgDaysInStage: number
  }],
  forecast: number // soma(value × probabilityRate/100)
}
```

**Estimativa:** 3h

---

# FASE 3: BACKEND - CONTROLLERS E ROTAS
**Prioridade: CRÍTICA** | **Estimativa Total: 8h**

---

## Task 3.1: PipelineController
**Arquivo:** `backend/src/controllers/PipelineController.ts`

**Métodos:** index, show, store, update, remove

**Estimativa:** 1.5h

---

## Task 3.2: PipelineStageController
**Arquivo:** `backend/src/controllers/PipelineStageController.ts`

**Métodos:** index, show, store, update, remove, reorder

**Estimativa:** 1.5h

---

## Task 3.3: OpportunityController
**Arquivo:** `backend/src/controllers/OpportunityController.ts`

**Métodos:** index, show, store, update, updateStage, remove

**Estimativa:** 2h

---

## Task 3.4: Rotas - Pipeline
**Arquivo:** `backend/src/routes/pipelineRoutes.ts`

**Rotas:**
```
GET    /pipelines
GET    /pipelines/:id
POST   /pipelines
PUT    /pipelines/:id
DELETE /pipelines/:id
GET    /pipelines/:id/stages
POST   /pipelines/:id/stages
PUT    /pipelines/:id/stages/reorder
GET    /pipelines/:id/statistics
```

**Estimativa:** 1h

---

## Task 3.5: Rotas - PipelineStage
**Arquivo:** `backend/src/routes/pipelineStageRoutes.ts`

**Rotas:**
```
GET    /stages/:id
PUT    /stages/:id
DELETE /stages/:id
```

**Estimativa:** 0.5h

---

## Task 3.6: Rotas - Opportunity
**Arquivo:** `backend/src/routes/opportunityRoutes.ts`

**Rotas:**
```
GET    /opportunities
GET    /opportunities/:id
POST   /opportunities
PUT    /opportunities/:id
PUT    /opportunities/:id/stage
DELETE /opportunities/:id
GET    /opportunities/:id/history
```

**Estimativa:** 1h

---

## Task 3.7: Registrar Rotas no Index
**Arquivo:** `backend/src/routes/index.ts`

**Estimativa:** 0.5h

---

# FASE 4: BACKEND - INTEGRAÇÃO COM ORDERS
**Prioridade: ALTA** | **Estimativa Total: 6h**

---

## Task 4.1: Hook - Auto-criar Oportunidade ao criar Order
**Arquivo:** `backend/src/services/OrderService/CreateOrderService.ts`

**Modificação:**
- Após criar Order, chamar CreateOpportunityFromOrderService
- Criar apenas se existir pipeline type='orders' ativo

**Estimativa:** 1.5h

---

## Task 4.2: Hook - Sync Oportunidade ao atualizar Order
**Arquivo:** `backend/src/services/OrderService/UpdateOrderStatusService.ts`

**Modificação:**
- Ao mudar status do Order, chamar SyncOpportunityWithOrderService
- Mover oportunidade para estágio correspondente

**Estimativa:** 2h

---

## Task 4.3: Seed - Pipeline padrão de Pedidos
**Arquivo:** `backend/src/database/seeds/XXXXXX-create-default-order-pipeline.ts`

**Funcionalidade:**
- Criar pipeline padrão para acompanhamento de pedidos
- Estágios: Novo Pedido → Confirmado → Em Preparo → Enviado → Entregue → Cancelado
- Marcar como isDefault para type='orders'

**Estimativa:** 1h

---

## Task 4.4: Evitar Redundância - Verificações
**Arquivo:** Múltiplos

**Verificações:**
- Não duplicar oportunidade se Order já tem uma vinculada
- Não mover oportunidade se já está no estágio correto
- Log de operações para debug

**Estimativa:** 1.5h

---

# FASE 5: BACKEND - PERMISSÕES E WEBSOCKET
**Prioridade: ALTA** | **Estimativa Total: 4h**

---

## Task 5.1: Middleware de Verificação de Plano
**Arquivo:** `backend/src/middleware/checkPipelineAccess.ts`

**Funcionalidades:**
- Verificar se plano da empresa tem usePipeline = true
- Verificar se usuário tem allowPipeline = 'enabled'
- Verificar limite de pipelines

**Estimativa:** 1.5h

---

## Task 5.2: Aplicar Middleware nas Rotas
**Arquivo:** `backend/src/routes/pipelineRoutes.ts` e relacionados

**Estimativa:** 0.5h

---

## Task 5.3: Eventos WebSocket
**Arquivo:** `backend/src/libs/socket.ts`

**Eventos:**
```typescript
`company-${companyId}-pipeline` → { action: 'create'|'update'|'delete', data }
`company-${companyId}-pipelineStage` → { action: 'create'|'update'|'delete'|'reorder', data }
`company-${companyId}-opportunity` → { action: 'create'|'update'|'delete'|'move', data }
```

**Estimativa:** 2h

---

# FASE 6: FRONTEND - ESTRUTURA BASE
**Prioridade: CRÍTICA** | **Estimativa Total: 20h**

---

## Task 6.1: Página Principal - Pipeline
**Arquivo:** `frontend/src/pages/Pipeline/index.js`

**Componentes:**
- Header com seletor de pipeline e filtros
- Board Kanban com estágios
- Cards de oportunidades arrastáveis
- Resumo de métricas no topo

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ [Pipeline ▼] [Data Início] [Data Fim] [Ordenar ▼] [+ Nova] │
├─────────────────────────────────────────────────────────────┤
│ 💰 Total: R$ 150.000  │  📊 12 Opps  │  ✅ Taxa: 35%       │
├──────┬──────┬──────┬──────┬──────┬──────────────────────────┤
│Prosp.│Qualif│Propos│Negoc │Ganho │Perdido                   │
│ $20k │ $35k │ $50k │ $30k │ $10k │ $5k                      │
│ ─────│ ─────│ ─────│ ─────│ ─────│ ────                     │
│ Card │ Card │ Card │ Card │ Card │ Card                     │
│ Card │ Card │      │      │      │                          │
└──────┴──────┴──────┴──────┴──────┴──────────────────────────┘
```

**Estimativa:** 6h

---

## Task 6.2: Componente - PipelineBoard
**Arquivo:** `frontend/src/pages/Pipeline/PipelineBoard.js`

**Funcionalidades:**
- Usar @dnd-kit (mesmo do Kanban atual)
- Renderizar colunas (estágios)
- Gerenciar drag-and-drop entre colunas
- Callback onCardMove

**Estimativa:** 3h

---

## Task 6.3: Componente - PipelineColumn
**Arquivo:** `frontend/src/pages/Pipeline/PipelineColumn.js`

**Funcionalidades:**
- Cabeçalho com nome, cor, contador
- Valor total do estágio
- Lista de cards dropável
- Indicador de estágio final (ícone ganho/perdido)

**Estimativa:** 2h

---

## Task 6.4: Componente - PipelineCard
**Arquivo:** `frontend/src/pages/Pipeline/PipelineCard.js`

**Funcionalidades:**
- Avatar do contato
- Título da oportunidade
- Valor formatado em R$
- Data prevista de fechamento
- Badge de prioridade
- Indicador de ticket vinculado
- Indicador de pedido vinculado
- Menu de ações (ver, editar, excluir)

**Design:**
```
┌────────────────────────────────┐
│ [Avatar] Nome do Contato  #123│
│ Título da Oportunidade        │
│ ─────────────────────────────│
│ 💰 R$ 5.000,00                │
│ 📅 Prev: 15/02/2025           │
│ 🏷️ [ALTA] 📦 Pedido #456     │
│ ─────────────────────────────│
│ [Ver Ticket] [Responsável]   │
└────────────────────────────────┘
```

**Estimativa:** 3h

---

## Task 6.5: Componente - OpportunityModal
**Arquivo:** `frontend/src/components/OpportunityModal/index.js`

**Campos:**
- Título (obrigatório)
- Descrição
- Valor (R$)
- Data prevista de fechamento
- Probabilidade (0-100%)
- Prioridade (baixa/média/alta/urgente)
- Origem (whatsapp/site/indicação/outros)
- Pipeline (seletor)
- Estágio (seletor baseado no pipeline)
- Contato (autocomplete)
- Responsável (seletor de usuários)
- Ticket vinculado (opcional)
- Pedido vinculado (opcional, readonly se veio de Order)

**Tabs:**
- Dados Gerais
- Histórico (timeline)

**Estimativa:** 4h

---

## Task 6.6: Componente - PipelineModal
**Arquivo:** `frontend/src/components/PipelineModal/index.js`

**Campos:**
- Nome
- Descrição
- Cor (color picker)
- Tipo (vendas/pedidos/suporte/personalizado)
- Status (ativo/inativo)

**Estimativa:** 2h

---

# FASE 7: FRONTEND - GERENCIAMENTO DE ESTÁGIOS
**Prioridade: ALTA** | **Estimativa Total: 8h**

---

## Task 7.1: Componente - StageManagerModal
**Arquivo:** `frontend/src/components/StageManagerModal/index.js`

**Funcionalidades:**
- Lista de estágios do pipeline
- Drag-and-drop para reordenar
- Botões: adicionar, editar, excluir
- Indicadores visuais (cor, ícones ganho/perdido)

**Estimativa:** 3h

---

## Task 7.2: Componente - StageFormModal
**Arquivo:** `frontend/src/components/StageFormModal/index.js`

**Campos:**
- Nome
- Descrição
- Cor (color picker)
- É estágio final? (checkbox)
- Se final: Ganho ou Perdido?
- Auto-mover quando status do pedido: (select, apenas para pipeline de pedidos)

**Estimativa:** 2h

---

## Task 7.3: Integração - Reordenação de Estágios
**Funcionalidade:**
- Drag-and-drop para reordenar
- Chamar API de reorder
- Atualizar UI otimisticamente

**Estimativa:** 1.5h

---

## Task 7.4: Validações e Feedback
**Funcionalidades:**
- Não permitir excluir estágio com oportunidades (ou oferecer transferência)
- Alertas de confirmação
- Toast de sucesso/erro

**Estimativa:** 1.5h

---

# FASE 8: FRONTEND - INTEGRAÇÃO COM API
**Prioridade: CRÍTICA** | **Estimativa Total: 10h**

---

## Task 8.1: Service - Pipeline API
**Arquivo:** `frontend/src/services/pipelineApi.js`

**Métodos:**
```javascript
list()
show(id)
create(data)
update(id, data)
remove(id)
getStages(id)
createStage(pipelineId, data)
updateStage(stageId, data)
deleteStage(stageId)
reorderStages(pipelineId, order)
getStatistics(id, params)
```

**Estimativa:** 2h

---

## Task 8.2: Service - Opportunity API
**Arquivo:** `frontend/src/services/opportunityApi.js`

**Métodos:**
```javascript
list(params)
show(id)
create(data)
update(id, data)
updateStage(id, stageId)
remove(id)
getHistory(id)
```

**Estimativa:** 1.5h

---

## Task 8.3: Hook - usePipelines
**Arquivo:** `frontend/src/hooks/usePipelines/index.js`

**Funcionalidades:**
- Estado de pipelines
- Loading, error states
- Funções CRUD
- Integração com socket para real-time

**Estimativa:** 2h

---

## Task 8.4: Hook - useOpportunities
**Arquivo:** `frontend/src/hooks/useOpportunities/index.js`

**Funcionalidades:**
- Estado de oportunidades
- Filtros aplicados
- Funções CRUD e move
- Integração com socket para real-time

**Estimativa:** 2h

---

## Task 8.5: Integração Socket - Real-time
**Arquivo:** `frontend/src/pages/Pipeline/index.js`

**Funcionalidades:**
- Escutar eventos do socket
- Atualizar estado automaticamente
- Feedback visual quando outro usuário move card

**Estimativa:** 2.5h

---

# FASE 9: FRONTEND - DASHBOARD E MÉTRICAS
**Prioridade: MÉDIA** | **Estimativa Total: 12h**

---

## Task 9.1: Componente - PipelineDashboard
**Arquivo:** `frontend/src/pages/Pipeline/PipelineDashboard.js`

**Cards de Resumo:**
- Total de Oportunidades
- Valor Total em Aberto
- Valor Ganho (período)
- Taxa de Conversão

**Estimativa:** 2h

---

## Task 9.2: Componente - FunnelChart
**Arquivo:** `frontend/src/components/FunnelChart/index.js`

**Funcionalidades:**
- Gráfico de funil por estágios
- Mostrar quantidade e valor por estágio
- Taxa de conversão entre estágios
- Usar recharts ou similar

**Estimativa:** 3h

---

## Task 9.3: Componente - OpportunityTimeline
**Arquivo:** `frontend/src/components/OpportunityTimeline/index.js`

**Funcionalidades:**
- Mostrar histórico da oportunidade
- Mudanças de estágio
- Alterações de valor
- Quem fez cada ação e quando

**Estimativa:** 2h

---

## Task 9.4: Métricas por Período
**Arquivo:** `frontend/src/pages/Pipeline/PipelineMetrics.js`

**Funcionalidades:**
- Seletor de período
- Gráfico de valor ganho por período
- Gráfico de oportunidades criadas vs fechadas
- Tempo médio por estágio

**Estimativa:** 3h

---

## Task 9.5: Previsão de Receita
**Funcionalidade:**
- Calcular: soma(valor × probabilidade/100)
- Mostrar forecast para período
- Comparar com período anterior

**Estimativa:** 2h

---

# FASE 10: FRONTEND - MENU E NAVEGAÇÃO
**Prioridade: ALTA** | **Estimativa Total: 3h**

---

## Task 10.1: Adicionar Pipeline no Menu Lateral
**Arquivo:** `frontend/src/layout/MainListItems.js`

**Modificações:**
- Adicionar item "Pipeline" com ícone
- Submenu: Vendas, Pedidos (ou lista de pipelines)
- Verificar permissão do usuário (allowPipeline)

**Estimativa:** 1.5h

---

## Task 10.2: Rotas do Pipeline
**Arquivo:** `frontend/src/routes/index.js`

**Novas rotas:**
```
/pipeline → Lista/seleção de pipelines
/pipeline/:id → Board do pipeline específico
/pipeline/:id/dashboard → Dashboard do pipeline
```

**Estimativa:** 1h

---

## Task 10.3: Verificação de Permissão
**Modificar componentes para verificar:**
- Plan.usePipeline
- User.allowPipeline

**Estimativa:** 0.5h

---

# FASE 11: FRONTEND - INTEGRAÇÃO COM MÓDULOS EXISTENTES
**Prioridade: MÉDIA** | **Estimativa Total: 8h**

---

## Task 11.1: Integração - Ticket
**Arquivo:** `frontend/src/pages/TicketsAdvanced/index.js` e relacionados

**Funcionalidades:**
- Botão "Criar Oportunidade" no ticket
- Badge mostrando oportunidade vinculada
- Link para abrir oportunidade

**Estimativa:** 2h

---

## Task 11.2: Integração - Contato
**Arquivo:** `frontend/src/components/ContactDrawer/index.js`

**Funcionalidades:**
- Tab ou seção "Oportunidades"
- Lista de oportunidades do contato
- Botão criar nova oportunidade

**Estimativa:** 2h

---

## Task 11.3: Integração - Pedidos
**Arquivo:** `frontend/src/pages/Orders/index.js`

**Funcionalidades:**
- Coluna "Pipeline" na tabela de pedidos
- Badge do estágio atual
- Link para oportunidade vinculada

**Estimativa:** 2h

---

## Task 11.4: Notificações
**Funcionalidades:**
- Notificar quando oportunidade é atribuída ao usuário
- Notificar quando oportunidade muda de estágio
- Configurável nas preferências

**Estimativa:** 2h

---

# FASE 12: TESTES E DOCUMENTAÇÃO
**Prioridade: ALTA** | **Estimativa Total: 10h**

---

## Task 12.1: Testes Backend - Pipelines e Stages
- CRUD de pipelines
- CRUD de stages
- Reordenação
- Validações

**Estimativa:** 2h

---

## Task 12.2: Testes Backend - Opportunities
- CRUD de oportunidades
- Mudança de estágio
- Histórico automático
- Integração com Orders

**Estimativa:** 3h

---

## Task 12.3: Testes Frontend - Fluxos
- Criar pipeline
- Criar oportunidade
- Drag-and-drop
- Edição e exclusão

**Estimativa:** 2h

---

## Task 12.4: Testes de Integração
- Order → Opportunity automático
- Sync de status
- Real-time via socket

**Estimativa:** 2h

---

## Task 12.5: Documentação
**Arquivo:** `DOCS/GUIA_PIPELINE.md`

**Conteúdo:**
- Como usar o Pipeline
- Configuração de permissões
- Integração com pedidos
- FAQ

**Estimativa:** 1h

---

# 📊 RESUMO DE ESTIMATIVAS

## Por Fase:

| Fase | Descrição | Tasks | Estimativa |
|------|-----------|-------|------------|
| 1 | Backend - Modelos e BD | 10 | 12h |
| 2 | Backend - Services | 20 | 28h |
| 3 | Backend - Controllers/Rotas | 7 | 8h |
| 4 | Backend - Integração Orders | 4 | 6h |
| 5 | Backend - Permissões/Socket | 3 | 4h |
| 6 | Frontend - Estrutura Base | 6 | 20h |
| 7 | Frontend - Gerenciamento Stages | 4 | 8h |
| 8 | Frontend - Integração API | 5 | 10h |
| 9 | Frontend - Dashboard/Métricas | 5 | 12h |
| 10 | Frontend - Menu/Navegação | 3 | 3h |
| 11 | Frontend - Integração Módulos | 4 | 8h |
| 12 | Testes e Documentação | 5 | 10h |

### **TOTAL GERAL: ~129 horas**

**Considerando 8h/dia:**
- **Estimativa: 16 dias úteis (~3.2 semanas)**

---

## 🎯 PRIORIZAÇÃO - FASES DE ENTREGA

### MVP (Minimum Viable Product) - ~75h
**Objetivo:** Pipeline funcional com integração básica

**Inclui:**
- ✅ Fase 1: Modelos (12h)
- ✅ Fase 2: Services principais (20h)
- ✅ Fase 3: Controllers/Rotas (8h)
- ✅ Fase 5: Permissões básicas (3h)
- ✅ Fase 6: Estrutura Base (20h)
- ✅ Fase 8: Integração API (10h)
- ✅ Fase 10: Menu/Navegação (3h)

**Entrega:** ~10 dias úteis

---

### Fase 2 - Integração com Pedidos - ~10h
- ✅ Fase 4: Integração Orders (6h)
- ✅ Fase 11: Parte 3 - Pedidos (2h)

---

### Fase 3 - Dashboard e Métricas - ~20h
- ✅ Fase 9: Dashboard/Métricas (12h)
- ✅ Fase 7: Gerenciamento Stages (8h)

---

### Fase 4 - Integrações e Testes - ~24h
- ✅ Fase 11: Integrações (6h)
- ✅ Fase 12: Testes e Documentação (10h)
- ✅ Ajustes e melhorias (8h)

---

## 🔄 DIAGRAMA DE INTEGRAÇÃO

```
┌─────────────────────────────────────────────────────────────────┐
│                         HELPCHATS V2                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐       ┌─────────────┐       ┌─────────────┐   │
│  │   TICKET    │──────▶│ OPPORTUNITY │◀──────│    ORDER    │   │
│  └─────────────┘       └─────────────┘       └─────────────┘   │
│         │                     │                     │           │
│         │              ┌──────┴──────┐             │           │
│         │              ▼             ▼             │           │
│         │       ┌───────────┐ ┌───────────┐       │           │
│         │       │ PIPELINE  │ │ PIPELINE  │       │           │
│         │       │  VENDAS   │ │  PEDIDOS  │◀──────┘           │
│         │       └───────────┘ └───────────┘                    │
│         │              │             │                          │
│         ▼              ▼             ▼                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                      CONTACT                             │   │
│  │  (Histórico unificado de tickets, opps e pedidos)       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌───────────────┐                                              │
│  │ KANBAN (Tags) │ ← Continua funcionando independentemente    │
│  └───────────────┘                                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## ✅ CHECKLIST FINAL

### Backend:
- [ ] Todas as migrations executadas
- [ ] Todos os models criados e relacionados
- [ ] Todos os services implementados
- [ ] Controllers e rotas funcionando
- [ ] Integração com Orders automatizada
- [ ] WebSocket emitindo eventos
- [ ] Permissões verificadas

### Frontend:
- [ ] Pipeline board com drag-and-drop
- [ ] CRUD de pipelines funcionando
- [ ] CRUD de stages funcionando
- [ ] CRUD de oportunidades funcionando
- [ ] Integração real-time via socket
- [ ] Dashboard com métricas
- [ ] Menu atualizado
- [ ] Permissões verificadas

### Integração:
- [ ] Order cria Opportunity automaticamente
- [ ] Status do Order sincroniza estágio
- [ ] Ticket vinculável à Opportunity
- [ ] Contato mostra histórico de Opportunities

---

**Data de Criação:** 2025-01-XX  
**Baseado em:** Análise do sistema helpchats21-main  
**Status:** Plano aprovado - Aguardando execução

---

## 📝 NOTAS ADICIONAIS

1. **Sobre o Kanban existente:** Mantido 100% funcional, sem alterações. Pipeline é um módulo novo e separado.

2. **Sobre redundância:** A Opportunity vinculada ao Order evita duplicação de dados. O valor, contato e ticket são referenciados, não copiados.

3. **Sobre performance:** Usar lazy loading para histórico. Paginação em listas longas. Índices apropriados no banco.

4. **Sobre escalabilidade:** O design permite múltiplos pipelines por empresa sem limite técnico (apenas comercial via plano).

