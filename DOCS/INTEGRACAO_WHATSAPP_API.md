# 🔗 Integração WhatsApp API - HelpChatsV2

## 📋 Visão Geral

Esta documentação descreve como integrar um sistema externo (Next.js + Node.js + MySQL) com a API de conexões WhatsApp do HelpChatsV2.

### Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                    SEU SISTEMA (Intelicompra)                   │
│                                                                 │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐  │
│  │   Next.js   │───▶│   Node.js   │───▶│       MySQL         │  │
│  │  Frontend   │    │   Backend   │    │  (tokens salvos)    │  │
│  └─────────────┘    └─────────────┘    └─────────────────────┘  │
│                            │                                    │
└────────────────────────────┼────────────────────────────────────┘
                             │ HTTP Requests
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       HELPCHATSV2                               │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              API Externa (/api/external/*)              │    │
│  │                                                         │    │
│  │  • Criar conexões (Token Master)                        │    │
│  │  • Gerar QR Code (Token da Conexão)                     │    │
│  │  • Verificar status                                     │    │
│  │  • Desconectar                                          │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Sistema de Tokens

### Token Master
- **O que é**: Token de uma conexão especial chamada `masterintelicompra`
- **Para que serve**: Criar, listar e deletar conexões
- **Onde obter**: Criar manualmente no HelpChatsV2 uma conexão com nome `masterintelicompra`
- **Segurança**: Guardar apenas no backend, NUNCA expor no frontend

### Token da Conexão
- **O que é**: Token único gerado para cada conexão criada
- **Para que serve**: Iniciar sessão, obter QR Code, verificar status, desconectar
- **Onde guardar**: Salvar no banco de dados MySQL associado ao cliente/loja

---

## 📡 Endpoints Disponíveis

### Base URL
```
https://seu-helpchats.com/api
```

### Autenticação
Todos os endpoints usam Bearer Token:
```
Authorization: Bearer {TOKEN}
```

---

### 1️⃣ Criar Conexão

**POST** `/api/external/connections`

**Auth**: Token Master

**Request Body**:
```json
{
  "name": "Nome da Conexão",
  "provider": "baileys"  // opcional, default: "baileys"
}
```

**Response (201)**:
```json
{
  "success": true,
  "message": "Connection created successfully",
  "data": {
    "id": 106,
    "name": "Nome da Conexão",
    "token": "70665e8e-e678-4e56-a1e1-c9f3f4f07e8d",
    "status": "DISCONNECTED",
    "provider": "baileys",
    "channel": "whatsapp",
    "createdAt": "2026-01-10T21:45:00.000Z"
  }
}
```

**⚠️ IMPORTANTE**: Salve o `token` retornado no seu banco de dados!

---

### 2️⃣ Iniciar/Renovar Sessão (Gerar QR Code)

**POST** `/api/external/connections/start`

**Auth**: Token da Conexão

**Uso**: 
- Primeira conexão: Inicia a sessão e gera QR Code
- QR Code expirou: Chame novamente para gerar novo QR Code
- **Este endpoint serve tanto para iniciar quanto para RENOVAR o QR Code**

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "status": "OPENING",
    "message": "Session starting. Use GET /qrcode to obtain the QR Code"
  }
}
```

---

### 3️⃣ Obter QR Code

**GET** `/api/external/connections/qrcode`

**Auth**: Token da Conexão

**Response (200) - QR Code disponível**:
```json
{
  "success": true,
  "data": {
    "qrcode": "2@abc123...",
    "qrcodeRaw": "2@abc123...",
    "status": "qrcode",
    "expiresIn": 40
  }
}
```

**Response (200) - QR Code não disponível**:
```json
{
  "success": false,
  "error": "NO_QRCODE",
  "message": "QR Code not available. Current status: DISCONNECTED",
  "data": {
    "status": "DISCONNECTED"
  }
}
```

**Response (200) - Já conectado**:
```json
{
  "success": false,
  "error": "ALREADY_CONNECTED",
  "message": "Connection is already active. No QR Code needed.",
  "data": {
    "status": "CONNECTED"
  }
}
```

---

### 4️⃣ Verificar Status

**GET** `/api/external/connections/status`

**Auth**: Token da Conexão

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": 106,
    "name": "Nome da Conexão",
    "status": "CONNECTED",
    "isConnected": true,
    "phone": "5585999999999",
    "provider": "baileys",
    "updatedAt": "2026-01-10T21:50:00.000Z"
  }
}
```

**Status possíveis**:
| Status | Descrição |
|--------|-----------|
| `DISCONNECTED` | Desconectado, precisa iniciar sessão |
| `OPENING` | Iniciando conexão |
| `qrcode` | Aguardando leitura do QR Code |
| `CONNECTED` | Conectado e pronto para uso |

---

### 5️⃣ Desconectar

**POST** `/api/external/connections/disconnect`

**Auth**: Token da Conexão

**Response (200)**:
```json
{
  "success": true,
  "data": {
    "status": "DISCONNECTED",
    "message": "Connection disconnected successfully"
  }
}
```

---

### 6️⃣ Listar Conexões

**GET** `/api/external/connections`

**Auth**: Token Master

**Response (200)**:
```json
{
  "success": true,
  "data": [
    {
      "id": 106,
      "name": "Cliente João",
      "status": "CONNECTED",
      "token": "70665e8e-...",
      "provider": "baileys",
      "phone": "5585999999999",
      "isConnected": true,
      "createdAt": "2026-01-10T21:45:00.000Z"
    }
  ],
  "total": 1
}
```

---

### 7️⃣ Deletar Conexão

**DELETE** `/api/external/connections/{connectionId}`

**Auth**: Token Master

**Response (200)**:
```json
{
  "success": true,
  "message": "Connection deleted successfully"
}
```

---

## 🔄 Fluxo Completo de Integração

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         FLUXO DE CONEXÃO                                 │
└──────────────────────────────────────────────────────────────────────────┘

1. CRIAR CONEXÃO (uma vez por cliente)
   ┌─────────────┐     POST /external/connections      ┌─────────────┐
   │ Seu Backend │ ──────────────────────────────────▶ │ HelpChatsV2 │
   │             │ ◀────────────────────────────────── │             │
   └─────────────┘     { token: "abc123..." }          └─────────────┘
         │
         ▼
   Salvar token no MySQL

2. INICIAR/RENOVAR SESSÃO
   ┌─────────────┐     POST /external/connections/start    ┌─────────────┐
   │ Seu Backend │ ──────────────────────────────────────▶ │ HelpChatsV2 │
   └─────────────┘                                         └─────────────┘
   
   ⚠️ Chamar este endpoint:
      - Na primeira conexão
      - Quando QR Code expirar (NO_QRCODE)
      - Para gerar novo QR Code

3. POLLING PARA QR CODE (a cada 2 segundos)
   ┌─────────────┐     GET /external/connections/qrcode    ┌─────────────┐
   │ Seu Backend │ ──────────────────────────────────────▶ │ HelpChatsV2 │
   │             │ ◀────────────────────────────────────── │             │
   └─────────────┘     { qrcode: "2@abc...", status }      └─────────────┘
         │
         ├── Se success: true → Enviar QR para Frontend
         ├── Se NO_QRCODE → Chamar POST /start novamente (voltar ao passo 2)
         └── Se ALREADY_CONNECTED → Sucesso! Parar polling

4. FRONTEND EXIBE QR CODE
   ┌─────────────┐                              ┌─────────────┐
   │   Next.js   │  Renderiza QR Code usando    │   Cliente   │
   │  Frontend   │  biblioteca qrcode.react  ──▶│  Escaneia   │
   └─────────────┘                              └─────────────┘

5. VERIFICAR CONEXÃO
   Quando status === "CONNECTED" → Parar polling, exibir sucesso
```

### Lógica de Polling Recomendada

```javascript
// Pseudocódigo do polling
async function connectWhatsApp(token) {
  let attempts = 0;
  const maxAttempts = 60; // 2 minutos
  let needsStart = true;
  
  while (attempts < maxAttempts) {
    // Se precisa iniciar/renovar sessão
    if (needsStart) {
      await fetch('/api/external/connections/start', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      needsStart = false;
      await sleep(2000); // Aguardar sessão iniciar
    }
    
    // Buscar QR Code
    const response = await fetch('/api/external/connections/qrcode', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    
    if (data.success) {
      // QR Code disponível - exibir no frontend
      displayQRCode(data.data.qrcode);
    } else if (data.error === 'NO_QRCODE') {
      // QR expirou ou não disponível - renovar
      needsStart = true;
    } else if (data.error === 'ALREADY_CONNECTED') {
      // Conectado! Sucesso!
      return { success: true, status: 'CONNECTED' };
    }
    
    // Verificar status
    const statusResponse = await fetch('/api/external/connections/status', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const statusData = await statusResponse.json();
    
    if (statusData.data.status === 'CONNECTED') {
      return { success: true, phone: statusData.data.phone };
    }
    
    attempts++;
    await sleep(2000); // Polling a cada 2 segundos
  }
  
  return { success: false, error: 'TIMEOUT' };
}
```

---

## 💡 Recomendação: Formato do QR Code

### Opção Recomendada: String Raw + qrcode.react

O QR Code é retornado como string raw (`qrcodeRaw`). Use a biblioteca `qrcode.react` no frontend para renderizar:

**Instalação**:
```bash
npm install qrcode.react
```

**Uso no Next.js**:
```tsx
import { QRCodeSVG } from 'qrcode.react';

<QRCodeSVG 
  value={qrcodeRaw} 
  size={300}
  level="M"
/>
```

**Vantagens**:
- ✅ Menor tráfego de rede (string é menor que base64)
- ✅ Renderização no cliente (mais rápido)
- ✅ Customização fácil (cores, tamanho, logo)

---

## 🗄️ Estrutura de Banco de Dados (MySQL)

### Tabela: `whatsapp_connections`

```sql
CREATE TABLE whatsapp_connections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  connection_name VARCHAR(255) NOT NULL,
  helpchats_connection_id INT,
  helpchats_token VARCHAR(255) NOT NULL,
  status ENUM('DISCONNECTED', 'OPENING', 'qrcode', 'CONNECTED') DEFAULT 'DISCONNECTED',
  phone VARCHAR(20),
  connected_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE,
  UNIQUE KEY unique_cliente (cliente_id)
);
```

---

## 🛠️ Implementação no Seu Sistema

### Estrutura de Pastas Sugerida

```
seu-projeto/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── whatsapp.config.ts      # Configurações da API
│   │   ├── services/
│   │   │   └── WhatsAppService.ts      # Service para chamar API
│   │   ├── controllers/
│   │   │   └── WhatsAppController.ts   # Controller das rotas
│   │   └── routes/
│   │       └── whatsapp.routes.ts      # Rotas do seu backend
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── WhatsAppQRCode.tsx      # Componente do QR Code
│   │   ├── hooks/
│   │   │   └── useWhatsAppConnection.ts # Hook para gerenciar conexão
│   │   └── pages/
│   │       └── whatsapp/
│   │           └── connect.tsx         # Página de conexão
│   └── ...
└── ...
```

---

## 📝 Prompt para IA Desenvolver a Integração

Use este prompt para pedir à IA que desenvolva a integração no seu sistema:

---

**PROMPT PARA COPIAR:**

```
Preciso implementar a integração com a API de WhatsApp do HelpChatsV2 no meu sistema.

## Contexto do Meu Sistema
- Frontend: Next.js (React)
- Backend: Node.js (Express/Fastify)
- Banco de Dados: MySQL
- Cada cliente do meu sistema pode ter UMA conexão WhatsApp

## API Externa (HelpChatsV2)
Base URL: https://meu-helpchats.com/api

### Endpoints:
1. POST /external/connections (Token Master) - Criar conexão
2. POST /external/connections/start (Token Conexão) - Iniciar sessão
3. GET /external/connections/qrcode (Token Conexão) - Obter QR Code
4. GET /external/connections/status (Token Conexão) - Verificar status
5. POST /external/connections/disconnect (Token Conexão) - Desconectar
6. GET /external/connections (Token Master) - Listar conexões
7. DELETE /external/connections/:id (Token Master) - Deletar conexão

### Autenticação:
- Header: Authorization: Bearer {TOKEN}
- Token Master: Para criar/listar/deletar conexões (guardar no .env)
- Token da Conexão: Para QR Code/status/desconectar (salvar no MySQL por cliente)

### Formato do QR Code:
- Retorna string raw no campo `qrcodeRaw`
- Usar biblioteca `qrcode.react` no frontend para renderizar

## O que preciso implementar:

### Backend (Node.js):
1. Service `WhatsAppService.ts` com métodos:
   - createConnection(clienteId, clienteName) → salva token no MySQL
   - startSession(clienteId) → inicia sessão
   - getQRCode(clienteId) → retorna QR Code
   - getStatus(clienteId) → retorna status
   - disconnect(clienteId) → desconecta

2. Controller `WhatsAppController.ts` com rotas:
   - POST /api/clientes/:clienteId/whatsapp/create
   - POST /api/clientes/:clienteId/whatsapp/connect
   - GET /api/clientes/:clienteId/whatsapp/qrcode
   - GET /api/clientes/:clienteId/whatsapp/status
   - POST /api/clientes/:clienteId/whatsapp/disconnect

3. Tabela MySQL `whatsapp_connections`:
   - id, cliente_id, helpchats_token, status, phone, connected_at, created_at

### Frontend (Next.js):
1. Componente `WhatsAppQRCode.tsx`:
   - Exibe QR Code usando qrcode.react
   - Polling automático a cada 2 segundos
   - Para quando status === "CONNECTED"
   - Timeout de 2 minutos

2. Hook `useWhatsAppConnection.ts`:
   - Gerencia estado da conexão
   - Funções: connect, disconnect, checkStatus

3. Página `/whatsapp/connect`:
   - Botão "Conectar WhatsApp"
   - Exibe QR Code quando disponível
   - Mostra status da conexão
   - Botão "Desconectar" quando conectado

## Requisitos:
- Tratamento de erros em todas as chamadas
- Loading states no frontend
- Token Master NUNCA exposto no frontend
- Polling eficiente (parar quando conectado ou timeout)
- Feedback visual para o usuário

Por favor, implemente o código completo para backend e frontend.
```

---

## ⚠️ Considerações de Segurança

1. **Token Master**: Guardar APENAS no backend (.env)
2. **Token da Conexão**: Pode ser exposto ao frontend do próprio cliente
3. **HTTPS**: Sempre usar HTTPS em produção
4. **Rate Limiting**: Implementar no seu backend para evitar abuse
5. **Validação**: Validar que cliente só acessa sua própria conexão

---

## 🧪 Testando a API

### cURL - Criar Conexão
```bash
curl -X POST https://seu-helpchats.com/api/external/connections \
  -H "Authorization: Bearer SEU_TOKEN_MASTER" \
  -H "Content-Type: application/json" \
  -d '{"name": "Cliente Teste"}'
```

### cURL - Iniciar Sessão
```bash
curl -X POST https://seu-helpchats.com/api/external/connections/start \
  -H "Authorization: Bearer TOKEN_DA_CONEXAO"
```

### cURL - Obter QR Code
```bash
curl https://seu-helpchats.com/api/external/connections/qrcode \
  -H "Authorization: Bearer TOKEN_DA_CONEXAO"
```

### cURL - Verificar Status
```bash
curl https://seu-helpchats.com/api/external/connections/status \
  -H "Authorization: Bearer TOKEN_DA_CONEXAO"
```

---

## 📞 Suporte

Em caso de dúvidas sobre a API, verifique:
1. Token está correto?
2. Conexão master existe com nome `masterintelicompra`?
3. Backend do HelpChatsV2 está rodando?
4. Logs do HelpChatsV2 para erros detalhados

---

**Documentação criada em**: 10/01/2026
**Versão da API**: 1.0
