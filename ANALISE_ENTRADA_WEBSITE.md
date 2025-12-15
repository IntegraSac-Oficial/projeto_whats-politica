# 📋 Análise: Implementação de Entrada via Website

## 🎯 Objetivo
Adicionar uma nova entrada de contato via website ao sistema HelpchatsV2, permitindo que visitantes do site entrem em contato diretamente pelo sistema, utilizando a estrutura existente de tickets e mensagens.

---

## 📊 Análise da Estrutura Atual

### 1. **Modelo de Dados**

#### **Modelo `Whatsapp` (Conexões/Canais)**
- **Localização**: `backend/src/models/Whatsapp.ts`
- **Campo `channel`**: Define o tipo de canal (`"whatsapp"`, `"facebook"`, `"instagram"`, `"telegram"`)
- **Campos relevantes**:
  - `id`: ID único da conexão
  - `name`: Nome da conexão
  - `channel`: Tipo de canal
  - `companyId`: Empresa proprietária
  - `status`: Status da conexão
  - `isDefault`: Se é conexão padrão

#### **Modelo `Ticket`**
- **Localização**: `backend/src/models/Ticket.ts`
- **Campo `channel`**: Herda o canal da conexão (linha 110-112)
- **Relacionamentos**:
  - `whatsappId`: Referência à conexão (mesmo nome usado para todos os canais)
  - `contactId`: Contato associado
  - `companyId`: Empresa

#### **Modelo `Contact`**
- **Localização**: `backend/src/models/Contact.ts`
- **Campo `channel`**: Define o canal do contato (linha 70-72)
- **Campo `number`**: Identificador único do contato (pode ser adaptado para website)
- **Campo `email`**: Já existe e pode ser usado para website

#### **Modelo `Message`**
- **Campo `channel`**: Tipo de canal da mensagem
- **Estrutura padrão**: Suporta texto, mídia, etc.

### 2. **Fluxo Atual de Canais Existentes**

#### **WhatsApp**
1. **Recebimento**: `wbotMessageListener.ts` → `handleMessage()` → `verifyContact()` → `FindOrCreateTicketService()`
2. **Envio**: `SendWhatsAppMessage.ts` → Provider (Baileys/WhatsMeow/Meta)

#### **Facebook/Instagram**
1. **Recebimento**: `WebHookController.ts` → `handleMessage()` (facebookMessageListener.ts) → `verifyContact()` → `FindOrCreateTicketService()`
2. **Envio**: `sendFaceMessage()` ou `sendFacebookMessageMedia()`

#### **Telegram**
1. **Recebimento**: `telegramMessageListener.ts` → `handleMessage()` → `verifyContact()` → `FindOrCreateTicketService()`
2. **Envio**: `sendTelegramMessage()`

### 3. **Serviços Principais**

#### **CreateOrUpdateContactService**
- **Localização**: `backend/src/services/ContactServices/CreateOrUpdateContactService.ts`
- **Função**: Cria ou atualiza contatos
- **Suporta**: `channel` como parâmetro
- **Observação**: Já trata diferentes canais (linhas 582-593)

#### **FindOrCreateTicketService**
- **Localização**: `backend/src/services/TicketServices/FindOrCreateTicketService.ts`
- **Função**: Cria ou encontra ticket existente
- **Parâmetros**: `contact`, `whatsapp` (conexão), `channel`
- **Observação**: Já suporta diferentes canais via parâmetro `channel`

#### **CreateMessageService**
- **Função**: Cria mensagens no sistema
- **Suporta**: Diferentes tipos de mensagem e canais

### 4. **Frontend - Página de Conexões**

- **Localização**: `frontend/src/pages/Connections/index.js`
- **Funcionalidade**: Gerencia conexões de WhatsApp, Facebook, Instagram, Telegram
- **Estrutura**: Modal para criar/editar conexões

---

## 💡 Proposta de Implementação

### **Abordagem Recomendada: API REST + Widget Web**

A melhor forma de implementar seria criar uma **API REST** que recebe mensagens do website e um **widget JavaScript** que pode ser integrado em qualquer site.

---

## 🏗️ Arquitetura Proposta

### **1. Backend - Nova Conexão "Website"**

#### **1.1. Criar Conexão Website**
- **Modelo**: Usar o modelo `Whatsapp` existente com `channel = "website"`
- **Campos adicionais necessários**:
  - `websiteUrl`: URL do site (opcional, para identificação)
  - `apiKey`: Chave de API única para autenticação do widget
  - `widgetConfig`: Configurações do widget (JSON)

#### **1.2. Endpoint de API para Receber Mensagens**
- **Rota**: `POST /api/website/message`
- **Autenticação**: Via `apiKey` (header ou query param)
- **Payload esperado**:
  ```json
  {
    "name": "Nome do Visitante",
    "email": "email@exemplo.com",
    "message": "Mensagem do visitante",
    "phone": "5511999999999" // opcional
  }
  ```

#### **1.3. Controller de Website**
- **Arquivo**: `backend/src/controllers/WebsiteController.ts` (novo)
- **Funções**:
  - `receiveMessage`: Recebe mensagem do website
  - `sendMessage`: Envia resposta ao website (via WebSocket ou polling)

#### **1.4. Serviço de Website**
- **Arquivo**: `backend/src/services/WebsiteServices/websiteMessageListener.ts` (novo)
- **Função**: Processa mensagens recebidas do website
- **Fluxo**:
  1. Validar `apiKey` e encontrar conexão (`Whatsapp` com `channel = "website"`)
  2. Criar/atualizar contato usando `CreateOrUpdateContactService` com `channel = "website"`
  3. Criar/encontrar ticket usando `FindOrCreateTicketService`
  4. Criar mensagem usando `CreateMessageService`
  5. Emitir evento via Socket.IO para atualizar frontend

#### **1.5. Adaptação do CreateOrUpdateContactService**
- **Modificação**: Adicionar tratamento para `channel = "website"`
- **Lógica**: 
  - Para website, usar `email` como identificador principal (ou gerar ID único)
  - Campo `number` pode ser um hash do email ou ID único gerado

---

### **2. Frontend - Interface de Conexão Website**

#### **2.1. Página de Conexões**
- **Arquivo**: `frontend/src/pages/Connections/index.js`
- **Modificação**: Adicionar opção "Website" no menu de nova conexão
- **Modal**: Criar modal similar ao WhatsAppModal para configurar conexão website

#### **2.2. Modal de Website**
- **Arquivo**: `frontend/src/components/WebsiteModal/index.js` (novo)
- **Campos**:
  - Nome da conexão
  - URL do website (opcional)
  - Geração automática de `apiKey`
  - Configurações do widget (cores, posição, etc.)

#### **2.3. Filtros e Visualização**
- **Modificação**: Adicionar filtro por canal "website" nas listagens de tickets
- **Identificação**: Mostrar badge/ícone indicando que é entrada via website

---

### **3. Widget JavaScript para Website**

#### **3.1. Widget Standalone**
- **Arquivo**: `frontend/public/widget/helpchats-widget.js` (novo)
- **Funcionalidades**:
  - Botão flutuante de chat
  - Modal de chat
  - Envio de mensagens via API
  - Recebimento de mensagens (polling ou WebSocket)
  - Persistência de sessão (localStorage)

#### **3.2. Integração no Site do Cliente**
```html
<!-- Código de integração -->
<script>
  (function() {
    var script = document.createElement('script');
    script.src = 'https://seu-dominio.com/widget/helpchats-widget.js';
    script.setAttribute('data-api-key', 'API_KEY_AQUI');
    script.setAttribute('data-company-id', 'COMPANY_ID');
    document.head.appendChild(script);
  })();
</script>
```

---

## 🔄 Fluxo Completo Proposto

### **Fluxo de Recebimento (Website → Sistema)**

1. **Visitante envia mensagem no widget**
   ```
   Widget → POST /api/website/message
   ```

2. **Backend processa mensagem**
   ```
   WebsiteController.receiveMessage()
   → Valida apiKey
   → Encontra conexão (Whatsapp com channel="website")
   → CreateOrUpdateContactService (channel="website")
   → FindOrCreateTicketService
   → CreateMessageService
   → Emit Socket.IO event
   ```

3. **Frontend recebe atualização**
   ```
   Socket.IO → Atualiza lista de tickets
   → Mostra nova mensagem na caixa de entrada
   ```

### **Fluxo de Envio (Sistema → Website)**

1. **Atendente responde no sistema**
   ```
   MessageController.store()
   → Verifica channel="website"
   → Salva mensagem
   → Envia para widget (via WebSocket ou API polling)
   ```

2. **Widget recebe mensagem**
   ```
   Polling ou WebSocket
   → Atualiza interface do chat
   → Mostra mensagem do atendente
   ```

---

## 📝 Estrutura de Arquivos Propostos

```
backend/
├── src/
│   ├── controllers/
│   │   └── WebsiteController.ts          [NOVO]
│   ├── services/
│   │   └── WebsiteServices/
│   │       ├── websiteMessageListener.ts [NOVO]
│   │       └── sendWebsiteMessage.ts     [NOVO]
│   ├── routes/
│   │   └── websiteRoutes.ts              [NOVO]
│   └── models/
│       └── (Usar Whatsapp existente com channel="website")

frontend/
├── src/
│   ├── components/
│   │   └── WebsiteModal/
│   │       └── index.js                  [NOVO]
│   └── pages/
│       └── Connections/
│           └── index.js                  [MODIFICAR]
└── public/
    └── widget/
        ├── helpchats-widget.js           [NOVO]
        └── widget.css                    [NOVO]
```

---

## 🔑 Pontos Importantes

### **1. Identificação de Contatos**
- **Problema**: Website não tem "número" como WhatsApp
- **Solução**: 
  - Usar `email` como identificador principal
  - Gerar `number` único baseado em hash do email ou UUID
  - Exemplo: `number = "website_" + hash(email)`

### **2. Autenticação do Widget**
- **Método**: API Key única por conexão
- **Validação**: Middleware que verifica `apiKey` e associa à conexão correta

### **3. Sessão do Visitante**
- **Persistência**: Usar `localStorage` para manter sessão
- **Identificação**: Gerar ID único por sessão (UUID)
- **Rastreamento**: Associar sessão ao contato no backend

### **4. Comunicação em Tempo Real**
- **Opção 1**: WebSocket (melhor experiência)
- **Opção 2**: Polling (mais simples, menos eficiente)
- **Recomendação**: Começar com polling, evoluir para WebSocket

### **5. Compatibilidade com Estrutura Existente**
- ✅ Usar `Whatsapp` model (apenas mudar `channel`)
- ✅ Usar `FindOrCreateTicketService` (já suporta `channel`)
- ✅ Usar `CreateOrUpdateContactService` (adicionar tratamento para website)
- ✅ Usar `CreateMessageService` (já genérico)
- ✅ Usar `MessageController` (adicionar tratamento para website no envio)

---

## 🎨 Interface do Widget (Sugestão)

### **Características**
- Botão flutuante no canto inferior direito
- Modal de chat que abre ao clicar
- Campo para nome e email (primeira mensagem)
- Campo de mensagem
- Histórico de mensagens
- Indicador de "digitando..."
- Status online/offline

### **Personalização**
- Cores do tema
- Posição do botão
- Texto de boas-vindas
- Logo da empresa

---

## 🚀 Vantagens desta Abordagem

1. ✅ **Reutiliza estrutura existente**: Não precisa criar novos modelos principais
2. ✅ **Consistente**: Segue o mesmo padrão dos outros canais
3. ✅ **Escalável**: Fácil adicionar múltiplos websites
4. ✅ **Flexível**: Widget pode ser integrado em qualquer site
5. ✅ **Mantém histórico**: Todos os tickets ficam no mesmo lugar
6. ✅ **Filtragem**: Pode filtrar por canal "website" no sistema

---

## ⚠️ Considerações e Desafios

### **1. Sessão Anônima**
- Visitante não está logado
- Necessário gerenciar sessão via cookie/localStorage
- Associar múltiplas mensagens à mesma sessão

### **2. Notificações em Tempo Real**
- Widget precisa receber mensagens do atendente
- Opções: WebSocket, Server-Sent Events, ou Polling

### **3. Múltiplos Websites**
- Uma empresa pode ter vários websites
- Cada website = uma conexão (`Whatsapp` com `channel="website"`)
- Cada conexão tem sua própria `apiKey`

### **4. Segurança**
- Validar origem das requisições (CORS)
- Rate limiting para evitar spam
- Validação de dados de entrada

---

## 📋 Checklist de Implementação

### **Fase 1: Backend Básico**
- [ ] Criar `WebsiteController` com endpoint de recebimento
- [ ] Criar `websiteMessageListener.ts` para processar mensagens
- [ ] Adaptar `CreateOrUpdateContactService` para website
- [ ] Criar rota `/api/website/message`
- [ ] Testar criação de tickets via API

### **Fase 2: Frontend - Conexões**
- [ ] Adicionar opção "Website" na página de conexões
- [ ] Criar `WebsiteModal` para configurar conexão
- [ ] Gerar `apiKey` automaticamente
- [ ] Listar conexões website

### **Fase 3: Widget Básico**
- [ ] Criar widget JavaScript básico
- [ ] Implementar envio de mensagens
- [ ] Implementar recebimento (polling inicial)
- [ ] Interface básica de chat

### **Fase 4: Envio de Mensagens**
- [ ] Adaptar `MessageController` para enviar ao website
- [ ] Criar `sendWebsiteMessage.ts`
- [ ] Implementar notificação ao widget

### **Fase 5: Melhorias**
- [ ] WebSocket para tempo real
- [ ] Personalização do widget
- [ ] Indicadores de status
- [ ] Suporte a mídia (imagens)

---

## 🔍 Alternativas Consideradas

### **Alternativa 1: Usar Webhook Externo**
- ❌ Mais complexo
- ❌ Requer servidor intermediário
- ❌ Menos controle

### **Alternativa 2: Criar Modelo Separado**
- ❌ Duplicaria lógica
- ❌ Mais manutenção
- ❌ Inconsistente com arquitetura atual

### **Alternativa 3: Usar API de Terceiros (Intercom, Zendesk)**
- ❌ Dependência externa
- ❌ Custo adicional
- ❌ Menos controle

---

## 📚 Referências no Código

### **Arquivos Chave para Estudo**
1. `backend/src/services/FacebookServices/facebookMessageListener.ts` - Exemplo de processamento de webhook
2. `backend/src/controllers/WebHookController.ts` - Exemplo de endpoint de webhook
3. `backend/src/services/ContactServices/CreateOrUpdateContactService.ts` - Criação de contatos
4. `backend/src/services/TicketServices/FindOrCreateTicketService.ts` - Criação de tickets
5. `frontend/src/pages/Connections/index.js` - Interface de conexões
6. `frontend/src/components/WhatsAppModal/index.js` - Exemplo de modal de conexão

---

## ✅ Conclusão

A implementação de entrada via website é **viável e alinhada** com a arquitetura atual do sistema. A abordagem proposta:

- ✅ Reutiliza a estrutura existente
- ✅ Segue o padrão dos outros canais
- ✅ É escalável e flexível
- ✅ Mantém consistência no sistema

A principal diferença será no **identificador do contato** (email ao invés de número) e na **comunicação bidirecional** via API REST + Widget, ao invés de webhooks ou listeners nativos.

**Próximo passo**: Validar esta proposta e iniciar a implementação pela Fase 1 (Backend Básico).

