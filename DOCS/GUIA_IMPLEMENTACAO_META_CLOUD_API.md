# 📘 GUIA COMPLETO DE IMPLEMENTAÇÃO - META CLOUD API

**Sistema:** HelpChatsV2  
**Versão:** 1.0  
**Data:** Janeiro 2025  
**Status:** 📋 Planejamento

---

## 📑 ÍNDICE

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura Atual](#2-arquitetura-atual)
3. [Arquitetura Proposta](#3-arquitetura-proposta)
4. [Pré-Requisitos](#4-pré-requisitos)
5. [Fases de Implementação](#5-fases-de-implementação)
6. [Tasks Detalhadas](#6-tasks-detalhadas)
7. [Referências de Código](#7-referências-de-código)
8. [Testes e Validação](#8-testes-e-validação)
9. [Troubleshooting](#9-troubleshooting)
10. [Checklist Final](#10-checklist-final)

---

## 1. VISÃO GERAL

### 1.1 Objetivo

Implementar a **WhatsApp Cloud API oficial da Meta** como terceiro provider no sistema HelpChatsV2, mantendo **Baileys** e **WhatsMeow** funcionando normalmente.

### 1.2 Escopo

| Incluído | Não Incluído |
|----------|--------------|
| ✅ Envio/recebimento de mensagens | ❌ WhatsApp Flows |
| ✅ Envio de mídia (imagem, vídeo, áudio, documento) | ❌ Catálogo de produtos |
| ✅ Templates de mensagem | ❌ Pagamentos via WhatsApp |
| ✅ Botões interativos | ❌ WhatsApp Business Management API |
| ✅ Listas de seleção | |
| ✅ Webhooks de status | |
| ✅ OAuth para configuração | |

### 1.3 Benefícios Esperados

- **Estabilidade**: SLA 99.9% da Meta
- **Conformidade**: Sem risco de banimento por uso de API não oficial
- **Recursos avançados**: Templates, botões, listas
- **Escalabilidade**: Infraestrutura Meta

### 1.4 Estimativa de Tempo

| Fase | Duração |
|------|---------|
| Fase 1: Preparação | 2-3 dias |
| Fase 2: Provider Base | 5-7 dias |
| Fase 3: Webhooks | 3-4 dias |
| Fase 4: OAuth | 3-4 dias |
| Fase 5: Mídia | 2-3 dias |
| Fase 6: Templates | 5-7 dias |
| Fase 7: Integração | 3-5 dias |
| Fase 8: Testes | 3-5 dias |
| Fase 9: Deploy | 2-3 dias |
| **TOTAL** | **28-41 dias** |

---

## 2. ARQUITETURA ATUAL

### 2.1 Estrutura de Providers Existente

```
backend/src/services/WhatsappService/
├── interfaces/
│   └── IWhatsAppProvider.ts          ✅ Interface de contrato
├── providers/
│   ├── BaileysProvider.ts            ✅ Implementação Baileys
│   └── WhatsMeowProvider.ts          ✅ Implementação WhatsMeow
├── helpers/
│   └── messageConverter.ts           ✅ Conversão de mensagens
└── WhatsAppServiceFactory.ts         ✅ Factory Pattern
```

### 2.2 Interface IWhatsAppProvider (Contrato)

```typescript
interface IWhatsAppProvider {
  // Sessão
  startSession(whatsappId: number, companyId: number): Promise<void>;
  stopSession(whatsappId: number, isLogout?: boolean): Promise<void>;
  getQRCode(whatsappId: number): Promise<string | null>;
  getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'>;
  pauseSession(whatsappId: number): Promise<void>;
  resumeSession(whatsappId: number): Promise<void>;
  restartSession(whatsappId: number, companyId: number): Promise<void>;
  
  // Mensagens
  sendTextMessage(whatsappId: number, to: string, text: string, options?: ISendMessageOptions): Promise<IWhatsAppMessage>;
  sendMediaMessage(whatsappId: number, to: string, media: MediaContent, options?: ISendMessageOptions): Promise<IWhatsAppMessage>;
  sendMessage(whatsappId: number, to: string, message: MessageContent, options?: ISendMessageOptions): Promise<IWhatsAppMessage>;
  
  // Eventos
  onMessage(whatsappId: number, callback: (message: IWhatsAppMessage) => void): void;
  onConnectionUpdate(whatsappId: number, callback: (update: IConnectionUpdate) => void): void;
  removeAllListeners(whatsappId: number): void;
  
  // Utilitários
  isSessionActive(whatsappId: number): boolean;
  getSessionInfo(whatsappId: number): Promise<SessionInfo>;
  getContactPicture(whatsappId: number, jid: string): Promise<PictureInfo>;
  sendReaction?(whatsappId: number, messageKey: MessageKey, reaction: string): Promise<IWhatsAppMessage>;
}
```

### 2.3 Factory Atual

```typescript
// backend/src/services/WhatsappService/WhatsAppServiceFactory.ts
static getProvider(whatsapp: Whatsapp): IWhatsAppProvider {
  const provider = whatsapp.provider || 'baileys';
  
  switch (provider.toLowerCase()) {
    case 'whatsmeow':
      return new WhatsMeowProvider();
    case 'baileys':
    case 'stable':
    default:
      return new BaileysProvider();
  }
}
```

### 2.4 Modelo Whatsapp Atual

**Arquivo:** `backend/src/models/Whatsapp.ts`

Campos relevantes existentes:
- `provider`: string (baileys, whatsmeow)
- `channel`: string (whatsapp, facebook, instagram)
- `status`: string
- `qrcode`: string
- `tokenMeta`: string (já existe, mas precisa expandir)

---

## 3. ARQUITETURA PROPOSTA

### 3.1 Novos Arquivos

```
backend/src/
├── config/
│   └── metaApi.ts                          🆕 Configurações Meta API
├── services/
│   ├── WhatsappService/
│   │   └── providers/
│   │       └── MetaAPIProvider.ts          🆕 Provider Meta
│   └── MetaAPIServices/
│       ├── MetaOAuthService.ts             🆕 Autenticação OAuth
│       ├── MetaWebhookService.ts           🆕 Processamento webhooks
│       ├── MetaMediaService.ts             🆕 Upload/download mídia
│       └── MetaTemplateService.ts          🆕 Gerenciamento templates
├── controllers/
│   └── MetaWebhookController.ts            🆕 Controller webhooks
├── routes/
│   └── metaWebhookRoutes.ts                🆕 Rotas webhook
└── database/migrations/
    └── XXXXXX-add-meta-api-fields.ts       🆕 Migration novos campos

frontend/src/
├── pages/
│   └── Connections/
│       └── MetaAPIConfigModal.js           🆕 Modal configuração
├── components/
│   └── MetaTemplateManager/
│       ├── index.js                        🆕 Gerenciador templates
│       ├── TemplateList.js                 🆕 Lista de templates
│       └── TemplateForm.js                 🆕 Formulário template
└── services/
    └── metaApi.js                          🆕 Chamadas API Meta
```

### 3.2 Arquivos a Modificar

```
backend/src/
├── services/WhatsappService/
│   └── WhatsAppServiceFactory.ts           🔧 Adicionar case 'meta'
├── models/
│   └── Whatsapp.ts                         🔧 Adicionar campos Meta
├── routes/
│   ├── index.ts                            🔧 Importar rotas Meta
│   └── whatsappRoutes.ts                   🔧 Rotas configuração Meta
└── services/WbotServices/
    └── StartWhatsAppSession.ts             🔧 Suporte Meta

frontend/src/
├── pages/Connections/index.js              🔧 Opção provider Meta
└── components/WhatsAppModal/index.js       🔧 Formulário Meta
```

### 3.3 Diagrama de Fluxo

```
┌─────────────────────────────────────────────────────────────────┐
│                        HELPCHATSV2                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Frontend   │───▶│   Backend    │───▶│   Database   │       │
│  └──────────────┘    └──────┬───────┘    └──────────────┘       │
│                             │                                    │
│         ┌───────────────────┼───────────────────┐               │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Baileys    │    │  WhatsMeow   │    │   Meta API   │ 🆕    │
│  │  Provider    │    │   Provider   │    │   Provider   │       │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘       │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  WebSocket   │    │  HTTP + WS   │    │  HTTP REST   │       │
│  │   (direto)   │    │  (Go svc)    │    │  + Webhooks  │       │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘       │
│         │                   │                   │               │
│         └───────────────────┼───────────────────┘               │
│                             │                                    │
│                             ▼                                    │
│                    ┌──────────────┐                              │
│                    │   WhatsApp   │                              │
│                    │   Servers    │                              │
│                    └──────────────┘                              │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. PRÉ-REQUISITOS

### 4.1 Requisitos Meta Business

- [ ] **Meta Business Account** verificada
- [ ] **WhatsApp Business Account (WABA)** aprovada
- [ ] **Número de telefone** dedicado (novo, não usado em WhatsApp pessoal)
- [ ] **App criado** no Facebook Developers
- [ ] **WhatsApp Business API** habilitada no app
- [ ] **Verificação de negócio** concluída (para produção)

### 4.2 Requisitos Técnicos

- [ ] **Domínio com HTTPS** válido para webhooks
- [ ] **URL pública** acessível pela Meta
- [ ] **Armazenamento público** para mídia (S3, MinIO, etc.)
- [ ] **Node.js** 18+ (recomendado)

### 4.3 Credenciais Necessárias

| Credencial | Descrição | Onde Obter |
|------------|-----------|------------|
| `APP_ID` | ID do aplicativo Facebook | Facebook Developers → App Dashboard |
| `APP_SECRET` | Segredo do aplicativo | Facebook Developers → App Settings |
| `ACCESS_TOKEN` | Token de acesso permanente | Facebook Developers → WhatsApp → API Setup |
| `PHONE_NUMBER_ID` | ID do número de telefone | Facebook Developers → WhatsApp → API Setup |
| `WABA_ID` | ID da conta WhatsApp Business | Facebook Developers → WhatsApp → API Setup |
| `WEBHOOK_VERIFY_TOKEN` | Token para verificar webhook | Gerado por você (qualquer string segura) |

### 4.4 Variáveis de Ambiente

```env
# Meta API Configuration
META_GRAPH_API_VERSION=v21.0
META_GRAPH_API_URL=https://graph.facebook.com
META_WEBHOOK_VERIFY_TOKEN=seu_token_secreto_aqui
META_APP_ID=seu_app_id
META_APP_SECRET=seu_app_secret

# Opcional - para desenvolvimento
META_TEST_PHONE_NUMBER_ID=seu_phone_id_teste
META_TEST_ACCESS_TOKEN=seu_token_teste
```

---

## 5. FASES DE IMPLEMENTAÇÃO

### Resumo das Fases

```
FASE 1: PREPARAÇÃO           ████░░░░░░░░░░░░░░░░  (2-3 dias)
FASE 2: PROVIDER BASE        ████████░░░░░░░░░░░░  (5-7 dias)
FASE 3: WEBHOOKS             ██████░░░░░░░░░░░░░░  (3-4 dias)
FASE 4: OAUTH                ██████░░░░░░░░░░░░░░  (3-4 dias)
FASE 5: MÍDIA                ████░░░░░░░░░░░░░░░░  (2-3 dias)
FASE 6: TEMPLATES            ████████░░░░░░░░░░░░  (5-7 dias)
FASE 7: INTEGRAÇÃO           ██████░░░░░░░░░░░░░░  (3-5 dias)
FASE 8: TESTES               ██████░░░░░░░░░░░░░░  (3-5 dias)
FASE 9: DEPLOY               ████░░░░░░░░░░░░░░░░  (2-3 dias)
```

---

## 6. TASKS DETALHADAS

---

### 📦 FASE 1: PREPARAÇÃO E BANCO DE DADOS

**Objetivo:** Preparar estrutura de dados e configurações base

**Duração:** 2-3 dias

---

#### Task 1.1: Criar Migration para Campos Meta

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/database/migrations/XXXXXX-add-meta-api-fields.ts`

**Código:**

```typescript
import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Adicionar campos Meta API na tabela Whatsapps
    await queryInterface.addColumn("Whatsapps", "metaAccessToken", {
      type: DataTypes.TEXT,
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaPhoneNumberId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWabaId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaAppId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaAppSecret", {
      type: DataTypes.TEXT,
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWebhookVerifyToken", {
      type: DataTypes.STRING(255),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWebhookSecret", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "App Secret para validar assinatura dos webhooks"
    });
    
    await queryInterface.addColumn("Whatsapps", "metaTokenExpiresAt", {
      type: DataTypes.DATE,
      allowNull: true
    });
    
    // Criar tabela de Templates
    await queryInterface.createTable("WhatsappTemplates", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      whatsappId: {
        type: DataTypes.INTEGER,
        references: { model: "Whatsapps", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      language: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "pt_BR"
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
        comment: "AUTHENTICATION, MARKETING, UTILITY"
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: true,
        defaultValue: "PENDING",
        comment: "PENDING, APPROVED, REJECTED"
      },
      components: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: "Header, body, footer, buttons"
      },
      metaTemplateId: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: "ID do template na Meta"
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false
      }
    });
    
    // Índices
    await queryInterface.addIndex("WhatsappTemplates", ["whatsappId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["companyId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["name", "language"]);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("WhatsappTemplates");
    
    await queryInterface.removeColumn("Whatsapps", "metaAccessToken");
    await queryInterface.removeColumn("Whatsapps", "metaPhoneNumberId");
    await queryInterface.removeColumn("Whatsapps", "metaWabaId");
    await queryInterface.removeColumn("Whatsapps", "metaAppId");
    await queryInterface.removeColumn("Whatsapps", "metaAppSecret");
    await queryInterface.removeColumn("Whatsapps", "metaWebhookVerifyToken");
    await queryInterface.removeColumn("Whatsapps", "metaWebhookSecret");
    await queryInterface.removeColumn("Whatsapps", "metaTokenExpiresAt");
  }
};
```

**Validação:**
- [ ] Migration executa sem erros
- [ ] Campos criados no banco
- [ ] Tabela WhatsappTemplates criada
- [ ] Rollback funciona corretamente

---

#### Task 1.2: Atualizar Modelo Whatsapp

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/models/Whatsapp.ts`

**Alterações:** Adicionar após linha ~200 (após os campos existentes)

```typescript
// ========== CAMPOS META API ==========

@AllowNull(true)
@Column(DataType.TEXT)
metaAccessToken: string;

@AllowNull(true)
@Column(DataType.STRING(100))
metaPhoneNumberId: string;

@AllowNull(true)
@Column(DataType.STRING(100))
metaWabaId: string;

@AllowNull(true)
@Column(DataType.STRING(100))
metaAppId: string;

@AllowNull(true)
@Column(DataType.TEXT)
metaAppSecret: string;

@AllowNull(true)
@Column(DataType.STRING(255))
metaWebhookVerifyToken: string;

@AllowNull(true)
@Column(DataType.TEXT)
metaWebhookSecret: string;

@AllowNull(true)
@Column
metaTokenExpiresAt: Date;
```

**Validação:**
- [ ] Modelo compila sem erros
- [ ] TypeScript não apresenta erros
- [ ] Campos são opcionais (AllowNull)

---

#### Task 1.3: Criar Modelo WhatsappTemplate

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/models/WhatsappTemplate.ts` (novo)

```typescript
import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  ForeignKey,
  BelongsTo,
  CreatedAt,
  UpdatedAt,
  Default
} from "sequelize-typescript";
import Whatsapp from "./Whatsapp";
import Company from "./Company";

@Table({ tableName: "WhatsappTemplates" })
class WhatsappTemplate extends Model<WhatsappTemplate> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Whatsapp)
  @Column
  whatsappId: number;

  @BelongsTo(() => Whatsapp)
  whatsapp: Whatsapp;

  @ForeignKey(() => Company)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column(DataType.STRING(255))
  name: string;

  @AllowNull(false)
  @Default("pt_BR")
  @Column(DataType.STRING(10))
  language: string;

  @AllowNull(true)
  @Column(DataType.STRING(50))
  category: "AUTHENTICATION" | "MARKETING" | "UTILITY";

  @AllowNull(true)
  @Default("PENDING")
  @Column(DataType.STRING(50))
  status: "PENDING" | "APPROVED" | "REJECTED" | "PAUSED" | "DISABLED";

  @AllowNull(true)
  @Column(DataType.JSONB)
  components: object;

  @AllowNull(true)
  @Column(DataType.STRING(100))
  metaTemplateId: string;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}

export default WhatsappTemplate;
```

**Validação:**
- [ ] Modelo criado e compila
- [ ] Importado no index de models
- [ ] Relacionamentos funcionando

---

#### Task 1.4: Criar Configuração Meta API

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/config/metaApi.ts` (novo)

```typescript
/**
 * Configurações da Meta WhatsApp Cloud API
 */

export default {
  // Versão da Graph API (atualizar conforme necessário)
  GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION || "v21.0",
  
  // URLs base
  GRAPH_API_BASE_URL: process.env.META_GRAPH_API_URL || "https://graph.facebook.com",
  
  // Token de verificação do webhook (gerado pelo sistema)
  WEBHOOK_VERIFY_TOKEN: process.env.META_WEBHOOK_VERIFY_TOKEN || "helpchats_meta_verify_token",
  
  // Timeouts
  REQUEST_TIMEOUT: 30000, // 30 segundos
  WEBHOOK_TIMEOUT: 5000,  // 5 segundos
  
  // Retries
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 segundo
  
  // Rate Limits (ajustar conforme tier)
  RATE_LIMIT_MESSAGES_PER_SECOND: 80,
  RATE_LIMIT_MESSAGES_PER_PHONE_PER_SECOND: 10,
  
  // Janela de conversa (24 horas em ms)
  CONVERSATION_WINDOW_MS: 24 * 60 * 60 * 1000,
  
  // Tipos de mídia suportados
  SUPPORTED_MEDIA_TYPES: {
    image: ["image/jpeg", "image/png"],
    video: ["video/mp4", "video/3gpp"],
    audio: ["audio/aac", "audio/mp4", "audio/mpeg", "audio/amr", "audio/ogg"],
    document: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    sticker: ["image/webp"]
  },
  
  // Limites de tamanho (em bytes)
  MAX_FILE_SIZE: {
    image: 5 * 1024 * 1024,      // 5MB
    video: 16 * 1024 * 1024,     // 16MB
    audio: 16 * 1024 * 1024,     // 16MB
    document: 100 * 1024 * 1024, // 100MB
    sticker: 500 * 1024          // 500KB
  },
  
  // Mensagens de erro
  ERROR_MESSAGES: {
    INVALID_TOKEN: "Token de acesso inválido ou expirado",
    RATE_LIMITED: "Limite de taxa excedido. Tente novamente mais tarde",
    TEMPLATE_NOT_APPROVED: "Template não aprovado para envio",
    OUTSIDE_WINDOW: "Mensagem fora da janela de 24 horas. Use um template",
    INVALID_PHONE: "Número de telefone inválido",
    MEDIA_TOO_LARGE: "Arquivo de mídia muito grande",
    UNSUPPORTED_MEDIA: "Tipo de mídia não suportado"
  }
};

// Função helper para construir URL da API
export const buildGraphApiUrl = (
  endpoint: string,
  version?: string
): string => {
  const config = require("./metaApi").default;
  const v = version || config.GRAPH_API_VERSION;
  return `${config.GRAPH_API_BASE_URL}/${v}/${endpoint}`;
};

// Função helper para verificar se está na janela de conversa
export const isWithinConversationWindow = (lastMessageAt: Date | null): boolean => {
  if (!lastMessageAt) return false;
  const config = require("./metaApi").default;
  const now = Date.now();
  const lastMsg = new Date(lastMessageAt).getTime();
  return (now - lastMsg) < config.CONVERSATION_WINDOW_MS;
};
```

**Validação:**
- [ ] Arquivo criado
- [ ] Variáveis de ambiente documentadas
- [ ] Helpers funcionando

---

### 🔌 FASE 2: META API PROVIDER

**Objetivo:** Implementar provider completo seguindo interface existente

**Duração:** 5-7 dias

---

#### Task 2.1: Criar MetaAPIProvider Base

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/WhatsappService/providers/MetaAPIProvider.ts` (novo)

```typescript
/**
 * Provider Meta API - Implementação da interface IWhatsAppProvider
 * Comunica com WhatsApp Cloud API oficial via HTTP REST
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { EventEmitter } from 'events';
import {
  IWhatsAppProvider,
  IWhatsAppMessage,
  IConnectionUpdate,
  ISendMessageOptions
} from '../interfaces/IWhatsAppProvider';
import Whatsapp from '../../../models/Whatsapp';
import logger from '../../../utils/logger';
import metaApiConfig, { buildGraphApiUrl } from '../../../config/metaApi';

export class MetaAPIProvider implements IWhatsAppProvider {
  private eventEmitter: EventEmitter;
  private activeSessions: Map<number, { 
    status: string; 
    phoneNumberId: string;
    accessToken: string;
  }> = new Map();

  constructor() {
    this.eventEmitter = new EventEmitter();
    this.eventEmitter.setMaxListeners(100);
    logger.info('🔧 MetaAPIProvider: Inicializado');
  }

  /**
   * Cria cliente HTTP configurado para uma instância específica
   */
  private async createApiClient(whatsappId: number): Promise<AxiosInstance> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    if (!whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
      throw new Error('Meta API credentials not configured');
    }

    return axios.create({
      baseURL: metaApiConfig.GRAPH_API_BASE_URL,
      timeout: metaApiConfig.REQUEST_TIMEOUT,
      headers: {
        'Authorization': `Bearer ${whatsapp.metaAccessToken}`,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Inicia uma sessão Meta API
   * Diferente de Baileys/WhatsMeow, não há conexão persistente
   * Apenas valida as credenciais e marca como conectado
   */
  async startSession(whatsappId: number, companyId: number): Promise<void> {
    logger.info({ whatsappId, companyId }, '🚀 MetaAPIProvider: Iniciando sessão');
    
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp) {
        throw new Error(`WhatsApp ${whatsappId} not found`);
      }

      // Verificar se credenciais estão configuradas
      if (!whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
        logger.warn({ whatsappId }, '⚠️ MetaAPIProvider: Credenciais não configuradas');
        this.emitConnectionUpdate(whatsappId, { connection: 'close' });
        return;
      }

      // Validar token fazendo uma requisição de teste
      const apiClient = await this.createApiClient(whatsappId);
      const response = await apiClient.get(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}`
      );

      if (response.data && response.data.id) {
        // Token válido, marcar como conectado
        this.activeSessions.set(whatsappId, {
          status: 'CONNECTED',
          phoneNumberId: whatsapp.metaPhoneNumberId,
          accessToken: whatsapp.metaAccessToken
        });

        // Atualizar número do WhatsApp com dados da Meta
        const phoneNumber = response.data.display_phone_number?.replace(/\D/g, '') || whatsapp.number;
        
        await whatsapp.update({ 
          status: 'CONNECTED',
          number: phoneNumber,
          qrcode: '' // Meta não usa QR code
        });

        this.emitConnectionUpdate(whatsappId, { 
          connection: 'open',
          number: phoneNumber
        });

        logger.info({ whatsappId, phoneNumber }, '✅ MetaAPIProvider: Sessão iniciada com sucesso');
      }
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message, 
        whatsappId 
      }, '❌ MetaAPIProvider: Erro ao iniciar sessão');
      
      this.emitConnectionUpdate(whatsappId, { 
        connection: 'close',
        lastDisconnect: { error, date: new Date() }
      });
      
      throw error;
    }
  }

  /**
   * Para uma sessão Meta API
   */
  async stopSession(whatsappId: number, isLogout: boolean = true): Promise<void> {
    logger.info({ whatsappId, isLogout }, '🛑 MetaAPIProvider: Parando sessão');
    
    this.activeSessions.delete(whatsappId);
    this.removeAllListeners(whatsappId);
    
    if (isLogout) {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (whatsapp) {
        await whatsapp.update({ 
          status: 'DISCONNECTED',
          // Não limpar credenciais no logout, apenas desconectar
        });
      }
    }
    
    this.emitConnectionUpdate(whatsappId, { connection: 'close' });
  }

  /**
   * Meta API não usa QR Code
   */
  async getQRCode(whatsappId: number): Promise<string | null> {
    // Meta API usa OAuth, não QR Code
    return null;
  }

  /**
   * Obtém status da conexão
   */
  async getStatus(whatsappId: number): Promise<'CONNECTED' | 'DISCONNECTED' | 'OPENING' | 'qrcode' | 'PENDING'> {
    const session = this.activeSessions.get(whatsappId);
    if (session?.status === 'CONNECTED') {
      // Verificar se token ainda é válido
      try {
        const apiClient = await this.createApiClient(whatsappId);
        const whatsapp = await Whatsapp.findByPk(whatsappId);
        await apiClient.get(`/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp?.metaPhoneNumberId}`);
        return 'CONNECTED';
      } catch {
        this.activeSessions.delete(whatsappId);
        return 'DISCONNECTED';
      }
    }
    
    // Verificar no banco
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    const status = whatsapp?.status?.toUpperCase();
    
    if (status === 'CONNECTED' || status === 'DISCONNECTED' || status === 'OPENING' || status === 'PENDING') {
      return status as any;
    }
    
    return 'DISCONNECTED';
  }

  /**
   * Pausa sessão (marca internamente, não desconecta)
   */
  async pauseSession(whatsappId: number): Promise<void> {
    const session = this.activeSessions.get(whatsappId);
    if (session) {
      session.status = 'PAUSED';
    }
  }

  /**
   * Retoma sessão pausada
   */
  async resumeSession(whatsappId: number): Promise<void> {
    const session = this.activeSessions.get(whatsappId);
    if (session) {
      session.status = 'CONNECTED';
    }
  }

  /**
   * Reinicia sessão
   */
  async restartSession(whatsappId: number, companyId: number): Promise<void> {
    await this.stopSession(whatsappId, false);
    await this.startSession(whatsappId, companyId);
  }

  /**
   * Envia mensagem de texto
   */
  async sendTextMessage(
    whatsappId: number,
    to: string,
    text: string,
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, textLength: text.length }, '📤 MetaAPIProvider: Enviando texto');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    
    // Formatar número (remover @s.whatsapp.net se presente)
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    // Payload da Meta API
    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'text',
      text: {
        preview_url: options?.linkPreview !== false,
        body: text
      }
    };

    // Adicionar contexto se for resposta
    if (options?.quoted?.key?.id) {
      payload.context = {
        message_id: options.quoted.key.id
      };
    }

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          conversation: text
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      logger.info({ 
        whatsappId, 
        messageId: sentMessage.key.id 
      }, '✅ MetaAPIProvider: Mensagem enviada');
      
      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId,
        to
      }, '❌ MetaAPIProvider: Erro ao enviar mensagem');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia mensagem de mídia
   */
  async sendMediaMessage(
    whatsappId: number,
    to: string,
    media: {
      url: string;
      mimetype: string;
      filename?: string;
      caption?: string;
    },
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, mimetype: media.mimetype }, '📤 MetaAPIProvider: Enviando mídia');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    // Determinar tipo de mídia
    const mediaType = this.getMediaType(media.mimetype);
    
    // Payload base
    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: mediaType
    };

    // Adicionar dados da mídia conforme tipo
    payload[mediaType] = {
      link: media.url
    };

    if (media.caption && ['image', 'video', 'document'].includes(mediaType)) {
      payload[mediaType].caption = media.caption;
    }

    if (media.filename && mediaType === 'document') {
      payload[mediaType].filename = media.filename;
    }

    // Contexto para resposta
    if (options?.quoted?.key?.id) {
      payload.context = {
        message_id: options.quoted.key.id
      };
    }

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          [`${mediaType}Message`]: {
            url: media.url,
            mimetype: media.mimetype,
            caption: media.caption
          }
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      logger.info({ 
        whatsappId, 
        messageId: sentMessage.key.id,
        mediaType
      }, '✅ MetaAPIProvider: Mídia enviada');
      
      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId,
        to,
        mediaType
      }, '❌ MetaAPIProvider: Erro ao enviar mídia');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia mensagem (wrapper)
   */
  async sendMessage(
    whatsappId: number,
    to: string,
    message: {
      text?: string;
      media?: {
        url: string;
        mimetype: string;
        filename?: string;
        caption?: string;
      };
    },
    options?: ISendMessageOptions
  ): Promise<IWhatsAppMessage> {
    if (message.text) {
      return this.sendTextMessage(whatsappId, to, message.text, options);
    } else if (message.media) {
      return this.sendMediaMessage(whatsappId, to, message.media, options);
    }
    throw new Error('Message must have text or media');
  }

  /**
   * Envia template de mensagem
   */
  async sendTemplateMessage(
    whatsappId: number,
    to: string,
    templateName: string,
    language: string = 'pt_BR',
    components?: any[]
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, templateName }, '📤 MetaAPIProvider: Enviando template');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'template',
      template: {
        name: templateName,
        language: {
          code: language
        }
      }
    };

    if (components && components.length > 0) {
      payload.template.components = components;
    }

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          templateMessage: {
            name: templateName,
            language
          }
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      logger.info({ 
        whatsappId, 
        messageId: sentMessage.key.id,
        templateName
      }, '✅ MetaAPIProvider: Template enviado');
      
      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId,
        templateName
      }, '❌ MetaAPIProvider: Erro ao enviar template');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia mensagem interativa (botões ou lista)
   */
  async sendInteractiveMessage(
    whatsappId: number,
    to: string,
    interactive: {
      type: 'button' | 'list';
      header?: { type: string; text?: string; };
      body: { text: string; };
      footer?: { text: string; };
      action: any;
    }
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, to, type: interactive.type }, '📤 MetaAPIProvider: Enviando mensagem interativa');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = to.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'interactive',
      interactive
    };

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      const sentMessage: IWhatsAppMessage = {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: to,
          fromMe: true
        },
        message: {
          interactiveMessage: interactive
        },
        messageTimestamp: Math.floor(Date.now() / 1000),
        pushName: whatsapp.name
      };

      return sentMessage;
    } catch (error: any) {
      logger.error({ 
        error: error.response?.data || error.message,
        whatsappId
      }, '❌ MetaAPIProvider: Erro ao enviar mensagem interativa');
      throw this.handleApiError(error);
    }
  }

  /**
   * Envia reação a uma mensagem
   */
  async sendReaction(
    whatsappId: number,
    messageKey: { id?: string; remoteJid: string; participant?: string; },
    reaction: string
  ): Promise<IWhatsAppMessage> {
    logger.info({ whatsappId, messageId: messageKey.id, reaction }, '📤 MetaAPIProvider: Enviando reação');
    
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error(`WhatsApp ${whatsappId} not found`);
    }

    const apiClient = await this.createApiClient(whatsappId);
    const formattedNumber = messageKey.remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');
    
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: formattedNumber,
      type: 'reaction',
      reaction: {
        message_id: messageKey.id,
        emoji: reaction || '' // String vazia remove reação
      }
    };

    try {
      const response = await apiClient.post(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload
      );

      return {
        key: {
          id: response.data.messages?.[0]?.id,
          remoteJid: messageKey.remoteJid,
          fromMe: true
        },
        message: {
          reactionMessage: {
            key: messageKey,
            text: reaction
          }
        },
        messageTimestamp: Math.floor(Date.now() / 1000)
      };
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, '❌ MetaAPIProvider: Erro ao enviar reação');
      throw this.handleApiError(error);
    }
  }

  // ========== EVENTOS ==========

  /**
   * Registra listener para mensagens
   * Nota: Mensagens chegam via webhook, não via evento direto
   */
  onMessage(
    whatsappId: number,
    callback: (message: IWhatsAppMessage) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`message:${whatsappId}`, callback);
  }

  /**
   * Registra listener para atualizações de conexão
   */
  onConnectionUpdate(
    whatsappId: number,
    callback: (update: IConnectionUpdate) => void | Promise<void>
  ): void {
    this.eventEmitter.on(`connection:${whatsappId}`, callback);
  }

  /**
   * Remove todos os listeners
   */
  removeAllListeners(whatsappId: number): void {
    this.eventEmitter.removeAllListeners(`message:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`connection:${whatsappId}`);
    this.eventEmitter.removeAllListeners(`status:${whatsappId}`);
  }

  /**
   * Emite evento de mensagem (chamado pelo webhook)
   */
  emitMessage(whatsappId: number, message: IWhatsAppMessage): void {
    this.eventEmitter.emit(`message:${whatsappId}`, message);
  }

  /**
   * Emite evento de atualização de conexão
   */
  private emitConnectionUpdate(whatsappId: number, update: IConnectionUpdate): void {
    this.eventEmitter.emit(`connection:${whatsappId}`, update);
  }

  /**
   * Emite evento de status de mensagem (chamado pelo webhook)
   */
  emitMessageStatus(whatsappId: number, status: any): void {
    this.eventEmitter.emit(`status:${whatsappId}`, status);
  }

  // ========== UTILITÁRIOS ==========

  /**
   * Verifica se sessão está ativa
   */
  isSessionActive(whatsappId: number): boolean {
    const session = this.activeSessions.get(whatsappId);
    return session?.status === 'CONNECTED';
  }

  /**
   * Obtém informações da sessão
   */
  async getSessionInfo(whatsappId: number): Promise<{
    number?: string;
    name?: string;
    platform?: string;
  }> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaPhoneNumberId) {
        return {};
      }

      const apiClient = await this.createApiClient(whatsappId);
      const response = await apiClient.get(
        `/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}`
      );

      return {
        number: response.data.display_phone_number?.replace(/\D/g, ''),
        name: response.data.verified_name || whatsapp.name,
        platform: 'meta'
      };
    } catch (error) {
      logger.error({ error, whatsappId }, 'Erro ao obter informações da sessão Meta');
      return {};
    }
  }

  /**
   * Obtém foto de perfil (não suportado diretamente pela Meta API)
   */
  async getContactPicture(whatsappId: number, jid: string): Promise<{
    exists: boolean;
    url?: string;
  }> {
    // Meta API não fornece acesso direto a fotos de perfil
    // Seria necessário usar a API de contatos se disponível
    return { exists: false };
  }

  // ========== HELPERS PRIVADOS ==========

  /**
   * Determina tipo de mídia pelo mimetype
   */
  private getMediaType(mimetype: string): 'image' | 'video' | 'audio' | 'document' | 'sticker' {
    if (mimetype.startsWith('image/webp')) return 'sticker';
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    if (mimetype.startsWith('audio/')) return 'audio';
    return 'document';
  }

  /**
   * Trata erros da API Meta
   */
  private handleApiError(error: AxiosError): Error {
    const data = error.response?.data as any;
    
    if (data?.error) {
      const metaError = data.error;
      const code = metaError.code;
      const message = metaError.message || metaError.error_user_msg;
      
      // Mapear códigos de erro comuns
      switch (code) {
        case 190:
          return new Error(metaApiConfig.ERROR_MESSAGES.INVALID_TOKEN);
        case 4:
        case 17:
        case 80007:
          return new Error(metaApiConfig.ERROR_MESSAGES.RATE_LIMITED);
        case 131030:
          return new Error(metaApiConfig.ERROR_MESSAGES.OUTSIDE_WINDOW);
        case 131026:
          return new Error(metaApiConfig.ERROR_MESSAGES.INVALID_PHONE);
        default:
          return new Error(`Meta API Error (${code}): ${message}`);
      }
    }
    
    return new Error(error.message || 'Unknown Meta API error');
  }
}
```

**Validação:**
- [ ] Classe compila sem erros
- [ ] Implementa todos os métodos de IWhatsAppProvider
- [ ] Logs funcionando
- [ ] Tratamento de erros implementado

---

#### Task 2.2: Atualizar Factory

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/WhatsappService/WhatsAppServiceFactory.ts`

**Alteração:**

```typescript
import { IWhatsAppProvider } from './interfaces/IWhatsAppProvider';
import { BaileysProvider } from './providers/BaileysProvider';
import { WhatsMeowProvider } from './providers/WhatsMeowProvider';
import { MetaAPIProvider } from './providers/MetaAPIProvider';  // 🆕 Adicionar
import Whatsapp from '../../models/Whatsapp';

export class WhatsAppServiceFactory {
  private static baileysProviderInstance: BaileysProvider | null = null;
  private static whatsMeowProviderInstance: WhatsMeowProvider | null = null;
  private static metaAPIProviderInstance: MetaAPIProvider | null = null;  // 🆕 Adicionar

  static getProvider(whatsapp: Whatsapp): IWhatsAppProvider {
    const provider = whatsapp.provider || 'baileys';

    switch (provider.toLowerCase()) {
      case 'whatsmeow':
        if (!this.whatsMeowProviderInstance) {
          this.whatsMeowProviderInstance = new WhatsMeowProvider();
        }
        return this.whatsMeowProviderInstance;
      
      // 🆕 Adicionar case para Meta
      case 'meta':
      case 'metaapi':
      case 'cloudapi':
        if (!this.metaAPIProviderInstance) {
          this.metaAPIProviderInstance = new MetaAPIProvider();
        }
        return this.metaAPIProviderInstance;
      
      case 'baileys':
      case 'stable':
      default:
        if (!this.baileysProviderInstance) {
          this.baileysProviderInstance = new BaileysProvider();
        }
        return this.baileysProviderInstance;
    }
  }

  static clearInstances(): void {
    this.baileysProviderInstance = null;
    this.whatsMeowProviderInstance = null;
    this.metaAPIProviderInstance = null;  // 🆕 Adicionar
  }
  
  // 🆕 Método para obter instância Meta diretamente (útil para webhooks)
  static getMetaProvider(): MetaAPIProvider {
    if (!this.metaAPIProviderInstance) {
      this.metaAPIProviderInstance = new MetaAPIProvider();
    }
    return this.metaAPIProviderInstance;
  }
}
```

**Validação:**
- [ ] Factory compila sem erros
- [ ] Provider Meta é retornado corretamente
- [ ] Singleton funciona

---

### 🪝 FASE 3: WEBHOOKS

**Objetivo:** Implementar recebimento de mensagens via webhooks da Meta

**Duração:** 3-4 dias

---

#### Task 3.1: Criar Controller de Webhook

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/controllers/MetaWebhookController.ts` (novo)

```typescript
import { Request, Response } from "express";
import logger from "../utils/logger";
import MetaWebhookService from "../services/MetaAPIServices/MetaWebhookService";
import metaApiConfig from "../config/metaApi";
import crypto from "crypto";

/**
 * Controller para webhooks da Meta WhatsApp Cloud API
 */
class MetaWebhookController {
  /**
   * GET - Verificação do webhook (Meta chama isso para validar)
   */
  async verify(req: Request, res: Response): Promise<Response> {
    try {
      const mode = req.query["hub.mode"];
      const token = req.query["hub.verify_token"];
      const challenge = req.query["hub.challenge"];

      logger.info({ mode, token: token ? "***" : "empty" }, "🔍 Meta Webhook: Verificação recebida");

      // Verificar se é uma requisição de verificação válida
      if (mode === "subscribe" && token === metaApiConfig.WEBHOOK_VERIFY_TOKEN) {
        logger.info("✅ Meta Webhook: Verificação bem-sucedida");
        return res.status(200).send(challenge);
      }

      logger.warn({ mode, token }, "❌ Meta Webhook: Verificação falhou");
      return res.status(403).json({ error: "Verification failed" });
    } catch (error) {
      logger.error({ error }, "❌ Meta Webhook: Erro na verificação");
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST - Recebimento de eventos (mensagens, status, etc.)
   */
  async receive(req: Request, res: Response): Promise<Response> {
    try {
      // Responder imediatamente com 200 (Meta requer resposta rápida)
      // Processar em background
      res.status(200).send("EVENT_RECEIVED");

      const body = req.body;
      
      // Verificar assinatura (opcional mas recomendado)
      const signature = req.headers["x-hub-signature-256"] as string;
      if (signature && !this.verifySignature(req, signature)) {
        logger.warn("⚠️ Meta Webhook: Assinatura inválida");
        return res.status(200).send("EVENT_RECEIVED"); // Ainda retorna 200 para não retry
      }

      logger.debug({ body: JSON.stringify(body).substring(0, 500) }, "📥 Meta Webhook: Evento recebido");

      // Verificar se é evento do WhatsApp
      if (body.object !== "whatsapp_business_account") {
        logger.debug("📥 Meta Webhook: Evento não é do WhatsApp, ignorando");
        return res.status(200).send("EVENT_RECEIVED");
      }

      // Processar cada entry
      if (body.entry && Array.isArray(body.entry)) {
        for (const entry of body.entry) {
          await MetaWebhookService.processEntry(entry);
        }
      }

      return res.status(200).send("EVENT_RECEIVED");
    } catch (error) {
      logger.error({ error }, "❌ Meta Webhook: Erro ao processar evento");
      // Mesmo com erro, retornar 200 para evitar retries infinitos
      return res.status(200).send("EVENT_RECEIVED");
    }
  }

  /**
   * Verifica assinatura do webhook
   */
  private verifySignature(req: Request, signature: string): boolean {
    try {
      const appSecret = process.env.META_APP_SECRET;
      if (!appSecret) {
        logger.warn("⚠️ META_APP_SECRET não configurado, pulando verificação de assinatura");
        return true;
      }

      const expectedSignature = crypto
        .createHmac("sha256", appSecret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      const signatureHash = signature.split("=")[1];
      return crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signatureHash)
      );
    } catch (error) {
      logger.error({ error }, "Erro ao verificar assinatura");
      return false;
    }
  }
}

export default new MetaWebhookController();
```

**Validação:**
- [ ] Controller criado
- [ ] Verificação GET funciona
- [ ] POST processa eventos
- [ ] Assinatura verificada

---

#### Task 3.2: Criar Serviço de Webhook

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/MetaAPIServices/MetaWebhookService.ts` (novo)

```typescript
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Message from "../../models/Message";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";
import { MetaAPIProvider } from "../WhatsappService/providers/MetaAPIProvider";
import CreateOrUpdateContactService from "../ContactServices/CreateOrUpdateContactService";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import CreateMessageService from "../MessageServices/CreateMessageService";
import { getIO } from "../../libs/socket";
import MetaMediaService from "./MetaMediaService";
import { IWhatsAppMessage } from "../WhatsappService/interfaces/IWhatsAppProvider";

interface MetaMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type: string; sha256: string; caption?: string };
  video?: { id: string; mime_type: string; sha256: string; caption?: string };
  audio?: { id: string; mime_type: string; sha256: string };
  document?: { id: string; mime_type: string; sha256: string; filename?: string; caption?: string };
  sticker?: { id: string; mime_type: string; sha256: string };
  location?: { latitude: number; longitude: number; name?: string; address?: string };
  contacts?: any[];
  interactive?: { type: string; button_reply?: any; list_reply?: any };
  button?: { text: string; payload: string };
  context?: { from: string; id: string };
  reaction?: { message_id: string; emoji: string };
}

interface MetaStatus {
  id: string;
  status: "sent" | "delivered" | "read" | "failed";
  timestamp: string;
  recipient_id: string;
  errors?: any[];
}

class MetaWebhookService {
  /**
   * Processa uma entry do webhook
   */
  async processEntry(entry: any): Promise<void> {
    const wabaId = entry.id;
    
    if (!entry.changes || !Array.isArray(entry.changes)) {
      return;
    }

    for (const change of entry.changes) {
      if (change.field !== "messages") {
        continue;
      }

      const value = change.value;
      const phoneNumberId = value.metadata?.phone_number_id;
      
      if (!phoneNumberId) {
        logger.warn("⚠️ Meta Webhook: phone_number_id não encontrado");
        continue;
      }

      // Encontrar WhatsApp correspondente
      const whatsapp = await Whatsapp.findOne({
        where: { metaPhoneNumberId: phoneNumberId }
      });

      if (!whatsapp) {
        logger.warn({ phoneNumberId }, "⚠️ Meta Webhook: WhatsApp não encontrado para phone_number_id");
        continue;
      }

      // Processar mensagens
      if (value.messages && Array.isArray(value.messages)) {
        for (const message of value.messages) {
          await this.processMessage(whatsapp, message, value.contacts);
        }
      }

      // Processar status de mensagens
      if (value.statuses && Array.isArray(value.statuses)) {
        for (const status of value.statuses) {
          await this.processStatus(whatsapp, status);
        }
      }
    }
  }

  /**
   * Processa uma mensagem recebida
   */
  private async processMessage(
    whatsapp: Whatsapp,
    metaMessage: MetaMessage,
    contacts?: any[]
  ): Promise<void> {
    try {
      logger.info({ 
        whatsappId: whatsapp.id, 
        messageId: metaMessage.id,
        from: metaMessage.from,
        type: metaMessage.type
      }, "📥 Meta Webhook: Processando mensagem");

      // Extrair informações do contato
      const contactInfo = contacts?.find(c => c.wa_id === metaMessage.from);
      const contactNumber = metaMessage.from;
      const contactName = contactInfo?.profile?.name || contactNumber;

      // Criar ou atualizar contato
      const contact = await CreateOrUpdateContactService({
        name: contactName,
        number: contactNumber,
        isGroup: false,
        companyId: whatsapp.companyId
      });

      // Criar ou encontrar ticket
      const ticket = await FindOrCreateTicketService(
        contact,
        whatsapp,
        0, // unreadMessages será incrementado
        whatsapp.companyId,
        undefined,
        "whatsapp",
        undefined,
        false
      );

      // Converter mensagem para formato interno
      const message = await this.convertMetaMessage(whatsapp, metaMessage, contact, ticket);

      // Salvar mensagem no banco
      await CreateMessageService({
        messageData: message,
        companyId: whatsapp.companyId
      });

      // Emitir evento via provider
      const provider = WhatsAppServiceFactory.getMetaProvider();
      const waMessage = this.convertToIWhatsAppMessage(metaMessage, contact);
      provider.emitMessage(whatsapp.id, waMessage);

      // Emitir via socket para frontend
      const io = getIO();
      io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-ticket`, {
        action: "update",
        ticket
      });

      logger.info({ 
        whatsappId: whatsapp.id, 
        messageId: metaMessage.id,
        ticketId: ticket.id
      }, "✅ Meta Webhook: Mensagem processada");

    } catch (error) {
      logger.error({ 
        error, 
        messageId: metaMessage.id 
      }, "❌ Meta Webhook: Erro ao processar mensagem");
    }
  }

  /**
   * Processa status de mensagem
   */
  private async processStatus(
    whatsapp: Whatsapp,
    status: MetaStatus
  ): Promise<void> {
    try {
      logger.debug({ 
        whatsappId: whatsapp.id,
        messageId: status.id,
        status: status.status
      }, "📊 Meta Webhook: Processando status");

      // Encontrar mensagem pelo ID
      const message = await Message.findOne({
        where: { wid: status.id }
      });

      if (!message) {
        logger.debug({ messageId: status.id }, "📊 Meta Webhook: Mensagem não encontrada para atualizar status");
        return;
      }

      // Mapear status da Meta para status interno
      let ack: number;
      switch (status.status) {
        case "sent":
          ack = 1;
          break;
        case "delivered":
          ack = 2;
          break;
        case "read":
          ack = 3;
          break;
        case "failed":
          ack = -1;
          break;
        default:
          ack = 0;
      }

      // Atualizar ACK da mensagem
      await message.update({ ack });

      // Emitir evento de status
      const provider = WhatsAppServiceFactory.getMetaProvider();
      provider.emitMessageStatus(whatsapp.id, {
        messageId: status.id,
        status: status.status,
        ack,
        timestamp: status.timestamp
      });

      // Emitir via socket
      const io = getIO();
      io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-appMessage`, {
        action: "update",
        message
      });

    } catch (error) {
      logger.error({ error, statusId: status.id }, "❌ Meta Webhook: Erro ao processar status");
    }
  }

  /**
   * Converte mensagem Meta para formato do banco
   */
  private async convertMetaMessage(
    whatsapp: Whatsapp,
    metaMessage: MetaMessage,
    contact: Contact,
    ticket: Ticket
  ): Promise<any> {
    const baseMessage: any = {
      wid: metaMessage.id,
      ticketId: ticket.id,
      contactId: contact.id,
      companyId: whatsapp.companyId,
      fromMe: false,
      read: false,
      ack: 0,
      isDeleted: false,
      createdAt: new Date(parseInt(metaMessage.timestamp) * 1000)
    };

    // Processar por tipo de mensagem
    switch (metaMessage.type) {
      case "text":
        baseMessage.body = metaMessage.text?.body || "";
        baseMessage.mediaType = "chat";
        break;

      case "image":
      case "video":
      case "audio":
      case "document":
      case "sticker":
        const mediaData = metaMessage[metaMessage.type as keyof MetaMessage] as any;
        if (mediaData?.id) {
          // Download da mídia
          const mediaUrl = await MetaMediaService.downloadMedia(
            whatsapp.id,
            mediaData.id
          );
          baseMessage.mediaUrl = mediaUrl;
          baseMessage.mediaType = metaMessage.type;
          baseMessage.body = mediaData.caption || "";
          if (mediaData.filename) {
            baseMessage.body = mediaData.filename;
          }
        }
        break;

      case "location":
        baseMessage.body = `📍 Localização: ${metaMessage.location?.name || ""}\n${metaMessage.location?.address || ""}\nLat: ${metaMessage.location?.latitude}, Lng: ${metaMessage.location?.longitude}`;
        baseMessage.mediaType = "location";
        break;

      case "contacts":
        baseMessage.body = "📇 Contato compartilhado";
        baseMessage.mediaType = "contactMessage";
        break;

      case "interactive":
        if (metaMessage.interactive?.button_reply) {
          baseMessage.body = metaMessage.interactive.button_reply.title;
        } else if (metaMessage.interactive?.list_reply) {
          baseMessage.body = metaMessage.interactive.list_reply.title;
        }
        baseMessage.mediaType = "chat";
        break;

      case "button":
        baseMessage.body = metaMessage.button?.text || metaMessage.button?.payload;
        baseMessage.mediaType = "chat";
        break;

      case "reaction":
        baseMessage.body = metaMessage.reaction?.emoji || "";
        baseMessage.mediaType = "reactionMessage";
        break;

      default:
        baseMessage.body = `[${metaMessage.type}]`;
        baseMessage.mediaType = "chat";
    }

    // Se for resposta a outra mensagem
    if (metaMessage.context?.id) {
      const quotedMessage = await Message.findOne({
        where: { wid: metaMessage.context.id }
      });
      if (quotedMessage) {
        baseMessage.quotedMsgId = quotedMessage.id;
      }
    }

    return baseMessage;
  }

  /**
   * Converte para IWhatsAppMessage (para eventos do provider)
   */
  private convertToIWhatsAppMessage(
    metaMessage: MetaMessage,
    contact: Contact
  ): IWhatsAppMessage {
    const message: IWhatsAppMessage = {
      key: {
        id: metaMessage.id,
        remoteJid: `${metaMessage.from}@s.whatsapp.net`,
        fromMe: false
      },
      message: {},
      messageTimestamp: parseInt(metaMessage.timestamp),
      pushName: contact.name
    };

    // Mapear tipo de mensagem
    switch (metaMessage.type) {
      case "text":
        message.message.conversation = metaMessage.text?.body;
        break;
      case "image":
        message.message.imageMessage = metaMessage.image;
        break;
      case "video":
        message.message.videoMessage = metaMessage.video;
        break;
      case "audio":
        message.message.audioMessage = metaMessage.audio;
        break;
      case "document":
        message.message.documentMessage = metaMessage.document;
        break;
      case "sticker":
        message.message.stickerMessage = metaMessage.sticker;
        break;
      case "location":
        message.message.locationMessage = metaMessage.location;
        break;
    }

    return message;
  }
}

export default new MetaWebhookService();
```

**Validação:**
- [ ] Serviço criado
- [ ] Mensagens são convertidas
- [ ] Contatos são criados/atualizados
- [ ] Tickets são criados/atualizados
- [ ] Status é atualizado

---

#### Task 3.3: Criar Rotas de Webhook

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/routes/metaWebhookRoutes.ts` (novo)

```typescript
import { Router } from "express";
import MetaWebhookController from "../controllers/MetaWebhookController";

const metaWebhookRoutes = Router();

// Rota de verificação (GET) - Meta chama para validar webhook
metaWebhookRoutes.get("/webhook/meta", MetaWebhookController.verify);

// Rota de recebimento (POST) - Meta envia eventos
metaWebhookRoutes.post("/webhook/meta", MetaWebhookController.receive);

// Rotas alternativas por instância (se necessário)
metaWebhookRoutes.get("/webhook/meta/:whatsappId", MetaWebhookController.verify);
metaWebhookRoutes.post("/webhook/meta/:whatsappId", MetaWebhookController.receive);

export default metaWebhookRoutes;
```

**Validação:**
- [ ] Rotas criadas
- [ ] GET /webhook/meta funciona
- [ ] POST /webhook/meta funciona

---

#### Task 3.4: Registrar Rotas no Index

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/routes/index.ts`

**Alteração:** Adicionar import e uso das rotas Meta

```typescript
// ... imports existentes ...
import metaWebhookRoutes from "./metaWebhookRoutes";  // 🆕 Adicionar

// ... outras rotas ...

// 🆕 Adicionar rotas de webhook Meta (ANTES do middleware de autenticação!)
// Webhooks não têm autenticação JWT, usam verify_token
app.use(metaWebhookRoutes);

// ... resto do código ...
```

**Validação:**
- [ ] Rotas registradas
- [ ] Webhooks acessíveis sem autenticação JWT
- [ ] Outras rotas continuam protegidas

---

### 🔐 FASE 4: OAUTH E CONFIGURAÇÃO

**Objetivo:** Implementar fluxo de autenticação e configuração

**Duração:** 3-4 dias

---

#### Task 4.1: Criar Serviço OAuth

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/MetaAPIServices/MetaOAuthService.ts` (novo)

```typescript
import axios from "axios";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import metaApiConfig from "../../config/metaApi";
import crypto from "crypto";

interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

interface PhoneNumberInfo {
  id: string;
  display_phone_number: string;
  verified_name: string;
  quality_rating: string;
}

class MetaOAuthService {
  /**
   * Gera URL para início do fluxo OAuth
   */
  generateOAuthUrl(whatsappId: number, redirectUri: string): string {
    const state = crypto.randomBytes(16).toString("hex");
    
    // Salvar state para validação posterior (em cache/session)
    // TODO: Implementar armazenamento de state
    
    const params = new URLSearchParams({
      client_id: process.env.META_APP_ID || "",
      redirect_uri: redirectUri,
      state: `${whatsappId}:${state}`,
      scope: "whatsapp_business_management,whatsapp_business_messaging",
      response_type: "code"
    });

    return `https://www.facebook.com/${metaApiConfig.GRAPH_API_VERSION}/dialog/oauth?${params.toString()}`;
  }

  /**
   * Troca código de autorização por access token
   */
  async exchangeCodeForToken(
    code: string,
    redirectUri: string
  ): Promise<OAuthTokenResponse> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/oauth/access_token`,
        {
          params: {
            client_id: process.env.META_APP_ID,
            client_secret: process.env.META_APP_SECRET,
            redirect_uri: redirectUri,
            code
          }
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao trocar código por token");
      throw new Error("Falha ao obter token de acesso");
    }
  }

  /**
   * Obtém token de longa duração (60 dias)
   */
  async getLongLivedToken(shortLivedToken: string): Promise<OAuthTokenResponse> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/oauth/access_token`,
        {
          params: {
            grant_type: "fb_exchange_token",
            client_id: process.env.META_APP_ID,
            client_secret: process.env.META_APP_SECRET,
            fb_exchange_token: shortLivedToken
          }
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter token de longa duração");
      throw new Error("Falha ao obter token de longa duração");
    }
  }

  /**
   * Obtém informações das WABA (WhatsApp Business Accounts)
   */
  async getWhatsAppBusinessAccounts(accessToken: string): Promise<any[]> {
    try {
      // Primeiro, obter business accounts
      const businessResponse = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/me/businesses`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      const wabas: any[] = [];

      // Para cada business, obter WABAs
      for (const business of businessResponse.data.data || []) {
        const wabaResponse = await axios.get(
          `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${business.id}/owned_whatsapp_business_accounts`,
          {
            headers: { Authorization: `Bearer ${accessToken}` }
          }
        );

        for (const waba of wabaResponse.data.data || []) {
          wabas.push({
            ...waba,
            businessId: business.id,
            businessName: business.name
          });
        }
      }

      return wabas;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter WABAs");
      throw new Error("Falha ao obter contas WhatsApp Business");
    }
  }

  /**
   * Obtém números de telefone de uma WABA
   */
  async getPhoneNumbers(wabaId: string, accessToken: string): Promise<PhoneNumberInfo[]> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${wabaId}/phone_numbers`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      return response.data.data || [];
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter números de telefone");
      throw new Error("Falha ao obter números de telefone");
    }
  }

  /**
   * Configura webhook na Meta
   */
  async subscribeWebhook(
    wabaId: string,
    accessToken: string,
    webhookUrl: string,
    verifyToken: string
  ): Promise<boolean> {
    try {
      // Configurar webhook fields
      await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${wabaId}/subscribed_apps`,
        null,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      logger.info({ wabaId }, "✅ Webhook configurado com sucesso");
      return true;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao configurar webhook");
      return false;
    }
  }

  /**
   * Valida token existente
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/debug_token`,
        {
          params: {
            input_token: accessToken,
            access_token: `${process.env.META_APP_ID}|${process.env.META_APP_SECRET}`
          }
        }
      );

      return response.data.data?.is_valid === true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Configura WhatsApp com credenciais Meta
   */
  async configureWhatsApp(
    whatsappId: number,
    config: {
      accessToken: string;
      phoneNumberId: string;
      wabaId: string;
      webhookVerifyToken?: string;
    }
  ): Promise<Whatsapp> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error("WhatsApp não encontrado");
    }

    // Gerar verify token se não fornecido
    const verifyToken = config.webhookVerifyToken || crypto.randomBytes(32).toString("hex");

    await whatsapp.update({
      provider: "meta",
      metaAccessToken: config.accessToken,
      metaPhoneNumberId: config.phoneNumberId,
      metaWabaId: config.wabaId,
      metaWebhookVerifyToken: verifyToken,
      metaAppId: process.env.META_APP_ID,
      metaAppSecret: process.env.META_APP_SECRET
    });

    logger.info({ whatsappId }, "✅ WhatsApp configurado com Meta API");
    
    return whatsapp.reload();
  }
}

export default new MetaOAuthService();
```

**Validação:**
- [ ] OAuth URL é gerada corretamente
- [ ] Token é trocado com sucesso
- [ ] WABAs são listadas
- [ ] Números são listados
- [ ] Webhook é configurado

---

### 📁 FASE 5: MÍDIA

**Objetivo:** Implementar upload e download de mídia

**Duração:** 2-3 dias

---

#### Task 5.1: Criar Serviço de Mídia

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/MetaAPIServices/MetaMediaService.ts` (novo)

```typescript
import axios from "axios";
import fs from "fs";
import path from "path";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import metaApiConfig from "../../config/metaApi";
import { v4 as uuidv4 } from "uuid";

class MetaMediaService {
  /**
   * Faz download de mídia da Meta
   */
  async downloadMedia(whatsappId: number, mediaId: string): Promise<string> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken) {
        throw new Error("WhatsApp ou token não encontrado");
      }

      // 1. Obter URL da mídia
      const mediaInfoResponse = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${mediaId}`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` }
        }
      );

      const mediaUrl = mediaInfoResponse.data.url;
      const mimeType = mediaInfoResponse.data.mime_type;

      // 2. Fazer download do arquivo
      const mediaResponse = await axios.get(mediaUrl, {
        headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
        responseType: "arraybuffer"
      });

      // 3. Determinar extensão
      const extension = this.getExtensionFromMimeType(mimeType);
      
      // 4. Salvar arquivo
      const filename = `${uuidv4()}.${extension}`;
      const uploadDir = path.resolve(__dirname, "..", "..", "..", "public", whatsapp.companyId.toString());
      
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const filePath = path.join(uploadDir, filename);
      fs.writeFileSync(filePath, Buffer.from(mediaResponse.data));

      // 5. Retornar URL pública
      const publicUrl = `${process.env.BACKEND_URL}/public/${whatsapp.companyId}/${filename}`;
      
      logger.info({ whatsappId, mediaId, filename }, "✅ Mídia baixada com sucesso");
      
      return publicUrl;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, mediaId }, "❌ Erro ao baixar mídia");
      throw new Error("Falha ao baixar mídia");
    }
  }

  /**
   * Faz upload de mídia para a Meta
   */
  async uploadMedia(
    whatsappId: number,
    filePath: string,
    mimeType: string
  ): Promise<string> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      // Ler arquivo
      const fileBuffer = fs.readFileSync(filePath);
      const filename = path.basename(filePath);

      // Criar FormData
      const FormData = require("form-data");
      const formData = new FormData();
      formData.append("messaging_product", "whatsapp");
      formData.append("file", fileBuffer, {
        filename,
        contentType: mimeType
      });

      // Upload para Meta
      const response = await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/media`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${whatsapp.metaAccessToken}`,
            ...formData.getHeaders()
          }
        }
      );

      const mediaId = response.data.id;
      
      logger.info({ whatsappId, mediaId, filename }, "✅ Mídia enviada para Meta");
      
      return mediaId;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao fazer upload de mídia");
      throw new Error("Falha ao fazer upload de mídia");
    }
  }

  /**
   * Obtém extensão pelo mime type
   */
  private getExtensionFromMimeType(mimeType: string): string {
    const mimeMap: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/gif": "gif",
      "video/mp4": "mp4",
      "video/3gpp": "3gp",
      "audio/aac": "aac",
      "audio/mp4": "m4a",
      "audio/mpeg": "mp3",
      "audio/amr": "amr",
      "audio/ogg": "ogg",
      "application/pdf": "pdf",
      "application/msword": "doc",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
      "application/vnd.ms-excel": "xls",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx"
    };

    return mimeMap[mimeType] || "bin";
  }
}

export default new MetaMediaService();
```

**Validação:**
- [ ] Download de mídia funciona
- [ ] Upload de mídia funciona
- [ ] Arquivos são salvos corretamente
- [ ] URLs públicas são geradas

---

### 📝 FASE 6: TEMPLATES

**Objetivo:** Implementar gerenciamento de templates de mensagem

**Duração:** 5-7 dias

---

#### Task 6.1: Criar Serviço de Templates

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/MetaAPIServices/MetaTemplateService.ts` (novo)

```typescript
import axios from "axios";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import WhatsappTemplate from "../../models/WhatsappTemplate";
import metaApiConfig from "../../config/metaApi";

interface TemplateComponent {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS";
  format?: "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT";
  text?: string;
  example?: any;
  buttons?: any[];
}

interface CreateTemplateRequest {
  name: string;
  language: string;
  category: "AUTHENTICATION" | "MARKETING" | "UTILITY";
  components: TemplateComponent[];
}

class MetaTemplateService {
  /**
   * Lista templates da WABA
   */
  async listTemplates(whatsappId: number): Promise<any[]> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
          params: { limit: 100 }
        }
      );

      const templates = response.data.data || [];

      // Sincronizar com banco local
      for (const template of templates) {
        await WhatsappTemplate.upsert({
          whatsappId,
          companyId: whatsapp.companyId,
          name: template.name,
          language: template.language,
          category: template.category,
          status: template.status,
          components: template.components,
          metaTemplateId: template.id
        });
      }

      return templates;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao listar templates");
      throw new Error("Falha ao listar templates");
    }
  }

  /**
   * Cria novo template
   */
  async createTemplate(
    whatsappId: number,
    templateData: CreateTemplateRequest
  ): Promise<any> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      const response = await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        templateData,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` }
        }
      );

      // Salvar no banco local
      await WhatsappTemplate.create({
        whatsappId,
        companyId: whatsapp.companyId,
        name: templateData.name,
        language: templateData.language,
        category: templateData.category,
        status: "PENDING",
        components: templateData.components,
        metaTemplateId: response.data.id
      });

      logger.info({ whatsappId, templateName: templateData.name }, "✅ Template criado");
      
      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao criar template");
      throw new Error(error.response?.data?.error?.message || "Falha ao criar template");
    }
  }

  /**
   * Deleta template
   */
  async deleteTemplate(
    whatsappId: number,
    templateName: string
  ): Promise<boolean> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      await axios.delete(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
          params: { name: templateName }
        }
      );

      // Remover do banco local
      await WhatsappTemplate.destroy({
        where: { whatsappId, name: templateName }
      });

      logger.info({ whatsappId, templateName }, "✅ Template deletado");
      
      return true;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao deletar template");
      throw new Error("Falha ao deletar template");
    }
  }

  /**
   * Verifica se precisa usar template (fora da janela de 24h)
   */
  async needsTemplate(
    whatsappId: number,
    contactNumber: string
  ): Promise<boolean> {
    // Buscar última mensagem recebida do contato
    const { Op } = require("sequelize");
    const Message = require("../../models/Message").default;
    const Contact = require("../../models/Contact").default;

    const contact = await Contact.findOne({
      where: { number: contactNumber.replace(/\D/g, "") }
    });

    if (!contact) {
      return true; // Novo contato, precisa de template
    }

    const lastMessage = await Message.findOne({
      where: {
        contactId: contact.id,
        fromMe: false,
        createdAt: {
          [Op.gte]: new Date(Date.now() - metaApiConfig.CONVERSATION_WINDOW_MS)
        }
      },
      order: [["createdAt", "DESC"]]
    });

    return !lastMessage; // Se não há mensagem nas últimas 24h, precisa de template
  }
}

export default new MetaTemplateService();
```

**Validação:**
- [ ] Templates são listados
- [ ] Templates são criados
- [ ] Templates são deletados
- [ ] Sincronização com banco funciona
- [ ] Detecção de janela 24h funciona

---

### 🔗 FASE 7: INTEGRAÇÃO COM SISTEMA EXISTENTE

**Objetivo:** Garantir que Meta API funcione com todos os recursos existentes

**Duração:** 3-5 dias

---

#### Task 7.1: Atualizar StartWhatsAppSession

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/WbotServices/StartWhatsAppSession.ts`

**Alteração:** Adicionar suporte ao provider Meta após WhatsMeow (linha ~47)

```typescript
// ... código existente ...

// Verificar se deve usar WhatsMeow ou Meta provider
const normalizedProvider = (!whatsapp.provider || whatsapp.provider === 'beta' || whatsapp.provider === 'stable') 
  ? 'baileys' 
  : whatsapp.provider.toLowerCase();

const useWhatsMeow = whatsapp.channel === "whatsapp" && normalizedProvider === 'whatsmeow';
const useMeta = whatsapp.channel === "whatsapp" && (normalizedProvider === 'meta' || normalizedProvider === 'metaapi');  // 🆕

logger.info({ 
  whatsappId: whatsapp.id, 
  useWhatsMeow,
  useMeta,  // 🆕
  provider: whatsapp.provider,
  normalizedProvider
}, '🔍 StartWhatsAppSession: Provider check');

// 🆕 Adicionar bloco para Meta
if (useMeta) {
  const provider = WhatsAppServiceFactory.getProvider(whatsapp);
  
  // Iniciar sessão via provider
  await provider.startSession(whatsapp.id, companyId);
  
  // Configurar listeners de eventos
  const { setupProviderMessageListener } = await import("./setupProviderMessageListener");
  await setupProviderMessageListener(provider, whatsapp.id, companyId);
  
  // Configurar monitoramento
  const { setupProviderMonitor } = await import("./setupProviderMonitor");
  await setupProviderMonitor(provider, whatsapp.id, companyId);
  
  // Listener de atualizações de conexão
  provider.onConnectionUpdate(whatsapp.id, async (update) => {
    logger.info({ whatsappId: whatsapp.id, update }, '📡 Meta: Connection update');
    
    if (update.connection === 'open') {
      await whatsapp.update({ status: 'CONNECTED', qrcode: '' });
      await whatsapp.reload();
      io.of(String(companyId))
        .emit(`company-${companyId}-whatsappSession`, {
          action: "update",
          session: whatsapp
        });
    } else if (update.connection === 'close') {
      await whatsapp.update({ status: 'DISCONNECTED' });
      await whatsapp.reload();
      io.of(String(companyId))
        .emit(`company-${companyId}-whatsappSession`, {
          action: "update",
          session: whatsapp
        });
    }
  });
  
} else if (useWhatsMeow) {
  // ... código WhatsMeow existente ...
} else {
  // ... código Baileys existente ...
}
```

**Validação:**
- [ ] Meta provider é iniciado corretamente
- [ ] Listeners são configurados
- [ ] Status é atualizado no frontend

---

#### Task 7.2: Atualizar SendWhatsAppMessage

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts`

**Alteração:** Adicionar suporte ao provider Meta

```typescript
// Verificar se deve usar provider (WhatsMeow ou Meta)
const useProvider = whatsapp?.channel === "whatsapp" && 
                   (whatsapp?.provider === "whatsmeow" || whatsapp?.provider === "meta");  // 🔧 Adicionar meta

// ... resto do código existente ...

if (useProvider) {
  const { WhatsAppServiceFactory } = await import("../WhatsappService/WhatsAppServiceFactory");
  provider = WhatsAppServiceFactory.getProvider(whatsapp);
  
  // 🆕 Para Meta, verificar se precisa usar template
  if (whatsapp.provider === "meta") {
    const MetaTemplateService = (await import("../MetaAPIServices/MetaTemplateService")).default;
    const needsTemplate = await MetaTemplateService.needsTemplate(
      whatsapp.id,
      contactNumber.number
    );
    
    if (needsTemplate) {
      logger.warn({ 
        whatsappId: whatsapp.id, 
        contact: contactNumber.number 
      }, "⚠️ Meta: Mensagem fora da janela de 24h - template necessário");
      // Aqui pode-se lançar erro ou enviar template padrão
      // Por enquanto, vamos tentar enviar normalmente (Meta retornará erro)
    }
  }
} else {
  wbot = await GetTicketWbot(ticket);
}
```

**Validação:**
- [ ] Mensagens são enviadas via Meta provider
- [ ] Verificação de janela 24h funciona
- [ ] Fallback para template quando necessário

---

#### Task 7.3: Atualizar Controllers de Conexão

**Status:** ⬜ Pendente  
**Arquivo:** `backend/src/controllers/WhatsAppController.ts`

**Alteração:** Adicionar endpoints para configuração Meta

```typescript
// 🆕 Adicionar método para configurar Meta
export const configureMetaApi = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { whatsappId } = req.params;
  const { accessToken, phoneNumberId, wabaId } = req.body;
  const { companyId } = req.user;

  try {
    const MetaOAuthService = (await import("../services/MetaAPIServices/MetaOAuthService")).default;
    
    const whatsapp = await MetaOAuthService.configureWhatsApp(
      parseInt(whatsappId),
      {
        accessToken,
        phoneNumberId,
        wabaId
      }
    );

    // Iniciar sessão
    const { StartWhatsAppSession } = await import("../services/WbotServices/StartWhatsAppSession");
    await StartWhatsAppSession(whatsapp, companyId);

    return res.status(200).json(whatsapp);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
};

// 🆕 Listar WABAs disponíveis
export const listMetaWabas = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { accessToken } = req.query;

  try {
    const MetaOAuthService = (await import("../services/MetaAPIServices/MetaOAuthService")).default;
    const wabas = await MetaOAuthService.getWhatsAppBusinessAccounts(accessToken as string);
    return res.status(200).json(wabas);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
};

// 🆕 Listar números de telefone de uma WABA
export const listMetaPhoneNumbers = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { wabaId } = req.params;
  const { accessToken } = req.query;

  try {
    const MetaOAuthService = (await import("../services/MetaAPIServices/MetaOAuthService")).default;
    const phones = await MetaOAuthService.getPhoneNumbers(wabaId, accessToken as string);
    return res.status(200).json(phones);
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
};
```

**Validação:**
- [ ] Endpoints criados
- [ ] Configuração funciona
- [ ] Listagem de WABAs funciona
- [ ] Listagem de números funciona

---

### 🧪 FASE 8: TESTES

**Objetivo:** Garantir qualidade e estabilidade

**Duração:** 3-5 dias

---

#### Task 8.1: Testes Unitários

**Status:** ⬜ Pendente

**Arquivos de teste a criar:**
- [ ] `backend/src/__tests__/services/MetaAPIProvider.test.ts`
- [ ] `backend/src/__tests__/services/MetaWebhookService.test.ts`
- [ ] `backend/src/__tests__/services/MetaTemplateService.test.ts`
- [ ] `backend/src/__tests__/services/MetaOAuthService.test.ts`
- [ ] `backend/src/__tests__/services/MetaMediaService.test.ts`

---

#### Task 8.2: Testes de Integração

**Status:** ⬜ Pendente

**Cenários a testar:**
- [ ] Configuração completa via OAuth
- [ ] Envio de mensagem de texto
- [ ] Envio de mídia (todos os tipos)
- [ ] Recebimento de mensagem via webhook
- [ ] Atualização de status de mensagem
- [ ] Envio de template
- [ ] Envio de mensagem interativa (botões)
- [ ] Envio de mensagem interativa (lista)
- [ ] Reação a mensagem
- [ ] Download de mídia recebida
- [ ] Criação de ticket automático
- [ ] Atualização de contato

---

#### Task 8.3: Testes de Performance

**Status:** ⬜ Pendente

**Métricas a verificar:**
- [ ] Tempo de resposta do webhook < 5s
- [ ] Processamento de mensagem < 2s
- [ ] Upload de mídia < 10s
- [ ] Download de mídia < 10s

---

### 📚 FASE 9: DOCUMENTAÇÃO E DEPLOY

**Objetivo:** Preparar para produção

**Duração:** 2-3 dias

---

#### Task 9.1: Documentação Técnica

**Status:** ⬜ Pendente

**Documentos a criar:**
- [ ] README_META_API.md - Visão geral
- [ ] CONFIGURACAO_META_API.md - Guia de configuração
- [ ] TROUBLESHOOTING_META_API.md - Resolução de problemas
- [ ] API_ENDPOINTS_META.md - Documentação de endpoints

---

#### Task 9.2: Variáveis de Ambiente

**Status:** ⬜ Pendente

**Adicionar ao .env.example:**

```env
# ========== META API ==========
META_GRAPH_API_VERSION=v21.0
META_WEBHOOK_VERIFY_TOKEN=seu_token_verificacao
META_APP_ID=seu_app_id
META_APP_SECRET=seu_app_secret
```

---

#### Task 9.3: Deploy

**Status:** ⬜ Pendente

**Checklist de deploy:**
- [ ] Migration executada em produção
- [ ] Variáveis de ambiente configuradas
- [ ] Webhook URL configurado na Meta
- [ ] SSL válido no domínio do webhook
- [ ] Teste de verificação de webhook
- [ ] Teste de envio/recebimento em produção

---

## 7. REFERÊNCIAS DE CÓDIGO

### 7.1 Estrutura de Payload Meta API

**Envio de Texto:**
```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "5511999999999",
  "type": "text",
  "text": {
    "preview_url": true,
    "body": "Mensagem de texto"
  }
}
```

**Envio de Imagem:**
```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "5511999999999",
  "type": "image",
  "image": {
    "link": "https://exemplo.com/imagem.jpg",
    "caption": "Legenda da imagem"
  }
}
```

**Envio de Template:**
```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "5511999999999",
  "type": "template",
  "template": {
    "name": "hello_world",
    "language": {
      "code": "pt_BR"
    },
    "components": [
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "João" }
        ]
      }
    ]
  }
}
```

**Envio de Botões:**
```json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "5511999999999",
  "type": "interactive",
  "interactive": {
    "type": "button",
    "body": { "text": "Escolha uma opção:" },
    "action": {
      "buttons": [
        { "type": "reply", "reply": { "id": "1", "title": "Opção 1" } },
        { "type": "reply", "reply": { "id": "2", "title": "Opção 2" } }
      ]
    }
  }
}
```

### 7.2 Estrutura de Webhook

**Mensagem Recebida:**
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "id": "WABA_ID",
    "changes": [{
      "value": {
        "messaging_product": "whatsapp",
        "metadata": {
          "display_phone_number": "551199999999",
          "phone_number_id": "PHONE_NUMBER_ID"
        },
        "contacts": [{
          "profile": { "name": "João" },
          "wa_id": "5511988888888"
        }],
        "messages": [{
          "from": "5511988888888",
          "id": "wamid.xxxxx",
          "timestamp": "1234567890",
          "type": "text",
          "text": { "body": "Olá!" }
        }]
      },
      "field": "messages"
    }]
  }]
}
```

**Status de Mensagem:**
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "id": "WABA_ID",
    "changes": [{
      "value": {
        "messaging_product": "whatsapp",
        "metadata": { "phone_number_id": "PHONE_NUMBER_ID" },
        "statuses": [{
          "id": "wamid.xxxxx",
          "status": "delivered",
          "timestamp": "1234567890",
          "recipient_id": "5511988888888"
        }]
      },
      "field": "messages"
    }]
  }]
}
```

---

## 8. TESTES E VALIDAÇÃO

### 8.1 Teste Manual - Webhook

```bash
# Verificação do webhook
curl "https://seu-dominio.com/webhook/meta?hub.mode=subscribe&hub.verify_token=SEU_TOKEN&hub.challenge=test123"
# Deve retornar: test123

# Simular mensagem recebida
curl -X POST https://seu-dominio.com/webhook/meta \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [{
      "id": "WABA_ID",
      "changes": [{
        "value": {
          "messaging_product": "whatsapp",
          "metadata": { "phone_number_id": "SEU_PHONE_ID" },
          "messages": [{
            "from": "5511999999999",
            "id": "test_msg_id",
            "timestamp": "1234567890",
            "type": "text",
            "text": { "body": "Teste" }
          }]
        },
        "field": "messages"
      }]
    }]
  }'
```

### 8.2 Teste Manual - Envio de Mensagem

```bash
# Via API do sistema
curl -X POST https://seu-dominio.com/api/messages/send \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "ticketId": 123,
    "body": "Teste de mensagem via Meta API"
  }'
```

---

## 9. TROUBLESHOOTING

### 9.1 Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `Invalid OAuth access token` | Token expirado ou inválido | Renovar token via OAuth |
| `Rate limit exceeded` | Muitas requisições | Implementar rate limiting |
| `Message failed to send outside 24h window` | Fora da janela de conversa | Usar template |
| `Template not found` | Template não existe ou não aprovado | Verificar templates na Meta |
| `Webhook verification failed` | Verify token incorreto | Verificar configuração |

### 9.2 Logs Importantes

```typescript
// Habilitar logs detalhados
process.env.META_DEBUG = "true";

// Logs a monitorar
logger.info({ prefix: "📥 Meta Webhook" });
logger.info({ prefix: "📤 Meta Send" });
logger.error({ prefix: "❌ Meta Error" });
```

---

## 10. CHECKLIST FINAL

### Pré-Deploy

- [ ] Todas as migrations executadas
- [ ] Testes unitários passando
- [ ] Testes de integração passando
- [ ] Documentação completa
- [ ] Variáveis de ambiente configuradas
- [ ] SSL válido no domínio

### Deploy

- [ ] Migration em produção
- [ ] Webhook configurado na Meta
- [ ] Teste de verificação OK
- [ ] Primeiro envio de mensagem OK
- [ ] Primeiro recebimento OK
- [ ] Status de mensagem OK

### Pós-Deploy

- [ ] Monitoramento configurado
- [ ] Alertas configurados
- [ ] Documentação de usuário criada
- [ ] Treinamento da equipe

---

## HISTÓRICO DE ALTERAÇÕES

| Data | Versão | Alteração |
|------|--------|-----------|
| Jan/2025 | 1.0 | Criação do documento |

---

**Documento mantido por:** Equipe HelpChatsV2  
**Última atualização:** Janeiro 2025
