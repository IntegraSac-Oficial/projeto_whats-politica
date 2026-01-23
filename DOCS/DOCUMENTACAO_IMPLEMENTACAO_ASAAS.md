# Documentação de Implementação - Asaas como Método de Pagamento

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Análise da Situação Atual](#análise-da-situação-atual)
3. [Objetivos da Implementação](#objetivos-da-implementação)
4. [Arquitetura Proposta](#arquitetura-proposta)
5. [Plano de Implementação](#plano-de-implementação)
6. [Tasks Detalhadas](#tasks-detalhadas)
7. [Dificuldades e Desafios](#dificuldades-e-desafios)
8. [Comparação: Gerencianet vs Asaas](#comparação-gerencianet-vs-asaas)
9. [Considerações Técnicas](#considerações-técnicas)

---

## 1. Visão Geral

### 1.1 Contexto

O sistema atual possui integração com **Gerencianet** para processamento de pagamentos via PIX. A implementação do **Asaas** como método de pagamento adicional visa:

- Oferecer mais opções de pagamento aos clientes
- Implementar um sistema de pagamento mais robusto com assinaturas recorrentes
- Melhorar a experiência do usuário com área financeira dedicada
- Implementar bloqueio automático após 3 dias de vencimento

### 1.2 Escopo

Esta documentação detalha a implementação completa do Asaas, incluindo:
- Backend: Serviços, controllers, rotas e webhooks
- Frontend: Página financeira, componentes de pagamento, bloqueio de acesso
- Integração: API Asaas, webhooks, geração de QR Code PIX
- Segurança: Validações, autenticação, controle de acesso

---

## 2. Análise da Situação Atual

### 2.1 Sistema de Pagamento Atual (Gerencianet)

**Funcionalidades Existentes:**
- ✅ Criação de cobrança PIX imediata
- ✅ Geração de QR Code para pagamento
- ✅ Webhook para confirmação de pagamento
- ✅ Renovação automática de assinatura (+30 dias) após pagamento
- ✅ Atualização de status de fatura

**Limitações:**
- ❌ Não há cobrança automática recorrente
- ❌ Não há bloqueio automático após vencimento
- ❌ Interface financeira básica (apenas lista de faturas)
- ❌ Menu financeiro está comentado no código

### 2.2 Estrutura Atual do Frontend

**Página Financeiro (`/financeiro`):**
- Existe mas é básica
- Apenas lista faturas
- Botão "PAGAR" abre link externo (`invoice.linkInvoice`)
- Não há geração de QR Code na interface

**Menu:**
- Item "Financeiro" está **comentado** no `MainListItems.js` (linhas 939-949)
- Não há acesso fácil à área financeira

**Controle de Vencimento:**
- Verificação no `SessionController.ts` (linha 63)
- Bloqueia acesso se `dueDate <= currentDate`
- Redireciona para página de expiração (se existir)

### 2.3 Estrutura Atual do Backend

**SubscriptionController (Gerencianet):**
- `createSubscription`: Cria cobrança PIX
- `webhook`: Processa pagamentos recebidos
- `createWebhook`: Configura webhook na Gerencianet

**Modelos:**
- `Company`: Armazena `dueDate`, `planId`, `paymentMethod`
- `Invoices`: Armazena faturas com status, valor, vencimento
- `Plan`: Define planos e valores

### 2.4 Código Existente de Asaas

**Encontrado em outros projetos:**
- `Flow-Docker/backend/src/services/AsaasService/`:
  - `CreateCustomer.ts`: Cria cliente no Asaas
  - `CreateSignature.ts`: Cria assinatura recorrente
  - `FindCustomer.ts`: Busca cliente
  - `UpdateSignature.ts`: Atualiza assinatura
  - `GetInvoices.ts`: Busca faturas
  - `TokenrizeCard.ts`: Tokeniza cartão de crédito

**No projeto atual:**
- Asaas está integrado apenas no **FlowBuilder** (automações)
- Não está implementado para pagamentos de assinatura
- Existe tipo `IAsaasNode` em `FlowbuilderNodes.ts`

---

## 3. Objetivos da Implementação

### 3.1 Funcionalidades Principais

1. **Área Financeira Completa**
   - Menu "Financeiro" ativo e acessível
   - Dashboard com informações de assinatura
   - Lista de faturas com status
   - Histórico de pagamentos

2. **Geração de QR Code PIX**
   - Botão para gerar QR Code na interface
   - Exibição do QR Code para pagamento
   - Cópia de código PIX (chave)

3. **Controle de Acesso por Vencimento**
   - Verificação diária de vencimento
   - Bloqueio automático após 3 dias de vencimento
   - Tela de bloqueio mostrando apenas opção de pagamento
   - Redirecionamento automático para área de pagamento

4. **Integração Asaas Completa**
   - Criação de cliente no Asaas
   - Criação de assinatura recorrente
   - Geração de cobranças automáticas
   - Webhook para confirmação de pagamentos
   - Sincronização de status

### 3.2 Requisitos Não-Funcionais

- **Performance**: Resposta de API < 2s
- **Segurança**: Validação de webhooks, sanitização de dados
- **UX**: Interface intuitiva e responsiva
- **Confiabilidade**: Tratamento de erros robusto
- **Manutenibilidade**: Código documentado e testável

---

## 4. Arquitetura Proposta

### 4.1 Fluxo de Pagamento com Asaas

```
┌─────────────┐
│   Tenant    │
│  (Cliente)  │
└──────┬──────┘
       │
       │ 1. Acessa /financeiro
       ▼
┌─────────────────────┐
│  Frontend           │
│  - Página Financeiro│
│  - Lista Faturas    │
│  - Botão Pagar      │
└──────┬──────────────┘
       │
       │ 2. POST /asaas/payment/create
       ▼
┌─────────────────────┐
│  Backend Controller │
│  AsaasController    │
└──────┬──────────────┘
       │
       │ 3. Chama AsaasService
       ▼
┌─────────────────────┐
│  AsaasService       │
│  - Cria/Busca       │
│    Customer          │
│  - Cria Payment      │
│  - Gera QR Code      │
└──────┬──────────────┘
       │
       │ 4. API Asaas
       ▼
┌─────────────────────┐
│  API Asaas          │
│  - Cria Payment     │
│  - Retorna QR Code  │
└──────┬──────────────┘
       │
       │ 5. Retorna QR Code
       ▼
┌─────────────────────┐
│  Frontend           │
│  - Exibe QR Code    │
│  - Opção Copiar PIX │
└─────────────────────┘
       │
       │ 6. Cliente paga via PIX
       ▼
┌─────────────────────┐
│  Asaas              │
│  - Processa PIX     │
└──────┬──────────────┘
       │
       │ 7. Webhook POST /asaas/webhook
       ▼
┌─────────────────────┐
│  Backend Webhook    │
│  - Valida pagamento │
│  - Atualiza Invoice │
│  - Renova dueDate   │
│  - Emite Socket.IO  │
└─────────────────────┘
```

### 4.2 Fluxo de Bloqueio por Vencimento

```
┌─────────────────────┐
│  Usuário faz Login  │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│  SessionController  │
│  - Verifica dueDate │
└──────┬──────────────┘
       │
       ├─ dueDate > hoje → Acesso liberado
       │
       ├─ dueDate <= hoje (0-3 dias) → Acesso com aviso
       │
       └─ dueDate <= hoje (>3 dias) → BLOQUEADO
                                        │
                                        ▼
                           ┌─────────────────────┐
                           │  Tela de Bloqueio   │
                           │  - Apenas botão     │
                           │    "Pagar Agora"    │
                           │  - Redireciona para │
                           │    /financeiro      │
                           └─────────────────────┘
```

### 4.3 Estrutura de Pastas Proposta

```
backend/src/
├── config/
│   └── asaas.config.ts          # Configuração Asaas
├── controllers/
│   └── AsaasController.ts       # Controller principal
├── services/
│   └── AsaasService/
│       ├── CreateCustomer.ts    # Criar cliente
│       ├── FindCustomer.ts       # Buscar cliente
│       ├── CreatePayment.ts      # Criar pagamento PIX
│       ├── GetPayment.ts         # Buscar pagamento
│       ├── GetPixQRCode.ts       # Gerar QR Code
│       └── WebhookService.ts    # Processar webhook
├── routes/
│   └── asaasRoutes.ts           # Rotas Asaas
└── middleware/
    └── validateAsaasWebhook.ts  # Validar webhook

frontend/src/
├── pages/
│   └── Financeiro/
│       ├── index.js              # Página principal
│       ├── PaymentModal.js       # Modal de pagamento
│       └── QRCodeDisplay.js      # Exibição QR Code
├── components/
│   ├── PaymentBlocked.js         # Tela de bloqueio
│   └── SubscriptionCard.js       # Card de assinatura
└── hooks/
    └── useAsaasPayment.js        # Hook para pagamentos
```

---

## 5. Plano de Implementação

### 5.1 Fases do Projeto

**FASE 1: Backend - Configuração e Serviços Base** (3-4 dias)
- Configuração Asaas
- Serviços de Customer
- Serviços de Payment
- Rotas básicas

**FASE 2: Backend - Webhook e Integração** (2-3 dias)
- Implementação de webhook
- Validação de webhook
- Atualização de faturas
- Renovação de assinatura

**FASE 3: Frontend - Área Financeira** (3-4 dias)
- Ativar menu Financeiro
- Melhorar página Financeiro
- Componente de pagamento
- Exibição de QR Code

**FASE 4: Frontend - Controle de Acesso** (2-3 dias)
- Tela de bloqueio
- Lógica de verificação de vencimento
- Redirecionamentos
- Avisos de vencimento

**FASE 5: Testes e Ajustes** (2-3 dias)
- Testes de integração
- Testes de webhook
- Ajustes de UX
- Documentação

**TOTAL ESTIMADO: 12-17 dias úteis**

---

## 6. Tasks Detalhadas

### FASE 1: Backend - Configuração e Serviços Base

#### Task 1.1: Configuração Asaas
**Arquivo:** `backend/src/config/asaas.config.ts`

**Descrição:**
Criar arquivo de configuração do Asaas similar ao `Gn.ts` do Gerencianet.

**Implementação:**
```typescript
interface AsaasConfig {
  sandbox: boolean;
  apiKey: string;
  baseUrl: string;
  webhookToken?: string;
}

const asaasConfig: AsaasConfig = {
  sandbox: process.env.ASAAS_SANDBOX === "true",
  apiKey: process.env.ASAAS_API_KEY as string,
  baseUrl: process.env.ASAAS_SANDBOX === "true" 
    ? "https://sandbox.asaas.com/api/v3"
    : "https://www.asaas.com/api/v3",
  webhookToken: process.env.ASAAS_WEBHOOK_TOKEN
};

export default asaasConfig;
```

**Variáveis de Ambiente:**
- `ASAAS_SANDBOX=true/false`
- `ASAAS_API_KEY=seu_token_asaas`
- `ASAAS_WEBHOOK_TOKEN=token_seguro_webhook`

**Dependências:**
- Nenhuma

**Estimativa:** 1 hora

---

#### Task 1.2: Serviço CreateCustomer
**Arquivo:** `backend/src/services/AsaasService/CreateCustomer.ts`

**Descrição:**
Criar serviço para criar ou buscar cliente no Asaas.

**Implementação:**
- Buscar cliente existente por CPF/CNPJ
- Se não existir, criar novo cliente
- Retornar ID do cliente

**Dependências:**
- Task 1.1 (Configuração)

**Estimativa:** 2-3 horas

---

#### Task 1.3: Serviço CreatePayment
**Arquivo:** `backend/src/services/AsaasService/CreatePayment.ts`

**Descrição:**
Criar serviço para gerar pagamento PIX no Asaas.

**Funcionalidades:**
- Criar pagamento PIX
- Associar à fatura (Invoice)
- Retornar dados do pagamento incluindo QR Code

**Dependências:**
- Task 1.2 (CreateCustomer)

**Estimativa:** 3-4 horas

---

#### Task 1.4: Serviço GetPixQRCode
**Arquivo:** `backend/src/services/AsaasService/GetPixQRCode.ts`

**Descrição:**
Buscar QR Code de um pagamento existente.

**Dependências:**
- Task 1.3 (CreatePayment)

**Estimativa:** 1-2 horas

---

#### Task 1.5: Controller AsaasController
**Arquivo:** `backend/src/controllers/AsaasController.ts`

**Descrição:**
Criar controller com endpoints:
- `POST /asaas/payment/create` - Criar pagamento
- `GET /asaas/payment/:id` - Buscar pagamento
- `GET /asaas/payment/:id/qrcode` - Buscar QR Code

**Dependências:**
- Tasks 1.2, 1.3, 1.4

**Estimativa:** 2-3 horas

---

#### Task 1.6: Rotas Asaas
**Arquivo:** `backend/src/routes/asaasRoutes.ts`

**Descrição:**
Criar arquivo de rotas e registrar no `routes/index.ts`.

**Dependências:**
- Task 1.5 (Controller)

**Estimativa:** 1 hora

---

### FASE 2: Backend - Webhook e Integração

#### Task 2.1: Serviço WebhookService
**Arquivo:** `backend/src/services/AsaasService/WebhookService.ts`

**Descrição:**
Processar webhooks do Asaas.

**Eventos a processar:**
- `PAYMENT_CONFIRMED` - Pagamento confirmado
- `PAYMENT_RECEIVED` - Pagamento recebido
- `PAYMENT_OVERDUE` - Pagamento vencido
- `PAYMENT_DELETED` - Pagamento deletado

**Ações:**
- Atualizar status da Invoice
- Renovar `dueDate` da Company (+30 dias)
- Emitir evento Socket.IO
- Registrar logs

**Dependências:**
- FASE 1 completa

**Estimativa:** 4-5 horas

---

#### Task 2.2: Middleware de Validação de Webhook
**Arquivo:** `backend/src/middleware/validateAsaasWebhook.ts`

**Descrição:**
Validar assinatura do webhook do Asaas.

**Validações:**
- Verificar token do webhook
- Validar estrutura do payload
- Verificar timestamp (evitar replay attacks)

**Dependências:**
- Task 2.1

**Estimativa:** 2-3 horas

---

#### Task 2.3: Rota de Webhook
**Arquivo:** `backend/src/routes/asaasRoutes.ts` (adicionar)

**Descrição:**
Adicionar rota pública para webhook:
- `POST /asaas/webhook` (sem autenticação, apenas validação de webhook)

**Dependências:**
- Tasks 2.1, 2.2

**Estimativa:** 1 hora

---

#### Task 2.4: Sincronização de Status
**Arquivo:** `backend/src/services/AsaasService/SyncPaymentStatus.ts`

**Descrição:**
Serviço para sincronizar status de pagamentos pendentes.

**Uso:**
- Job/cron para verificar pagamentos pendentes
- Atualizar status local com status do Asaas

**Dependências:**
- Task 2.1

**Estimativa:** 2-3 horas

---

### FASE 3: Frontend - Área Financeira

#### Task 3.1: Ativar Menu Financeiro
**Arquivo:** `frontend/src/layout/MainListItems.js`

**Descrição:**
Descomentar e ativar o item "Financeiro" no menu.

**Código atual (comentado):**
```javascript
{/* <Can
  role={user.profile}
  perform="dashboard:view"
  yes={() =>
    renderMenuItem(
      "/financeiro",
      i18n.t("mainDrawer.listItems.financeiro"),
      <DollarSign className="hero-icon" />
    )
  }
/> */}
```

**Ação:**
- Descomentar código
- Verificar permissões
- Testar navegação

**Dependências:**
- Nenhuma

**Estimativa:** 30 minutos

---

#### Task 3.2: Melhorar Página Financeiro
**Arquivo:** `frontend/src/pages/Financeiro/index.js`

**Descrição:**
Aprimorar a página financeira com:
- Card de resumo da assinatura
- Informações do plano atual
- Data de vencimento destacada
- Status da assinatura (ativa/vencida/vencendo)
- Lista de faturas melhorada

**Componentes a adicionar:**
- `SubscriptionCard.js` - Card de assinatura
- Melhorias na tabela de faturas
- Filtros e busca

**Dependências:**
- Task 3.1

**Estimativa:** 4-5 horas

---

#### Task 3.3: Componente PaymentModal
**Arquivo:** `frontend/src/pages/Financeiro/PaymentModal.js`

**Descrição:**
Modal para processar pagamento:
- Seleção de fatura
- Botão "Gerar QR Code PIX"
- Loading states
- Tratamento de erros

**Dependências:**
- Task 3.2

**Estimativa:** 3-4 horas

---

#### Task 3.4: Componente QRCodeDisplay
**Arquivo:** `frontend/src/pages/Financeiro/QRCodeDisplay.js`

**Descrição:**
Componente para exibir QR Code:
- Renderizar QR Code (biblioteca: `qrcode.react` ou similar)
- Botão "Copiar código PIX"
- Instruções de pagamento
- Contador de expiração (se aplicável)

**Dependências:**
- Task 3.3

**Estimativa:** 2-3 horas

---

#### Task 3.5: Hook useAsaasPayment
**Arquivo:** `frontend/src/hooks/useAsaasPayment.js`

**Descrição:**
Hook customizado para gerenciar pagamentos:
- `createPayment(invoiceId)` - Criar pagamento
- `getQRCode(paymentId)` - Buscar QR Code
- `checkPaymentStatus(paymentId)` - Verificar status
- Estados de loading e error

**Dependências:**
- Nenhuma (pode ser desenvolvido em paralelo)

**Estimativa:** 2-3 horas

---

### FASE 4: Frontend - Controle de Acesso

#### Task 4.1: Componente PaymentBlocked
**Arquivo:** `frontend/src/components/PaymentBlocked.js`

**Descrição:**
Tela de bloqueio quando assinatura vencida > 3 dias:
- Mensagem explicativa
- Botão "Pagar Agora" (redireciona para /financeiro)
- Informações de contato (opcional)
- Design que não permite navegação

**Dependências:**
- Nenhuma

**Estimativa:** 2-3 horas

---

#### Task 4.2: Lógica de Verificação de Vencimento
**Arquivo:** `frontend/src/hooks/useAuth.js` ou novo hook

**Descrição:**
Implementar lógica:
- Verificar `company.dueDate` no login/refresh
- Calcular dias desde vencimento
- Se > 3 dias: redirecionar para `/payment-blocked`
- Se <= 3 dias: mostrar aviso mas permitir acesso
- Se não vencido: acesso normal

**Dependências:**
- Task 4.1

**Estimativa:** 3-4 horas

---

#### Task 4.3: Middleware de Rota Protegida
**Arquivo:** `frontend/src/routes/Route.js` ou novo componente

**Descrição:**
Criar componente `ProtectedRoute` que:
- Verifica vencimento antes de renderizar rota
- Redireciona para `/payment-blocked` se necessário
- Aplica a todas as rotas exceto `/financeiro` e `/payment-blocked`

**Dependências:**
- Task 4.2

**Estimativa:** 2-3 horas

---

#### Task 4.4: Avisos de Vencimento
**Arquivo:** `frontend/src/components/SubscriptionWarning.js`

**Descrição:**
Componente de aviso quando próximo do vencimento:
- Banner no topo da aplicação
- Mostrar quando faltam <= 5 dias
- Link para área financeira
- Pode ser fechado (mas reaparece)

**Dependências:**
- Nenhuma (pode ser desenvolvido em paralelo)

**Estimativa:** 2 horas

---

### FASE 5: Testes e Ajustes

#### Task 5.1: Testes de Integração Backend
**Descrição:**
- Testar criação de cliente
- Testar criação de pagamento
- Testar webhook (usar ngrok ou similar)
- Testar renovação de assinatura

**Estimativa:** 4-5 horas

---

#### Task 5.2: Testes de Integração Frontend
**Descrição:**
- Testar fluxo completo de pagamento
- Testar exibição de QR Code
- Testar bloqueio após 3 dias
- Testar avisos de vencimento

**Estimativa:** 3-4 horas

---

#### Task 5.3: Ajustes de UX
**Descrição:**
- Melhorar feedback visual
- Ajustar mensagens de erro
- Otimizar loading states
- Testar responsividade

**Estimativa:** 2-3 horas

---

#### Task 5.4: Documentação
**Descrição:**
- Documentar APIs
- Documentar variáveis de ambiente
- Guia de configuração do Asaas
- Troubleshooting

**Estimativa:** 2-3 horas

---

## 7. Dificuldades e Desafios

### 7.1 Dificuldades Técnicas

#### 🔴 ALTA DIFICULDADE

**1. Sincronização de Status de Pagamento**
- **Problema:** Pagamentos podem ser confirmados fora do webhook (ex: cliente verifica manualmente)
- **Solução:** Implementar job periódico que consulta status no Asaas
- **Complexidade:** Média-Alta
- **Risco:** Pagamentos podem ficar pendentes indefinidamente

**2. Tratamento de Webhooks Duplicados**
- **Problema:** Asaas pode enviar webhook múltiplas vezes
- **Solução:** Implementar idempotência (verificar se já processou o evento)
- **Complexidade:** Média
- **Risco:** Renovação duplicada de assinatura

**3. Bloqueio de Acesso sem Quebrar Funcionalidades**
- **Problema:** Bloquear acesso mas permitir pagamento
- **Solução:** Criar rotas públicas específicas para pagamento
- **Complexidade:** Média
- **Risco:** Usuário pode ficar preso na tela de bloqueio

#### 🟡 MÉDIA DIFICULDADE

**4. Gerenciamento de Múltiplos Métodos de Pagamento**
- **Problema:** Sistema terá Gerencianet E Asaas
- **Solução:** Criar abstração/interface comum
- **Complexidade:** Média
- **Risco:** Código duplicado, manutenção difícil

**5. Validação de Webhook Segura**
- **Problema:** Webhooks podem ser falsificados
- **Solução:** Validar assinatura/token do Asaas
- **Complexidade:** Média
- **Risco:** Pagamentos falsos podem ser processados

**6. Exibição de QR Code no Frontend**
- **Problema:** QR Code pode ser grande, precisa de biblioteca
- **Solução:** Usar biblioteca como `qrcode.react` ou `react-qr-code`
- **Complexidade:** Baixa-Média
- **Risco:** Baixo

#### 🟢 BAIXA DIFICULDADE

**7. Integração com API Asaas**
- **Problema:** Documentação pode ser complexa
- **Solução:** Seguir documentação oficial, usar SDK se disponível
- **Complexidade:** Baixa-Média
- **Risco:** Baixo

**8. Atualização de UI em Tempo Real**
- **Problema:** Atualizar frontend quando pagamento é confirmado
- **Solução:** Usar Socket.IO (já existe no sistema)
- **Complexidade:** Baixa
- **Risco:** Baixo

### 7.2 Desafios de Negócio

**1. Migração de Clientes Existentes**
- Clientes que já usam Gerencianet precisam migrar?
- Como manter histórico de pagamentos?
- **Solução:** Permitir ambos métodos, cliente escolhe

**2. Custos de Transação**
- Asaas tem taxas diferentes do Gerencianet?
- Como calcular custos?
- **Solução:** Documentar taxas, considerar nos preços

**3. Suporte a Múltiplos Planos**
- Como gerenciar diferentes planos no Asaas?
- Assinaturas recorrentes vs pagamentos únicos?
- **Solução:** Usar assinaturas do Asaas para planos mensais

### 7.3 Desafios de UX

**1. Experiência do Usuário Bloqueado**
- Usuário não pode acessar nada exceto pagamento
- Pode ser frustrante
- **Solução:** Mensagem clara, processo simples

**2. Feedback Visual Durante Pagamento**
- Usuário precisa saber que pagamento está processando
- **Solução:** Loading states, mensagens claras

**3. Recuperação Após Pagamento**
- Após pagar, usuário deve ter acesso imediato
- **Solução:** Webhook atualiza status, Socket.IO notifica frontend

---

## 8. Comparação: Gerencianet vs Asaas

### 8.1 Funcionalidades

| Funcionalidade | Gerencianet | Asaas |
|----------------|-------------|-------|
| PIX | ✅ | ✅ |
| Boleto | ✅ | ✅ |
| Cartão de Crédito | ✅ | ✅ |
| Assinaturas Recorrentes | ⚠️ Limitado | ✅ Completo |
| Webhooks | ✅ | ✅ |
| API REST | ✅ | ✅ |
| Sandbox | ✅ | ✅ |
| Dashboard | ✅ | ✅ |

### 8.2 Vantagens do Asaas

1. **Assinaturas Recorrentes Nativas**
   - Gerencianet: Precisa criar cobrança manual a cada mês
   - Asaas: Assinatura automática, cobrança mensal automática

2. **Dashboard Mais Completo**
   - Melhor visualização de pagamentos
   - Relatórios mais detalhados

3. **API Mais Moderna**
   - Documentação mais clara
   - SDKs mais atualizados

4. **Suporte a Mais Métodos**
   - Cartão de crédito com tokenização
   - Split de pagamento
   - Antecipação de recebíveis

### 8.3 Vantagens do Gerencianet

1. **Já Implementado**
   - Código existente
   - Testado em produção

2. **Taxas**
   - Pode ter taxas melhores (depende do contrato)

3. **Familiaridade**
   - Equipe já conhece
   - Processos estabelecidos

### 8.4 Recomendação

**Implementar ambos métodos:**
- Permitir que cliente escolha
- Gerencianet para quem já usa
- Asaas para novos clientes ou quem quer assinatura recorrente
- Campo `paymentMethod` na Company define qual usar

---

## 9. Considerações Técnicas

### 9.1 Variáveis de Ambiente Necessárias

```env
# Asaas Configuration
ASAAS_SANDBOX=true                    # true para sandbox
ASAAS_API_KEY=seu_token_asaas         # Token da API
ASAAS_WEBHOOK_TOKEN=token_seguro      # Token para validar webhooks
ASAAS_WEBHOOK_URL=https://seu-dominio.com/asaas/webhook
```

### 9.2 Dependências NPM

**Backend:**
```json
{
  "axios": "^1.6.0",           // Já existe
  "moment": "^2.29.0"          // Já existe
}
```

**Frontend:**
```json
{
  "qrcode.react": "^3.1.0",    // Para gerar QR Code
  "qrcode": "^1.5.3"           // Alternativa
}
```

### 9.3 Estrutura de Dados

**Novo campo em Company (opcional):**
```typescript
@Column
asaasCustomerId: string;  // ID do cliente no Asaas
```

**Novos campos em Invoices (opcional):**
```typescript
@Column
asaasPaymentId: string;   // ID do pagamento no Asaas
@Column
paymentMethod: string;   // 'gerencianet' | 'asaas'
```

### 9.4 Segurança

1. **Validação de Webhook:**
   - Sempre validar token do webhook
   - Verificar origem da requisição
   - Implementar idempotência

2. **Sanitização de Dados:**
   - Validar todos os inputs
   - Sanitizar dados antes de salvar
   - Usar prepared statements (Sequelize já faz)

3. **Rate Limiting:**
   - Limitar tentativas de criação de pagamento
   - Prevenir abuso de API

### 9.5 Performance

1. **Cache:**
   - Cachear dados de cliente no Asaas
   - Cachear QR Code (se não expirar rápido)

2. **Otimizações:**
   - Usar Promise.all para chamadas paralelas
   - Implementar retry com exponential backoff

3. **Monitoramento:**
   - Logs de todas as operações
   - Métricas de sucesso/falha
   - Alertas para erros críticos

---

## 10. Checklist de Implementação

### Backend
- [ ] Configuração Asaas criada
- [ ] Serviço CreateCustomer implementado
- [ ] Serviço CreatePayment implementado
- [ ] Serviço GetPixQRCode implementado
- [ ] Controller AsaasController criado
- [ ] Rotas registradas
- [ ] Webhook implementado
- [ ] Validação de webhook implementada
- [ ] Testes de integração realizados

### Frontend
- [ ] Menu Financeiro ativado
- [ ] Página Financeiro melhorada
- [ ] Componente PaymentModal criado
- [ ] Componente QRCodeDisplay criado
- [ ] Hook useAsaasPayment criado
- [ ] Componente PaymentBlocked criado
- [ ] Lógica de bloqueio implementada
- [ ] Avisos de vencimento implementados
- [ ] Testes de UI realizados

### Documentação
- [ ] Variáveis de ambiente documentadas
- [ ] APIs documentadas
- [ ] Guia de configuração criado
- [ ] Troubleshooting documentado

---

## 11. Próximos Passos

1. **Revisar esta documentação** com a equipe
2. **Definir prioridades** das tasks
3. **Configurar ambiente** de desenvolvimento Asaas
4. **Criar branch** de desenvolvimento
5. **Iniciar FASE 1** (Backend base)

---

**Documento criado em:** 2025-01-27  
**Versão:** 1.0  
**Autor:** Análise Técnica do Sistema

