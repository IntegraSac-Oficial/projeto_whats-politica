# 🔧 Guia: Configurar Domínio no Facebook Developers

**Problema:** Erro "O domínio dessa URL não está incluído nos domínios do app"

Este erro ocorre quando você tenta usar OAuth do Facebook/Meta, mas o domínio do seu sistema não está configurado no Facebook Developers App.

---

## 🔍 Verificar Modo do App (Desenvolvimento vs Produção)

### Onde Verificar:

1. Acesse: https://developers.facebook.com/
2. Selecione seu App
3. No menu lateral, clique em **"Configurações"** (Settings)
4. Clique em **"Básico"** (Basic)
5. Role até a seção **"Modo do App"** (App Mode) ou procure por um banner no topo da página

### Tipos de Modo:

- **Modo de Desenvolvimento (Development Mode):**
  - ✅ Permite usar `localhost` automaticamente (não precisa adicionar nas URIs)
  - ✅ Apenas desenvolvedores e usuários de teste podem usar o app
  - ⚠️ Limitações: alguns recursos podem estar desabilitados
  - 📍 **Como identificar:** Banner no topo diz "Seu app está em modo de desenvolvimento" ou "Your app is in development mode"

- **Modo de Produção (Live Mode):**
  - ❌ `localhost` NÃO funciona automaticamente
  - ✅ Todos os usuários podem usar o app
  - ✅ Todos os recursos disponíveis
  - 📍 **Como identificar:** Banner diz "Seu app está ativo" ou "Your app is live"

### Como Mudar o Modo:

1. Em **"Configurações" → "Básico"**
2. Role até **"Modo do App"** ou procure pelo botão **"Ativar Modo de Produção"** (Switch to Live Mode)
3. Para ativar produção, você precisa:
   - Ter completado a verificação do app (se necessário)
   - Ter configurado políticas de privacidade
   - Ter adicionado domínios válidos (não localhost)

### ⚠️ Importante sobre localhost:

**A mensagem que você viu está CORRETA:**
- ✅ **Em modo DESENVOLVIMENTO:** `http://localhost` é permitido automaticamente
- ❌ **Em modo PRODUÇÃO:** `localhost` NÃO funciona - você precisa usar um domínio real

**Para desenvolvimento local em modo produção:**
- Use `ngrok` ou similar para criar um túnel
- Ou mantenha o app em modo desenvolvimento

---

## 📋 Passo a Passo

### 0. Verificar Modo do App (IMPORTANTE!)

**Antes de configurar, verifique o modo do seu app:**

1. Acesse: https://developers.facebook.com/
2. Selecione seu App
3. **"Configurações" → "Básico"**
4. Procure por:
   - Banner no topo: **"Seu app está em modo de desenvolvimento"** = Modo Desenvolvimento
   - Banner no topo: **"Seu app está ativo"** = Modo Produção
   - Ou seção **"Modo do App"** (App Mode) na página

**O que isso significa:**
- **Modo Desenvolvimento:** `localhost` funciona automaticamente, não precisa configurar
- **Modo Produção:** Precisa configurar domínios reais, `localhost` não funciona

---

### 1. Acessar Facebook Developers

1. Acesse: https://developers.facebook.com/
2. Faça login com sua conta do Facebook
3. Clique em **"Meus Apps"** (My Apps) no menu superior

### 2. Selecionar seu App

1. Na lista de apps, clique no app que você está usando para a Meta API
2. Se ainda não criou um app, crie um seguindo o guia em `GUIA_COMPLETO_META_API.md`

### 3. Configurar Domínios do App

1. No menu lateral esquerdo, clique em **"Configurações"** (Settings)
2. Clique em **"Básico"** (Basic)
3. Role até a seção **"Domínios do App"** (App Domains)

### 4. Adicionar Domínios

**IMPORTANTE:** Adicione TODOS os domínios que você usa:

#### Para Desenvolvimento Local (Modo Desenvolvimento):
**NOTA:** Se seu app está em **modo desenvolvimento**, você NÃO precisa adicionar `localhost` aqui. O Facebook permite automaticamente.

**Apenas adicione se:**
- Seu app está em **modo produção** E você quer usar localhost (não recomendado)
- Você está usando um domínio de desenvolvimento específico (ex: `dev.meusistema.com.br`)

```
localhost
127.0.0.1
```

#### Para Produção/Staging:
Adicione o domínio completo SEM protocolo (http/https) e SEM porta:

**Exemplos:**
- ✅ `meusistema.com.br`
- ✅ `app.meusistema.com.br`
- ✅ `staging.meusistema.com.br`
- ❌ `https://meusistema.com.br` (NÃO inclua https://)
- ❌ `meusistema.com.br:3000` (NÃO inclua porta)

**Regras:**
- Adicione o domínio raiz e todos os subdomínios que você usa
- Não precisa incluir `www.` separadamente se já adicionou o domínio raiz
- Cada domínio em uma linha ou separado por vírgula (depende da interface)

### 5. Configurar URLs de Redirecionamento OAuth

**IMPORTANTE:** As configurações OAuth podem estar em locais diferentes dependendo do tipo de app. Siga estas opções:

#### Opção A: Via Menu "Produtos" (Products)

1. No menu lateral esquerdo, procure por **"Produtos"** (Products)
2. Se você já adicionou o produto "Facebook Login", clique nele
3. Se não adicionou, clique em **"+"** ao lado de "Produtos" e adicione **"Facebook Login"**
4. Depois de adicionar, clique em **"Facebook Login"** no menu de produtos
5. Na página do Facebook Login, procure por **"Configurações"** (Settings)
6. Role até encontrar **"URIs de Redirecionamento Válidos do OAuth"** (Valid OAuth Redirect URIs)

#### Opção B: Via "Configurações" → "Avançado"

1. No menu lateral, clique em **"Configurações"** (Settings)
2. Clique em **"Avançado"** (Advanced) no submenu
3. Procure por **"OAuth Redirect URIs"** ou **"Valid OAuth Redirect URIs"**

#### Opção C: Via "Configurações" → "Básico" → "Facebook Login"

1. No menu lateral, clique em **"Configurações"** (Settings)
2. Clique em **"Básico"** (Basic)
3. Role até a seção **"Facebook Login"** (pode estar no final da página)
4. Clique em **"Configurações"** ao lado de "Facebook Login"

#### Adicionar URLs de Redirecionamento Válidas:

Adicione TODAS as URLs de callback que você usa:

**Para Desenvolvimento:**
```
http://localhost:4000/whatsapp/*/meta/callback
```

**Para Produção:**
```
https://meusistema.com.br/whatsapp/*/meta/callback
https://app.meusistema.com.br/whatsapp/*/meta/callback
```

**IMPORTANTE:**
- Use o domínio EXATO que você configurou em "Domínios do App"
- Inclua o protocolo (http:// ou https://)
- Inclua a porta se usar (ex: :4000)
- Use `*` como wildcard para o `whatsappId` (ex: `/*/meta/callback`)
- Cada URL em uma linha separada

### 6. Verificar Configuração Completa

Após adicionar as URLs, verifique se:
- [ ] Domínios estão em "Configurações → Básico → Domínios do App"
- [ ] URLs de redirecionamento estão configuradas (em qualquer um dos locais acima)
- [ ] Alterações foram salvas

### 7. Salvar Alterações

1. Clique em **"Salvar Alterações"** (Save Changes) ou **"Salvar"** (Save) no final da página
2. Aguarde alguns minutos para as alterações propagarem (geralmente instantâneo, mas pode levar até 5 minutos)

### 8. Verificar Configuração

1. Volte para **"Configurações" → "Básico"**
2. Verifique se os domínios aparecem corretamente em **"Domínios do App"**
3. Verifique se as URLs de redirecionamento foram salvas (no local onde você as adicionou)

---

## 🔍 Verificação Rápida

### Checklist:

- [ ] Domínio adicionado em "Domínios do App" (sem http:// e sem porta)
- [ ] URLs de callback adicionadas em "URIs de Redirecionamento Válidos do OAuth"
- [ ] Alterações salvas
- [ ] Aguardou alguns minutos para propagação

### Exemplo de Configuração Completa:

**Domínios do App:**
```
localhost
meusistema.com.br
app.meusistema.com.br
```

**URIs de Redirecionamento Válidos (OAuth Redirect URIs):**

**Se em MODO DESENVOLVIMENTO:**
- ❌ NÃO precisa adicionar URLs com `localhost`
- ✅ Apenas adicione URLs de produção (se já tiver):

```
https://meusistema.com.br/whatsapp/*/meta/callback
https://app.meusistema.com.br/whatsapp/*/meta/callback
```

**Se em MODO PRODUÇÃO:**
- ✅ Adicione TODAS as URLs que você usa:

```
https://meusistema.com.br/whatsapp/*/meta/callback
https://app.meusistema.com.br/whatsapp/*/meta/callback
```

**Nota:** Se não encontrar a opção de OAuth Redirect URIs, certifique-se de que:
1. O produto "Facebook Login" está adicionado ao seu app
2. Você está usando um app do tipo "Business" ou "Consumer"
3. O app não está em modo "Desenvolvimento" restrito (algumas opções podem estar ocultas)

---

## ⚠️ Problemas Comuns

### Não encontro "OAuth Redirect URIs" ou "Facebook Login Settings"

**Solução 1: Adicionar o produto Facebook Login**
1. No menu lateral, clique em **"Produtos"** (Products)
2. Se não aparecer "Facebook Login", clique no botão **"+"** para adicionar produtos
3. Procure por **"Facebook Login"** e clique em **"Configurar"** (Set Up)
4. Depois de adicionar, as opções de configuração aparecerão

**Solução 2: Verificar tipo de app**
- Apps do tipo "Business" têm mais opções de configuração
- Se seu app for "Consumer", algumas opções podem estar limitadas
- Verifique em **"Configurações" → "Básico" → "Tipo de App"**

**Solução 3: Usar modo de desenvolvimento**
- Se o app estiver em modo "Desenvolvimento", algumas configurações podem estar ocultas
- Tente adicionar usuários de teste em **"Funções" → "Funções"** para testar

### Erro persiste após configurar

1. **Limpe o cache do navegador** e tente novamente
2. **Aguarde 5-10 minutos** - às vezes leva tempo para propagar
3. **Verifique se o domínio está EXATAMENTE como você usa** (com/sem www, porta correta, etc.)
4. **Verifique se está usando o App ID correto** no frontend
5. **Verifique se o produto "Facebook Login" está ativo** no app

### Erro "Redirect URI mismatch"

- Verifique se a URL de callback no código está EXATAMENTE igual à configurada no Facebook
- Inclua protocolo (http:// ou https://)
- Inclua porta se usar (ex: :4000)
- Verifique se não há espaços ou caracteres especiais
- Use `*` como wildcard se necessário: `/*/meta/callback`

### Desenvolvimento Local

**Se seu app está em MODO DESENVOLVIMENTO:**
- ✅ `http://localhost` funciona automaticamente
- ✅ NÃO precisa adicionar `localhost` em "Domínios do App"
- ✅ NÃO precisa adicionar URLs `localhost` em "URIs de Redirecionamento"
- ✅ Pode usar qualquer porta: `http://localhost:3000`, `http://localhost:4000`, etc.

**Se seu app está em MODO PRODUÇÃO:**
- ❌ `localhost` NÃO funciona
- ✅ Use um domínio real ou ngrok para testes locais
- ✅ Configure domínios reais em "Domínios do App"
- ✅ Configure URLs reais em "URIs de Redirecionamento"

**Como usar ngrok para desenvolvimento em modo produção:**
1. Instale ngrok: https://ngrok.com/
2. Execute: `ngrok http 4000`
3. Use a URL fornecida (ex: `https://abc123.ngrok.io`) nas configurações
4. Adicione `abc123.ngrok.io` em "Domínios do App"
5. Adicione `https://abc123.ngrok.io/whatsapp/*/meta/callback` em "URIs de Redirecionamento"

### Alternativa: Usar ngrok para desenvolvimento

Se tiver problemas com localhost:
1. Instale ngrok: https://ngrok.com/
2. Execute: `ngrok http 4000`
3. Use a URL fornecida pelo ngrok (ex: `https://abc123.ngrok.io`) nos domínios e URLs de redirecionamento

---

## 📚 Referências

- [Documentação Oficial - App Domains](https://developers.facebook.com/docs/apps/register#app-domains)
- [Documentação Oficial - OAuth Redirect URIs](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow)

---

## 🆘 Ainda com Problemas?

1. Verifique os logs do backend para ver a URL exata que está sendo usada
2. Compare com as URLs configuradas no Facebook Developers
3. Certifique-se de que está usando o App ID correto
4. Verifique se o app está em modo "Desenvolvimento" ou "Produção" (alguns recursos mudam)



















