# 📘 GUIA COMPLETO: CONFIGURAÇÃO E USO DA META CLOUD API

**Para quem está perdido e precisa de orientação passo a passo** 🎯

---

## 📋 ÍNDICE

1. [Variáveis de Ambiente (.env)](#1-variáveis-de-ambiente-env)
2. [Configuração no Facebook Developers](#2-configuração-no-facebook-developers)
3. [Frontend - Múltiplas Conexões](#3-frontend---múltiplas-conexões)
4. [Fluxo Completo Passo a Passo](#4-fluxo-completo-passo-a-passo)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. VARIÁVEIS DE AMBIENTE (.env)

### 📍 ONDE CONFIGURAR?

**SIM, as variáveis vão no `.env` do BACKEND!**

Arquivo: `backend/.env` (ou `backend/.env.production` em produção)

### 📝 VARIÁVEIS NECESSÁRIAS

Adicione estas variáveis no arquivo `.env` do backend:

```env
# ============================================
# META WHATSAPP CLOUD API - CONFIGURAÇÃO
# ============================================

# Versão da Graph API da Meta (geralmente v21.0 ou mais recente)
META_GRAPH_API_VERSION=v21.0

# URL base da Graph API (não precisa mudar)
META_GRAPH_API_URL=https://graph.facebook.com

# Token de verificação do webhook (você escolhe qualquer string segura)
# IMPORTANTE: Use uma string aleatória e segura (ex: gera com openssl rand -hex 32)
META_WEBHOOK_VERIFY_TOKEN=seu_token_secreto_muito_seguro_aqui_123456789

# App ID do seu app no Facebook Developers
# Você obtém isso em: https://developers.facebook.com/apps/
META_APP_ID=1234567890123456

# App Secret do seu app no Facebook Developers
# Você obtém isso em: https://developers.facebook.com/apps/ -> Configurações -> Básico
META_APP_SECRET=abc123def456ghi789jkl012mno345pqr678

# ============================================
# URLs DO SEU SISTEMA (já devem existir)
# ============================================

# URL do backend (onde a API está rodando)
# Exemplo: https://api.seudominio.com ou http://localhost:8080
BACKEND_URL=https://api.seudominio.com

# URL do frontend (onde o sistema web está)
# Exemplo: https://app.seudominio.com ou http://localhost:3000
FRONTEND_URL=https://app.seudominio.com
```

### 🔐 COMO GERAR UM TOKEN SEGURO?

**Opção 1: Usando OpenSSL (Linux/Mac)**
```bash
openssl rand -hex 32
```

**Opção 2: Usando Node.js**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Opção 3: Gerador online**
- Acesse: https://randomkeygen.com/
- Use uma "CodeIgniter Encryption Keys" (256-bit)

### ✅ EXEMPLO COMPLETO DE .env

```env
# Backend
NODE_ENV=production
PORT=8080
DB_HOST=localhost
DB_NAME=helpchats
DB_USER=postgres
DB_PASS=senha123

# URLs
BACKEND_URL=https://api.seudominio.com
FRONTEND_URL=https://app.seudominio.com

# Meta API
META_GRAPH_API_VERSION=v21.0
META_GRAPH_API_URL=https://graph.facebook.com
META_WEBHOOK_VERIFY_TOKEN=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
META_APP_ID=1234567890123456
META_APP_SECRET=abc123def456ghi789jkl012mno345pqr678
```

---

## 2. CONFIGURAÇÃO NO FACEBOOK DEVELOPERS

### 📍 PASSO A PASSO COMPLETO

#### **Passo 1: Criar App no Facebook Developers**

1. Acesse: https://developers.facebook.com/
2. Faça login com sua conta Facebook
3. Clique em **"Meus Apps"** → **"Criar App"**
4. Escolha tipo: **"Negócios"**
5. Preencha:
   - **Nome do App**: HelpChatsV2 (ou o nome que preferir)
   - **Email de contato**: seu email
6. Clique em **"Criar App"**

#### **Passo 2: Adicionar Produto WhatsApp**

1. No dashboard do app, clique em **"Adicionar Produto"**
2. Procure por **"WhatsApp"** e clique em **"Configurar"**
3. Você será redirecionado para a configuração do WhatsApp

#### **Passo 3: Obter App ID e App Secret**

1. No menu lateral, vá em **"Configurações"** → **"Básico"**
2. Você verá:
   - **ID do aplicativo**: Copie este valor → vai no `META_APP_ID`
   - **Chave secreta do aplicativo**: Clique em **"Mostrar"** → Copie → vai no `META_APP_SECRET`

#### **Passo 4: Configurar OAuth Redirect URI**

1. No menu lateral, vá em **"Configurações"** → **"Básico"**
2. Role até **"Domínios do App"**
3. Adicione seu domínio (ex: `seudominio.com`)
4. Vá em **"Produtos"** → **"WhatsApp"** → **"Configuração"**
5. Em **"URLs de redirecionamento OAuth válidas"**, adicione:
   ```
   https://api.seudominio.com/whatsapp/*/meta/callback
   ```
   (Substitua `api.seudominio.com` pela sua URL do backend)

#### **Passo 5: Configurar Webhook**

1. No menu lateral, vá em **"Produtos"** → **"WhatsApp"** → **"Configuração"**
2. Role até **"Webhook"**
3. Clique em **"Configurar webhooks"**
4. Preencha:
   - **URL do Callback**: `https://api.seudominio.com/webhook/meta`
   - **Token de verificação**: O mesmo valor que você colocou em `META_WEBHOOK_VERIFY_TOKEN` no .env
5. Clique em **"Verificar e salvar"**
6. Em **"Campos de assinatura"**, selecione:
   - ✅ `messages`
   - ✅ `message_status`
7. Clique em **"Assinar"**

#### **Passo 6: Criar WhatsApp Business Account (WABA)**

1. No menu lateral, vá em **"Produtos"** → **"WhatsApp"** → **"Configuração"**
2. Clique em **"Criar conta comercial"** ou **"Adicionar número de telefone"**
3. Siga o processo de verificação:
   - Você precisará de um número de telefone dedicado
   - Número não pode estar vinculado a WhatsApp pessoal
   - Pode levar alguns dias para aprovação
4. Após aprovação, você terá:
   - **WABA ID**: ID da conta WhatsApp Business
   - **Phone Number ID**: ID do número de telefone

---

## 3. FRONTEND - MÚLTIPLAS CONEXÕES

### 🎯 COMO FUNCIONA COM MÚLTIPLAS CONEXÕES?

**Cada conexão WhatsApp pode ter seu próprio provider:**
- Conexão 1: Baileys (QR Code)
- Conexão 2: WhatsMeow (Go service)
- Conexão 3: Meta API (OAuth)
- Conexão 4: Meta API (outra WABA/número)

**Cada conexão Meta API precisa de:**
- ✅ Uma WABA (WhatsApp Business Account)
- ✅ Um número de telefone
- ✅ Um access token (obtido via OAuth)

### 📝 O QUE PRECISA SER IMPLEMENTADO NO FRONTEND

#### **1. Adicionar opção "Meta API" no seletor de provider**

No arquivo `frontend/src/components/WhatsAppModal/index.js`, adicione a opção:

```javascript
// Encontre onde está o select de provider (geralmente na aba "general")
<FormControl fullWidth>
  <InputLabel>Provider</InputLabel>
  <Select
    value={values.provider}
    onChange={(e) => setFieldValue("provider", e.target.value)}
  >
    <MenuItem value="baileys">Baileys (QR Code)</MenuItem>
    <MenuItem value="whatsmeow">WhatsMeow</MenuItem>
    <MenuItem value="meta">Meta API (Oficial)</MenuItem> {/* 🆕 Adicionar */}
  </Select>
</FormControl>
```

#### **2. Mostrar campos Meta quando provider = "meta"**

```javascript
// Adicionar após o select de provider
{values.provider === "meta" && (
  <Box mt={2}>
    <Typography variant="h6">Configuração Meta API</Typography>
    
    {/* Status da conexão */}
    {whatsAppId && whatsapp?.metaAccessToken ? (
      <Box>
        <Alert severity="success">
          ✅ Conectado à Meta API
        </Alert>
        <Button
          variant="outlined"
          color="error"
          onClick={handleDisconnectMeta}
          style={{ marginTop: 8 }}
        >
          Desconectar
        </Button>
      </Box>
    ) : (
      <Box>
        <Button
          variant="contained"
          color="primary"
          onClick={handleConnectMeta}
          fullWidth
        >
          🔗 Conectar com Meta API
        </Button>
        <Typography variant="caption" color="textSecondary" style={{ marginTop: 8 }}>
          Você será redirecionado para autorizar no Facebook
        </Typography>
      </Box>
    )}
  </Box>
)}
```

#### **3. Funções para conectar/desconectar**

```javascript
// Adicionar no componente WhatsAppModal

const handleConnectMeta = async () => {
  try {
    const response = await api.post(`/whatsapp/${whatsAppId}/meta/connect`);
    const { oauthUrl } = response.data;
    
    // Abrir OAuth em nova janela ou redirecionar
    window.location.href = oauthUrl;
  } catch (error) {
    toast.error("Erro ao iniciar conexão com Meta API");
  }
};

const handleDisconnectMeta = async () => {
  try {
    await api.post(`/whatsapp/${whatsAppId}/meta/disconnect`);
    toast.success("Meta API desconectada com sucesso");
    // Recarregar dados do WhatsApp
    loadWhatsAppData();
  } catch (error) {
    toast.error("Erro ao desconectar Meta API");
  }
};
```

#### **4. Modal para seleção de WABA/Número (se múltiplas)**

```javascript
// Criar componente MetaConfigModal.js

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
} from '@material-ui/core';
import api from '../../services/api';

const MetaConfigModal = ({ open, onClose, whatsappId, accessToken }) => {
  const [wabas, setWabas] = useState([]);
  const [phones, setPhones] = useState([]);
  const [selectedWaba, setSelectedWaba] = useState(null);
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && accessToken) {
      loadWabas();
    }
  }, [open, accessToken]);

  const loadWabas = async () => {
    try {
      const response = await api.get(`/whatsapp/meta/wabas`, {
        params: { accessToken }
      });
      setWabas(response.data);
    } catch (error) {
      console.error('Erro ao carregar WABAs:', error);
    }
  };

  const loadPhones = async (wabaId) => {
    try {
      const response = await api.get(`/whatsapp/meta/wabas/${wabaId}/phones`, {
        params: { accessToken }
      });
      setPhones(response.data);
    } catch (error) {
      console.error('Erro ao carregar números:', error);
    }
  };

  const handleWabaSelect = (waba) => {
    setSelectedWaba(waba);
    setSelectedPhone(null);
    loadPhones(waba.id);
  };

  const handleConfigure = async () => {
    if (!selectedWaba || !selectedPhone) return;

    setLoading(true);
    try {
      await api.post(`/whatsapp/${whatsappId}/meta/configure`, {
        accessToken,
        phoneNumberId: selectedPhone.id,
        wabaId: selectedWaba.id
      });
      onClose(true); // true = sucesso
    } catch (error) {
      console.error('Erro ao configurar:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Selecione WABA e Número</DialogTitle>
      <DialogContent>
        <Typography variant="h6">1. Selecione uma WABA:</Typography>
        <List>
          {wabas.map((waba) => (
            <ListItem
              key={waba.id}
              button
              selected={selectedWaba?.id === waba.id}
              onClick={() => handleWabaSelect(waba)}
            >
              <ListItemText
                primary={waba.name || waba.id}
                secondary={`Business: ${waba.businessName}`}
              />
            </ListItem>
          ))}
        </List>

        {selectedWaba && (
          <>
            <Typography variant="h6" style={{ marginTop: 16 }}>
              2. Selecione um número:
            </Typography>
            <List>
              {phones.map((phone) => (
                <ListItem
                  key={phone.id}
                  button
                  selected={selectedPhone?.id === phone.id}
                  onClick={() => setSelectedPhone(phone)}
                >
                  <ListItemText
                    primary={phone.display_phone_number}
                    secondary={`Status: ${phone.quality_rating}`}
                  />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          onClick={handleConfigure}
          variant="contained"
          color="primary"
          disabled={!selectedWaba || !selectedPhone || loading}
        >
          {loading ? <CircularProgress size={24} /> : 'Configurar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MetaConfigModal;
```

---

## 4. FLUXO COMPLETO PASSO A PASSO

### 🎬 CENÁRIO 1: Primeira Conexão Meta API

```
1. Usuário acessa: Frontend → Conexões → Nova Conexão
2. Preenche nome da conexão
3. Seleciona Provider: "Meta API"
4. Clica em "Conectar com Meta API"
5. Backend gera URL OAuth
6. Usuário é redirecionado para Facebook
7. Usuário autoriza o app
8. Facebook redireciona para: /whatsapp/:id/meta/callback?code=XXX
9. Backend processa código:
   - Troca code por token
   - Obtém token de longa duração
   - Lista WABAs disponíveis
10. Se apenas 1 WABA:
    - Configura automaticamente
    - Inicia sessão
    - Redireciona para frontend com sucesso
11. Se múltiplas WABAs:
    - Retorna lista para seleção
    - Frontend mostra modal de seleção
    - Usuário seleciona WABA e número
    - Frontend chama /meta/configure
    - Backend configura e inicia sessão
```

### 🎬 CENÁRIO 2: Múltiplas Conexões Meta API

```
Conexão 1:
- WABA: 123456789
- Número: +5511999999999
- Token: token1

Conexão 2:
- WABA: 987654321
- Número: +5511888888888
- Token: token2

Cada conexão é independente e pode ter:
- Diferentes WABAs
- Diferentes números
- Diferentes tokens (mesmo usuário pode ter múltiplas WABAs)
```

### 🎬 CENÁRIO 3: Webhook Recebendo Mensagens

```
1. Cliente envia mensagem no WhatsApp
2. Meta envia webhook: POST /webhook/meta
3. Backend valida assinatura (se configurado)
4. Backend identifica WhatsApp pelo phone_number_id
5. Backend processa mensagem:
   - Cria/atualiza contato
   - Cria/atualiza ticket
   - Baixa mídia (se houver)
   - Salva mensagem no banco
6. Backend emite evento via Socket.IO
7. Frontend recebe atualização em tempo real
```

---

## 5. TROUBLESHOOTING

### ❌ Erro: "META_APP_ID não configurado"

**Solução:**
- Verifique se adicionou `META_APP_ID` no `.env` do backend
- Reinicie o backend após adicionar

### ❌ Erro: "Webhook verification failed"

**Solução:**
- Verifique se `META_WEBHOOK_VERIFY_TOKEN` no `.env` é igual ao configurado no Facebook
- Verifique se a URL do webhook está correta no Facebook
- Certifique-se de que o backend está acessível publicamente (HTTPS)

### ❌ Erro: "Invalid OAuth redirect URI"

**Solução:**
- Adicione a URL no Facebook Developers:
  - Configurações → Básico → URLs de redirecionamento OAuth válidas
  - Adicione: `https://api.seudominio.com/whatsapp/*/meta/callback`

### ❌ Erro: "Token expired"

**Solução:**
- Tokens de curta duração expiram em 1 hora
- O sistema obtém automaticamente token de longa duração (60 dias)
- Se expirar, desconecte e reconecte

### ❌ Erro: "No WABAs found"

**Solução:**
- Certifique-se de que criou uma WABA no Facebook Developers
- Verifique se o token tem permissões: `whatsapp_business_management`

### ❌ Webhook não recebe mensagens

**Solução:**
1. Verifique se webhook está configurado no Facebook
2. Verifique se campos estão assinados: `messages`, `message_status`
3. Verifique logs do backend: `logger.info` com prefixo "Meta Webhook"
4. Teste manualmente enviando mensagem para o número

---

## 📞 PRECISA DE AJUDA?

Se ainda estiver com dúvidas:

1. **Verifique os logs do backend:**
   ```bash
   # Procure por logs com prefixo "Meta"
   tail -f logs/app.log | grep -i meta
   ```

2. **Teste o webhook manualmente:**
   ```bash
   curl "https://api.seudominio.com/webhook/meta?hub.mode=subscribe&hub.verify_token=SEU_TOKEN&hub.challenge=test123"
   # Deve retornar: test123
   ```

3. **Verifique se backend está rodando:**
   ```bash
   curl https://api.seudominio.com/health
   ```

---

**Última atualização:** Janeiro 2025



















