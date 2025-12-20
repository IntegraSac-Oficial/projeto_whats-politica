# 📋 PLANO CONSOLIDADO: IMPLEMENTAÇÃO META CLOUD API

**Sistema:** HelpChatsV2  
**Versão:** 1.0  
**Data:** Janeiro 2025  
**Status:** 📋 Pronto para Desenvolvimento

---

## 🎯 OBJETIVO

Implementar a **WhatsApp Cloud API oficial da Meta** como terceiro provider no sistema HelpChatsV2, mantendo **Baileys** e **WhatsMeow** funcionando normalmente.

---

## 📊 CONTEXTO ATUAL

### ✅ O que já temos:

- ✅ **Arquitetura de Providers** completa:
  - `IWhatsAppProvider` interface implementada
  - `BaileysProvider` funcionando
  - `WhatsMeowProvider` funcionando
  - `WhatsAppServiceFactory` com Factory Pattern
  - Sistema já preparado para múltiplos providers

- ✅ **Infraestrutura**:
  - Modelo `Whatsapp` com campo `provider`
  - Sistema de eventos e listeners
  - Webhooks funcionando
  - Estrutura de mensagens padronizada

### 🆕 O que precisamos adicionar:

- 🆕 `MetaAPIProvider` implementando `IWhatsAppProvider`
- 🆕 Campos Meta no modelo `Whatsapp`
- 🆕 Serviços Meta (OAuth, Webhook, Mídia, Templates)
- 🆕 Rotas e controllers Meta
- 🆕 Frontend para configuração Meta

---

## 🏗️ ARQUITETURA PROPOSTA

```
Backend (Node.js)
  └── services/WhatsappService/
      ├── interfaces/
      │   └── IWhatsAppProvider.ts          ✅ (já existe)
      ├── providers/
      │   ├── BaileysProvider.ts            ✅ (já existe)
      │   ├── WhatsMeowProvider.ts          ✅ (já existe)
      │   └── MetaAPIProvider.ts            🆕 (criar)
      └── WhatsAppServiceFactory.ts         🔧 (adicionar case 'meta')
      
  └── services/MetaAPIServices/
      ├── MetaOAuthService.ts              🆕 (OAuth e configuração)
      ├── MetaWebhookService.ts            🆕 (Processamento webhooks)
      ├── MetaMediaService.ts               🆕 (Upload/download mídia)
      └── MetaTemplateService.ts            🆕 (Gerenciamento templates)
```

---

## 📅 FASES DE IMPLEMENTAÇÃO

### **FASE 1: PREPARAÇÃO E BANCO DE DADOS** (2-3 dias)

**Objetivo:** Preparar estrutura de dados e configurações base

#### Task 1.1: Migration de Banco de Dados
- [ ] Criar migration para campos Meta no modelo `Whatsapp`
- [ ] Campos: `metaAccessToken`, `metaPhoneNumberId`, `metaWabaId`, `metaAppId`, `metaAppSecret`, `metaWebhookVerifyToken`, `metaTokenExpiresAt`
- [ ] Criar tabela `WhatsappTemplates` (opcional, para cache local)

#### Task 1.2: Atualizar Modelo Whatsapp
- [ ] Adicionar campos Meta (opcionais, AllowNull)
- [ ] Validar que não quebra código existente

#### Task 1.3: Criar Configuração Meta API
- [ ] Arquivo `backend/src/config/metaApi.ts`
- [ ] Variáveis de ambiente documentadas
- [ ] Helpers para URLs e validações

---

### **FASE 2: META API PROVIDER** (5-7 dias)

**Objetivo:** Implementar provider completo seguindo interface existente

#### Task 2.1: Criar MetaAPIProvider Base
- [ ] Classe `MetaAPIProvider` implementando `IWhatsAppProvider`
- [ ] Métodos básicos de sessão (startSession, stopSession, getStatus, etc.)
- [ ] EventEmitter para eventos
- [ ] Cliente HTTP (axios) configurado

#### Task 2.2: Implementar Envio de Mensagens
- [ ] `sendTextMessage()` - Envio de texto
- [ ] `sendMediaMessage()` - Envio de mídia (image, video, audio, document)
- [ ] `sendMessage()` - Wrapper genérico
- [ ] Tratamento de erros e retries

#### Task 2.3: Implementar Conversão de Mensagens
- [ ] Helper `metaMessageConverter.ts`
- [ ] Converter formato Meta → `IWhatsAppMessage`
- [ ] Converter `IWhatsAppMessage` → Formato Meta

#### Task 2.4: Implementar Eventos e Listeners
- [ ] `onMessage()` - Registrar callbacks
- [ ] `onConnectionUpdate()` - Atualizações de conexão
- [ ] `removeAllListeners()` - Limpar listeners
- [ ] Métodos utilitários (isSessionActive, getSessionInfo)

#### Task 2.5: Adicionar ao Factory
- [ ] Importar `MetaAPIProvider` no Factory
- [ ] Adicionar case `'meta'` no switch
- [ ] Singleton pattern (seguir padrão existente)

---

### **FASE 3: WEBHOOKS** (3-4 dias)

**Objetivo:** Implementar recebimento de mensagens via webhooks

#### Task 3.1: Criar Controller de Webhook
- [ ] `MetaWebhookController.ts`
- [ ] GET `/webhook/meta` - Verificação (hub.verify_token)
- [ ] POST `/webhook/meta` - Recebimento de eventos
- [ ] Validação de assinatura (opcional mas recomendado)

#### Task 3.2: Criar Serviço de Processamento
- [ ] `MetaWebhookService.ts`
- [ ] `processWebhookMessage()` - Processar mensagens recebidas
- [ ] `processWebhookStatus()` - Atualizar status de mensagens
- [ ] Integração com `CreateOrUpdateContactService` e `FindOrCreateTicketService`

#### Task 3.3: Integrar Webhook com Provider
- [ ] Disparar eventos no provider via EventEmitter
- [ ] Garantir que `setupProviderMessageListener()` funciona
- [ ] Testar fluxo completo: Webhook → Provider → handleMessage()

#### Task 3.4: Adicionar Rotas de Webhook
- [ ] Rotas em `metaWebhookRoutes.ts` ou `webHookRoutes.ts`
- [ ] Registrar rotas no `index.ts` (ANTES do middleware de autenticação!)

---

### **FASE 4: OAUTH E CONFIGURAÇÃO** (3-4 dias)

**Objetivo:** Implementar fluxo OAuth e configuração

#### Task 4.1: Criar Serviço OAuth
- [ ] `MetaOAuthService.ts`
- [ ] `generateOAuthUrl()` - Gerar URL de autorização
- [ ] `handleOAuthCallback()` - Trocar code por token
- [ ] `getWhatsAppBusinessAccounts()` - Listar WABAs
- [ ] `getPhoneNumbers()` - Listar números de telefone
- [ ] `configureWhatsApp()` - Salvar credenciais

#### Task 4.2: Criar Controller OAuth
- [ ] Métodos no `WhatsAppController.ts`:
  - `connectMeta()` - Iniciar OAuth
  - `metaCallback()` - Processar callback
  - `disconnectMeta()` - Desconectar
  - `listMetaWabas()` - Listar WABAs
  - `listMetaPhoneNumbers()` - Listar números

#### Task 4.3: Adicionar Rotas OAuth
- [ ] Rotas em `whatsappRoutes.ts`
- [ ] Middleware de autenticação aplicado

#### Task 4.4: Frontend - Formulário de Configuração
- [ ] Adicionar opção "Meta API" no seletor de provider
- [ ] Formulário de configuração Meta
- [ ] Fluxo OAuth no frontend
- [ ] Status da conexão

---

### **FASE 5: MÍDIA** (2-3 dias)

**Objetivo:** Implementar upload e download de mídia

#### Task 5.1: Criar Serviço de Mídia
- [ ] `MetaMediaService.ts`
- [ ] `downloadMedia()` - Download de mídia recebida via webhook
- [ ] `uploadMedia()` - Upload de mídia para envio
- [ ] Integração com sistema de arquivos existente

#### Task 5.2: Integrar Download no Webhook
- [ ] Detectar mensagens com mídia no webhook
- [ ] Chamar `downloadMedia()` automaticamente
- [ ] Substituir `media_id` por URL local

---

### **FASE 6: TEMPLATES** (5-7 dias)

**Objetivo:** Implementar gerenciamento de templates

#### Task 6.1: Criar Serviço de Templates
- [ ] `MetaTemplateService.ts`
- [ ] `listTemplates()` - Listar templates da WABA
- [ ] `createTemplate()` - Criar novo template
- [ ] `deleteTemplate()` - Deletar template
- [ ] `sendTemplateMessage()` - Enviar mensagem via template

#### Task 6.2: Detectar Janela de 24h
- [ ] `needsTemplate()` - Verificar se precisa usar template
- [ ] Adaptar `sendTextMessage()` para verificar janela
- [ ] Usar template quando fora da janela de 24h

#### Task 6.3: Controller e Rotas de Templates
- [ ] Métodos no controller
- [ ] Rotas para CRUD de templates
- [ ] Frontend para gerenciar templates (opcional)

---

### **FASE 7: INTEGRAÇÃO COM SISTEMA EXISTENTE** (3-5 dias)

**Objetivo:** Garantir que Meta API funcione com todos os recursos existentes

#### Task 7.1: Adaptar StartWhatsAppSession
- [ ] Verificar se já funciona (deve funcionar via Factory)
- [ ] Adicionar suporte explícito ao provider Meta
- [ ] Testar inicialização

#### Task 7.2: Adaptar SendWhatsAppMessage
- [ ] Verificar se já funciona (deve funcionar via Factory)
- [ ] Adicionar verificação de janela 24h para Meta
- [ ] Testar envio

#### Task 7.3: Adaptar SendWhatsAppMedia
- [ ] Verificar se já funciona
- [ ] Testar envio de mídia via Meta API

#### Task 7.4: Adaptar setupProviderMessageListener
- [ ] Verificar se já funciona (usa interface)
- [ ] Testar com Meta API

---

### **FASE 8: TESTES** (3-5 dias)

**Objetivo:** Garantir qualidade e estabilidade

#### Task 8.1: Testes Unitários
- [ ] Testar `MetaAPIProvider`
- [ ] Testar `MetaWebhookService`
- [ ] Testar `MetaMediaService`
- [ ] Testar `MetaTemplateService`

#### Task 8.2: Testes de Integração
- [ ] Fluxo completo: OAuth → Configuração → Envio → Recebimento
- [ ] Webhook: Verificação e processamento
- [ ] Múltiplos providers simultâneos

#### Task 8.3: Testes de Performance
- [ ] Envio em lote
- [ ] Recebimento de múltiplas mensagens
- [ ] Rate limits

---

### **FASE 9: DOCUMENTAÇÃO E DEPLOY** (2-3 dias)

**Objetivo:** Preparar para produção

#### Task 9.1: Documentação Técnica
- [ ] Documentar configuração Meta API
- [ ] Documentar fluxo OAuth
- [ ] Documentar webhooks
- [ ] Documentar troubleshooting

#### Task 9.2: Variáveis de Ambiente
- [ ] Documentar variáveis necessárias
- [ ] Adicionar ao `.env.example`

#### Task 9.3: Deploy
- [ ] Migration em produção
- [ ] Webhook configurado na Meta
- [ ] Teste de verificação OK
- [ ] Primeiro envio/recebimento OK

---

## 📊 ESTIMATIVA TOTAL

- **Desenvolvimento:** 25-35 dias úteis
- **Testes:** 3-5 dias úteis
- **Documentação:** 2-3 dias úteis
- **Total:** 30-43 dias úteis (6-8 semanas)

---

## 🔑 DIFERENÇAS IMPORTANTES: META API vs BAILEYS/WHATSMEOW

| Aspecto | Baileys/WhatsMeow | Meta API |
|---------|-------------------|----------|
| **Autenticação** | QR Code | OAuth (Facebook) |
| **Conexão** | WebSocket persistente | HTTP REST (stateless) |
| **Mensagens** | Eventos em tempo real | Webhooks (POST) |
| **Janela de Conversa** | Sem limite | 24 horas (depois precisa de template) |
| **Templates** | Não necessário | Obrigatório fora da janela |
| **Rate Limits** | Limitado pelo WhatsApp | 80 msg/s (tier padrão) |
| **Estabilidade** | Pode ser banido | Oficial, sem risco de ban |

---

## ⚠️ PONTOS DE ATENÇÃO

1. **Janela de 24 horas**: Mensagens fora da janela precisam usar templates aprovados
2. **OAuth**: Requer configuração no Facebook Developers
3. **Webhooks**: Requer domínio com HTTPS válido
4. **Templates**: Precisam ser aprovados pela Meta (pode levar dias)
5. **Rate Limits**: Respeitar limites da Meta (80 msg/s padrão)

---

## 📚 REFERÊNCIAS ÚTEIS

### Documentação Oficial Meta:
- [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api)
- [Webhooks](https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks)
- [Templates](https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates)
- [OAuth](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow)

### Código de Referência no Projeto:
- `backend/src/services/WhatsappService/providers/BaileysProvider.ts` - Exemplo de implementação
- `backend/src/services/WhatsappService/providers/WhatsMeowProvider.ts` - Exemplo de provider HTTP
- `backend/src/services/WhatsappService/interfaces/IWhatsAppProvider.ts` - Interface a implementar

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

## 🚀 PRÓXIMOS PASSOS

1. ✅ Revisar este plano consolidado
2. ✅ Aprovar implementação
3. ✅ Criar projeto no Facebook Business (se não tiver)
4. ✅ Configurar App no Facebook Developers
5. ✅ Iniciar Fase 1

---

**Status:** 📋 Pronto para desenvolvimento  
**Última atualização:** Janeiro 2025



















