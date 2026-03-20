# Design — Webhook Externo para Eventos Baileys

## Visão Geral

Esta funcionalidade adiciona um sistema de webhook externo ao helpchatsV2 que monitora eventos do Baileys e os despacha via HTTP POST para URLs configuráveis. O design prioriza:

1. **Desacoplamento** — O dispatch é assíncrono e não bloqueia o processamento de mensagens
2. **Resiliência** — Retry com backoff exponencial, timeout, e tratamento de falhas
3. **Segurança** — Assinatura HMAC-SHA256 para validação de autenticidade
4. **Observabilidade** — Log de histórico de dispatches para debugging

### Decisões de Design

- **Reutilizar `QueueIntegrations`**: Em vez de criar um modelo novo, adicionamos campos de webhook ao modelo existente (mesmo padrão do helpchats09). O `type = "webhook"` diferencia das outras integrações.
- **Campo `webhookUrl` dedicado**: Diferente do helpchats09 que reutiliza `urlN8N`, usamos um campo próprio para clareza semântica.
- **Dispatch assíncrono**: O dispatch é feito em background (fire-and-forget com retry interno) para não atrasar o processamento de mensagens. Não usamos BullMQ para simplificar — o retry é feito internamente com `setTimeout`.
- **Sem modelo separado de log**: Os últimos 50 dispatches são armazenados em um campo JSON no próprio `QueueIntegrations` (`webhookDispatchLog`). Isso evita uma tabela extra e queries adicionais. Para volume alto, pode ser migrado para tabela dedicada no futuro.
- **Processamento de mídia opcional**: Só processa mídia se o webhook estiver configurado para isso (`webhookMediaMethod !== 'none'`). Isso evita downloads desnecessários.

## Arquitetura

```mermaid
flowchart TD
    subgraph Baileys ["Baileys Socket Events"]
        MU[messages.upsert]
        MUP[messages.update]
        CU[contacts.update]
        GU[groups.update]
        CONN[connection.update]
        CALL[call]
    end

    subgraph Backend ["Backend (Express/TypeScript)"]
        WML[wbotMessageListener]
        WM[wbotMonitor]
        WB[wbot.ts]
        DWS[DispatchBaileysWebhookService]
        MPS[MediaProcessingService]
        QI[QueueIntegrations model]
        MR[mediaRoutes - /api/media/temp/:fileId]
    end

    subgraph External ["Sistemas Externos"]
        N8N[n8n / Make / App próprio]
    end

    MU --> WML
    MUP --> WML
    CU --> WML
    GU --> WML
    CONN --> WB
    CALL --> WM

    WML --> DWS
    WM --> DWS
    WB --> DWS

    DWS -->|busca webhooks ativos| QI
    DWS -->|processa mídia se necessário| MPS
    DWS -->|HTTP POST + HMAC| N8N
    MPS -->|salva arquivo temp| MR
    N8N -->|GET /api/media/temp/:id| MR
```

### Fluxo de Dados

1. **Evento Baileys** → Listener existente processa normalmente (handleMessage, etc.)
2. **Após processamento** → Chama `DispatchBaileysWebhookService({ eventType, companyId, whatsappId, data })`
3. **DispatchBaileysWebhookService**:
   - Busca `QueueIntegrations` com `type = "webhook"`, `webhookActive = true`, `companyId`
   - Filtra por `webhookEvents` que contém o `eventType`
   - Se evento é `messages.upsert`, enriquece com dados do ticket
   - Se webhook tem mídia habilitada, processa via `MediaProcessingService`
   - Monta payload com assinatura HMAC-SHA256
   - Dispara HTTP POST com retry (1s, 5s, 15s)
   - Atualiza `webhookLastStatus` e `webhookLastDispatchAt`
   - Adiciona entrada ao `webhookDispatchLog` (últimos 50)

## Componentes e Interfaces

### Backend

#### 1. `DispatchBaileysWebhookService` — Novo serviço

Arquivo: `backend/src/services/WebhookService/DispatchBaileysWebhookService.ts`

```typescript
interface DispatchRequest {
  eventType: string;       // 'messages.upsert' | 'messages.update' | etc.
  companyId: number;
  whatsappId?: number;
  data?: any;
}

interface WebhookPayload {
  event: string;
  data: any;
  timestamp: number;
  companyId: number;
  whatsappId?: number;
}
```

Responsabilidades:
- Buscar webhooks ativos para a empresa/evento
- Montar payload
- Processar mídia se necessário
- Assinar com HMAC-SHA256
- Enviar HTTP POST com retry
- Atualizar log de dispatch

#### 2. `MediaProcessingService` — Novo serviço

Arquivo: `backend/src/services/WebhookService/MediaProcessingService.ts`

Responsabilidades:
- Baixar mídia via Baileys `downloadMediaMessage`
- Converter áudio para MP3 via ffmpeg
- Retornar como base64 ou salvar como arquivo temporário
- Gerenciar limpeza de arquivos temporários (24h TTL)

#### 3. `mediaRoutes` — Nova rota

Arquivo: `backend/src/routes/mediaRoutes.ts`

- `GET /api/media/temp/:fileId` — Download de mídia temporária
  - Valida UUID format
  - Verifica expiração
  - Stream do arquivo com Content-Type correto

#### 4. `QueueIntegrations` — Campos adicionais

| Campo | Tipo | Default | Descrição |
|-------|------|---------|-----------|
| `webhookUrl` | TEXT | null | URL de destino do webhook |
| `webhookSecret` | TEXT | null | Token para assinatura HMAC-SHA256 |
| `webhookActive` | BOOLEAN | false | Se o webhook está ativo |
| `webhookEvents` | JSON | null | Array de eventos habilitados |
| `webhookMediaMethod` | ENUM('none','base64','url') | 'none' | Método de entrega de mídia |
| `webhookMediaMaxSize` | INTEGER | 10485760 | Tamanho máximo de mídia (bytes) |
| `webhookLastStatus` | INTEGER | null | Status HTTP do último dispatch |
| `webhookLastDispatchAt` | DATE | null | Timestamp do último dispatch |
| `webhookDispatchLog` | JSON | [] | Últimos 50 dispatches (circular) |

#### 5. `QueueIntegrationController` — Métodos adicionais

- `testWebhook(req, res)` — Envia evento de teste para a URL configurada
  - `POST /queue-integrations/:integrationId/test-webhook`
  - Envia payload `{ event: "webhook.test", data: { message: "Test from HelpchatsV2" }, timestamp, companyId }`
  - Retorna `{ success, statusCode, responseTime, error? }`

#### 6. Pontos de inserção nos listeners

Cada dispatch é feito com `try/catch` para não afetar o fluxo principal:

**`wbotMessageListener.ts`** — 4 pontos:
- Após `handleMessage` no `messages.upsert` → dispatch `messages.upsert`
- No handler `messages.update` → dispatch `messages.update`
- No handler `contacts.update` → dispatch `contacts.update`
- No handler `groups.update` → dispatch `groups.update`

**`wbot.ts`** — 1 ponto:
- Quando `connection === "open"` → dispatch `connection.update`

**`wbotMonitor.ts`** — 1 ponto:
- Quando chamada perdida detectada → dispatch `call`

### Frontend

#### 1. Formulário de Webhook na página de Integrações

Quando `type === "webhook"`, o formulário exibe:
- `webhookUrl` — TextField com validação de URL
- `webhookSecret` — TextField tipo password (mascarado)
- `webhookActive` — Switch on/off
- `webhookEvents` — Grupo de checkboxes (messages.upsert, messages.update, contacts.update, groups.update, connection.update, call)
- `webhookMediaMethod` — Select (Nenhum / Base64 / URL temporária)
- `webhookMediaMaxSize` — TextField numérico (em MB, convertido para bytes)
- Botão "Testar Webhook" — Chama endpoint de teste e exibe resultado
- Seção "Histórico" — Tabela com últimos dispatches (timestamp, evento, status, tempo)

#### 2. Indicador de status na lista

Na lista de integrações, webhooks exibem um Chip colorido:
- Verde: último dispatch com sucesso (2xx)
- Vermelho: último dispatch com falha
- Cinza: nunca disparado

## Payload do Webhook

### Estrutura base

```json
{
  "event": "messages.upsert",
  "data": { ... },
  "timestamp": 1710000000000,
  "companyId": 2,
  "whatsappId": 1
}
```

### Payload por evento

#### `messages.upsert`
```json
{
  "event": "messages.upsert",
  "data": {
    "messages": [{ /* mensagem Baileys completa */ }],
    "type": "notify",
    "ticketInfo": {
      "queueId": 5,
      "userId": 12,
      "tagIds": [1, 3]
    },
    "processedMedia": {
      "type": "base64",
      "data": "iVBORw0KGgo...",
      "mimeType": "image/jpeg",
      "fileName": "photo.jpg",
      "size": 45230
    }
  },
  "timestamp": 1710000000000,
  "companyId": 2,
  "whatsappId": 1
}
```

#### `messages.update`
```json
{
  "event": "messages.update",
  "data": {
    "key": { "remoteJid": "5511999999999@s.whatsapp.net", "id": "ABC123", "fromMe": true },
    "update": { "status": 3 }
  },
  "timestamp": 1710000000000,
  "companyId": 2,
  "whatsappId": 1
}
```

#### `connection.update`
```json
{
  "event": "connection.update",
  "data": {
    "connection": "open",
    "whatsapp": { "id": 1, "name": "Principal", "status": "CONNECTED" }
  },
  "timestamp": 1710000000000,
  "companyId": 2,
  "whatsappId": 1
}
```

#### `call`
```json
{
  "event": "call",
  "data": {
    "callId": "ABC123",
    "from": "5511999999999@s.whatsapp.net",
    "type": "missed",
    "timestamp": "2025-03-19T12:00:00.000Z"
  },
  "timestamp": 1710000000000,
  "companyId": 2,
  "whatsappId": 1
}
```

#### `webhook.test`
```json
{
  "event": "webhook.test",
  "data": { "message": "Test from HelpchatsV2", "integrationId": 5 },
  "timestamp": 1710000000000,
  "companyId": 2
}
```

### Headers HTTP

| Header | Valor |
|--------|-------|
| `Content-Type` | `application/json` |
| `User-Agent` | `HelpchatsV2-Webhook/1.0` |
| `X-Webhook-Signature` | `sha256=<hex_hmac_digest>` (se secret configurado) |
| `X-Webhook-Event` | Nome do evento (ex: `messages.upsert`) |
| `X-Webhook-Timestamp` | Timestamp Unix em ms |

## Tratamento de Erros

### Retry com Backoff Exponencial

| Tentativa | Delay | Timeout |
|-----------|-------|---------|
| 1ª | 0s (imediato) | 10s |
| 2ª | 1s | 10s |
| 3ª | 5s | 10s |

Após 3 falhas, o dispatch é registrado como falha no log e o sistema segue.

### Tabela de Erros

| Cenário | Comportamento |
|---------|---------------|
| URL inválida na configuração | Validação impede salvar |
| Timeout na requisição | Retry com backoff |
| Status HTTP >= 400 | Retry com backoff |
| Erro de rede (ECONNREFUSED, etc.) | Retry com backoff |
| Mídia muito grande | Omite mídia, inclui `mediaSkipped: true` |
| Erro ao baixar mídia | Envia payload sem mídia, loga erro |
| Erro no dispatch service | Loga erro, não afeta processamento de mensagens |

## Propriedades de Corretude

### Propriedade 1: Dispatch não bloqueia processamento de mensagens

*Para qualquer* evento Baileys, o dispatch de webhook deve ser executado de forma assíncrona e envolvido em `try/catch`, de modo que uma falha no dispatch nunca impeça o processamento normal da mensagem.

**Valida: Requisito 2.8**

### Propriedade 2: Filtragem correta de eventos

*Para qualquer* webhook ativo, o sistema deve disparar o webhook se e somente se o `eventType` estiver presente no array `webhookEvents` da integração.

**Valida: Requisitos 1.3, 2.1**

### Propriedade 3: Assinatura HMAC válida

*Para qualquer* webhook com `webhookSecret` configurado, o header `X-Webhook-Signature` deve conter `sha256=` seguido do HMAC-SHA256 hexadecimal do body JSON usando o secret como chave. O destino deve poder reproduzir a assinatura.

**Valida: Requisitos 6.1, 6.2**

### Propriedade 4: Retry respeita backoff

*Para qualquer* falha de dispatch, o sistema deve tentar no máximo 3 vezes com delays crescentes (1s, 5s), e registrar o resultado final no log.

**Valida: Requisito 2.7**

### Propriedade 5: Mídia processada corretamente

*Para qualquer* mensagem com mídia e webhook com `webhookMediaMethod !== 'none'`, o campo `processedMedia` deve conter `type`, `data`, `mimeType`, `fileName` e `size`. Se a mídia exceder o limite, deve conter `mediaSkipped: true`.

**Valida: Requisitos 3.1, 3.2, 3.4**

### Propriedade 6: Log circular de dispatches

*Para qualquer* webhook, o `webhookDispatchLog` deve conter no máximo 50 entradas, com as mais recentes no início do array.

**Valida: Requisito 4.2**
