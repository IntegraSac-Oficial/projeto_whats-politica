# Documento de Design — Período de Carência de Assinatura

## Visão Geral

Esta feature introduz um período de carência de 5 dias corridos após o vencimento da assinatura (`dueDate`) de um tenant. Durante esse período, o usuário continua com acesso total ao sistema, mas recebe um banner de aviso persistente. Após os 5 dias, o bloqueio total é aplicado, redirecionando o usuário para a página de assinatura com alertas claros e botão de pagamento imediato.

A implementação é predominantemente no frontend, modificando a lógica existente no `AuthGuard`, `HelpChatAuthContext` e `MainLayout`, além de aprimorar a página de assinatura. Não há alterações no modelo de dados do backend, pois o cálculo de carência é derivado do campo `dueDate` já existente na tabela `Company`.

### Decisões de Design

1. **Cálculo no frontend**: O período de carência é calculado no frontend usando `moment.js` (já presente no projeto) a partir do `dueDate` retornado pelo backend. Isso evita alterações no backend e mantém a lógica coesa com o `AuthGuard` existente.
2. **Sem novo campo no banco**: Não é necessário adicionar um campo `gracePeriodDays` na tabela `Company`. O valor de 5 dias é uma constante no código. Se no futuro for necessário configurar por tenant, basta adicionar o campo.
3. **Função utilitária centralizada**: Uma única função `getSubscriptionState()` calcula o estado da assinatura (ativa, carência, bloqueada) e é reutilizada em todos os componentes.
4. **Banner como componente do MainLayout**: O banner de carência é inserido no `MainLayout` acima do `<Outlet />`, garantindo visibilidade em todas as páginas.

## Arquitetura

```mermaid
flowchart TD
    A[Usuário faz login] --> B{dueDate expirada?}
    B -->|Não| C[Acesso normal - sem banner]
    B -->|Sim| D{Dentro dos 5 dias de carência?}
    D -->|Sim| E[Acesso normal + Banner de Carência]
    D -->|Não| F[Bloqueio Total → Página de Assinatura]
    
    E --> G[Banner com dias restantes + link Regularizar]
    F --> H[Alerta de expiração + Botão Pagar Agora]
    H --> I[PaymentModal com fatura pendente]
    I --> J{Pagamento OK?}
    J -->|Sim| K[Webhook atualiza dueDate → Estado normalizado]
    J -->|Não| L[Usuário permanece bloqueado]
```

### Fluxo de Dados

```mermaid
sequenceDiagram
    participant U as Usuário
    participant AG as AuthGuard
    participant ML as MainLayout
    participant SP as Página Assinatura
    participant PM as PaymentModal
    participant BE as Backend/Webhook

    U->>AG: Navega para rota
    AG->>AG: getSubscriptionState(user)
    alt Estado: Carência
        AG->>ML: Permite navegação
        ML->>ML: Exibe GracePeriodBanner
    else Estado: Bloqueado
        AG->>SP: Redireciona para /helpchat/subscription
        SP->>SP: Exibe alerta de expiração
        SP->>PM: Clique em "Pagar agora"
        PM->>BE: Processa pagamento
        BE->>BE: Webhook atualiza dueDate
        BE->>U: Emite evento WebSocket
    end
```

## Componentes e Interfaces

### 1. Módulo Utilitário: `subscriptionUtils.js`

Novo arquivo em `frontend-berry/src/utils/subscriptionUtils.js` contendo a lógica centralizada.

```javascript
// Constante do período de carência
export const GRACE_PERIOD_DAYS = 5;

/**
 * Calcula o estado da assinatura de um usuário.
 * @param {Object} user - Objeto do usuário com company.dueDate
 * @returns {{ status: 'active'|'grace'|'blocked', daysRemaining: number, dueDate: string|null }}
 */
export function getSubscriptionState(user) { ... }

/**
 * Verifica se a empresa é superadmin (companyId === 1).
 * @param {Object} user
 * @returns {boolean}
 */
export function isSuperAdmin(user) { ... }
```

**Retorno de `getSubscriptionState`:**
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `status` | `'active' \| 'grace' \| 'blocked'` | Estado atual da assinatura |
| `daysRemaining` | `number` | Dias restantes de carência (0 se ativa ou bloqueada) |
| `dueDate` | `string \| null` | Data de vencimento formatada DD/MM/YYYY |

### 2. Componente: `GracePeriodBanner`

Novo componente em `frontend-berry/src/ui-component/GracePeriodBanner.jsx`.

```jsx
/**
 * Banner de aviso exibido durante o período de carência.
 * Usa MUI Alert com severity="warning".
 * Inclui botão "Regularizar agora" que navega para /helpchat/subscription.
 * 
 * Props: nenhuma (consome dados via useAuth hook)
 * Visibilidade: apenas quando status === 'grace'
 */
export default function GracePeriodBanner() { ... }
```

### 3. Modificação: `AuthGuard.jsx`

Substituir a função `isSubscriptionExpired()` pelo uso de `getSubscriptionState()`:

- **Estado `active`**: permite navegação normal
- **Estado `grace`**: permite navegação normal (banner é responsabilidade do MainLayout)
- **Estado `blocked`**: redireciona para `/helpchat/subscription` (comportamento atual, mas agora só após 5 dias)

### 4. Modificação: `HelpChatAuthContext.jsx`

Na função `login()`, substituir a verificação `moment().isBefore(dueDate)` por `getSubscriptionState()`:

- **Estado `active` ou `grace`**: `redirectTo: '/helpchat/tickets'`
- **Estado `blocked`**: `redirectTo: '/helpchat/subscription'`

### 5. Modificação: `MainLayout/index.jsx`

Inserir o componente `<GracePeriodBanner />` entre o `<Breadcrumbs />` e o `<Outlet />` dentro do Container.

### 6. Modificação: Página de Assinatura (`subscription/index.jsx`)

Adicionar no topo da página:
- **Alerta de expiração** (`Alert` com `severity="error"`) quando `dueDate` está no passado
  - Durante carência: inclui dias restantes antes do bloqueio
  - Durante bloqueio: informa que o acesso está bloqueado
- **Botão "Pagar agora"** dentro do alerta, que abre o `PaymentModal` com a fatura pendente/vencida mais recente
- **Mensagem de suporte** quando não há faturas pendentes/vencidas


## Modelos de Dados

Não há alterações no modelo de dados. A feature utiliza campos existentes:

### Company (existente)

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | `number` | PK. Quando `id === 1`, é superadmin |
| `dueDate` | `string` | Data de vencimento da assinatura (formato ISO) |

### Invoices (existente)

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | `number` | PK |
| `companyId` | `number` | FK para Company |
| `status` | `string` | `'pending'`, `'paid'`, `'overdue'` |
| `dueDate` | `string` | Data de vencimento da fatura |
| `value` | `number` | Valor da fatura |
| `asaasPaymentId` | `string` | ID do pagamento no Asaas |

### Estado Derivado (novo, apenas em memória no frontend)

```typescript
interface SubscriptionState {
  status: 'active' | 'grace' | 'blocked';
  daysRemaining: number;  // dias restantes de carência (0 se active ou blocked)
  dueDate: string | null; // formatado DD/MM/YYYY
}
```

A lógica de cálculo:
1. Se `companyId === 1` → sempre `{ status: 'active', daysRemaining: 0 }`
2. Se `now <= dueDate` → `{ status: 'active', daysRemaining: 0 }`
3. Se `now > dueDate` e `now <= dueDate + 5 dias` → `{ status: 'grace', daysRemaining: diasRestantes }`
4. Se `now > dueDate + 5 dias` → `{ status: 'blocked', daysRemaining: 0 }`


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Cálculo correto do estado da assinatura

*Para qualquer* usuário com um `companyId` e uma `dueDate`, e para qualquer data atual `now`:
- Se `companyId === 1`, o estado deve ser `'active'` independentemente da `dueDate`
- Se `now <= dueDate`, o estado deve ser `'active'`
- Se `now > dueDate` e `now <= dueDate + 5 dias`, o estado deve ser `'grace'` com `daysRemaining` igual à diferença em dias corridos entre `dueDate + 5` e `now`
- Se `now > dueDate + 5 dias`, o estado deve ser `'blocked'`

**Valida: Requisitos 1.1, 1.2, 1.3, 1.4**

### Propriedade 2: AuthGuard permite ou bloqueia navegação conforme estado

*Para qualquer* usuário e qualquer rota do sistema:
- Se o estado da assinatura é `'active'` ou `'grace'`, o AuthGuard deve permitir a navegação sem redirecionamento
- Se o estado é `'blocked'` e a rota não está em `['/helpchat/subscription', '/login', '/logout']`, o AuthGuard deve redirecionar para `/helpchat/subscription`
- Se o estado é `'blocked'` e a rota está na lista de permitidas, o AuthGuard não deve redirecionar

**Valida: Requisitos 2.1, 2.2**

### Propriedade 3: Redirecionamento pós-login respeita carência

*Para qualquer* usuário que faz login:
- Se o estado da assinatura é `'active'` ou `'grace'`, o redirecionamento pós-login deve ser para `/helpchat/tickets`
- Se o estado é `'blocked'`, o redirecionamento deve ser para `/helpchat/subscription`

**Valida: Requisitos 2.3, 6.1, 6.2**

### Propriedade 4: Banner de carência visível apenas no estado grace

*Para qualquer* estado de assinatura, o `GracePeriodBanner` deve ser visível se e somente se o estado é `'grace'`. Para estados `'active'`, `'blocked'` ou superadmin, o banner não deve ser renderizado.

**Valida: Requisitos 3.1, 3.5, 3.6**

### Propriedade 5: Conteúdo do banner contém data e dias restantes

*Para qualquer* estado de assinatura em carência com uma `dueDate` e `daysRemaining`, a mensagem do banner deve conter a data de vencimento no formato `DD/MM/YYYY` e o número de dias restantes.

**Valida: Requisito 3.2**

### Propriedade 6: Alerta da página de assinatura reflete estado corretamente

*Para qualquer* estado de assinatura:
- Se `'active'`, o alerta de expiração não deve ser exibido
- Se `'grace'`, o alerta deve conter a quantidade de dias restantes antes do bloqueio
- Se `'blocked'`, o alerta deve informar que o acesso está bloqueado

**Valida: Requisitos 4.3, 4.4, 4.5**

### Propriedade 7: Botão "Pagar agora" visível quando há faturas pendentes/vencidas

*Para qualquer* assinatura vencida (estado `'grace'` ou `'blocked'`) e qualquer lista de faturas, o botão "Pagar agora" deve ser visível se e somente se existe pelo menos uma fatura com status `'pending'` ou `'overdue'`.

**Valida: Requisito 5.1**

### Propriedade 8: Seleção da fatura mais recente para pagamento

*Para qualquer* lista de faturas contendo pelo menos uma com status `'pending'` ou `'overdue'`, ao acionar o botão "Pagar agora", a fatura pré-selecionada no PaymentModal deve ser a mais recente (por `dueDate`) entre as pendentes/vencidas.

**Valida: Requisito 5.2**

## Tratamento de Erros

| Cenário | Comportamento |
|---------|---------------|
| `dueDate` é `null` ou `undefined` | `getSubscriptionState` retorna `'active'` (não bloqueia sem data) |
| `user` ou `user.company` é `null` | `getSubscriptionState` retorna `'active'` (não bloqueia sem dados) |
| Falha ao buscar faturas na página de assinatura | Exibe mensagem "Nenhuma fatura encontrada" (comportamento existente) |
| Nenhuma fatura pendente/vencida com assinatura expirada | Exibe mensagem orientando contato com suporte (Requisito 5.3) |
| Falha no pagamento via PaymentModal | Mantém estado atual, PaymentModal exibe erro (comportamento existente) |
| WebSocket desconectado durante pagamento | Usuário pode recarregar a página para atualizar estado (refresh token atualiza dados do user) |

## Estratégia de Testes

### Testes Unitários

Focados em exemplos específicos e edge cases:

1. **`getSubscriptionState()`**:
   - Assinatura ativa (dueDate no futuro) → retorna `'active'`
   - Superadmin com dueDate expirada → retorna `'active'`
   - dueDate null → retorna `'active'`
   - Exatamente no dia do vencimento → retorna `'active'`
   - 1 dia após vencimento → retorna `'grace'` com `daysRemaining: 4`
   - 5 dias após vencimento → retorna `'grace'` com `daysRemaining: 0`
   - 6 dias após vencimento → retorna `'blocked'`

2. **`GracePeriodBanner`**:
   - Renderiza com severity="warning" durante carência
   - Contém botão "Regularizar agora" com link correto
   - Não renderiza quando ativo ou bloqueado

3. **Página de Assinatura**:
   - Alerta com severity="error" quando expirada
   - Botão "Pagar agora" presente com faturas pendentes
   - Mensagem de suporte quando sem faturas pendentes
   - Alerta oculto quando assinatura ativa

4. **Seleção de fatura**:
   - Com múltiplas faturas pendentes, seleciona a mais recente
   - Com mix de pending/overdue, seleciona a mais recente entre ambas

### Testes de Propriedade (Property-Based Testing)

Biblioteca: **fast-check** (já compatível com o ecossistema JavaScript/Jest do projeto)

Configuração: mínimo de 100 iterações por teste.

Cada teste deve ser anotado com comentário referenciando a propriedade do design:

```javascript
// Feature: subscription-grace-period, Property 1: Cálculo correto do estado da assinatura
```

Propriedades a implementar:

1. **Property 1**: Gerar `dueDate` e `now` aleatórios, verificar que `getSubscriptionState` retorna o estado correto conforme as regras de cálculo
2. **Property 2**: Gerar estados e rotas aleatórios, verificar que AuthGuard permite/bloqueia corretamente
3. **Property 3**: Gerar estados aleatórios, verificar redirecionamento pós-login correto
4. **Property 4**: Gerar estados aleatórios, verificar visibilidade do banner
5. **Property 5**: Gerar estados de carência com datas aleatórias, verificar conteúdo do banner
6. **Property 6**: Gerar estados aleatórios, verificar conteúdo do alerta na página de assinatura
7. **Property 7**: Gerar listas de faturas com status aleatórios e estados de assinatura, verificar visibilidade do botão
8. **Property 8**: Gerar listas de faturas com datas aleatórias, verificar que a mais recente pendente/vencida é selecionada
