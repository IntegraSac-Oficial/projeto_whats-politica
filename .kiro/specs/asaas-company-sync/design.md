# Design — Sincronização Asaas na Gestão de Empresas

## Visão Geral

Esta funcionalidade estende a página de gestão de empresas (superadmin) para incluir integração direta com o gateway de pagamento Asaas. O design adiciona:

1. Uma coluna de status de sincronização na tabela de empresas
2. Um endpoint `POST /companies/:id/sync-asaas` para criar clientes no Asaas
3. Um endpoint `POST /companies/:id/asaas-payment` para cobranças avulsas
4. Dois dialogs no frontend: um para cobrança avulsa e outro para assinatura recorrente
5. Reutilização do endpoint existente `POST /asaas/subscriptions` (adaptado para aceitar `customerId` direto)

A arquitetura segue os padrões já estabelecidos no projeto: controllers Express com validação inline, `AsaasService` via `PaymentGatewayFactory`, e componentes React com Material UI (Berry theme).

### Decisões de Design

- **Novos endpoints em `companyRoutes`**: Os endpoints de sync e cobrança avulsa são operações sobre a entidade Company, então ficam nas rotas de company (`/companies/:id/sync-asaas` e `/companies/:id/asaas-payment`). Isso mantém a coesão REST.
- **Reutilização do endpoint de assinatura existente**: O `POST /asaas/subscriptions` já existe no `AsaasController`. Em vez de duplicar, o frontend enviará o `customerId` diretamente da empresa selecionada. O controller será adaptado para aceitar `customerId` opcional no body, permitindo que o superadmin crie assinaturas para qualquer empresa.
- **Verificação de superadmin no controller**: Como o middleware `isAuth` não expõe `super` no `req.user`, a verificação será feita buscando o `User` pelo `req.user.id` e checando `user.super === true`.
- **Sem bypass de `enabledPaymentMethods`**: Para cobranças avulsas do superadmin, o endpoint novo não passará pela validação de métodos habilitados do `AsaasService.createPayment`, pois chamará a API do Asaas diretamente via `AsaasService.request`. Alternativamente, o novo endpoint pode chamar `gateway.createPayment` passando os dados necessários. Optamos por chamar `AsaasService` diretamente para evitar a validação de `enabledPaymentMethods` que é voltada para o fluxo de faturas.

## Arquitetura

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (React/MUI)"]
        CP[CompaniesPage]
        SB[Botão Sync Asaas]
        CB[Botão Gerar Cobrança]
        AB[Botão Criar Assinatura]
        CD[ChargeDialog]
        SD[SubscriptionDialog]
    end

    subgraph Backend ["Backend (Express/TypeScript)"]
        CR[companyRoutes]
        AR[asaasRoutes]
        CC[CompanyController]
        AC[AsaasController]
        AS[AsaasService]
    end

    subgraph External ["Externo"]
        ASAAS[API Asaas v3]
    end

    CP --> SB
    CP --> CB
    CP --> AB
    SB -->|POST /companies/:id/sync-asaas| CR
    CB -->|abre| CD
    CD -->|POST /companies/:id/asaas-payment| CR
    AB -->|abre| SD
    SD -->|POST /asaas/subscriptions| AR

    CR --> CC
    AR --> AC
    CC --> AS
    AC --> AS
    AS -->|HTTP| ASAAS
```

### Fluxo de Dados

1. **Sincronização**: Frontend envia `POST /companies/:id/sync-asaas` → `CompanyController.syncAsaas` valida superadmin, busca empresa, chama `AsaasService.createCustomer()`, salva `asaasCustomerId` → retorna empresa atualizada
2. **Cobrança Avulsa**: Frontend envia `POST /companies/:id/asaas-payment` com `{billingType, value, dueDate, description}` → `CompanyController.createAsaasPayment` valida superadmin e dados, chama `AsaasService.createPayment()` → retorna dados do pagamento
3. **Assinatura**: Frontend envia `POST /asaas/subscriptions` com `{customerId, billingType, value, cycle, description}` → `AsaasController.createSubscription` (adaptado) → retorna dados da assinatura


## Componentes e Interfaces

### Backend

#### 1. `CompanyController` — Novos métodos

**`syncAsaas(req, res)`** — `POST /companies/:id/sync-asaas`
- Verifica se o usuário é superadmin (`User.findByPk(req.user.id)` → `user.super === true`)
- Busca a empresa por `req.params.id`
- Valida que `email` e `document` estão preenchidos
- Valida que `asaasCustomerId` está vazio (empresa não sincronizada)
- Chama `AsaasService.createCustomer({ name, email, cpfCnpj: document })`
- Atualiza `company.asaasCustomerId` com o resultado
- Retorna a empresa atualizada (status 200)

**`createAsaasPayment(req, res)`** — `POST /companies/:id/asaas-payment`
- Verifica superadmin
- Busca a empresa e valida que possui `asaasCustomerId`
- Valida `billingType` ∈ `["PIX", "BOLETO", "CREDIT_CARD"]`
- Valida `value > 0`
- Valida `dueDate` (formato e não anterior à data atual)
- Chama `AsaasService.createPayment()` com os dados
- Retorna `{ paymentId, status, billingType, bankSlipUrl, invoiceUrl, pixQrCodeImage, pixCopyPaste }`

#### 2. `AsaasController` — Adaptação do `createSubscription`

O método existente `createSubscription` será adaptado para aceitar um fluxo alternativo quando `customerId` é enviado no body (usado pelo superadmin):

- Se `req.body.customerId` estiver presente: usa diretamente (fluxo superadmin)
- Caso contrário: mantém o fluxo atual (busca empresa do usuário autenticado)
- Valida `billingType`, `value > 0`, `cycle`
- Chama `AsaasService.createSubscription()`

#### 3. `companyRoutes.ts` — Novas rotas

```typescript
companyRoutes.post("/companies/:id/sync-asaas", isAuth, CompanyController.syncAsaas);
companyRoutes.post("/companies/:id/asaas-payment", isAuth, CompanyController.createAsaasPayment);
```

#### 4. `ListCompaniesService` — Ajuste de atributos

O serviço já retorna todos os campos do modelo Company (sem `attributes` explícito), então o campo `asaasCustomerId` já é retornado. Nenhuma alteração necessária.

### Frontend

#### 1. `CompaniesPage` (index.jsx) — Modificações

- Adicionar coluna "Asaas" na definição de `columns` com `Chip` indicador
- Adicionar botões de ação: "Criar no Asaas", "Gerar Cobrança", "Criar Assinatura"
- Gerenciar estados dos dialogs (`chargeDialogOpen`, `subscriptionDialogOpen`, `selectedCompany`)
- Função `handleSyncAsaas(companyId)` para chamar o endpoint de sync e atualizar o estado local
- Lógica de desabilitar botões baseada em `company.asaasCustomerId`

#### 2. `ChargeDialog` — Novo componente

Dialog com formulário para cobrança avulsa:
- Props: `open`, `onClose`, `company`, `onSuccess`
- Campos: `billingType` (Select: PIX/BOLETO/CREDIT_CARD), `value` (TextField numérico), `dueDate` (TextField date), `description` (TextField)
- Validação frontend: valor > 0, data de vencimento ≥ hoje
- Chama `POST /companies/:id/asaas-payment`
- Exibe resultado com `paymentId` em snackbar de sucesso

#### 3. `SubscriptionDialog` — Novo componente

Dialog com formulário para assinatura recorrente:
- Props: `open`, `onClose`, `company`, `onSuccess`
- Campos: `billingType` (Select), `value` (TextField numérico), `cycle` (Select: MONTHLY/WEEKLY/BIWEEKLY/QUARTERLY/SEMIANNUALLY/YEARLY), `description` (TextField)
- Validação frontend: valor > 0
- Chama `POST /asaas/subscriptions` com `customerId` da empresa
- Exibe resultado com `subscriptionId` em snackbar de sucesso

#### 4. `asaasApi.js` — Novas funções

```javascript
export const syncCompanyAsaas = async (companyId) => {
  const { data } = await api.post(`/companies/${companyId}/sync-asaas`);
  return data;
};

export const createCompanyPayment = async (companyId, paymentData) => {
  const { data } = await api.post(`/companies/${companyId}/asaas-payment`, paymentData);
  return data;
};

export const createCompanySubscription = async (subscriptionData) => {
  const { data } = await api.post('/asaas/subscriptions', subscriptionData);
  return data;
};
```


## Modelos de Dados

### Modelo Existente: `Company`

O campo `asaasCustomerId` já existe no modelo:

```typescript
@Column({ allowNull: true })
asaasCustomerId: string;
```

Nenhuma migração necessária. O campo já está disponível e é retornado nas queries.

### Interfaces de Request/Response

#### `POST /companies/:id/sync-asaas`

**Request**: Sem body (dados vêm da empresa no banco)

**Response (200)**:
```json
{
  "id": 5,
  "name": "Empresa X",
  "email": "empresa@email.com",
  "asaasCustomerId": "cus_xxxxxxxxxxxxx",
  ...
}
```

**Erros**:
- `400`: Empresa já sincronizada / Email ou documento ausente
- `403`: Acesso negado (não é superadmin)
- `404`: Empresa não encontrada

#### `POST /companies/:id/asaas-payment`

**Request**:
```json
{
  "billingType": "PIX",
  "value": 99.90,
  "dueDate": "2025-02-15",
  "description": "Cobrança avulsa - Setup"
}
```

**Response (200)**:
```json
{
  "paymentId": "pay_xxxxxxxxxxxxx",
  "status": "PENDING",
  "billingType": "PIX",
  "bankSlipUrl": null,
  "invoiceUrl": "https://...",
  "pixQrCodeImage": "base64...",
  "pixCopyPaste": "00020126..."
}
```

**Erros**:
- `400`: Empresa não sincronizada / billingType inválido / valor ≤ 0
- `403`: Acesso negado
- `404`: Empresa não encontrada

#### `POST /asaas/subscriptions` (adaptado)

**Request (fluxo superadmin)**:
```json
{
  "customerId": "cus_xxxxxxxxxxxxx",
  "billingType": "PIX",
  "value": 99.90,
  "cycle": "MONTHLY",
  "description": "Assinatura mensal - Plano Pro"
}
```

**Response (200)**:
```json
{
  "subscriptionId": "sub_xxxxxxxxxxxxx",
  "status": "ACTIVE"
}
```

### Tipos de BillingType

| Valor | Descrição |
|-------|-----------|
| `PIX` | Pagamento via PIX |
| `BOLETO` | Boleto bancário |
| `CREDIT_CARD` | Cartão de crédito |

### Tipos de Cycle (Assinatura)

| Valor | Descrição |
|-------|-----------|
| `WEEKLY` | Semanal |
| `BIWEEKLY` | Quinzenal |
| `MONTHLY` | Mensal |
| `QUARTERLY` | Trimestral |
| `SEMIANNUALLY` | Semestral |
| `YEARLY` | Anual |


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Indicador de sincronização determinado pelo asaasCustomerId

*Para qualquer* empresa, o indicador de sincronização deve exibir "Sincronizado" se e somente se o campo `asaasCustomerId` estiver preenchido (não nulo e não vazio), e "Não sincronizado" caso contrário. Da mesma forma, os botões "Gerar Cobrança" e "Criar Assinatura" devem estar habilitados se e somente se `asaasCustomerId` estiver preenchido, e o botão "Criar no Asaas" deve estar desabilitado quando `asaasCustomerId` estiver preenchido.

**Valida: Requisitos 1.2, 1.3, 2.4, 3.1, 3.2, 4.1, 4.2**

### Propriedade 2: Round-trip de sincronização com Asaas

*Para qualquer* empresa com email e documento preenchidos e `asaasCustomerId` vazio, ao chamar o endpoint de sincronização, o `asaasCustomerId` retornado deve ser salvo no banco de dados, e uma consulta subsequente à empresa deve retornar o mesmo `asaasCustomerId`.

**Valida: Requisitos 2.1, 2.2, 5.2, 5.3**

### Propriedade 3: Validação de campos obrigatórios para sincronização

*Para qualquer* empresa sem email ou sem documento (CPF/CNPJ), o endpoint de sincronização deve rejeitar a requisição com status 400 e uma mensagem indicando qual campo está faltando.

**Valida: Requisitos 2.5, 2.6**

### Propriedade 4: Idempotência de sincronização — empresa já sincronizada

*Para qualquer* empresa que já possua `asaasCustomerId` preenchido, o endpoint de sincronização deve retornar status 400 informando que a empresa já está sincronizada, sem alterar o `asaasCustomerId` existente.

**Valida: Requisito 5.4**

### Propriedade 5: Controle de acesso superadmin

*Para qualquer* usuário autenticado que não possua `super === true`, os endpoints `POST /companies/:id/sync-asaas` e `POST /companies/:id/asaas-payment` devem retornar status 403.

**Valida: Requisitos 5.1, 5.5, 6.1**

### Propriedade 6: Empresa não encontrada retorna 404

*Para qualquer* ID de empresa que não exista no banco de dados, os endpoints de sincronização e cobrança devem retornar status 404.

**Valida: Requisito 5.6**

### Propriedade 7: Validação de valor positivo para cobranças e assinaturas

*Para qualquer* valor menor ou igual a zero, os endpoints de cobrança avulsa e criação de assinatura devem rejeitar a requisição com status 400.

**Valida: Requisitos 3.6, 4.6, 6.6**

### Propriedade 8: Validação de billingType

*Para qualquer* string que não seja "PIX", "BOLETO" ou "CREDIT_CARD", o endpoint de cobrança avulsa deve rejeitar a requisição com status 400.

**Valida: Requisito 6.5**

### Propriedade 9: Validação de data de vencimento

*Para qualquer* data de vencimento anterior à data atual, o endpoint de cobrança avulsa deve rejeitar a requisição com status 400.

**Valida: Requisito 3.7**

### Propriedade 10: Empresa não sincronizada não pode gerar cobrança

*Para qualquer* empresa sem `asaasCustomerId` preenchido, o endpoint de cobrança avulsa deve retornar status 400 informando que a empresa precisa ser sincronizada primeiro.

**Valida: Requisito 6.4**

### Propriedade 11: Resposta de cobrança contém todos os campos obrigatórios

*Para qualquer* cobrança criada com sucesso, a resposta deve conter os campos: `paymentId`, `status`, `billingType`, `bankSlipUrl`, `invoiceUrl`, `pixQrCodeImage` e `pixCopyPaste`.

**Valida: Requisito 6.3**


## Tratamento de Erros

### Backend

| Cenário | Status HTTP | Código de Erro | Mensagem |
|---------|-------------|----------------|----------|
| Usuário não é superadmin | 403 | `ACCESS_DENIED` | "Acesso negado. Apenas superadmin pode realizar esta ação." |
| Empresa não encontrada | 404 | `COMPANY_NOT_FOUND` | "Empresa não encontrada." |
| Empresa já sincronizada | 400 | `ALREADY_SYNCED` | "Empresa já está sincronizada com o Asaas." |
| Email ausente | 400 | `VALIDATION_ERROR` | "O email da empresa é obrigatório para criar o cliente no Asaas." |
| Documento ausente | 400 | `VALIDATION_ERROR` | "O CPF/CNPJ da empresa é obrigatório para criar o cliente no Asaas." |
| Empresa não sincronizada (cobrança) | 400 | `NOT_SYNCED` | "A empresa precisa ser sincronizada com o Asaas primeiro." |
| billingType inválido | 400 | `VALIDATION_ERROR` | "Tipo de pagamento inválido. Use: PIX, BOLETO ou CREDIT_CARD." |
| Valor ≤ 0 | 400 | `VALIDATION_ERROR` | "O valor deve ser maior que zero." |
| Data de vencimento no passado | 400 | `VALIDATION_ERROR` | "A data de vencimento não pode ser anterior à data atual." |
| Erro da API Asaas | 500 | `PAYMENT_GATEWAY_ERROR` | Mensagem retornada pelo Asaas |
| Timeout/rede Asaas | 500 | `PAYMENT_GATEWAY_ERROR` | "Serviço de pagamento temporariamente indisponível." |

### Frontend

- Erros de validação são exibidos inline nos campos do formulário (Dialog)
- Erros de API são exibidos via `snackbar`/`toast` usando o padrão já existente no projeto
- Loading states nos botões durante requisições para evitar duplo clique
- Tratamento de erro genérico com `try/catch` em todas as chamadas de API

## Estratégia de Testes

### Testes Unitários

Focados em cenários específicos e edge cases:

- **CompanyController.syncAsaas**: Testar cenário de sucesso com mock do AsaasService, verificar que `company.update` é chamado com o `customerId` correto
- **CompanyController.createAsaasPayment**: Testar cenário de sucesso com mock, verificar que os dados do pagamento são retornados corretamente
- **Validações de formulário (frontend)**: Testar que os dialogs exibem erros para campos inválidos
- **Renderização do indicador**: Testar que o Chip renderiza corretamente para empresas sincronizadas e não sincronizadas

### Testes de Propriedade (Property-Based Testing)

Biblioteca: **fast-check** (já compatível com o ecossistema TypeScript/Jest do projeto)

Cada teste de propriedade deve rodar no mínimo 100 iterações e referenciar a propriedade do design.

| Propriedade | Descrição do Teste | Tag |
|-------------|-------------------|-----|
| 1 | Gerar empresas aleatórias com/sem `asaasCustomerId` e verificar que o estado dos indicadores e botões é determinado exclusivamente pelo campo | Feature: asaas-company-sync, Property 1: Indicador de sincronização determinado pelo asaasCustomerId |
| 2 | Gerar empresas com dados válidos, mockar `AsaasService.createCustomer`, chamar sync e verificar que o `asaasCustomerId` é persistido e retornado | Feature: asaas-company-sync, Property 2: Round-trip de sincronização com Asaas |
| 3 | Gerar empresas com email e/ou documento vazios/nulos e verificar que o endpoint retorna 400 | Feature: asaas-company-sync, Property 3: Validação de campos obrigatórios para sincronização |
| 4 | Gerar empresas já sincronizadas e verificar que o endpoint retorna 400 sem alterar o ID | Feature: asaas-company-sync, Property 4: Idempotência de sincronização |
| 5 | Gerar usuários com `super` false/undefined e verificar que os endpoints retornam 403 | Feature: asaas-company-sync, Property 5: Controle de acesso superadmin |
| 6 | Gerar IDs aleatórios que não existem no banco e verificar 404 | Feature: asaas-company-sync, Property 6: Empresa não encontrada retorna 404 |
| 7 | Gerar valores ≤ 0 (negativos, zero, decimais negativos) e verificar rejeição com 400 | Feature: asaas-company-sync, Property 7: Validação de valor positivo |
| 8 | Gerar strings aleatórias que não são billingTypes válidos e verificar rejeição com 400 | Feature: asaas-company-sync, Property 8: Validação de billingType |
| 9 | Gerar datas no passado e verificar rejeição com 400 | Feature: asaas-company-sync, Property 9: Validação de data de vencimento |
| 10 | Gerar empresas sem `asaasCustomerId` e verificar que cobrança retorna 400 | Feature: asaas-company-sync, Property 10: Empresa não sincronizada não pode gerar cobrança |
| 11 | Gerar cobranças com sucesso (mock) e verificar que todos os campos obrigatórios estão presentes na resposta | Feature: asaas-company-sync, Property 11: Resposta de cobrança contém campos obrigatórios |

### Configuração

- Cada teste de propriedade deve usar `fc.assert(fc.property(...), { numRuns: 100 })`
- Cada teste deve ter um comentário referenciando a propriedade: `// Feature: asaas-company-sync, Property N: <título>`
- Mocks do `AsaasService` para evitar chamadas reais à API do Asaas
- Mocks do Sequelize para testes de controller sem banco de dados real
