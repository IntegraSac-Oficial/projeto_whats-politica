# 🔧 SOLUÇÃO: OAuth Meta com Endpoint Fixo

**Problema:** Facebook não aceita wildcards (`*`) nas URLs de redirecionamento OAuth

**Solução:** Usar endpoint fixo e passar `whatsappId` via `state` parameter

---

## ✅ CORREÇÃO APLICADA

### **Mudança no Código:**

**Antes:**
```typescript
const redirectUri = `${BACKEND_URL}/whatsapp/${whatsappId}/meta/callback`;
// Resultado: https://chatapi.nowai.com.br/whatsapp/1/meta/callback
// Problemático porque precisaria adicionar cada WhatsApp individualmente
```

**Depois:**
```typescript
const redirectUri = `${BACKEND_URL}/meta/oauth/callback`;
// Resultado: https://chatapi.nowai.com.br/meta/oauth/callback
// Endpoint fixo que funciona para todos os WhatsApps
```

O `whatsappId` agora é passado via parâmetro `state` no OAuth: `"whatsappId:randomState"`

---

## 📋 CONFIGURAÇÃO NO FACEBOOK DEVELOPER

### **PASSO 1: Adicionar URL de Redirecionamento**

1. Acesse: https://developers.facebook.com/apps/[SEU_APP_ID]/fb-login/settings/
2. Na seção **"URIs de redirecionamento OAuth válidos"** (Valid OAuth Redirect URIs)
3. Adicione **APENAS UMA URL**:

```
https://chatapi.nowai.com.br/meta/oauth/callback
```

**IMPORTANTE:**
- ✅ Use HTTPS (obrigatório)
- ✅ Sem barra (/) no final
- ✅ Domínio deve bater com `BACKEND_URL` do `.env`
- ✅ **Sem wildcards** - URL fixa e exata

### **PASSO 2: Verificar Configurações OAuth**

Certifique-se de que estão habilitados:
- ✅ **Login do OAuth do cliente** (Client OAuth Login): **SIM**
- ✅ **Login do OAuth na Web** (Web OAuth Login): **SIM**
- ✅ **Forçar HTTPS** (Force HTTPS): **SIM**

### **PASSO 3: Verificar no Validador**

1. Role até a seção **"Validador da URI de redirecionamento"**
2. Cole a URL: `https://chatapi.nowai.com.br/meta/oauth/callback`
3. Clique em **"Verificar URI"**
4. Deve mostrar: ✅ **"Este é um URI de redirecionamento válido"**

---

## 🔍 ESTRUTURA DA SOLUÇÃO

### **Novo Controller:**

Criado `MetaOAuthCallbackController.ts` que:
1. Recebe callback em `/meta/oauth/callback`
2. Extrai `whatsappId` do parâmetro `state` (formato: `whatsappId:randomState`)
3. Processa OAuth normalmente
4. Redireciona para frontend

### **Nova Rota:**

Criada rota em `metaOAuthRoutes.ts`:
```typescript
GET/POST /meta/oauth/callback
```

**Registrada ANTES do middleware de autenticação** (público)

---

## 📝 ARQUIVOS MODIFICADOS/CRIADOS

### **Criados:**
- ✅ `backend/src/controllers/MetaOAuthCallbackController.ts`
- ✅ `backend/src/routes/metaOAuthRoutes.ts`

### **Modificados:**
- ✅ `backend/src/controllers/WhatsAppController.ts` (connectMeta usa endpoint fixo)
- ✅ `backend/src/routes/index.ts` (registra nova rota)
- ✅ `backend/src/routes/whatsappRoutes.ts` (rota antiga comentada)

---

## 🧪 COMO TESTAR

1. ✅ Configure a URL no Facebook Developer: `https://chatapi.nowai.com.br/meta/oauth/callback`
2. ✅ Verifique se `BACKEND_URL` no `.env` está correto
3. ✅ Reinicie o backend
4. ✅ Tente conectar um WhatsApp via Meta API
5. ✅ Verifique se não aparece mais erro de domínio

---

## 🔄 FLUXO COMPLETO

```
1. Frontend → POST /whatsapp/:whatsappId/meta/connect
   Body: { appId, appSecret }

2. Backend gera URL OAuth com:
   - redirect_uri: https://chatapi.nowai.com.br/meta/oauth/callback
   - state: "whatsappId:randomState"

3. Usuário autoriza no Facebook

4. Facebook redireciona → GET /meta/oauth/callback?code=XXX&state=whatsappId:randomState

5. MetaOAuthCallbackController:
   - Extrai whatsappId do state
   - Busca WhatsApp no banco
   - Troca code por token
   - Obtém token de longa duração
   - Lista WABAs
   - Configura WhatsApp
   - Redireciona para frontend
```

---

## ⚠️ IMPORTANTE

### **URL DEVE SER EXATA:**

❌ **NÃO funciona:**
- `https://chatapi.nowai.com.br/meta/oauth/callback/`
- `https://chatapi.nowai.com.br/meta/oauth/callback?something`
- `http://chatapi.nowai.com.br/meta/oauth/callback` (sem HTTPS)
- `https://chatapi.nowai.com.br/whatsapp/*/meta/callback` (wildcard)

✅ **FUNCIONA:**
- `https://chatapi.nowai.com.br/meta/oauth/callback`

### **Se usar outro domínio:**

Se seu backend estiver em outro domínio (ex: `chat.nowai.com.br`), adicione:
```
https://chat.nowai.com.br/meta/oauth/callback
```

E ajuste o `BACKEND_URL` no `.env`:
```env
BACKEND_URL=https://chat.nowai.com.br
```

---

## 🆘 TROUBLESHOOTING

### **Erro: "URI de redirecionamento inválido"**

1. Verifique se a URL está exatamente igual no Facebook Developer
2. Verifique se não tem barra no final
3. Verifique se está usando HTTPS
4. Aguarde alguns minutos após salvar (pode levar tempo para propagar)
5. Limpe cache do navegador

### **Erro: "State inválido"**

- O `state` deve conter `whatsappId:randomState`
- Verifique se o backend está gerando o state corretamente
- Verifique logs do backend para ver o state gerado

### **Erro: "WhatsApp não encontrado"**

- O `whatsappId` do state deve existir no banco
- Verifique se o WhatsApp foi criado antes de tentar conectar

---

## ✅ CHECKLIST

- [ ] URL fixa adicionada no Facebook Developer: `https://chatapi.nowai.com.br/meta/oauth/callback`
- [ ] Validador do Facebook mostra "URI válido" ✅
- [ ] `BACKEND_URL` configurado corretamente no `.env`
- [ ] Backend reiniciado
- [ ] Código atualizado (endpoint fixo)
- [ ] Testado conexão OAuth

---

**Última atualização:** Janeiro 2025

