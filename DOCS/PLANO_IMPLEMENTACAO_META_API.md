# 📋 PLANO DE IMPLEMENTAÇÃO: WHATSAPP CLOUD API (META)

## 🎯 OBJETIVO

Implementar a WhatsApp Cloud API oficial da Meta como novo provider, mantendo **Baileys** e **WhatsMeow** funcionando normalmente. A implementação será feita via **integração direta no backend Node.js** (sem container separado).

---

## 📐 ARQUITETURA

### Estrutura de Arquivos

```
backend/src/
├── services/
│   └── WhatsappService/
│       ├── interfaces/
│       │   └── IWhatsAppProvider.ts          ✅ (já existe)
│       ├── providers/
│       │   ├── BaileysProvider.ts            ✅ (já existe - manter)
│       │   ├── WhatsMeowProvider.ts          ✅ (já existe - manter)
│       │   └── MetaAPIProvider.ts            🆕 (criar)
│       ├── WhatsAppServiceFactory.ts         🔧 (adicionar case 'meta')
│       └── helpers/
│           ├── messageConverter.ts           ✅ (já existe)
│           └── metaMessageConverter.ts      🆕 (criar)
├── controllers/
│   ├── WhatsAppController.ts                 🔧 (adicionar métodos Meta)
│   └── WebHookMetaController.ts              🆕 (criar)
├── routes/
│   ├── whatsappRoutes.ts                     🔧 (adicionar rotas Meta)
│   └── webHookRoutes.ts                      🔧 (adicionar rotas webhook Meta)
├── services/
│   ├── MetaAPIServices/
│   │   ├── MetaOAuthService.ts               🆕 (criar)
│   │   ├── MetaWebhookService.ts             🆕 (criar)
│   │   ├── MetaMediaService.ts               🆕 (criar)
│   │   └── MetaTemplateService.ts             🆕 (criar)
│   └── WbotServices/
│       ├── SendWhatsAppMessage.ts            ✅ (já funciona - manter)
│       └── SendWhatsAppMedia.ts              ✅ (já funciona - manter)
└── models/
    └── Whatsapp.ts                           🔧 (adicionar campos Meta)
```

---

## 📅 FASES DE IMPLEMENTAÇÃO

---

## 🔵 FASE 1: PREPARAÇÃO E BANCO DE DADOS

**Duração:** 2-3 dias  
**Objetivo:** Preparar estrutura de dados e migração

### Task 1.1: Migração de Banco de Dados

**Arquivo:** `backend/src/database/migrations/XXXXXX-add-meta-api-fields.ts`

**Ações:**
- [ ] Criar migration para adicionar campos Meta no modelo `Whatsapp`:
  ```sql
  ALTER TABLE Whatsapps ADD COLUMN "metaAccessToken" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaBusinessPhoneNumberId" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaWabaId" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaAppId" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaAppSecret" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaWebhookVerifyToken" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaRefreshToken" TEXT;
  ALTER TABLE Whatsapps ADD COLUMN "metaTokenExpiresAt" TIMESTAMP;
  ```

**Validação:**
- [ ] Migration executada com sucesso
- [ ] Campos aparecem no banco de dados
- [ ] Não quebra queries existentes

---

### Task 1.2: Atualizar Modelo Whatsapp

**Arquivo:** `backend/src/models/Whatsapp.ts`

**Ações:**
- [ ] Adicionar campos Meta API após linha 126 (`tokenMeta`):
  ```typescript
  @Column(DataType.TEXT)
  metaAccessToken: string;

  @Column(DataType.TEXT)
  metaBusinessPhoneNumberId: string;

  @Column(DataType.TEXT)
  metaWabaId: string;

  @Column(DataType.TEXT)
  metaAppId: string;

  @Column(DataType.TEXT)
  metaAppSecret: string;

  @Column(DataType.TEXT)
  metaWebhookVerifyToken: string;

  @Column(DataType.TEXT)
  metaRefreshToken: string;

  @Column
  metaTokenExpiresAt: Date;
  ```

**Validação:**
- [ ] Modelo compila sem erros
- [ ] Campos são opcionais (AllowNull)
- [ ] Não quebra código existente

---

### Task 1.3: Criar Configuração Meta API

**Arquivo:** `backend/src/config/metaApi.ts` (novo)

**Ações:**
- [ ] Criar arquivo de configuração:
  ```typescript
  export default {
    GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION || 'v18.0',
    GRAPH_API_BASE_URL: 'https://graph.facebook.com',
    OAUTH_BASE_URL: 'https://www.facebook.com',
    WEBHOOK_VERIFY_TIMEOUT: 5000,
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000
  };
  ```

**Validação:**
- [ ] Arquivo criado
- [ ] Variáveis de ambiente documentadas

---

## 🟢 FASE 2: META API PROVIDER

**Duração:** 5-7 dias  
**Objetivo:** Implementar provider completo da Meta API

### Task 2.1: Criar MetaAPIProvider Base

**Arquivo:** `backend/src/services/WhatsappService/providers/MetaAPIProvider.ts` (novo)

**Ações:**
- [ ] Criar classe `MetaAPIProvider` implementando `IWhatsAppProvider`
- [ ] Implementar métodos básicos de sessão:
  - `startSession()` - Validar credenciais
  - `stopSession()` - Limpar listeners
  - `getStatus()` - Verificar status via API
  - `getQRCode()` - Retornar null (não usa QR)
  - `pauseSession()` - Marcar como pausado
  - `resumeSession()` - Marcar como ativo
  - `restartSession()` - Revalidar credenciais
- [ ] Implementar EventEmitter para eventos
- [ ] Criar cliente HTTP (axios) configurado

**Estrutura Base:**
```typescript
import { IWhatsAppProvider, IWhatsAppMessage, IConnectionUpdate } from '../interfaces/IWhatsAppProvider';
import axios, { AxiosInstance } from 'axios';
import { EventEmitter } from 'events';
import Whatsapp from '../../../models/Whatsapp';
import logger from '../../../utils/logger';
import metaApiConfig from '../../../config/metaApi';

export class MetaAPIProvider implements IWhatsAppProvider {
  private apiClient: AxiosInstance;
  private eventEmitter: EventEmitter;
  private activeSessions: Map<number, boolean> = new Map();

  constructor() {
    this.apiClient = axios.create({
      baseURL: metaApiConfig.GRAPH_API_BASE_URL,
      timeout: 30000
    });
    this.eventEmitter = new EventEmitter();
  }

  // Implementar todos os métodos da interface
}
```

**Validação:**
- [ ] Classe compila sem erros
- [ ] Implementa todos os métodos da interface
- [ ] Não quebra providers existentes

---

### Task 2.2: Implementar Envio de Mensagens

**Arquivo:** `backend/src/services/WhatsappService/providers/MetaAPIProvider.ts`

**Ações:**
- [ ] Implementar `sendTextMessage()`:
  - Buscar credenciais do Whatsapp
  - Formatar payload conforme documentação Meta
  - Fazer POST para `https://graph.facebook.com/v18.0/{phone_id}/messages`
  - Tratar erros e retries
  - Converter resposta para `IWhatsAppMessage`

- [ ] Implementar `sendMediaMessage()`:
  - Suportar tipos: image, video, audio, document
  - Upload de mídia se necessário (ou usar URL pública)
  - Formatar payload com `type: "image"`, `type: "video"`, etc.
  - Incluir caption quando disponível

- [ ] Implementar `sendMessage()` (wrapper)

**Referência Whatscrm:**
- `whatscrm/upload_this/functions/function.js` linha 1565 (`sendMetaMsg`)

**Validação:**
- [ ] Envio de texto funciona
- [ ] Envio de mídia funciona
- [ ] Erros são tratados corretamente
- [ ] Retries funcionam

---

### Task 2.3: Implementar Conversão de Mensagens

**Arquivo:** `backend/src/services/WhatsappService/helpers/metaMessageConverter.ts` (novo)

**Ações:**
- [ ] Criar função `convertMetaToWAMessage()`:
  - Converter formato Meta webhook → `IWhatsAppMessage`
  - Suportar tipos: text, image, video, audio, document, location, interactive
  - Extrair dados de contato (nome, número)
  - Mapear timestamps

- [ ] Criar função `convertWAMessageToMeta()`:
  - Converter `IWhatsAppMessage` → Formato Meta API
  - Para envio de mensagens

**Estrutura:**
```typescript
export function convertMetaToWAMessage(metaMessage: any, metaContact?: any): IWhatsAppMessage {
  // Converter formato Meta para IWhatsAppMessage
}

export function convertWAMessageToMeta(waMessage: IWhatsAppMessage): any {
  // Converter IWhatsAppMessage para formato Meta
}
```

**Validação:**
- [ ] Conversão de texto funciona
- [ ] Conversão de mídia funciona
- [ ] Conversão de localização funciona
- [ ] Conversão de interativos funciona

---

### Task 2.4: Implementar Eventos e Listeners

**Arquivo:** `backend/src/services/WhatsappService/providers/MetaAPIProvider.ts`

**Ações:**
- [ ] Implementar `onMessage()`:
  - Registrar callback no EventEmitter
  - Eventos serão disparados pelo webhook

- [ ] Implementar `onConnectionUpdate()`:
  - Registrar callback para atualizações de conexão
  - Status será atualizado via verificação de credenciais

- [ ] Implementar `removeAllListeners()`

- [ ] Implementar `isSessionActive()`:
  - Verificar se credenciais são válidas
  - Verificar se token não expirou

- [ ] Implementar `getSessionInfo()`:
  - Buscar informações do número via API Meta
  - Retornar número, nome, plataforma

**Validação:**
- [ ] Listeners são registrados corretamente
- [ ] Eventos são disparados quando webhook recebe mensagem
- [ ] Status é atualizado corretamente

---

### Task 2.5: Adicionar ao Factory

**Arquivo:** `backend/src/services/WhatsappService/WhatsAppServiceFactory.ts`

**Ações:**
- [ ] Importar `MetaAPIProvider`
- [ ] Adicionar instância singleton:
  ```typescript
  private static metaAPIProviderInstance: MetaAPIProvider | null = null;
  ```
- [ ] Adicionar case no switch:
  ```typescript
  case 'meta':
  case 'meta-api':
    if (!this.metaAPIProviderInstance) {
      this.metaAPIProviderInstance = new MetaAPIProvider();
    }
    return this.metaAPIProviderInstance;
  ```
- [ ] Atualizar `clearInstances()`

**Validação:**
- [ ] Factory retorna MetaAPIProvider quando `provider === 'meta'`
- [ ] Não quebra seleção de outros providers
- [ ] Singleton funciona corretamente

---

## 🟡 FASE 3: WEBHOOKS

**Duração:** 3-4 dias  
**Objetivo:** Implementar recebimento de mensagens via webhooks

### Task 3.1: Criar Controller de Webhook

**Arquivo:** `backend/src/controllers/WebHookMetaController.ts` (novo)

**Ações:**
- [ ] Criar função `verifyWebhook()`:
  - GET `/webhook/meta/:whatsappId`
  - Verificar `hub.verify_token` com token do Whatsapp
  - Retornar `hub.challenge` se válido
  - Retornar 403 se inválido

- [ ] Criar função `handleWebhook()`:
  - POST `/webhook/meta/:whatsappId`
  - Processar eventos: `messages`, `statuses`, `message_template_status_update`
  - Validar `phone_number_id` corresponde ao Whatsapp
  - Responder 200 OK imediatamente

**Estrutura:**
```typescript
export const verifyWebhook = async (req, res) => {
  const { whatsappId } = req.params;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  // Buscar Whatsapp e verificar token
  // Retornar challenge se válido
};

export const handleWebhook = async (req, res) => {
  const { whatsappId } = req.params;
  const body = req.body;

  // Responder 200 OK imediatamente
  res.sendStatus(200);

  // Processar eventos em background
  // ...
};
```

**Referência Whatscrm:**
- `whatscrm/upload_this/routes/inbox.js` linha 149-202 (verificação)
- `whatscrm/upload_this/routes/inbox.js` linha 30-110 (processamento)

**Validação:**
- [ ] Verificação de webhook funciona
- [ ] Processamento de mensagens funciona
- [ ] Processamento de status funciona
- [ ] Responde 200 OK rapidamente

---

### Task 3.2: Criar Serviço de Processamento de Webhook

**Arquivo:** `backend/src/services/MetaAPIServices/MetaWebhookService.ts` (novo)

**Ações:**
- [ ] Criar função `processWebhookMessage()`:
  - Processar array de `messages` do webhook
  - Converter cada mensagem via `convertMetaToWAMessage()`
  - Disparar evento `message` no provider
  - Integrar com `handleMessage()` existente

- [ ] Criar função `processWebhookStatus()`:
  - Processar array de `statuses` do webhook
  - Atualizar `Message.status` no banco
  - Mapear: `sent`, `delivered`, `read`, `failed`

- [ ] Criar função `processWebhookEntry()`:
  - Processar `entry[0].changes[0].value`
  - Identificar tipo de evento
  - Chamar função apropriada

**Estrutura:**
```typescript
export async function processWebhookMessage(
  whatsappId: number,
  metaMessage: any,
  metaContact: any
): Promise<void> {
  // Converter e disparar evento
}

export async function processWebhookStatus(
  whatsappId: number,
  status: any
): Promise<void> {
  // Atualizar status no banco
}
```

**Referência Whatscrm:**
- `whatscrm/upload_this/helper/inbox/meta/index.js` linha 175-309 (`processMetaMsg`)

**Validação:**
- [ ] Mensagens são processadas corretamente
- [ ] Status são atualizados no banco
- [ ] Eventos são disparados no provider

---

### Task 3.3: Integrar Webhook com Provider

**Arquivo:** `backend/src/services/MetaAPIServices/MetaWebhookService.ts`

**Ações:**
- [ ] No `processWebhookMessage()`:
  - Obter instância do provider via Factory
  - Disparar evento `message:${whatsappId}` no EventEmitter
  - Provider já tem listeners registrados

- [ ] Garantir que `setupProviderMessageListener()` funciona com Meta:
  - Verificar se já funciona (deve funcionar, pois usa interface)
  - Testar integração completa

**Validação:**
- [ ] Webhook dispara eventos no provider
- [ ] Listeners recebem mensagens
- [ ] Fluxo completo funciona: Webhook → Provider → handleMessage()

---

### Task 3.4: Adicionar Rotas de Webhook

**Arquivo:** `backend/src/routes/webHookRoutes.ts`

**Ações:**
- [ ] Adicionar rotas Meta:
  ```typescript
  import * as WebHookMetaController from '../controllers/WebHookMetaController';

  webHooksRoutes.get('/meta/:whatsappId', WebHookMetaController.verifyWebhook);
  webHooksRoutes.post('/meta/:whatsappId', WebHookMetaController.handleWebhook);
  ```

**Validação:**
- [ ] Rotas estão registradas
- [ ] Acessíveis via `/webhook/meta/:whatsappId`
- [ ] Não conflitam com rotas existentes

---

## 🔴 FASE 4: OAUTH E CONFIGURAÇÃO

**Duração:** 4-5 dias  
**Objetivo:** Implementar fluxo OAuth e configuração no frontend

### Task 4.1: Criar Serviço OAuth

**Arquivo:** `backend/src/services/MetaAPIServices/MetaOAuthService.ts` (novo)

**Ações:**
- [ ] Criar função `generateOAuthUrl()`:
  - Gerar URL de autorização Facebook
  - Incluir `client_id`, `redirect_uri`, `scope`, `state`
  - Scope: `whatsapp_business_management`, `whatsapp_business_messaging`

- [ ] Criar função `handleOAuthCallback()`:
  - Trocar `code` por `access_token`
  - Obter informações do número business
  - Salvar credenciais no Whatsapp
  - Gerar `webhook_verify_token` aleatório

- [ ] Criar função `refreshAccessToken()`:
  - Renovar token expirado
  - Atualizar no banco

**Estrutura:**
```typescript
export async function generateOAuthUrl(
  whatsappId: number,
  redirectUri: string
): Promise<string> {
  // Gerar URL OAuth
}

export async function handleOAuthCallback(
  whatsappId: number,
  code: string,
  redirectUri: string
): Promise<void> {
  // Trocar code por token e salvar
}

export async function refreshAccessToken(
  whatsappId: number
): Promise<string> {
  // Renovar token
}
```

**Validação:**
- [ ] URL OAuth é gerada corretamente
- [ ] Callback processa código e salva token
- [ ] Refresh token funciona

---

### Task 4.2: Criar Controller OAuth

**Arquivo:** `backend/src/controllers/WhatsAppController.ts`

**Ações:**
- [ ] Adicionar método `connectMeta()`:
  - POST `/whatsapp/:whatsappId/meta/connect`
  - Gerar URL OAuth
  - Retornar URL para redirecionamento

- [ ] Adicionar método `metaCallback()`:
  - GET `/whatsapp/:whatsappId/meta/callback`
  - Processar código OAuth
  - Salvar credenciais
  - Redirecionar para frontend

- [ ] Adicionar método `disconnectMeta()`:
  - POST `/whatsapp/:whatsappId/meta/disconnect`
  - Limpar credenciais
  - Atualizar status

**Validação:**
- [ ] Fluxo OAuth completo funciona
- [ ] Credenciais são salvas corretamente
- [ ] Desconexão limpa dados

---

### Task 4.3: Adicionar Rotas OAuth

**Arquivo:** `backend/src/routes/whatsappRoutes.ts`

**Ações:**
- [ ] Adicionar rotas Meta:
  ```typescript
  whatsappRoutes.post('/whatsapp/:whatsappId/meta/connect', isAuth, WhatsAppController.connectMeta);
  whatsappRoutes.get('/whatsapp/:whatsappId/meta/callback', WhatsAppController.metaCallback);
  whatsappRoutes.post('/whatsapp/:whatsappId/meta/disconnect', isAuth, WhatsAppController.disconnectMeta);
  ```

**Validação:**
- [ ] Rotas estão registradas
- [ ] Middleware de autenticação aplicado corretamente

---

### Task 4.4: Frontend - Formulário de Configuração

**Arquivo:** `frontend/src/pages/WhatsApp/WhatsAppModal.tsx` (ou similar)

**Ações:**
- [ ] Adicionar opção "Meta API" no seletor de provider
- [ ] Mostrar campos quando provider = "meta":
  - Botão "Conectar com Facebook"
  - Campos: App ID, App Secret (opcional, pode vir do OAuth)
  - Status da conexão
  - Botão "Desconectar"

- [ ] Implementar fluxo OAuth:
  - Abrir popup/redirect para URL OAuth
  - Processar callback
  - Atualizar UI

**Validação:**
- [ ] Formulário funciona
- [ ] OAuth flow funciona no frontend
- [ ] Status é atualizado corretamente

---

## 🟣 FASE 5: DOWNLOAD DE MÍDIA

**Duração:** 2-3 dias  
**Objetivo:** Implementar download de mídias recebidas

### Task 5.1: Criar Serviço de Mídia

**Arquivo:** `backend/src/services/MetaAPIServices/MetaMediaService.ts` (novo)

**Ações:**
- [ ] Criar função `downloadMetaMedia()`:
  - Receber `media_id` e `access_token`
  - Fazer GET para `https://graph.facebook.com/v19.0/{media_id}/`
  - Obter URL da mídia
  - Download do arquivo
  - Salvar no sistema de arquivos (usar estrutura existente)
  - Retornar caminho do arquivo

**Estrutura:**
```typescript
export async function downloadMetaMedia(
  mediaId: string,
  accessToken: string,
  companyId: number
): Promise<string> {
  // 1. Obter URL da mídia
  // 2. Download
  // 3. Salvar arquivo
  // 4. Retornar caminho
}
```

**Referência Whatscrm:**
- `whatscrm/upload_this/helper/inbox/meta/index.js` linha 25-58 (`downloadAndSaveMedia`)

**Validação:**
- [ ] Download de imagem funciona
- [ ] Download de vídeo funciona
- [ ] Download de áudio funciona
- [ ] Download de documento funciona
- [ ] Arquivos são salvos corretamente

---

### Task 5.2: Integrar Download no Webhook

**Arquivo:** `backend/src/services/MetaAPIServices/MetaWebhookService.ts`

**Ações:**
- [ ] No `processWebhookMessage()`:
  - Detectar mensagens com mídia (image, video, audio, document)
  - Chamar `downloadMetaMedia()` antes de converter
  - Substituir `media_id` por URL local na conversão

**Validação:**
- [ ] Mídias são baixadas automaticamente
- [ ] URLs locais são usadas nas mensagens
- [ ] Sistema de arquivos funciona

---

## 🟠 FASE 6: TEMPLATES

**Duração:** 3-4 dias  
**Objetivo:** Implementar gerenciamento de templates

### Task 6.1: Criar Serviço de Templates

**Arquivo:** `backend/src/services/MetaAPIServices/MetaTemplateService.ts` (novo)

**Ações:**
- [ ] Criar função `listTemplates()`:
  - GET `https://graph.facebook.com/v18.0/{waba_id}/message_templates`
  - Retornar lista de templates

- [ ] Criar função `createTemplate()`:
  - POST `https://graph.facebook.com/v18.0/{waba_id}/message_templates`
  - Criar template com componentes (header, body, footer, buttons)
  - Retornar status (PENDING, APPROVED, REJECTED)

- [ ] Criar função `deleteTemplate()`:
  - DELETE `https://graph.facebook.com/v18.0/{waba_id}/message_templates?name={name}`

- [ ] Criar função `sendTemplate()`:
  - Enviar mensagem usando template
  - Formatar payload com `type: "template"`

**Referência Whatscrm:**
- `whatscrm/upload_this/functions/function.js` linha 1739-1873 (`sendMetatemplet`)

**Validação:**
- [ ] Listagem de templates funciona
- [ ] Criação de template funciona
- [ ] Envio de template funciona
- [ ] Deleção de template funciona

---

### Task 6.2: Detectar Janela de 24h

**Arquivo:** `backend/src/services/MetaAPIServices/MetaTemplateService.ts`

**Ações:**
- [ ] Criar função `isWithin24hWindow()`:
  - Verificar última mensagem do contato
  - Verificar se está dentro de 24h
  - Retornar boolean

- [ ] Adaptar `sendTextMessage()` no provider:
  - Se dentro da janela: enviar mensagem livre
  - Se fora da janela: usar template (ou erro)

**Validação:**
- [ ] Detecção de janela funciona
- [ ] Mensagens livres funcionam dentro da janela
- [ ] Templates são usados fora da janela

---

### Task 6.3: Controller e Rotas de Templates

**Arquivo:** `backend/src/controllers/WhatsAppController.ts` e `backend/src/routes/whatsappRoutes.ts`

**Ações:**
- [ ] Adicionar métodos no controller:
  - `listMetaTemplates()`
  - `createMetaTemplate()`
  - `deleteMetaTemplate()`
  - `sendMetaTemplate()`

- [ ] Adicionar rotas:
  ```typescript
  whatsappRoutes.get('/whatsapp/:whatsappId/meta/templates', isAuth, WhatsAppController.listMetaTemplates);
  whatsappRoutes.post('/whatsapp/:whatsappId/meta/templates', isAuth, WhatsAppController.createMetaTemplate);
  whatsappRoutes.delete('/whatsapp/:whatsappId/meta/templates/:name', isAuth, WhatsAppController.deleteMetaTemplate);
  whatsappRoutes.post('/whatsapp/:whatsappId/meta/templates/send', isAuth, WhatsAppController.sendMetaTemplate);
  ```

**Validação:**
- [ ] Rotas funcionam
- [ ] Autenticação aplicada

---

## 🔵 FASE 7: INTEGRAÇÃO COM SISTEMA EXISTENTE

**Duração:** 2-3 dias  
**Objetivo:** Garantir que Meta API funciona com sistema existente

### Task 7.1: Adaptar SendWhatsAppMessage

**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts`

**Ações:**
- [ ] Verificar se já funciona (deve funcionar, pois usa Factory)
- [ ] Testar envio via Meta API
- [ ] Ajustar se necessário

**Validação:**
- [ ] Envio funciona via Meta API
- [ ] Não quebra Baileys/WhatsMeow

---

### Task 7.2: Adaptar SendWhatsAppMedia

**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMedia.ts`

**Ações:**
- [ ] Verificar se já funciona
- [ ] Testar envio de mídia via Meta API
- [ ] Ajustar se necessário

**Validação:**
- [ ] Envio de mídia funciona via Meta API
- [ ] Não quebra Baileys/WhatsMeow

---

### Task 7.3: Adaptar StartWhatsAppSession

**Arquivo:** `backend/src/services/WbotServices/StartWhatsAppSession.ts`

**Ações:**
- [ ] Verificar se já funciona (deve funcionar)
- [ ] Testar inicialização via Meta API
- [ ] Ajustar se necessário

**Validação:**
- [ ] Inicialização funciona via Meta API
- [ ] Não quebra Baileys/WhatsMeow

---

### Task 7.4: Adaptar setupProviderMessageListener

**Arquivo:** `backend/src/services/WbotServices/setupProviderMessageListener.ts`

**Ações:**
- [ ] Verificar se já funciona (deve funcionar, usa interface)
- [ ] Testar com Meta API
- [ ] Ajustar se necessário

**Validação:**
- [ ] Listeners funcionam com Meta API
- [ ] Mensagens são processadas corretamente

---

## 🟢 FASE 8: TESTES

**Duração:** 3-4 dias  
**Objetivo:** Testes completos de todas as funcionalidades

### Task 8.1: Testes Unitários

**Ações:**
- [ ] Testar `MetaAPIProvider`:
  - Envio de texto
  - Envio de mídia
  - Conversão de mensagens
  - Eventos

- [ ] Testar `MetaWebhookService`:
  - Processamento de mensagens
  - Processamento de status

- [ ] Testar `MetaMediaService`:
  - Download de mídia

- [ ] Testar `MetaTemplateService`:
  - CRUD de templates
  - Envio de templates

**Validação:**
- [ ] Todos os testes passam
- [ ] Cobertura de código adequada

---

### Task 8.2: Testes de Integração

**Ações:**
- [ ] Testar fluxo completo:
  - OAuth → Configuração → Envio → Recebimento

- [ ] Testar webhook:
  - Verificação
  - Recebimento de mensagens
  - Atualização de status

- [ ] Testar múltiplos providers:
  - Baileys funcionando
  - WhatsMeow funcionando
  - Meta API funcionando
  - Todos simultaneamente

**Validação:**
- [ ] Fluxos completos funcionam
- [ ] Não há conflitos entre providers

---

### Task 8.3: Testes de Performance

**Ações:**
- [ ] Testar envio em lote
- [ ] Testar recebimento de múltiplas mensagens
- [ ] Testar download de mídias grandes
- [ ] Testar rate limits

**Validação:**
- [ ] Performance aceitável
- [ ] Rate limits respeitados

---

## 🟡 FASE 9: DOCUMENTAÇÃO E DEPLOY

**Duração:** 2-3 dias  
**Objetivo:** Documentar e preparar para produção

### Task 9.1: Documentação Técnica

**Ações:**
- [ ] Documentar configuração Meta API
- [ ] Documentar fluxo OAuth
- [ ] Documentar webhooks
- [ ] Documentar templates
- [ ] Documentar troubleshooting

**Arquivo:** `helpchatsV2-production/DOCS/META_API_SETUP.md`

---

### Task 9.2: Variáveis de Ambiente

**Ações:**
- [ ] Documentar variáveis necessárias:
  ```
  META_GRAPH_API_VERSION=v18.0
  META_OAUTH_REDIRECT_URI=https://seu-dominio.com/webhook/meta/callback
  ```
- [ ] Adicionar ao `.env.example`

---

### Task 9.3: Guia de Migração

**Ações:**
- [ ] Criar guia de migração de Baileys/WhatsMeow para Meta
- [ ] Documentar diferenças
- [ ] Documentar limitações

**Arquivo:** `helpchatsV2-production/DOCS/MIGRACAO_META_API.md`

---

## ✅ CHECKLIST FINAL

### Funcionalidades
- [ ] Provider Meta API implementado
- [ ] OAuth flow funcionando
- [ ] Webhooks funcionando
- [ ] Envio de mensagens funcionando
- [ ] Recebimento de mensagens funcionando
- [ ] Download de mídia funcionando
- [ ] Templates funcionando
- [ ] Status de mensagens funcionando

### Compatibilidade
- [ ] Baileys continua funcionando
- [ ] WhatsMeow continua funcionando
- [ ] Múltiplos providers simultâneos funcionam
- [ ] Sistema existente não quebrou

### Qualidade
- [ ] Testes unitários passando
- [ ] Testes de integração passando
- [ ] Documentação completa
- [ ] Código revisado

---

## 📊 ESTIMATIVA TOTAL

- **Desenvolvimento:** 20-25 dias úteis
- **Testes:** 3-4 dias úteis
- **Documentação:** 2-3 dias úteis
- **Total:** 25-32 dias úteis (5-6 semanas)

---

## 🚀 PRÓXIMOS PASSOS

1. ✅ Revisar este plano
2. ✅ Aprovar implementação
3. ✅ Criar projeto no Facebook Business (se não tiver)
4. ✅ Configurar App no Facebook Developers
5. ✅ Iniciar Fase 1

---

**Status:** 📋 Pronto para desenvolvimento  
**Última atualização:** {{ data_atual }}


