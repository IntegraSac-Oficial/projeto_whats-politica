# 🧪 Guia Completo - Testar Meta API WhatsApp Localmente com ngrok

Este guia mostra como configurar o ngrok para testar a API oficial do WhatsApp em desenvolvimento local.

---

## 📋 Pré-requisitos

1. ✅ Backend rodando localmente
2. ✅ Conta no ngrok (gratuita)
3. ✅ App configurado no Facebook Developers
4. ✅ Número de teste da Meta (WABA)

---

## 🔧 PASSO 1: Instalar ngrok

### Windows:

**Opção A - Download direto:**
1. Acesse: https://ngrok.com/download
2. Baixe o arquivo ZIP
3. Extraia em uma pasta (ex: `C:\ngrok`)
4. Adicione ao PATH do Windows (opcional)

**Opção B - Via Chocolatey:**
```powershell
choco install ngrok
```

**Opção C - Via Scoop:**
```powershell
scoop install ngrok
```

### Linux/Mac:
```bash
# Linux
curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list && sudo apt update && sudo apt install ngrok

# Mac
brew install ngrok/ngrok/ngrok
```

---

## 🔑 PASSO 2: Criar conta e obter authtoken

1. Acesse: https://dashboard.ngrok.com/signup
2. Crie uma conta gratuita
3. Após login, vá em: **Your Authtoken** (ou https://dashboard.ngrok.com/get-started/your-authtoken)
4. Copie o token (ex: `2abc123def456ghi789jkl012mno345pqr678stu901vwx234yz_5A6B7C8D9E0F`)

---

## 🔐 PASSO 3: Configurar authtoken

No terminal (PowerShell no Windows):

```bash
ngrok config add-authtoken SEU_TOKEN_AQUI
```

**Exemplo:**
```bash
ngrok config add-authtoken 2abc123def456ghi789jkl012mno345pqr678stu901vwx234yz_5A6B7C8D9E0F
```

✅ Se aparecer "Authtoken saved", está configurado!

---

## 🚀 PASSO 4: Verificar porta do backend

O backend usa a variável `PORT` do `.env`. Verifique qual porta está configurada:

**No arquivo `.env` do backend:**
```env
PORT=8080
```

**OU verifique qual porta está rodando:**
- Se usa `npm run dev`, geralmente é `8080` ou `3000`
- Verifique os logs ao iniciar: `🚀 Backend iniciado na porta: XXXX`

---

## 🌐 PASSO 5: Iniciar túnel ngrok

No terminal, execute:

```bash
ngrok http 8080
```

**Substitua `8080` pela porta do seu backend!**

**Saída esperada:**
```
ngrok

Session Status                online
Account                       seu-email@exemplo.com
Version                       3.x.x
Region                        United States (us)
Latency                       45ms
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123def456.ngrok-free.app -> http://localhost:8080

Connections                   ttl     opn     rt1     rt5     p50     p90
                              0       0       0.00    0.00    0.00    0.00
```

**⚠️ IMPORTANTE:** Copie a URL `https://abc123def456.ngrok-free.app` - essa é sua URL pública!

---

## 📝 PASSO 6: Configurar webhook no Facebook Developers

1. Acesse: https://developers.facebook.com/apps/
2. Selecione seu app
3. Vá em: **WhatsApp** → **Configuration** (ou Configuração)
4. Na seção **Webhook**, clique em **Edit** ou **Configurar**

5. **Configure:**
   | Campo | Valor |
   |-------|-------|
   | **Callback URL** | `https://abc123def456.ngrok-free.app/webhook/meta` |
   | **Verify Token** | `helpchats` (ou o valor do seu `VERIFY_TOKEN` no .env) |

6. Clique em **Verificar e salvar**

7. **Assinar campos:**
   - ✅ Marque `messages` (obrigatório)
   - ✅ Marque `message_status` (opcional, para status de entrega)

8. Clique em **Salvar**

---

## ✅ PASSO 7: Verificar se funcionou

### 7.1. Verificar no ngrok:

Acesse: http://127.0.0.1:4040 (Interface web do ngrok)

Você verá todas as requisições que passaram pelo túnel.

### 7.2. Testar verificação do webhook:

O Facebook deve ter chamado `GET /webhook/meta?hub.mode=subscribe&hub.verify_token=helpchats&hub.challenge=123456`

**Verifique nos logs do backend:**
```
🔍 Meta Webhook: Verificação recebida
✅ Meta Webhook: Verificação bem-sucedida
```

### 7.3. Testar recebimento de mensagem:

1. Envie uma mensagem do seu celular para o número de teste da Meta
2. Verifique os logs do backend:
```
📥 Meta Webhook: POST recebido
📥 Meta Webhook: Processando mensagens
✅ Meta Webhook: Mensagem processada
```

---

## 🔄 PASSO 8: Manter ngrok rodando

**⚠️ IMPORTANTE:** 
- A URL do ngrok **muda a cada vez que você reinicia** (na versão gratuita)
- Se reiniciar o ngrok, precisa **atualizar a URL no Facebook Developers**

**Para manter a mesma URL (pago):**
- Plano pago do ngrok permite URLs fixas
- Ou use um domínio próprio com DNS

---

## 🐛 Troubleshooting

### Problema: "Authtoken inválido"
**Solução:** Verifique se copiou o token completo (sem espaços)

### Problema: "Túnel não conecta"
**Solução:** 
1. Verifique se o backend está rodando
2. Verifique se a porta está correta
3. Tente outra porta: `ngrok http 3000`

### Problema: "Webhook não recebe eventos"
**Solução:**
1. Verifique se a URL no Facebook está correta: `https://SUA_URL.ngrok-free.app/webhook/meta`
2. Verifique se o verify token está correto
3. Veja os logs no ngrok: http://127.0.0.1:4040

### Problema: "URL muda toda vez"
**Solução:** 
- Use plano pago do ngrok para URL fixa
- Ou configure um script para atualizar automaticamente

---

## 📱 Alternativa: Usar localtunnel (gratuito, sem cadastro)

Se não quiser criar conta no ngrok:

```bash
# Instalar
npm install -g localtunnel

# Usar
lt --port 8080
```

**Desvantagem:** URL muda sempre e pode ser bloqueada

---

## 🎯 Checklist Final

- [ ] ngrok instalado
- [ ] Authtoken configurado
- [ ] Túnel ativo (`ngrok http PORTA`)
- [ ] URL copiada (ex: `https://abc123.ngrok-free.app`)
- [ ] Webhook configurado no Facebook com URL + `/webhook/meta`
- [ ] Verify token configurado (`helpchats`)
- [ ] Campo `messages` assinado
- [ ] Teste de verificação passou
- [ ] Mensagem de teste recebida

---

## 📚 Recursos Úteis

- **ngrok Dashboard:** https://dashboard.ngrok.com/
- **Documentação ngrok:** https://ngrok.com/docs
- **Facebook Developers:** https://developers.facebook.com/apps/
- **Meta WhatsApp API Docs:** https://developers.facebook.com/docs/whatsapp/cloud-api

---

**Pronto! Agora você pode testar localmente! 🚀**

