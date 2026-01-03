# 🚀 Plano de Implementação: Integração Pipeline + Vendas + Catálogo

## 📋 Visão Geral

Este plano visa criar um **fluxo completo e integrado de vendas** que conecta:
```
Catálogo → Oportunidade → Negociação → Venda/Pedido → Entrega
```

### Pipelines do Sistema
| Pipeline | Tipo | Propósito | Criação |
|----------|------|-----------|---------|
| **Oportunidades** | `leads` | Leads automáticos do catálogo | Automático (fixo) |
| **Vendas** | `sales` | Negociações ativas | Manual ou convertido |
| **Pedidos** | `orders` | Acompanhamento de pedidos | Automático do pedido |

### Fluxo de Conversão
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Catálogo  │────▶│ Oportunidade│────▶│   Venda     │────▶│   Pedido    │
│  (Produto)  │     │   (Lead)    │     │ (Negócio)   │     │  (Entrega)  │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
      │                   │                   │                   │
      │                   │                   │                   │
      ▼                   ▼                   ▼                   ▼
   Enviou            Interesse           Fechou              Status
   produto           registrado          negócio             dinâmico
```

---
image.png
## 📊 Estimativa Total

| Fase | Descrição | Horas Estimadas |
|------|-----------|-----------------|
| Fase 1 | Botão Oportunidade no Ticket | 4-6h |
| Fase 2 | Status Dinâmico de Pedidos | 8-12h |
| Fase 3 | Pipeline de Leads (Catálogo) | 10-14h |
| Fase 4 | Conversão Oportunidade → Venda | 6-8h |
| Fase 5 | Dashboard e Métricas | 8-10h |
| Fase 6 | Indicadores Visuais | 4-6h |
| Fase 7 | Testes e Ajustes | 4-6h |
| **TOTAL** | | **44-62 horas** |

---

## 🔷 FASE 1: Botão "Criar Oportunidade" no Ticket (4-6h)

### Objetivo
Adicionar botão no header do ticket para criar oportunidade rapidamente, visível apenas se:
- Plano tem `usePipeline: true`
- Usuário tem `allowPipeline: "enabled"` OU é admin

### 1.1 Backend - Endpoint otimizado
**Arquivo:** `backend/src/controllers/OpportunityController.ts`

```typescript
// Novo endpoint: POST /opportunities/from-ticket
export const storeFromTicket = async (req: Request, res: Response) => {
  // Criar oportunidade pré-preenchida com dados do ticket
  // - contactId do ticket
  // - ticketId
  // - título sugerido: "Oportunidade - {nome do contato}"
  // - source: "ticket"
}
```

**Estimativa:** 1h

### 1.2 Frontend - Componente do Botão
**Arquivo:** `frontend/src/components/CreateOpportunityFromTicketButton/index.js`

```javascript
// Props: ticket, onSuccess
// Verifica permissões (plan.usePipeline && user.allowPipeline)
// Abre modal simplificado para criar oportunidade
// Pré-preenche: contato, ticket, título
// Permite selecionar pipeline
```

**Estimativa:** 2h

### 1.3 Frontend - Modal Simplificado
**Arquivo:** `frontend/src/components/QuickOpportunityModal/index.js`

```javascript
// Modal compacto com campos essenciais:
// - Título (pré-preenchido)
// - Pipeline (select)
// - Valor estimado (opcional)
// - Observação rápida (opcional)
// Botão "Criar" que cria e redireciona ou mantém no ticket
```

**Estimativa:** 2h

### 1.4 Frontend - Integração no Header
**Arquivo:** `frontend/src/components/TicketActionButtonsCustom/index.js`

```javascript
// Adicionar botão TrendingUp (ícone) ao lado do X
// Tooltip: "Criar Oportunidade"
// Cor: tema primário
// Verificar permissões antes de renderizar
```

**Estimativa:** 1h

---

## 🔷 FASE 2: Status Dinâmico de Pedidos (8-12h)

### Objetivo
Os status de pedido são definidos pelos estágios do pipeline de pedidos, não mais fixos.

### 2.1 Backend - Migração do Modelo Order
**Arquivo:** `backend/src/database/migrations/XXXXXX-update-order-status-system.ts`

```typescript
// Alterar coluna status para aceitar qualquer valor
// Adicionar coluna stageId (FK para PipelineStage)
// Adicionar coluna pipelineId (FK para Pipeline)
// Manter status como texto para retrocompatibilidade
```

**Estimativa:** 2h

### 2.2 Backend - Atualizar Modelo Order
**Arquivo:** `backend/src/models/Order.ts`

```typescript
// Adicionar relacionamentos:
// @ForeignKey(() => PipelineStage) stageId
// @ForeignKey(() => Pipeline) pipelineId
// @BelongsTo(() => PipelineStage) stage
// @BelongsTo(() => Pipeline) pipeline
```

**Estimativa:** 1h

### 2.3 Backend - Atualizar PipelineStage
**Arquivo:** `backend/src/models/PipelineStage.ts`

```typescript
// Já tem autoMoveOnOrderStatus
// Adicionar: isDefaultForNewOrders (boolean) - estágio inicial
// Adicionar: orderStatusLabel (string) - label para exibição
```

**Estimativa:** 1h

### 2.4 Backend - CreateOrderService
**Arquivo:** `backend/src/services/OrderService/CreateOrderService.ts`

```typescript
// Ao criar pedido:
// 1. Buscar pipeline de pedidos (type: 'orders')
// 2. Buscar estágio inicial (isDefaultForNewOrders ou order: 0)
// 3. Definir pipelineId e stageId no pedido
// 4. Status = nome do estágio ou orderStatusLabel
```

**Estimativa:** 2h

### 2.5 Backend - UpdateOrderStageService (NOVO)
**Arquivo:** `backend/src/services/OrderService/UpdateOrderStageService.ts`

```typescript
// Novo service para mover pedido entre estágios
// Valida se estágio pertence ao pipeline de pedidos
// Atualiza status do pedido
// Sincroniza com oportunidade vinculada
// Registra no histórico
```

**Estimativa:** 2h

### 2.6 Frontend - Página de Pedidos
**Arquivo:** `frontend/src/pages/Orders/index.js`

```javascript
// Exibir status como badge colorido (cor do estágio)
// Permitir arrastar pedido entre colunas (kanban de pedidos)
// Ou: dropdown para mudar estágio
```

**Estimativa:** 2h

### 2.7 Frontend - Sincronização Visual
**Arquivo:** `frontend/src/pages/Pipeline/PipelineColumn.js`

```javascript
// Quando pedido muda de estágio:
// - Atualizar card da oportunidade no pipeline
// - Mostrar badge do status do pedido na oportunidade
```

**Estimativa:** 2h

---

## 🔷 FASE 3: Pipeline de Leads do Catálogo (10-14h)

### Objetivo
Criar oportunidade automaticamente quando produto é enviado ao cliente via catálogo.

### 3.1 Backend - Migração Pipeline Leads
**Arquivo:** `backend/src/database/migrations/XXXXXX-create-default-leads-pipeline.ts`

```typescript
// Criar pipeline fixo type: 'leads' para cada empresa
// Estágios padrão:
// 1. "Produto Enviado" (order: 0)
// 2. "Interesse Demonstrado" (order: 1)
// 3. "Em Negociação" (order: 2)
// 4. "Convertido" (order: 3, isWon: true)
// 5. "Sem Interesse" (order: 4, isLost: true)
```

**Estimativa:** 2h

### 3.2 Backend - Modelo OpportunityProduct (NOVO)
**Arquivo:** `backend/src/models/OpportunityProduct.ts`

```typescript
// Vincular produtos à oportunidade
@Table({ tableName: "OpportunityProducts" })
class OpportunityProduct extends Model {
  id: number;
  opportunityId: number; // FK Opportunity
  productId: number;     // FK Product
  quantity: number;
  unitPrice: number;
  sentAt: Date;          // Quando foi enviado
  viewedAt: Date;        // Quando cliente visualizou (se rastreável)
}
```

**Estimativa:** 2h

### 3.3 Backend - CreateOpportunityFromCatalogService (NOVO)
**Arquivo:** `backend/src/services/OpportunityService/CreateOpportunityFromCatalogService.ts`

```typescript
// Chamado quando produto é enviado ao cliente
// Parâmetros: contactId, ticketId, productId, companyId

const CreateOpportunityFromCatalogService = async (data) => {
  // 1. Verificar se já existe oportunidade aberta para este contato no pipeline de leads
  const existingOpp = await Opportunity.findOne({
    where: {
      contactId,
      pipelineId: leadsPipeline.id,
      status: 'open'
    }
  });

  if (existingOpp) {
    // 2a. Adicionar produto à oportunidade existente
    await OpportunityProduct.create({
      opportunityId: existingOpp.id,
      productId,
      quantity: 1,
      unitPrice: product.price,
      sentAt: new Date()
    });
    // Atualizar valor total
    existingOpp.value += product.price;
    await existingOpp.save();
    return existingOpp;
  }

  // 2b. Criar nova oportunidade
  const opportunity = await Opportunity.create({
    title: `Lead - ${contact.name}`,
    contactId,
    ticketId,
    pipelineId: leadsPipeline.id,
    stageId: firstStage.id,
    value: product.price,
    source: 'catalog',
    status: 'open',
    companyId
  });

  // 3. Vincular produto
  await OpportunityProduct.create({...});

  return opportunity;
};
```

**Estimativa:** 3h

### 3.4 Backend - Hook no Envio de Produto
**Arquivo:** `backend/src/services/WbotServices/SendProductService.ts` (ou similar)

```typescript
// Identificar onde produtos são enviados ao cliente
// Adicionar chamada ao CreateOpportunityFromCatalogService
// Apenas se plan.usePipeline === true
```

**Estimativa:** 2h

### 3.5 Frontend - Indicador de Oportunidade no Chat
**Arquivo:** `frontend/src/components/MessagesList/MessageItem.js`

```javascript
// Quando mensagem é de produto:
// Mostrar badge "Lead criado" ou "Adicionado ao lead"
// Link para abrir oportunidade
```

**Estimativa:** 2h

### 3.6 Frontend - Visualização de Produtos na Oportunidade
**Arquivo:** `frontend/src/pages/Pipeline/OpportunityModal.js`

```javascript
// Nova aba "Produtos de Interesse"
// Lista produtos enviados com:
// - Imagem, nome, preço
// - Data de envio
// - Quantidade sugerida
// Valor total calculado
```

**Estimativa:** 3h

---

## 🔷 FASE 4: Conversão Oportunidade → Venda (6-8h)

### Objetivo
Quando oportunidade é convertida (won), criar pedido automaticamente ou vincular a existente.

### 4.1 Backend - ConvertOpportunityToOrderService (NOVO)
**Arquivo:** `backend/src/services/OpportunityService/ConvertOpportunityToOrderService.ts`

```typescript
const ConvertOpportunityToOrderService = async (data) => {
  const { opportunityId, companyId, userId } = data;

  // 1. Buscar oportunidade com produtos
  const opportunity = await Opportunity.findOne({
    where: { id: opportunityId, companyId },
    include: [OpportunityProduct, Contact]
  });

  // 2. Verificar se já tem pedido vinculado
  if (opportunity.orderId) {
    throw new AppError("Oportunidade já possui pedido vinculado");
  }

  // 3. Criar pedido
  const order = await Order.create({
    contactId: opportunity.contactId,
    ticketId: opportunity.ticketId,
    userId,
    companyId,
    total: opportunity.value,
    notes: `Convertido da oportunidade #${opportunity.id}`
  });

  // 4. Criar itens do pedido a partir dos produtos de interesse
  for (const oppProduct of opportunity.opportunityProducts) {
    await OrderItem.create({
      orderId: order.id,
      productId: oppProduct.productId,
      productName: oppProduct.product.name,
      quantity: oppProduct.quantity,
      unitPrice: oppProduct.unitPrice,
      totalPrice: oppProduct.quantity * oppProduct.unitPrice
    });
  }

  // 5. Atualizar oportunidade
  opportunity.orderId = order.id;
  opportunity.status = 'won';
  opportunity.closedAt = new Date();
  await opportunity.save();

  // 6. Mover oportunidade para pipeline de pedidos
  // (Opcional: criar nova oportunidade no pipeline de pedidos)

  return { opportunity, order };
};
```

**Estimativa:** 3h

### 4.2 Backend - Detectar Duplicação
**Arquivo:** `backend/src/services/OpportunityService/CreateOpportunityFromOrderService.ts`

```typescript
// ATUALIZAR para verificar se oportunidade já existe no pipeline de leads
// Se existir: vincular e mover para pipeline de pedidos
// Se não: criar nova (comportamento atual)

// Adicionar lógica:
const leadOpportunity = await Opportunity.findOne({
  where: {
    contactId: order.contactId,
    companyId,
    status: 'open',
    source: 'catalog' // ou verificar pelo pipeline type: 'leads'
  }
});

if (leadOpportunity) {
  // Vincular pedido à oportunidade existente
  leadOpportunity.orderId = order.id;
  leadOpportunity.status = 'won';
  // Mover para pipeline de pedidos ou manter e criar vinculação
}
```

**Estimativa:** 2h

### 4.3 Frontend - Botão "Converter em Venda"
**Arquivo:** `frontend/src/pages/Pipeline/OpportunityModal.js`

```javascript
// Na aba de informações ou ações:
// Botão "Converter em Venda" (só aparece se status === 'open')
// Abre confirmação com resumo:
// - Produtos de interesse
// - Valor total
// - Opção de ajustar antes de criar pedido
// Cria pedido e atualiza oportunidade
```

**Estimativa:** 2h

### 4.4 Frontend - Indicador de Origem
**Arquivo:** `frontend/src/pages/Pipeline/PipelineCard.js`

```javascript
// Badge mostrando origem da oportunidade:
// 🎯 Ticket
// 📦 Catálogo
// 🛒 Pedido
// ✋ Manual
```

**Estimativa:** 1h

---

## 🔷 FASE 5: Dashboard e Métricas (8-10h)

### Objetivo
Criar dashboard com métricas de conversão do funil completo.

### 5.1 Backend - PipelineStatisticsService (ATUALIZAR)
**Arquivo:** `backend/src/services/StatisticsService/PipelineStatisticsService.ts`

```typescript
// Adicionar métricas:
return {
  // Existentes...
  
  // Novas métricas de conversão
  conversionRates: {
    catalogToLead: percentage,      // Produtos enviados que viraram leads
    leadToSale: percentage,         // Leads que viraram vendas
    saleToOrder: percentage,        // Vendas que geraram pedidos
    orderToDelivered: percentage,   // Pedidos entregues
  },
  
  // Funil completo
  funnel: {
    productsent: count,
    leads: count,
    negotiations: count,
    sales: count,
    orders: count,
    delivered: count,
  },
  
  // Tempo médio entre etapas
  averageTime: {
    leadToSale: days,
    saleToOrder: days,
    orderToDelivery: days,
  },
  
  // Por vendedor
  byUser: [{
    userId,
    userName,
    leads,
    sales,
    revenue,
    conversionRate
  }]
};
```

**Estimativa:** 4h

### 5.2 Frontend - Dashboard Integrado
**Arquivo:** `frontend/src/pages/Pipeline/PipelineDashboard.js` (ATUALIZAR)

```javascript
// Adicionar seções:

// 1. Funil Visual
<FunnelChart data={funnel} />

// 2. Taxas de Conversão
<ConversionRatesCard rates={conversionRates} />

// 3. Tempo Médio por Etapa
<AverageTimeChart times={averageTime} />

// 4. Ranking de Vendedores
<SalesLeaderboard users={byUser} />

// 5. Comparativo de Períodos
<PeriodComparison current={current} previous={previous} />
```

**Estimativa:** 4h

### 5.3 Frontend - Relatório Exportável
**Arquivo:** `frontend/src/pages/Pipeline/PipelineReport.js` (NOVO)

```javascript
// Gerar relatório em PDF/Excel com:
// - Resumo do período
// - Gráficos de conversão
// - Lista de oportunidades
// - Performance por vendedor
```

**Estimativa:** 2h

---

## 🔷 FASE 6: Indicadores Visuais (4-6h)

### Objetivo
Mostrar informações relevantes de integração em toda a interface.

### 6.1 Frontend - Badge no Ticket
**Arquivo:** `frontend/src/components/TicketListItem/index.js`

```javascript
// Mostrar badges:
// 💰 Tem oportunidade ativa
// 📦 Tem pedido
// ✅ Oportunidade ganha
// ❌ Oportunidade perdida
```

**Estimativa:** 1h

### 6.2 Frontend - Badge na Oportunidade
**Arquivo:** `frontend/src/pages/Pipeline/PipelineCard.js`

```javascript
// Mostrar badges:
// 🎫 Ticket #{id}
// 📦 Pedido #{orderNumber}
// 🏷️ Produtos: X
// Clicar abre o item relacionado
```

**Estimativa:** 1h

### 6.3 Frontend - Drawer de Contexto
**Arquivo:** `frontend/src/components/OpportunityContextDrawer/index.js` (NOVO)

```javascript
// Drawer lateral que mostra:
// - Timeline unificada (ticket + oportunidade + pedido)
// - Todas as interações do cliente
// - Produtos de interesse
// - Histórico de valores
```

**Estimativa:** 3h

### 6.4 Frontend - Quick Actions
**Arquivo:** `frontend/src/components/QuickActionsMenu/index.js` (NOVO)

```javascript
// Menu flutuante com ações rápidas:
// - Ver ticket relacionado
// - Ver pedido relacionado
// - Enviar mensagem ao cliente
// - Agendar follow-up
```

**Estimativa:** 1h

---

## 🔷 FASE 7: Testes e Ajustes (4-6h)

### 7.1 Testes de Integração
- [ ] Criar oportunidade do ticket
- [ ] Criar lead do catálogo
- [ ] Converter lead em venda
- [ ] Criar pedido da venda
- [ ] Sincronizar status do pedido
- [ ] Métricas calculadas corretamente

### 7.2 Testes de Performance
- [ ] Muitos produtos no catálogo
- [ ] Muitas oportunidades no pipeline
- [ ] Dashboard com grande volume de dados

### 7.3 Ajustes Finos
- [ ] UX/UI feedback
- [ ] Mensagens de erro
- [ ] Traduções
- [ ] Responsividade

---

## 📝 Ordem de Implementação Recomendada

```
SEMANA 1:
├── Fase 1: Botão Oportunidade no Ticket (PRIORIDADE ALTA)
└── Fase 6.1-6.2: Badges básicos

SEMANA 2:
├── Fase 2: Status Dinâmico de Pedidos
└── Fase 4.2: Detectar duplicação

SEMANA 3:
├── Fase 3: Pipeline de Leads do Catálogo
└── Fase 4.1: Conversão Oportunidade → Venda

SEMANA 4:
├── Fase 5: Dashboard e Métricas
├── Fase 6.3-6.4: Drawer e Quick Actions
└── Fase 7: Testes e Ajustes
```

---

## 🔧 Alterações no Banco de Dados

### Novas Tabelas
1. `OpportunityProducts` - Produtos vinculados a oportunidades

### Alterações em Tabelas Existentes
1. `Orders` - Adicionar `stageId`, `pipelineId`
2. `PipelineStages` - Adicionar `isDefaultForNewOrders`, `orderStatusLabel`
3. `Pipelines` - Novo type: `leads`

### Migrations Necessárias
1. `XXXXXX-create-opportunity-products.ts`
2. `XXXXXX-add-stage-to-orders.ts`
3. `XXXXXX-add-order-fields-to-stages.ts`
4. `XXXXXX-create-default-leads-pipeline.ts`

---

## 📋 Checklist de Implementação

### Fase 1 - Botão Oportunidade no Ticket
- [ ] 1.1 Backend - Endpoint `/opportunities/from-ticket`
- [ ] 1.2 Frontend - Componente `CreateOpportunityFromTicketButton`
- [ ] 1.3 Frontend - `QuickOpportunityModal`
- [ ] 1.4 Frontend - Integração no `TicketActionButtonsCustom`

### Fase 2 - Status Dinâmico de Pedidos
- [ ] 2.1 Backend - Migration Order
- [ ] 2.2 Backend - Modelo Order
- [ ] 2.3 Backend - Modelo PipelineStage
- [ ] 2.4 Backend - CreateOrderService
- [ ] 2.5 Backend - UpdateOrderStageService
- [ ] 2.6 Frontend - Página de Pedidos
- [ ] 2.7 Frontend - Sincronização Visual

### Fase 3 - Pipeline de Leads
- [ ] 3.1 Backend - Migration Pipeline Leads
- [ ] 3.2 Backend - Modelo OpportunityProduct
- [ ] 3.3 Backend - CreateOpportunityFromCatalogService
- [ ] 3.4 Backend - Hook no Envio de Produto
- [ ] 3.5 Frontend - Indicador no Chat
- [ ] 3.6 Frontend - Produtos na Oportunidade

### Fase 4 - Conversão
- [ ] 4.1 Backend - ConvertOpportunityToOrderService
- [ ] 4.2 Backend - Detectar Duplicação
- [ ] 4.3 Frontend - Botão Converter
- [ ] 4.4 Frontend - Indicador de Origem

### Fase 5 - Dashboard
- [ ] 5.1 Backend - Métricas expandidas
- [ ] 5.2 Frontend - Dashboard integrado
- [ ] 5.3 Frontend - Relatório exportável

### Fase 6 - Indicadores Visuais
- [ ] 6.1 Frontend - Badge no Ticket
- [ ] 6.2 Frontend - Badge na Oportunidade
- [ ] 6.3 Frontend - Drawer de Contexto
- [ ] 6.4 Frontend - Quick Actions

### Fase 7 - Testes
- [ ] 7.1 Testes de integração
- [ ] 7.2 Testes de performance
- [ ] 7.3 Ajustes finais

---

## 🎯 Benefícios Esperados

1. **Automação Completa**: Lead criado automaticamente do catálogo
2. **Sem Duplicação**: Sistema identifica e vincula oportunidades existentes
3. **Visibilidade Total**: Dashboard com funil completo de conversão
4. **Flexibilidade**: Status de pedidos customizáveis por empresa
5. **Produtividade**: Botão rápido para criar oportunidade do ticket
6. **Rastreabilidade**: Histórico completo do lead ao pedido entregue

---

*Documento criado em: Janeiro/2026*
*Versão: 1.0*

