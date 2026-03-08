# Documento de Design — Integração Asaas como Gateway de Pagamento

## Visão Geral

Este documento descreve o design técnico para integrar o Asaas como gateway de pagamento no helpchatsV2. A solução adota o padrão Strategy para abstrair gateways de pagamento, permitindo coexistência entre Gerencianet (existente) e Asaas (novo). O backend Node.js/Express será estendido com um serviço dedicado `AsaasService` que encapsula toda comunicação com a API REST do Asaas (`https://api.asaas.com/v3`). O frontend React/Berry terá a página de assinatura implementada com componentes para exibição de faturas, seleção de método de pagamento e QR Code PIX.

A configuração do gateway será armazenada no banco de dados via model `Setting` (key-value global), acessível apenas por superadmins. Webhooks do Asaas serão recebidos em endpoint dedicado, separado do endpoint existente do Gerencianet, garantindo coexistência durante a migração.

## Arquitetura

### Diagrama de Componentes

```mermaid
graph TB
    subgraph Frontend["Frontend (React/Berry)"]
        SP[Página de Assinatura]
        SAP[Painel Superadmin - Gateway Config]
        SPF[Painel Superadmin - Faturas]
    end

    subgraph Backend["Backend (Node.js/Express)"]
        AC[AsaasController]
        SC[SubscriptionController - Gerencianet existente]
        GWS[GatewaySettingsController]
        
        subgraph Services["Camada de Serviços"]
            PGF[PaymentGatewayFactory]
            AS[AsaasService]
            GS[GerencianetService - existente]
            IGW[IPaymentGateway - Interface]
        end
        
        subgraph Webhooks["Endpoints de Webhook"]
            AWH[POST /webhook/asaas]
            GWH[POST /subscription/return/.../pix - existente]
        end
    end

    subgraph External["Serviços Externos"]
        ASAAS[Asaas API v3]
        GN[Gerencianet API]
    end

    subgraph Database["PostgreSQL"]
        CM[Company]
        IM[Invoices]
        SM[Subscriptions]
        PM[Plan]
        ST[Setting - Gateway Config]
    end

    SP --> AC
    SAP --> GWS
    SPF --> AC
    AC --> PGF
    PGF --> IGW
    IGW --> AS
    IGW --> GS
    AS --> ASAAS
    GS --> GN
    AWH --> AS
    GWH --> SC
    AC --> CM
    AC --> IM
    AC --> SM
    GWS --> ST
```

### Fluxo de Pagamento

```mermaid
sequenceDiagram
    participant T as Tenant (Frontend)
    participant B as Backend
    participant A as Asaas API

    T->>B: POST /asaas/payments (invoiceId, billingType)
    B->>B: Verificar gateway ativo = "asaas"
    B->>B: Buscar Company + Plan + Invoice
    
    alt Tenant sem asaasCustomerId
        B->>A: POST /customers (nome, email, cpfCnpj)
        A-->>B: { id: "cus_xxx" }
        B->>B: Salvar asaasCustomerId na Company
    end
    
    B->>A: POST /payments (customer, billingType, value, dueDate)
    A-->>B: { id: "pay_xxx", bankSlipUrl, invoiceUrl, pixQrCode... }
    B->>B: Salvar asaasPaymentId na Invoice
    B-->>T: Dados de pagamento (QR Code / Boleto URL / Confirmação cartão)

    Note over A,B: Webhook assíncrono
    A->>B: POST /webhook/asaas (PAYMENT_CONFIRMED)
    B->>B: Validar token webhook
    B->>B: Atualizar Invoice.status = "paid"
    B->>B: Estender Company.dueDate + 30 dias
    B->>T: WebSocket: company-{id}-payment
```

### Padrão Strategy para Gateways

O sistema utilizará uma interface `IPaymentGateway` implementada por `AsaasService` e pelo código existente do Gerencianet (encapsulado em `GerencianetService`). Um `PaymentGatewayFactory` retorna a implementação correta baseado na configuração global `activePaymentGateway` armazenada no model `Setting`.

```mermaid
classDiagram
    class IPaymentGateway {
        <<interface>>
        +createCustomer(data) Promise~CustomerResult~
        +createPayment(data) Promise~PaymentResult~
        +createSubscription(data) Promise~SubscriptionResult~
        +cancelSubscription(id) Promise~void~
        +updateSubscription(id, data) Promise~void~
        +handleWebhook(payload) Promise~WebhookResult~
    }

    class AsaasService {
        -apiKey: string
        -baseUrl: string
        +createCustomer(data) Promise~CustomerResult~
        +createPayment(data) Promise~PaymentResult~
        +createSubscription(data) Promise~SubscriptionResult~
        +cancelSubscription(id) Promise~void~
        +updateSubscription(id, data) Promise~void~
        +handleWebhook(payload) Promise~WebhookResult~
        -request(method, path, body) Promise~any~
    }

    class GerencianetService {
        +createCustomer(data) Promise~CustomerResult~
        +createPayment(data) Promise~PaymentResult~
        +handleWebhook(payload) Promise~WebhookResult~
    }

    class PaymentGatewayFactory {
        +getGateway() Promise~IPaymentGateway~
    }

    IPaymentGateway <|.. AsaasService
    IPaymentGateway <|.. GerencianetService
    PaymentGatewayFactory --> IPaymentGateway
```

## Componentes e Interfaces

### Backend

#### 1. Interface `IPaymentGateway`
Localização: `backend/src/services/PaymentGatewayService/IPaymentGateway.ts`

```typescript
interface CreateCustomerData {
  name: string;
  email: string;
  cpfCnpj: string;
}

interface CustomerResult {
  customerId: string;
}

interface CreatePaymentData {
  customerId: string;
  billingType: "PIX" | "BOLETO" | "CREDIT_CARD";
  value: number;
  dueDate: string;
  description: string;
  externalReference: string;
  creditCard?: { holderName: string; number: string; expiryMonth: string; expiryYear: string; ccv: string; };
  creditCardHolderInfo?: { name: string; email: string; cpfCnpj: string; postalCode: string; phone: string; };
}

interface PaymentResult {
  paymentId: string;
  status: string;
  billingType: string;
  bankSlipUrl?: string;
  invoiceUrl?: string;
  pixQrCodeImage?: string;
  pixCopyPaste?: string;
}

interface CreateSubscriptionData {
  customerId: string;
  billingType: "PIX" | "BOLETO" | "CREDIT_CARD";
  value: number;
  cycle: "MONTHLY" | "WEEKLY" | "BIWEEKLY" | "QUARTERLY" | "SEMIANNUALLY" | "YEARLY";
  description: string;
  externalReference: string;
}

interface SubscriptionResult {
  subscriptionId: string;
  status: string;
}

interface WebhookResult {
  event: string;
  paymentId: string;
  status: string;
  externalReference?: string;
}
```

#### 2. `AsaasService`
Localização: `backend/src/services/PaymentGatewayService/AsaasService.ts`

Responsabilidades:
- Comunicação HTTP com a API Asaas v3 via `axios`
- Criação de clientes, cobranças (PIX/boleto/cartão), assinaturas
- Tratamento de erros HTTP (400, 401, timeout) com mapeamento para mensagens descritivas
- Método privado `request()` centraliza chamadas HTTP com headers `access_token`

#### 3. `PaymentGatewayFactory`
Localização: `backend/src/services/PaymentGatewayService/PaymentGatewayFactory.ts`

Lê a setting `activePaymentGateway` do banco e retorna a instância correta (`AsaasService` ou `GerencianetService`).

#### 4. `AsaasController`
Localização: `backend/src/controllers/AsaasController.ts`

Endpoints:
- `POST /asaas/payments` — Criar cobrança (requer `isAuth`)
- `GET /asaas/payments/:invoiceId` — Buscar status de cobrança
- `POST /asaas/subscriptions` — Criar assinatura recorrente (requer `isAuth`)
- `PUT /asaas/subscriptions/:id` — Atualizar assinatura (troca de plano)
- `DELETE /asaas/subscriptions/:id` — Cancelar assinatura

#### 5. `AsaasWebhookController`
Localização: `backend/src/controllers/AsaasWebhookController.ts`

Endpoint:
- `POST /webhook/asaas` — Receber webhooks do Asaas (sem `isAuth`, validação por token)

Eventos tratados:
- `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED` → Invoice.status = "paid", estender dueDate
- `PAYMENT_OVERDUE` → Invoice.status = "overdue"
- `PAYMENT_CREATED` (de assinatura) → Criar nova Invoice

#### 6. `GatewaySettingsController`
Localização: `backend/src/controllers/GatewaySettingsController.ts`

Endpoints (requer `isAuth` + `user.super === true`):
- `GET /gateway-settings` — Buscar configurações atuais
- `PUT /gateway-settings` — Salvar configurações (API Key, ambiente, gateway ativo, métodos habilitados)
- `POST /gateway-settings/validate` — Validar conectividade com Asaas

### Frontend

#### 1. Página de Assinatura (`/helpchat/subscription`)
Substituir o placeholder atual por:
- Card com plano atual, status, próxima data de vencimento
- Tabela de histórico de faturas com status (paga/pendente/vencida) e link de pagamento
- Modal de pagamento com seleção de método (PIX, boleto, cartão)
- Componente QR Code para PIX (usando `qrcode.react`)
- Componente de formulário de cartão de crédito

#### 2. Configuração de Gateway no Painel Superadmin
Nova seção em configurações do superadmin:
- Campo para API Key do Asaas (com máscara)
- Seletor de ambiente (sandbox/produção)
- Seletor de gateway ativo (Asaas/Gerencianet)
- Checkboxes para métodos de pagamento habilitados
- Botão "Validar Conexão" que chama `POST /gateway-settings/validate`

#### 3. Painel de Faturas do Superadmin
Extensão da página de empresas ou nova sub-página:
- Tabela de todas as faturas com filtros (status, empresa, período)
- Detalhes da fatura com método de pagamento e ID Asaas
- Ação para marcar fatura como paga manualmente
- Resumo financeiro (total pago, pendente, vencido)

### Rotas

```
# Novas rotas
POST   /asaas/payments              → AsaasController.createPayment (isAuth)
GET    /asaas/payments/:invoiceId   → AsaasController.getPaymentStatus (isAuth)
POST   /asaas/subscriptions         → AsaasController.createSubscription (isAuth)
PUT    /asaas/subscriptions/:id     → AsaasController.updateSubscription (isAuth)
DELETE /asaas/subscriptions/:id     → AsaasController.cancelSubscription (isAuth)

POST   /webhook/asaas               → AsaasWebhookController.handle (público, validação por token)

GET    /gateway-settings             → GatewaySettingsController.show (isAuth + super)
PUT    /gateway-settings             → GatewaySettingsController.update (isAuth + super)
POST   /gateway-settings/validate    → GatewaySettingsController.validate (isAuth + super)

# Rotas existentes mantidas
POST   /subscription                 → SubscriptionController.createSubscription (Gerencianet)
POST   /subscription/return/.../pix  → SubscriptionController.webhook (Gerencianet)
```

## Modelos de Dados

### Alterações em Models Existentes

#### Company — Novos campos
```typescript
@Column({ allowNull: true })
asaasCustomerId: string;  // ID do cliente no Asaas (ex: "cus_000005891625")
```

#### Invoices — Novos campos
```typescript
@Column({ allowNull: true })
asaasPaymentId: string;  // ID da cobrança no Asaas (ex: "pay_080225913252")

@Column({ allowNull: true, defaultValue: "gerencianet" })
paymentGateway: string;  // "asaas" | "gerencianet" — identifica qual gateway processou

@Column({ allowNull: true })
billingType: string;  // "PIX" | "BOLETO" | "CREDIT_CARD"
```

#### Subscriptions — Novos campos
```typescript
@Column({ allowNull: true })
asaasSubscriptionId: string;  // ID da assinatura no Asaas (ex: "sub_000005891625")
```

### Configurações Globais via Setting

As configurações do gateway serão armazenadas no model `Setting` existente (key-value por company), usando `companyId = 1` (empresa master) para configurações globais:

| Key | Valor Exemplo | Descrição |
|-----|---------------|-----------|
| `asaasApiKey` | `$aact_YTU5...` | API Key do Asaas (criptografada) |
| `asaasEnvironment` | `sandbox` ou `production` | Ambiente da API |
| `activePaymentGateway` | `asaas` ou `gerencianet` | Gateway ativo para novas cobranças |
| `enabledPaymentMethods` | `PIX,BOLETO,CREDIT_CARD` | Métodos habilitados (CSV) |
| `asaasWebhookToken` | `whk_abc123...` | Token para validação de webhooks |

### Migrations Necessárias

1. `add-asaasCustomerId-to-companies` — Adiciona coluna `asaasCustomerId` à tabela `Companies`
2. `add-asaas-fields-to-invoices` — Adiciona colunas `asaasPaymentId`, `paymentGateway`, `billingType` à tabela `Invoices`
3. `add-asaasSubscriptionId-to-subscriptions` — Adiciona coluna `asaasSubscriptionId` à tabela `Subscriptions`


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Round-trip de persistência de configurações do gateway

*Para qualquer* par válido de API Key e ambiente (sandbox/production), salvar as configurações via `PUT /gateway-settings` e depois ler via `GET /gateway-settings` deve retornar os mesmos valores salvos.

**Valida: Requisitos 1.2**

### Propriedade 2: Validação bloqueia persistência de credenciais inválidas

*Para qualquer* API Key inválida (que falhe na validação de conectividade com o Asaas), a tentativa de salvar as configurações deve manter as configurações anteriores inalteradas no banco de dados.

**Valida: Requisitos 1.3, 1.4**

### Propriedade 3: Filtragem de métodos de pagamento

*Para qualquer* combinação de métodos de pagamento habilitados na configuração e qualquer `billingType` solicitado pelo tenant, a criação de cobrança deve ser rejeitada se o `billingType` não estiver na lista de métodos habilitados.

**Valida: Requisitos 1.6**

### Propriedade 4: Criação e armazenamento de cliente no primeiro pagamento

*Para qualquer* tenant sem `asaasCustomerId`, ao criar o primeiro pagamento via Asaas, o sistema deve criar um cliente no Asaas e armazenar o `asaasCustomerId` retornado no registro da Company.

**Valida: Requisitos 2.1, 2.2**

### Propriedade 5: Reutilização de cliente existente

*Para qualquer* tenant que já possua `asaasCustomerId` válido, ao criar um novo pagamento, o sistema não deve chamar a API de criação de cliente do Asaas e deve reutilizar o ID existente.

**Valida: Requisitos 2.3**

### Propriedade 6: Mapeamento de erros do Asaas para mensagens descritivas

*Para qualquer* resposta de erro do Asaas (HTTP 400 com campos inválidos), o sistema deve transformar os erros retornados em mensagens descritivas contendo os nomes dos campos com problema.

**Valida: Requisitos 2.4, 8.2**

### Propriedade 7: Criação de cobrança com valor correto e resposta específica por tipo

*Para qualquer* fatura e tipo de pagamento (PIX, BOLETO, CREDIT_CARD), a cobrança criada no Asaas deve ter o valor igual ao `amount` do plano associado, o `asaasPaymentId` deve ser armazenado na fatura, e a resposta deve conter os dados específicos do tipo (PIX: QR Code + copia-e-cola; BOLETO: URL do boleto; CREDIT_CARD: confirmação).

**Valida: Requisitos 3.1, 3.2, 3.3, 3.4, 3.5**

### Propriedade 8: Mapeamento de eventos de webhook para status de fatura

*Para qualquer* webhook do Asaas com evento `PAYMENT_CONFIRMED` ou `PAYMENT_RECEIVED`, o status da fatura correspondente deve ser atualizado para "paid". Para evento `PAYMENT_OVERDUE`, o status deve ser atualizado para "overdue".

**Valida: Requisitos 4.2, 4.4**

### Propriedade 9: Pagamento confirmado estende dueDate em 30 dias

*Para qualquer* fatura marcada como "paid" (via webhook ou manualmente pelo superadmin), a `dueDate` da Company correspondente deve ser estendida em exatamente 30 dias a partir da data de vencimento atual.

**Valida: Requisitos 4.3, 7.3**

### Propriedade 10: Validação de token de webhook

*Para qualquer* requisição ao endpoint `/webhook/asaas`, se o token enviado não corresponder ao `asaasWebhookToken` configurado, a requisição deve ser rejeitada com HTTP 401.

**Valida: Requisitos 4.6**

### Propriedade 11: Notificação WebSocket após atualização de pagamento

*Para qualquer* processamento bem-sucedido de webhook que altere o status de uma fatura, o sistema deve emitir um evento WebSocket no namespace da company correspondente com os dados atualizados.

**Valida: Requisitos 4.7**

### Propriedade 12: Criação de assinatura e armazenamento do ID

*Para qualquer* tenant e plano, ao criar uma assinatura recorrente, o sistema deve criar a assinatura no Asaas com o valor e ciclo corretos e armazenar o `asaasSubscriptionId` no registro de Subscriptions.

**Valida: Requisitos 5.1, 5.2**

### Propriedade 13: Webhook de assinatura cria nova fatura

*Para qualquer* webhook de cobrança automática gerada por uma assinatura no Asaas, o sistema deve criar uma nova fatura no banco de dados com os dados da cobrança recebida.

**Valida: Requisitos 5.3**

### Propriedade 14: Troca de plano atualiza valor da assinatura

*Para qualquer* tenant com assinatura ativa que altere de plano, o valor da assinatura no Asaas deve ser atualizado para o `amount` do novo plano.

**Valida: Requisitos 5.4**

### Propriedade 15: Cancelamento de assinatura

*Para qualquer* tenant que cancele sua assinatura, o sistema deve cancelar a assinatura no Asaas E atualizar o status local da Subscription para inativo (`isActive = false`).

**Valida: Requisitos 5.5**

### Propriedade 16: Métodos de pagamento disponíveis conforme configuração

*Para qualquer* fatura pendente de qualquer tenant, as opções de pagamento retornadas devem corresponder exatamente aos métodos habilitados na configuração `enabledPaymentMethods` do superadmin.

**Valida: Requisitos 6.3**

### Propriedade 17: Assinatura vencida redireciona no login

*Para qualquer* usuário cuja `dueDate` da company esteja no passado (exceto companyId = 1), o fluxo de login deve indicar redirecionamento para `/helpchat/subscription`.

**Valida: Requisitos 6.6**

### Propriedade 18: Corretude da agregação do resumo financeiro

*Para qualquer* conjunto de faturas em um período, o resumo financeiro deve ter: total pago = soma dos valores das faturas com status "paid", total pendente = soma dos valores com status "pending", total vencido = soma dos valores com status "overdue".

**Valida: Requisitos 7.4**

### Propriedade 19: Erro de rede produz mensagem amigável

*Para qualquer* falha de comunicação com o Asaas (timeout, erro de rede), o sistema deve retornar uma mensagem amigável ao usuário e não expor detalhes técnicos do erro.

**Valida: Requisitos 8.1**

### Propriedade 20: Factory retorna implementação correta do gateway

*Para qualquer* valor de `activePaymentGateway` configurado ("asaas" ou "gerencianet"), o `PaymentGatewayFactory` deve retornar a instância correspondente (`AsaasService` ou `GerencianetService`).

**Valida: Requisitos 8.4**

### Propriedade 21: Mudança de gateway afeta apenas novas cobranças

*Para qualquer* fatura existente com `paymentGateway = "gerencianet"`, alterar o gateway ativo para "asaas" não deve modificar o `paymentGateway` das faturas existentes. Novas faturas devem ser criadas com `paymentGateway` igual ao gateway ativo no momento da criação.

**Valida: Requisitos 9.2, 9.3**

### Propriedade 22: Controle de acesso superadmin

*Para qualquer* usuário sem `super === true`, requisições aos endpoints de configuração do gateway (`/gateway-settings`) devem ser rejeitadas com HTTP 403.

**Valida: Requisitos 1.1**

### Propriedade 23: Sincronização de dados do tenant com Asaas

*Para qualquer* tenant com `asaasCustomerId` válido, ao atualizar nome, email ou documento no sistema, os dados correspondentes devem ser atualizados no Asaas.

**Valida: Requisitos 2.5**

### Propriedade 24: Detalhes da fatura contêm todos os campos obrigatórios

*Para qualquer* fatura, a resposta de detalhes deve conter: método de pagamento (`billingType`), identificador Asaas (`asaasPaymentId`), valor (`value`), data de vencimento (`dueDate`) e status.

**Valida: Requisitos 6.2, 7.2**

## Tratamento de Erros

### Erros de Comunicação com Asaas

| Cenário | Ação do Sistema |
|---------|-----------------|
| Timeout / Erro de rede | Log com detalhes da requisição (URL, método, body). Retorna HTTP 503 com mensagem: "Serviço de pagamento temporariamente indisponível. Tente novamente em alguns minutos." |
| HTTP 400 (Validação) | Mapeia `errors` do Asaas para formato `{ field: string, message: string }[]`. Retorna HTTP 400 com mensagens descritivas em português. |
| HTTP 401 (Autenticação) | Log de alerta crítico. Retorna HTTP 500 com mensagem genérica. Emite evento WebSocket para superadmins notificando problema de credenciais. |
| HTTP 404 (Recurso não encontrado) | Log de warning. Retorna HTTP 404 com mensagem contextual. |
| HTTP 429 (Rate limit) | Log de warning. Retorna HTTP 503 com mensagem de "tente novamente". |

### Erros de Webhook

| Cenário | Ação do Sistema |
|---------|-----------------|
| Token inválido | Retorna HTTP 401. Log de segurança. |
| Payment ID não encontrado | Log de warning com payload completo. Retorna HTTP 200 (para evitar retentativas do Asaas). |
| Erro interno ao processar | Log de erro. Retorna HTTP 500 (Asaas fará retentativa). |

### Erros de Dados

| Cenário | Ação do Sistema |
|---------|-----------------|
| Tenant sem documento (CPF/CNPJ) | Retorna HTTP 400: "É necessário informar o CPF ou CNPJ da empresa para gerar cobranças." |
| Tenant sem email | Retorna HTTP 400: "É necessário informar o email da empresa para gerar cobranças." |
| Plano sem valor definido | Retorna HTTP 400: "O plano não possui valor definido." |
| Invoice já paga | Retorna HTTP 400: "Esta fatura já foi paga." |

### Padrão de Resposta de Erro

```typescript
interface ApiErrorResponse {
  error: string;        // Código do erro (ex: "PAYMENT_GATEWAY_ERROR")
  message: string;      // Mensagem amigável em português
  details?: {           // Detalhes opcionais para erros de validação
    field: string;
    message: string;
  }[];
}
```

## Estratégia de Testes

### Framework e Bibliotecas

- **Testes unitários**: Jest (já configurado no projeto)
- **Testes de propriedade**: `fast-check` com Jest
- **Mocking**: Jest mocks para chamadas HTTP ao Asaas

### Abordagem Dual de Testes

#### Testes Unitários
Focam em exemplos específicos, edge cases e condições de erro:
- Validação de dados de entrada (CPF/CNPJ, email, valores)
- Comportamento com respostas de erro específicas do Asaas
- Webhook com payload malformado
- Configurações com valores inválidos
- Integração entre componentes (controller → service → model)

#### Testes de Propriedade (Property-Based)
Verificam propriedades universais com inputs gerados aleatoriamente:
- Cada propriedade do documento de design deve ser implementada como um único teste de propriedade
- Mínimo de 100 iterações por teste
- Cada teste deve referenciar a propriedade do design com tag no formato:
  `Feature: asaas-payment-integration, Property {N}: {título}`
- Generators customizados para:
  - Dados de Company (nome, email, documento CPF/CNPJ válido)
  - Dados de Invoice (valor, dueDate, status)
  - Payloads de webhook do Asaas
  - Tipos de pagamento (PIX, BOLETO, CREDIT_CARD)
  - Respostas de erro do Asaas

### Estrutura de Testes

```
backend/src/__tests__/
├── services/
│   ├── AsaasService.spec.ts           # Testes unitários do serviço Asaas
│   ├── AsaasService.property.spec.ts  # Testes de propriedade do serviço Asaas
│   ├── PaymentGatewayFactory.spec.ts  # Testes do factory
│   └── WebhookHandler.spec.ts         # Testes de processamento de webhook
├── controllers/
│   ├── AsaasController.spec.ts        # Testes dos endpoints
│   ├── AsaasWebhookController.spec.ts # Testes do webhook controller
│   └── GatewaySettingsController.spec.ts # Testes de configuração
└── properties/
    └── asaas-integration.property.spec.ts # Testes de propriedade consolidados
```

### Configuração do fast-check

```typescript
import fc from "fast-check";

// Configuração global: mínimo 100 iterações
const fcConfig = { numRuns: 100 };

// Exemplo de generator customizado
const cpfGenerator = fc.stringOf(fc.constantFrom('0','1','2','3','4','5','6','7','8','9'), { minLength: 11, maxLength: 11 });
const cnpjGenerator = fc.stringOf(fc.constantFrom('0','1','2','3','4','5','6','7','8','9'), { minLength: 14, maxLength: 14 });
const billingTypeGenerator = fc.constantFrom("PIX", "BOLETO", "CREDIT_CARD");
const webhookEventGenerator = fc.constantFrom("PAYMENT_CONFIRMED", "PAYMENT_RECEIVED", "PAYMENT_OVERDUE");
```
