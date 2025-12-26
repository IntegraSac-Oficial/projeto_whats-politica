# 🔧 SOLUÇÃO: Problema OAuth Meta - Domínio não Configurado

**Problema:** Erro "O domínio dessa URL não está incluído nos domínios do app"

---

## ❌ PROBLEMA IDENTIFICADO

A Meta exige que o **redirect_uri** (URL de callback) esteja configurado em **DOIS lugares diferentes**:

1. ✅ **Domínios do aplicativo** (App Domains) - Você já fez isso
2. ❌ **URLs de redirecionamento do OAuth válidas** (Valid OAuth Redirect URIs) - **FALTA CONFIGURAR!**

---

## 🔧 CORREÇÕES APLICADAS NO CÓDIGO

### **1. URL OAuth Corrigida** ✅

**Problema:** URL estava usando versão da API no dialog OAuth (incorreto)

**Antes:**
```typescript
return `https://www.facebook.com/${metaApiConfig.GRAPH_API_VERSION}/dialog/oauth?${params.toString()}`;
// Resultado: https://www.facebook.com/v21.0/dialog/oauth?...
```

**Depois:**
```typescript
return `https://www.facebook.com/dialog/oauth?${params.toString()}`;
// Resultado: https://www.facebook.com/dialog/oauth?...
```

**Arquivo:** `backend/src/services/MetaAPIServices/MetaOAuthService.ts`

---

## 📋 PASSOS PARA CONFIGURAR NO FACEBOOK DEVELOPER

### **PASSO 1: Encontrar a Seção de OAuth**

1. Acesse: https://developers.facebook.com/apps/
2. Selecione seu app **"WAPA API"**
3. No menu lateral, vá em: **"Configurações do app" > "Básico"**
4. Role até encontrar a seção: **"Login do Facebook"** (Facebook Login)

### **PASSO 2: Configurar URLs de Redirecionamento OAuth**

1. Clique em **"Configurações"** ao lado de **"Login do Facebook"**
2. Ou acesse diretamente: https://developers.facebook.com/apps/[SEU_APP_ID]/fb-login/settings/

3. Na seção **"URIs de redirecionamento OAuth válidos"** (Valid OAuth Redirect URIs), adicione:

#### **Para cada domínio que você tem:**

Se seu backend está em: `chatapi.nowai.com.br`
Adicione:
```
https://chatapi.nowai.com.br/whatsapp/*/meta/callback
```

Ou se preferir ser mais específico (sem wildcard):
```
https://chatapi.nowai.com.br/whatsapp/1/meta/callback
https://chatapi.nowai.com.br/whatsapp/2/meta/callback
https://chatapi.nowai.com.br/whatsapp/3/meta/callback
...
```

#### **Se seu backend está em outro domínio, adicione também:**

Exemplo para `chat.nowai.com.br`:
```
https://chat.nowai.com.br/whatsapp/*/meta/callback
```

### **PASSO 3: Verificar Variáveis de Ambiente**

Certifique-se de que sua variável `BACKEND_URL` está configurada corretamente:

```env
BACKEND_URL=https://chatapi.nowai.com.br
# ou
BACKEND_URL=https://chat.nowai.com.br
```

**O domínio precisa bater EXATAMENTE com o que você colocou nas URLs de redirecionamento!**

---

## 🎯 RESUMO DAS CONFIGURAÇÕES NECESSÁRIAS

### **No Facebook Developer:**

1. **Domínios do aplicativo** (App Domains):
   - ✅ `chat.nowai.com.br`
   - ✅ `chatapi.nowai.com.br`

2. **URIs de redirecionamento OAuth válidos** (Valid OAuth Redirect URIs):
   - ✅ `https://chatapi.nowai.com.br/whatsapp/*/meta/callback`
   - ✅ `https://chat.nowai.com.br/whatsapp/*/meta/callback` (se usar)

### **No Backend (.env):**

```env
BACKEND_URL=https://chatapi.nowai.com.br
META_APP_ID=1353207029608012
META_APP_SECRET=seu_app_secret_aqui
META_GRAPH_API_VERSION=v21.0
META_WEBHOOK_VERIFY_TOKEN=seu_token_verificacao
```

---

## 🔍 COMO VERIFICAR QUAL URL ESTÁ SENDO GERADA

### **Opção 1: Logs do Backend**

Quando você clicar em "Conectar", o backend vai gerar a URL OAuth. Verifique nos logs:

```
OAuth URL gerada: https://www.facebook.com/dialog/oauth?client_id=...&redirect_uri=https://chatapi.nowai.com.br/whatsapp/1/meta/callback&...
```

### **Opção 2: Console do Frontend**

Abra o console do navegador e veja a resposta da API:

```javascript
// Resposta de POST /whatsapp/:whatsappId/meta/connect
{
  oauthUrl: "https://www.facebook.com/dialog/oauth?...",
  redirectUri: "https://chatapi.nowai.com.br/whatsapp/1/meta/callback"
}
```

**O `redirectUri` precisa estar EXATAMENTE igual nas configurações do Facebook!**

---

## ⚠️ IMPORTANTE: PADRÃO COM WILDCARD

Se você usar wildcard (`*`), certifique-se que o Facebook aceita. Algumas vezes é melhor adicionar URLs específicas.

### **Se wildcard não funcionar:**

1. Remova o wildcard
2. Adicione URLs específicas para cada WhatsApp que você tem:

```
https://chatapi.nowai.com.br/whatsapp/1/meta/callback
https://chatapi.nowai.com.br/whatsapp/2/meta/callback
https://chatapi.nowai.com.br/whatsapp/3/meta/callback
```

3. Ou configure um padrão fixo sem whatsappId (requer ajuste no código)

---

## 🧪 COMO TESTAR

1. ✅ Configure as URLs de redirecionamento no Facebook Developer
2. ✅ Verifique que `BACKEND_URL` está correto no `.env`
3. ✅ Reinicie o backend (se necessário)
4. ✅ Tente conectar novamente via OAuth
5. ✅ Verifique se não aparece mais o erro de domínio

---

## 🔧 AJUSTE ALTERNATIVO (Se ainda não funcionar)

Se o problema persistir, podemos modificar o código para usar uma URL de callback fixa (sem whatsappId). Mas isso requer mais mudanças.

**Opção 1: Callback fixo**
```typescript
const redirectUri = `${process.env.BACKEND_URL}/meta/oauth/callback`;
```

**Opção 2: Usar frontend como callback intermediário**
```typescript
const redirectUri = `${process.env.FRONTEND_URL}/meta/oauth/callback`;
```

---

## 📝 CHECKLIST FINAL

- [ ] URL OAuth corrigida no código (sem versão da API) ✅
- [ ] Domínios adicionados em "App Domains" ✅
- [ ] URLs de redirecionamento OAuth adicionadas em "Valid OAuth Redirect URIs" ⬜
- [ ] `BACKEND_URL` configurado corretamente no `.env` ⬜
- [ ] Backend reiniciado ⬜
- [ ] Testado novamente ⬜

---

## 🆘 AINDA COM PROBLEMAS?

Se mesmo após seguir todos os passos ainda der erro:

1. **Verifique se o domínio é HTTPS** (Meta exige HTTPS para OAuth)
2. **Verifique se não há barra (/) no final** da URL
3. **Aguarde alguns minutos** após salvar as configurações (pode levar tempo para propagar)
4. **Verifique se não há espaços ou caracteres especiais** nas URLs
5. **Limpe o cache do navegador** e tente novamente
6. **Verifique se está usando o App ID correto** (1353207029608012)

---

**Última atualização:** Janeiro 2025

