# Design — Notificação Pré-Expiração

## Visão Geral

Esta funcionalidade implementa um sistema de notificação preventiva que alerta empresas clientes 3 dias antes do vencimento da assinatura, através de dois canais: um banner visual na página de Assinatura do frontend e uma mensagem WhatsApp enviada automaticamente por um cron job diário.

O sistema se integra à infraestrutura existente de gerenciamento de assinaturas, estendendo o `subscriptionUtils.js` com um novo estado `pre_expiration`, criando um componente `PreExpirationBanner.jsx` similar ao `GracePeriodBanner.jsx`, e adicionando um cron job no `server.ts` que utiliza o helper `SendMessage` para enviar notificações WhatsApp.

Um campo `lastPreExpirationNotification` na tabela `Companies` garante envio único por ciclo de vencimento.

## Arquitetura

```mermaid
flowchart TD
    subgraph Frontend
        SU[subscriptionUtils.js] -->|estado pre_expiration| PEB[PreExpirationBanner.jsx]
        PEB -->|exibido na| SP[Subscription Page]
    end

    subgraph Backend
        CRON[Cron Job - 09:00 diário] -->|consulta| DB[(Companies table)]
        CRON -->|busca admin| USR[(Users table)]
        CRON -->|verifica conexão| WA[GetDefaultWhatsApp]
        WA -->|envia via| SM[SendMessage helper]
        SM -->|wbot.sendMessage| WAPI[WhatsApp API]
        CRON -->|atualiza| LPN[lastPreExpirationNotification]
    end

    DB -->|dueDate| SU
```

### Fluxo do Cron Job

```mermaid
sequenceDiagram
    participant CRON as Cron Job (09:00)
    participant DB as Database
    participant WA as GetDefaultWhatsApp
    participant SM as SendMessage

    CRON->>DB: Buscar Companies com dueDate = hoje + 3 dias
    DB-->>CRON: Lista de companies
    loop Para cada company (exceto id=1)
        CRON->>DB: Verificar lastPreExpirationNotification
        alt Já notificada neste ciclo
            CRON->>CRON: Pular (log info)
        else Não notificada
            CRON->>DB: Buscar admin user da company
            CRON->>WA: GetDefaultWhatsApp(companyId)
            alt WhatsApp CONNECTED
                CRON->>SM: SendMessage(whatsapp, messageData)
                SM-->>CRON: Sucesso
                CRON->>DB: Atualizar lastPreExpirationNotification
            else WhatsApp não conectado
                CRON->>CRON: Log warning, continuar
            end
        end
    end
```

## Componentes e Interfaces

### 1. subscriptionUtils.js (Extensão)

Estender `getSubscriptionState()` para retornar o estado `pre_expiration` quando a assinatura está a 3 dias ou menos do vencimento.

```typescript
// Nova constante
export const PRE_EXPIRATION_DAYS = 3;

// Retorno estendido de getSubscriptionState:
interface SubscriptionState {
  status: 'active' | 'pre_expiration' | 'grace' | 'blocked';
  daysRemaining: number;
  dueDate: string | null;
}
```

Lógica de prioridade dos estados (ordem de avaliação):
1. Superadmin ou sem dueDate → `active`
2. `now > dueDate + GRACE_PERIOD_DAYS` → `blocked`
3. `now > dueDate` → `grace`
4. `now <= dueDate` e `dueDate - now <= PRE_EXPIRATION_DAYS` → `pre_expiration`
5. Caso contrário → `active`

### 2. PreExpirationBanner.jsx (Novo Componente)

Componente React seguindo o padrão do `GracePeriodBanner.jsx`:

```jsx
// Props: nenhuma (usa useAuth() e getSubscriptionState())
// Renderiza: Alert severity="warning" com botão de ação
// Visível apenas quando status === 'pre_expiration'
// Botão navega para /helpchat/subscription
```

### 3. PreExpirationNotificationJob (Novo Módulo Backend)

Serviço isolado em `backend/src/jobs/PreExpirationNotificationJob.ts`:

```typescript
interface PreExpirationNotificationJob {
  run(): Promise<void>;
}

// Responsabilidades:
// 1. Consultar companies com dueDate = hoje + 3 dias
// 2. Filtrar: excluir companyId === 1, verificar lastPreExpirationNotification
// 3. Para cada company elegível:
//    a. Buscar admin user (profile === 'admin')
//    b. Obter WhatsApp via GetDefaultWhatsApp
//    c. Enviar mensagem via SendMessage
//    d. Atualizar lastPreExpirationNotification
```

### 4. Registro do Cron Job (server.ts)

Adicionar ao `server.ts` seguindo o padrão existente do `FlowExecutionCleanupJob`:

```typescript
cron.schedule("0 9 * * *", async () => {
  // Executa PreExpirationNotificationJob.run()
});
```

## Modelos de Dados

### Alteração no Modelo Company

Novo campo na tabela `Companies`:

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| `lastPreExpirationNotification` | `DATE` | Sim | `null` | Data do último envio de notificação pré-expiração |

Migration: `20260201000000-add-lastPreExpirationNotification-to-companies.ts`

```typescript
// Migration
{
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("Companies", "lastPreExpirationNotification", {
      type: Sequelize.DATE,
      allowNull: true,
      defaultValue: null
    });
  },
  down: async (queryInterface) => {
    await queryInterface.removeColumn("Companies", "lastPreExpirationNotification");
  }
}
```

Atualização no modelo `Company.ts`:

```typescript
@Column({ allowNull: true })
lastPreExpirationNotification: Date;
```

### Lógica de Controle de Envio Único

Para determinar se a notificação já foi enviada no ciclo atual:
- Comparar `lastPreExpirationNotification` com o `dueDate` atual
- Se `lastPreExpirationNotification` >= `dueDate - PRE_EXPIRATION_DAYS` e `lastPreExpirationNotification` <= `dueDate`, a notificação já foi enviada para este ciclo
- Quando o `dueDate` é renovado para uma data futura, o campo `lastPreExpirationNotification` automaticamente fica fora do intervalo do novo ciclo, permitindo nova notificação

### Formato da Mensagem WhatsApp

```
Olá! Informamos que a assinatura da empresa {nomeEmpresa} vence em 3 dias, no dia {DD/MM/YYYY}.

Acesse o sistema para regularizar sua assinatura e evitar a interrupção dos serviços.
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Cálculo correto do estado de pré-expiração

*Para qualquer* Company com dueDate definido e companyId != 1, e *para qualquer* data atual: se a diferença entre dueDate e a data atual é de 0 a 3 dias (inclusive) e a assinatura não está vencida, o estado retornado deve ser `pre_expiration` com `daysRemaining` igual à diferença em dias; se a diferença é maior que 3 dias, o estado deve ser `active`.

**Valida: Requisitos 1.1, 1.2**

### Propriedade 2: Superadmin sempre ativo

*Para qualquer* data atual e *para qualquer* valor de dueDate (incluindo null), quando companyId é 1, `getSubscriptionState()` deve retornar status `active`.

**Valida: Requisitos 1.3**

### Propriedade 3: Idempotência do cálculo de estado

*Para qualquer* estado de assinatura válido, calcular o estado com `getSubscriptionState()`, formatar a data resultante, e recalcular o estado a partir dos mesmos inputs deve produzir um objeto equivalente ao primeiro cálculo.

**Valida: Requisitos 1.5**

### Propriedade 4: Visibilidade do banner condicionada ao estado

*Para qualquer* estado de assinatura retornado por `getSubscriptionState()`, o `PreExpirationBanner` deve renderizar (ser visível) se e somente se o status é `pre_expiration`. Para os estados `active`, `grace` e `blocked`, o banner não deve renderizar.

**Valida: Requisitos 2.1, 2.2, 2.3**

### Propriedade 5: Filtragem correta de empresas elegíveis para notificação

*Para qualquer* conjunto de Companies no banco de dados, o cron job deve selecionar para notificação apenas as empresas onde: (a) companyId != 1, (b) dueDate é exatamente 3 dias à frente da data atual, e (c) `lastPreExpirationNotification` não corresponde ao ciclo de vencimento atual.

**Valida: Requisitos 3.1, 3.2, 3.3**

### Propriedade 6: Resiliência a falhas no envio

*Para qualquer* lista de empresas elegíveis, se o envio de WhatsApp falhar para uma empresa (seja por falta de conexão ou erro no envio), o job deve continuar processando as empresas restantes sem interrupção.

**Valida: Requisitos 3.4, 3.5**

### Propriedade 7: Idempotência do envio de notificação

*Para qualquer* Company elegível, executar o cron job duas vezes consecutivas deve resultar em exatamente uma notificação enviada. Após o primeiro envio, `lastPreExpirationNotification` é atualizado, e a segunda execução deve pular a empresa.

**Valida: Requisitos 4.1, 4.2**

### Propriedade 8: Renovação permite nova notificação

*Para qualquer* Company que já recebeu notificação (lastPreExpirationNotification preenchido), quando o dueDate é atualizado para uma nova data futura, o campo lastPreExpirationNotification deve ficar fora do intervalo do novo ciclo, permitindo que o cron job envie uma nova notificação.

**Valida: Requisitos 4.3**

### Propriedade 9: Conteúdo da mensagem contém campos obrigatórios em texto simples

*Para qualquer* Company com nome e dueDate válidos, a mensagem gerada deve conter o nome da empresa, a data de vencimento formatada em DD/MM/YYYY, e deve ser enviada sem mediaPath (texto simples apenas).

**Valida: Requisitos 5.2, 5.4**

## Tratamento de Erros

| Cenário | Tratamento | Log |
|---------|-----------|-----|
| Company sem conexão WhatsApp ativa | Pular empresa, continuar processamento | `logger.warn("Company {id}: sem WhatsApp conectado, pulando notificação")` |
| Falha no envio da mensagem WhatsApp | Capturar erro, pular empresa, continuar | `logger.error("Company {id}: erro ao enviar notificação pré-expiração: {error}")` |
| Nenhum admin user encontrado para a company | Pular empresa, continuar processamento | `logger.warn("Company {id}: nenhum usuário admin encontrado")` |
| GetDefaultWhatsApp lança AppError | Capturar, tratar como "sem conexão" | `logger.warn("Company {id}: {error.message}")` |
| Erro geral no cron job (fora do loop) | Log do erro, não derrubar o servidor | `logger.error("Erro no job de notificação pré-expiração: {error}")` |
| dueDate em formato inválido | Pular empresa (moment retorna invalid) | `logger.warn("Company {id}: dueDate inválido")` |

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários para exemplos específicos e casos de borda com testes baseados em propriedades para validação universal.

### Testes Unitários

Focados em exemplos concretos, integrações e edge cases:

- `getSubscriptionState()` com dueDate null/undefined retorna active
- `PreExpirationBanner` renderiza botão que navega para `/helpchat/subscription`
- Mensagem de pré-expiração contém orientação para regularizar (texto estático)
- Cron job registrado com schedule `"0 9 * * *"`

### Testes Baseados em Propriedades

Biblioteca: **fast-check** (já compatível com o ecossistema Jest/TypeScript do projeto)

Configuração: mínimo de 100 iterações por teste.

Cada teste deve referenciar a propriedade do design com o formato:
`Feature: pre-expiration-notification, Property {N}: {título}`

Propriedades a implementar:

1. **Feature: pre-expiration-notification, Property 1: Cálculo correto do estado de pré-expiração** — Gerar datas aleatórias e verificar que o estado retornado corresponde à diferença de dias.

2. **Feature: pre-expiration-notification, Property 2: Superadmin sempre ativo** — Gerar datas aleatórias com companyId=1 e verificar que o estado é sempre active.

3. **Feature: pre-expiration-notification, Property 3: Idempotência do cálculo de estado** — Gerar estados válidos, calcular duas vezes e verificar equivalência.

4. **Feature: pre-expiration-notification, Property 4: Visibilidade do banner condicionada ao estado** — Gerar estados aleatórios e verificar que o banner renderiza se e somente se status é pre_expiration.

5. **Feature: pre-expiration-notification, Property 5: Filtragem correta de empresas elegíveis** — Gerar conjuntos aleatórios de companies com diferentes dueDates, companyIds e lastPreExpirationNotification, e verificar que apenas as elegíveis são selecionadas.

6. **Feature: pre-expiration-notification, Property 6: Resiliência a falhas no envio** — Gerar listas de companies onde algumas falham no envio, e verificar que todas as demais são processadas.

7. **Feature: pre-expiration-notification, Property 7: Idempotência do envio de notificação** — Executar o job duas vezes e verificar que cada company recebe exatamente uma notificação.

8. **Feature: pre-expiration-notification, Property 8: Renovação permite nova notificação** — Gerar companies com lastPreExpirationNotification preenchido e dueDate renovado, verificar elegibilidade.

9. **Feature: pre-expiration-notification, Property 9: Conteúdo da mensagem contém campos obrigatórios** — Gerar nomes de empresa e datas aleatórias, verificar que a mensagem contém todos os campos e não inclui mediaPath.
