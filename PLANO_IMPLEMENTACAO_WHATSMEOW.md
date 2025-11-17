# 📋 PLANO DE IMPLEMENTAÇÃO - INTEGRAÇÃO WHATSMEOW

## 🎯 OBJETIVO

Implementar a biblioteca **WhatsMeow** (Go) como alternativa ao **Baileys** (TypeScript), permitindo que o sistema escolha o provider por instância WhatsApp através do campo `provider` já existente no modelo.

---

## 📊 STATUS ATUAL

### ✅ O que já temos:
- ✅ Campo `provider` no modelo `Whatsapp` (já existe)
- ✅ Dragonfly implementado e funcionando
- ✅ Arquitetura de containers (Docker Compose)
- ✅ Documentação técnica completa (análises)

### ❌ O que falta:
- ❌ Interface de abstração `IWhatsAppProvider`
- ❌ Provider Baileys refatorado
- ❌ Provider WhatsMeow
- ❌ API Go (WhatsMeow Service)
- ❌ Factory pattern para seleção de provider
- ❌ Integração com serviços existentes

---

## 🏗️ ARQUITETURA ALVO

```
Backend (Node.js)
  └── WhatsAppService/
      ├── interfaces/IWhatsAppProvider.ts
      ├── providers/
      │   ├── BaileysProvider.ts
      │   └── WhatsMeowProvider.ts
      └── WhatsAppServiceFactory.ts
           │
           ├── Baileys (direto)
           └── WhatsMeow (via HTTP REST)
                    │
                    └── whatsmeow-service (Go Container)
```

---

## 📅 FASES DE IMPLEMENTAÇÃO

### **FASE 1: PREPARAÇÃO E ABSTRAÇÃO** (Semana 1)
**Objetivo:** Criar a camada de abstração e refatorar Baileys para usar a interface.

---

### **FASE 2: API GO - WHATSMEOW SERVICE** (Semana 2)
**Objetivo:** Desenvolver o container Go com API REST para WhatsMeow.

---

### **FASE 3: INTEGRAÇÃO BACKEND** (Semana 3)
**Objetivo:** Integrar WhatsMeowProvider no backend e adaptar serviços existentes.

---

### **FASE 4: FRONTEND E TESTES** (Semana 4)
**Objetivo:** Adicionar seletor de provider no frontend e realizar testes completos.

---

## 📝 TASKS DETALHADAS

---

## 🔵 FASE 1: PREPARAÇÃO E ABSTRAÇÃO

### **1.1 Estrutura de Diretórios**
**Prioridade:** 🔴 Alta  
**Estimativa:** 30 min  
**Dependências:** Nenhuma

**Tasks:**
- [ ] Criar diretório `backend/src/services/WhatsAppService/`
- [ ] Criar subdiretório `interfaces/`
- [ ] Criar subdiretório `providers/`
- [ ] Criar arquivo `WhatsAppServiceFactory.ts` na raiz

**Critérios de Aceite:**
- ✅ Estrutura de diretórios criada conforme arquitetura
- ✅ Arquivos base criados (mesmo que vazios)

---

### **1.2 Interface IWhatsAppProvider**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 1.1

**Tasks:**
- [ ] Criar `IWhatsAppProvider.ts` com interface completa
- [ ] Definir `IWhatsAppMessage` interface
- [ ] Definir `IConnectionUpdate` interface
- [ ] Definir `ISendMessageOptions` interface
- [ ] Documentar cada método da interface
- [ ] Adicionar tipos TypeScript necessários

**Critérios de Aceite:**
- ✅ Interface completa com todos os métodos necessários
- ✅ Tipos bem definidos e documentados
- ✅ Compatível com uso atual do Baileys

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 13-175)

---

### **1.3 Refatoração: BaileysProvider**
**Prioridade:** 🔴 Alta  
**Estimativa:** 4h  
**Dependências:** 1.2

**Tasks:**
- [ ] Criar `BaileysProvider.ts` implementando `IWhatsAppProvider`
- [ ] Implementar `startSession()` usando `StartWhatsAppSession`
- [ ] Implementar `stopSession()` usando `removeWbot`
- [ ] Implementar `getQRCode()` consultando modelo Whatsapp
- [ ] Implementar `getStatus()` consultando modelo Whatsapp
- [ ] Implementar `sendTextMessage()` usando `getWbot().sendMessage()`
- [ ] Implementar `sendMediaMessage()` (wrapper para SendWhatsAppMedia)
- [ ] Implementar `sendMessage()` (wrapper genérico)
- [ ] Implementar `onMessage()` (event listener)
- [ ] Implementar `onConnectionUpdate()` (event listener)
- [ ] Implementar métodos de conversão `convertFromWAMessage()` e `convertToWAMessage()`
- [ ] Implementar `setupEventListeners()` para registrar listeners do Baileys
- [ ] Implementar `isSessionActive()` usando `getWbot()`
- [ ] Implementar `getSessionInfo()` consultando modelo
- [ ] Implementar `pauseSession()`, `resumeSession()`, `restartSession()`

**Critérios de Aceite:**
- ✅ Todos os métodos da interface implementados
- ✅ Conversão correta entre tipos Baileys e interface
- ✅ Event listeners funcionando corretamente
- ✅ Compatível com código existente

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 179-437)

---

### **1.4 Factory Pattern**
**Prioridade:** 🔴 Alta  
**Estimativa:** 1h  
**Dependências:** 1.3

**Tasks:**
- [ ] Criar `WhatsAppServiceFactory.ts`
- [ ] Implementar método estático `getProvider(whatsapp: Whatsapp)`
- [ ] Lógica de seleção baseada em `whatsapp.provider`
- [ ] Suportar valores: `'baileys'` (padrão) e `'whatsmeow'`
- [ ] Retornar instância singleton ou cached do provider
- [ ] Tratamento de erro para provider inválido

**Critérios de Aceite:**
- ✅ Factory retorna provider correto baseado no campo `provider`
- ✅ Tratamento de erro para provider desconhecido
- ✅ Performance adequada (singleton/cache)

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 328-351)

---

### **1.5 Testes Unitários - BaileysProvider**
**Prioridade:** 🟡 Média  
**Estimativa:** 3h  
**Dependências:** 1.3, 1.4

**Tasks:**
- [ ] Criar arquivo de testes `BaileysProvider.test.ts`
- [ ] Mock de `getWbot()`, `initWASocket()`, etc.
- [ ] Testar `startSession()`
- [ ] Testar `stopSession()`
- [ ] Testar `sendTextMessage()`
- [ ] Testar conversão de mensagens
- [ ] Testar event listeners
- [ ] Testar `getStatus()` e `getQRCode()`

**Critérios de Aceite:**
- ✅ Cobertura de testes > 80%
- ✅ Todos os métodos principais testados
- ✅ Testes passando

---

### **1.6 Validação - Baileys Funcionando com Provider**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 1.3, 1.4

**Tasks:**
- [ ] Criar endpoint de teste temporário
- [ ] Testar criação de sessão Baileys via provider
- [ ] Testar envio de mensagem via provider
- [ ] Testar recebimento de mensagem via provider
- [ ] Validar que comportamento é idêntico ao código antigo
- [ ] Remover endpoint de teste

**Critérios de Aceite:**
- ✅ Baileys funciona exatamente como antes
- ✅ Nenhuma regressão introduzida
- ✅ Performance similar

---

## 🟢 FASE 2: API GO - WHATSMEOW SERVICE

### **2.1 Setup Projeto Go**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** Nenhuma

**Tasks:**
- [ ] Criar diretório `whatsmeow-service/` na raiz do projeto
- [ ] Inicializar `go.mod` com módulo
- [ ] Adicionar dependências:
  - `github.com/tulir/whatsmeow`
  - `github.com/gin-gonic/gin` (ou Echo)
  - `github.com/gorilla/websocket`
  - `go.mau.fi/util/dbutil` (para PostgreSQL)
  - Outras dependências necessárias
- [ ] Criar estrutura de diretórios:
  ```
  whatsmeow-service/
  ├── cmd/
  │   └── server/
  │       └── main.go
  ├── internal/
  │   ├── api/
  │   ├── client/
  │   ├── models/
  │   └── storage/
  ├── Dockerfile
  └── go.mod
  ```

**Critérios de Aceite:**
- ✅ Projeto Go inicializado
- ✅ Dependências instaladas
- ✅ Estrutura de diretórios criada

---

### **2.2 Configuração e Ambiente**
**Prioridade:** 🔴 Alta  
**Estimativa:** 1h  
**Dependências:** 2.1

**Tasks:**
- [ ] Criar arquivo `.env.example` com variáveis:
  - `DATABASE_URL`
  - `API_KEY`
  - `LOG_LEVEL`
  - `PORT`
- [ ] Implementar leitura de variáveis de ambiente
- [ ] Criar struct de configuração
- [ ] Validar configuração na inicialização

**Critérios de Aceite:**
- ✅ Configuração lida de variáveis de ambiente
- ✅ Validação de configuração obrigatória
- ✅ Documentação das variáveis

---

### **2.3 Gerenciamento de Clientes WhatsMeow**
**Prioridade:** 🔴 Alta  
**Estimativa:** 4h  
**Dependências:** 2.1, 2.2

**Tasks:**
- [ ] Criar `internal/client/manager.go`
- [ ] Implementar struct `ClientManager` com map de clientes
- [ ] Implementar `InitClient(whatsappID int)` para criar cliente
- [ ] Implementar persistência de sessão (PostgreSQL)
- [ ] Implementar `GetClient(whatsappID int)` para obter cliente
- [ ] Implementar `RemoveClient(whatsappID int)` para remover
- [ ] Implementar reconexão automática
- [ ] Implementar tratamento de erros de conexão

**Critérios de Aceite:**
- ✅ Clientes são criados e gerenciados corretamente
- ✅ Sessões são persistidas no PostgreSQL
- ✅ Reconexão automática funciona
- ✅ Thread-safe (goroutines)

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 678-869)

---

### **2.4 Handlers REST - Sessões**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 2.3

**Tasks:**
- [ ] Criar `internal/api/handlers.go`
- [ ] Implementar `StartSession()` handler:
  - `POST /sessions/{id}/start`
  - Receber `companyId` no body
  - Inicializar cliente WhatsMeow
  - Gerar QR Code se necessário
  - Retornar status e QR Code
- [ ] Implementar `StopSession()` handler:
  - `POST /sessions/{id}/stop`
  - Receber `logout` boolean no body
  - Desconectar e remover cliente
- [ ] Implementar `GetQRCode()` handler:
  - `GET /sessions/{id}/qr`
  - Retornar QR Code atual ou vazio
- [ ] Implementar `GetStatus()` handler:
  - `GET /sessions/{id}/status`
  - Retornar status da conexão
- [ ] Implementar `GetSessionInfo()` handler:
  - `GET /sessions/{id}/info`
  - Retornar informações da sessão

**Critérios de Aceite:**
- ✅ Todos os endpoints funcionando
- ✅ Validação de inputs
- ✅ Tratamento de erros adequado
- ✅ Respostas JSON padronizadas

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 711-862)

---

### **2.5 Handlers REST - Mensagens**
**Prioridade:** 🔴 Alta  
**Estimativa:** 4h  
**Dependências:** 2.3, 2.4

**Tasks:**
- [ ] Implementar `SendMessage()` handler:
  - `POST /sessions/{id}/send`
  - Receber `to`, `message`, `options` no body
  - Validar JID
  - Enviar mensagem via WhatsMeow
  - Retornar mensagem enviada
- [ ] Implementar suporte a mensagens de texto
- [ ] Implementar suporte a mensagens de mídia:
  - Imagem
  - Vídeo
  - Áudio
  - Documento
- [ ] Implementar suporte a mensagens citadas (quoted)
- [ ] Implementar suporte a menções (mentionedJid)
- [ ] Implementar suporte a linkPreview

**Critérios de Aceite:**
- ✅ Envio de texto funcionando
- ✅ Envio de mídia funcionando
- ✅ Opções (quoted, mentioned, etc.) funcionando
- ✅ Validação de tipos de mídia

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 793-840)

---

### **2.6 WebSocket para Eventos**
**Prioridade:** 🔴 Alta  
**Estimativa:** 4h  
**Dependências:** 2.3

**Tasks:**
- [ ] Criar `internal/api/websocket.go`
- [ ] Implementar handler WebSocket:
  - `WS /sessions/{id}/events`
- [ ] Implementar broadcast de eventos:
  - Mensagens recebidas
  - Atualizações de conexão
  - QR Code updates
- [ ] Implementar reconexão automática do WebSocket
- [ ] Implementar heartbeat/ping-pong
- [ ] Implementar tratamento de desconexão

**Critérios de Aceite:**
- ✅ WebSocket conecta corretamente
- ✅ Eventos são enviados em tempo real
- ✅ Reconexão automática funciona
- ✅ Múltiplos clientes podem conectar

---

### **2.7 Event Handlers WhatsMeow**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 2.3, 2.6

**Tasks:**
- [ ] Criar `internal/client/events.go`
- [ ] Implementar handler de mensagens recebidas
- [ ] Implementar handler de atualizações de conexão
- [ ] Implementar handler de QR Code
- [ ] Converter eventos WhatsMeow para formato JSON padronizado
- [ ] Broadcast eventos via WebSocket
- [ ] Logging de eventos importantes

**Critérios de Aceite:**
- ✅ Eventos são capturados corretamente
- ✅ Conversão para JSON funciona
- ✅ Broadcast via WebSocket funciona

---

### **2.8 Persistência de Sessão**
**Prioridade:** 🟡 Média  
**Estimativa:** 3h  
**Dependências:** 2.1, 2.2

**Tasks:**
- [ ] Criar `internal/storage/postgres.go`
- [ ] Implementar conexão com PostgreSQL
- [ ] Implementar schema de tabelas para sessões WhatsMeow
- [ ] Implementar `SaveSession(whatsappID, data)`
- [ ] Implementar `LoadSession(whatsappID)`
- [ ] Implementar `DeleteSession(whatsappID)`
- [ ] Integrar com WhatsMeow store

**Critérios de Aceite:**
- ✅ Sessões são salvas no PostgreSQL
- ✅ Sessões são carregadas corretamente
- ✅ Persistência funciona após reinício

---

### **2.9 Dockerfile e Docker Compose**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 2.1

**Tasks:**
- [ ] Criar `Dockerfile` para Go:
  - Multi-stage build
  - Imagem otimizada
  - Variáveis de ambiente
- [ ] Adicionar serviço `whatsmeow-service` ao `services-dev.yml`:
  - Build context
  - Portas (8081:8080)
  - Variáveis de ambiente
  - Dependências (PostgreSQL)
  - Volumes (se necessário)
- [ ] Testar build da imagem
- [ ] Testar container sobe corretamente

**Critérios de Aceite:**
- ✅ Dockerfile funciona
- ✅ Container sobe no Docker Compose
- ✅ Conecta ao PostgreSQL
- ✅ Healthcheck funcionando

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 925-956)

---

### **2.10 Testes API Go**
**Prioridade:** 🟡 Média  
**Estimativa:** 3h  
**Dependências:** 2.4, 2.5, 2.6

**Tasks:**
- [ ] Criar testes unitários para handlers
- [ ] Criar testes de integração para API
- [ ] Testar todos os endpoints REST
- [ ] Testar WebSocket
- [ ] Testar tratamento de erros
- [ ] Testar validação de inputs

**Critérios de Aceite:**
- ✅ Testes passando
- ✅ Cobertura > 70%

---

## 🟡 FASE 3: INTEGRAÇÃO BACKEND

### **3.1 WhatsMeowProvider - Implementação Base**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 2.4, 2.5, 2.6

**Tasks:**
- [ ] Criar `WhatsMeowProvider.ts`
- [ ] Implementar cliente HTTP (axios)
- [ ] Implementar cliente WebSocket
- [ ] Implementar `startSession()` chamando API Go
- [ ] Implementar `stopSession()` chamando API Go
- [ ] Implementar `getQRCode()` chamando API Go
- [ ] Implementar `getStatus()` chamando API Go
- [ ] Implementar `getSessionInfo()` chamando API Go
- [ ] Configurar variáveis de ambiente:
  - `WHATSMEOW_API_URL`
  - `WHATSMEOW_WS_URL`
  - `WHATSMEOW_API_KEY`

**Critérios de Aceite:**
- ✅ Provider se conecta à API Go
- ✅ Métodos básicos funcionando
- ✅ Tratamento de erros HTTP

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 443-674)

---

### **3.2 WhatsMeowProvider - Envio de Mensagens**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 3.1, 2.5

**Tasks:**
- [ ] Implementar `sendTextMessage()` chamando API Go
- [ ] Implementar `sendMediaMessage()` chamando API Go
- [ ] Implementar `sendMessage()` (wrapper genérico)
- [ ] Converter opções (quoted, mentionedJid, etc.) para formato API Go
- [ ] Tratamento de erros de envio
- [ ] Retry logic (se necessário)

**Critérios de Aceite:**
- ✅ Envio de texto funciona
- ✅ Envio de mídia funciona
- ✅ Opções são passadas corretamente

---

### **3.3 WhatsMeowProvider - Event Listeners**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 3.1, 2.6

**Tasks:**
- [ ] Implementar `connectWebSocket()` para conectar ao WebSocket
- [ ] Implementar `onMessage()` registrando callback
- [ ] Implementar `onConnectionUpdate()` registrando callback
- [ ] Implementar parsing de eventos WebSocket
- [ ] Implementar `disconnectWebSocket()`
- [ ] Implementar reconexão automática do WebSocket
- [ ] Implementar `removeAllListeners()`

**Critérios de Aceite:**
- ✅ WebSocket conecta corretamente
- ✅ Eventos são recebidos e processados
- ✅ Callbacks são chamados corretamente
- ✅ Reconexão automática funciona

---

### **3.4 Integração com WhatsAppServiceFactory**
**Prioridade:** 🔴 Alta  
**Estimativa:** 1h  
**Dependências:** 3.1, 1.4

**Tasks:**
- [ ] Atualizar `WhatsAppServiceFactory` para incluir WhatsMeow
- [ ] Importar `WhatsMeowProvider`
- [ ] Adicionar case `'whatsmeow'` no switch
- [ ] Testar factory retorna provider correto

**Critérios de Aceite:**
- ✅ Factory retorna WhatsMeowProvider quando `provider='whatsmeow'`
- ✅ Factory retorna BaileysProvider quando `provider='baileys'`

---

### **3.5 Adaptação - StartWhatsAppSession**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 3.4

**Tasks:**
- [ ] Modificar `StartWhatsAppSession.ts` para usar factory
- [ ] Obter provider via factory
- [ ] Chamar `provider.startSession()`
- [ ] Manter compatibilidade com código existente
- [ ] Testar com Baileys (não deve quebrar)
- [ ] Testar com WhatsMeow

**Critérios de Aceite:**
- ✅ Funciona com Baileys (sem regressão)
- ✅ Funciona com WhatsMeow
- ✅ Código existente continua funcionando

---

### **3.6 Adaptação - SendWhatsAppMessage**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 3.2, 3.4

**Tasks:**
- [ ] Modificar `SendWhatsAppMessage.ts` para usar factory
- [ ] Obter provider via factory
- [ ] Chamar `provider.sendTextMessage()`
- [ ] Adaptar conversão de mensagens citadas
- [ ] Adaptar menções em grupos
- [ ] Testar com ambos providers

**Critérios de Aceite:**
- ✅ Envio funciona com Baileys
- ✅ Envio funciona com WhatsMeow
- ✅ Todas as opções funcionam (quoted, mentioned, etc.)

**Arquivo de Referência:** `ANALISE_WHATSMEOW_CODIGO_EXEMPLOS.md` (linhas 875-921)

---

### **3.7 Adaptação - SendWhatsAppMedia**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 3.2, 3.4

**Tasks:**
- [ ] Modificar `SendWhatsAppMedia.ts` para usar factory
- [ ] Obter provider via factory
- [ ] Chamar `provider.sendMediaMessage()`
- [ ] Adaptar upload de arquivos
- [ ] Testar todos os tipos de mídia

**Critérios de Aceite:**
- ✅ Envio de mídia funciona com ambos providers
- ✅ Todos os tipos de mídia funcionam

---

### **3.8 Adaptação - wbotMessageListener**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 3.3, 3.4

**Tasks:**
- [ ] Modificar `wbotMessageListener.ts` para usar factory
- [ ] Registrar `onMessage()` no provider
- [ ] Adaptar processamento de mensagens recebidas
- [ ] Manter compatibilidade com formato atual
- [ ] Testar recebimento de mensagens

**Critérios de Aceite:**
- ✅ Mensagens são recebidas corretamente
- ✅ Processamento funciona como antes
- ✅ Funciona com ambos providers

---

### **3.9 Adaptação - wbotMonitor**
**Prioridade:** 🟡 Média  
**Estimativa:** 2h  
**Dependências:** 3.1, 3.4

**Tasks:**
- [ ] Modificar `wbotMonitor.ts` para usar factory
- [ ] Usar `provider.getStatus()` ao invés de acesso direto
- [ ] Adaptar monitoramento de conexão
- [ ] Testar monitoramento

**Critérios de Aceite:**
- ✅ Monitoramento funciona com ambos providers

---

### **3.10 Variáveis de Ambiente**
**Prioridade:** 🔴 Alta  
**Estimativa:** 1h  
**Dependências:** 3.1

**Tasks:**
- [ ] Adicionar ao `.env.example`:
  - `WHATSMEOW_API_URL`
  - `WHATSMEOW_WS_URL`
  - `WHATSMEOW_API_KEY`
- [ ] Documentar variáveis
- [ ] Adicionar valores padrão

**Critérios de Aceite:**
- ✅ Variáveis documentadas
- ✅ Valores padrão funcionam

---

## 🟢 FASE 4: FRONTEND E TESTES

### **4.1 Frontend - Seletor de Provider**
**Prioridade:** 🟡 Média  
**Estimativa:** 3h  
**Dependências:** 3.4

**Tasks:**
- [ ] Localizar componente de criação/edição de WhatsApp
- [ ] Adicionar campo select para `provider`
- [ ] Opções: "Baileys" e "WhatsMeow"
- [ ] Valor padrão: "Baileys"
- [ ] Salvar provider no backend
- [ ] Mostrar provider atual na listagem

**Critérios de Aceite:**
- ✅ Usuário pode escolher provider
- ✅ Provider é salvo corretamente
- ✅ Provider é exibido na interface

---

### **4.2 Testes End-to-End - Baileys**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** 3.5, 3.6, 3.7, 3.8

**Tasks:**
- [ ] Criar sessão WhatsApp com provider Baileys
- [ ] Testar QR Code
- [ ] Testar conexão
- [ ] Testar envio de mensagem texto
- [ ] Testar envio de mídia
- [ ] Testar recebimento de mensagem
- [ ] Testar desconexão/reconexão
- [ ] Validar que tudo funciona como antes

**Critérios de Aceite:**
- ✅ Baileys funciona 100% como antes
- ✅ Nenhuma regressão

---

### **4.3 Testes End-to-End - WhatsMeow**
**Prioridade:** 🔴 Alta  
**Estimativa:** 3h  
**Dependências:** 3.5, 3.6, 3.7, 3.8

**Tasks:**
- [ ] Criar sessão WhatsApp com provider WhatsMeow
- [ ] Testar QR Code (via API Go)
- [ ] Testar conexão
- [ ] Testar envio de mensagem texto
- [ ] Testar envio de mídia
- [ ] Testar recebimento de mensagem (via WebSocket)
- [ ] Testar desconexão/reconexão
- [ ] Testar persistência de sessão

**Critérios de Aceite:**
- ✅ WhatsMeow funciona corretamente
- ✅ Todos os fluxos principais funcionam

---

### **4.4 Testes de Performance**
**Prioridade:** 🟡 Média  
**Estimativa:** 2h  
**Dependências:** 4.2, 4.3

**Tasks:**
- [ ] Medir latência de envio Baileys
- [ ] Medir latência de envio WhatsMeow
- [ ] Comparar performance
- [ ] Validar que latência WhatsMeow < 200ms (vs Baileys)
- [ ] Testar carga (múltiplas mensagens simultâneas)

**Critérios de Aceite:**
- ✅ Latência WhatsMeow aceitável (< 200ms)
- ✅ Performance adequada sob carga

---

### **4.5 Testes de Migração**
**Prioridade:** 🟡 Média  
**Estimativa:** 2h  
**Dependências:** 4.2, 4.3

**Tasks:**
- [ ] Testar criar sessão Baileys, depois mudar para WhatsMeow
- [ ] Testar criar sessão WhatsMeow, depois mudar para Baileys
- [ ] Validar que dados não são perdidos
- [ ] Validar que sessões antigas continuam funcionando

**Critérios de Aceite:**
- ✅ Migração entre providers funciona
- ✅ Dados preservados

---

### **4.6 Documentação**
**Prioridade:** 🟡 Média  
**Estimativa:** 3h  
**Dependências:** Todas as fases

**Tasks:**
- [ ] Documentar arquitetura final
- [ ] Documentar como escolher provider
- [ ] Documentar diferenças entre providers
- [ ] Documentar troubleshooting
- [ ] Atualizar README com instruções
- [ ] Criar guia de migração (se necessário)

**Critérios de Aceite:**
- ✅ Documentação completa
- ✅ Exemplos de uso
- ✅ Troubleshooting comum

---

### **4.7 Deploy Staging**
**Prioridade:** 🔴 Alta  
**Estimativa:** 2h  
**Dependências:** Todas as fases anteriores

**Tasks:**
- [ ] Atualizar `services-dev.yml` (já feito na Fase 2)
- [ ] Atualizar `docker-compose.yml` do instalador
- [ ] Testar deploy completo
- [ ] Validar todos os serviços sobem
- [ ] Testar em ambiente staging

**Critérios de Aceite:**
- ✅ Deploy funciona
- ✅ Todos os serviços rodando
- ✅ Sistema funcional

---

## 📊 RESUMO DE ESTIMATIVAS

| Fase | Tasks | Estimativa Total |
|------|-------|------------------|
| **Fase 1** | 6 tasks | ~13h |
| **Fase 2** | 10 tasks | ~29h |
| **Fase 3** | 10 tasks | ~20h |
| **Fase 4** | 7 tasks | ~16h |
| **TOTAL** | **33 tasks** | **~78h** |

**Tempo estimado:** 3-4 semanas (considerando 20h/semana de desenvolvimento)

---

## 🔗 DEPENDÊNCIAS CRÍTICAS

### **Bloqueadores:**
1. **Fase 1 → Fase 2:** Interface e BaileysProvider devem estar prontos
2. **Fase 2 → Fase 3:** API Go deve estar funcional
3. **Fase 3 → Fase 4:** Integração backend deve estar completa

### **Paralelizáveis:**
- Fase 2 pode começar em paralelo com Fase 1 (desde que interface esteja definida)
- Algumas tasks da Fase 3 podem ser feitas em paralelo

---

## ⚠️ RISCOS E MITIGAÇÕES

### **Risco 1: Complexidade da API Go**
**Probabilidade:** Média  
**Impacto:** Alto  
**Mitigação:** 
- Começar com POC simples
- Implementar funcionalidades básicas primeiro
- Testar incrementalmente

### **Risco 2: Diferenças de Protocolo**
**Probabilidade:** Média  
**Impacto:** Médio  
**Mitigação:**
- Interface bem definida
- Testes extensivos de conversão
- Documentação de diferenças

### **Risco 3: Latência HTTP**
**Probabilidade:** Baixa  
**Impacto:** Médio  
**Mitigação:**
- WebSocket para eventos em tempo real
- Connection pooling
- Timeouts adequados
- Monitoramento de latência

### **Risco 4: Regressão no Baileys**
**Probabilidade:** Média  
**Impacto:** Alto  
**Mitigação:**
- Testes extensivos antes e depois
- Validação que Baileys funciona igual
- Rollback plan

---

## ✅ CRITÉRIOS DE SUCESSO FINAL

1. ✅ Ambos providers funcionam corretamente
2. ✅ Usuário pode escolher provider
3. ✅ Mensagens são enviadas/recebidas corretamente
4. ✅ Latência WhatsMeow < 200ms (vs Baileys)
5. ✅ Nenhuma regressão no Baileys
6. ✅ Documentação completa
7. ✅ Testes com cobertura > 80%
8. ✅ Deploy funcionando

---

## 🚀 PRÓXIMOS PASSOS IMEDIATOS

1. **Validar plano** com time
2. **Priorizar tasks** conforme necessidade
3. **Definir responsáveis** para cada fase
4. **Criar issues/tickets** no sistema de controle
5. **Iniciar Fase 1** - Preparação e Abstração

---

**Documento criado em:** 2025-11-17  
**Versão:** 1.0  
**Status:** Pronto para execução

