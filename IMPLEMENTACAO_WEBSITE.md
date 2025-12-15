# ✅ Implementação: Entrada via Website

## 📋 Resumo do que foi implementado

### ✅ Backend - Fase 1 Completa

#### 1. **WebsiteController** (`backend/src/controllers/WebsiteController.ts`)
- ✅ `receiveMessage`: Endpoint para receber mensagens do widget
- ✅ `getStatus`: Verifica status da conexão website
- ✅ `getMessages`: Busca mensagens do ticket (para polling do widget)

#### 2. **websiteMessageListener** (`backend/src/services/WebsiteServices/websiteMessageListener.ts`)
- ✅ Processa mensagens recebidas do website
- ✅ Gera número único baseado em hash do email
- ✅ Cria/atualiza contatos
- ✅ Cria/encontra tickets
- ✅ Cria mensagens
- ✅ Emite eventos via Socket.IO

#### 3. **sendWebsiteMessage** (`backend/src/services/WebsiteServices/sendWebsiteMessage.ts`)
- ✅ Envia mensagens do atendente para o website
- ✅ Atualiza ticket
- ✅ Emite eventos via Socket.IO

#### 4. **Adaptações**

**CreateOrUpdateContactService**:
- ✅ Suporte para `channel = "website"`
- ✅ Tratamento especial para contatos de website (usa email como identificador)
- ✅ Geração de número único baseado em hash do email

**MessageController**:
- ✅ Tratamento para envio de mensagens de texto ao website
- ✅ Tratamento para envio de mídia ao website
- ✅ Integração com `sendWebsiteMessage`

**Rotas**:
- ✅ `POST /api/website/message` - Receber mensagens
- ✅ `GET /api/website/status` - Verificar status
- ✅ `GET /api/website/messages/:ticketId` - Buscar mensagens (polling)

---

## 🧪 Como Testar

### 1. Criar Conexão Website

Primeiro, você precisa criar uma conexão do tipo "website" no banco de dados:

```sql
INSERT INTO "Whatsapps" (
  "name",
  "channel",
  "token",
  "status",
  "companyId",
  "createdAt",
  "updatedAt"
) VALUES (
  'Meu Website',
  'website',
  'sua-api-key-unica-aqui',
  'CONNECTED',
  1, -- ID da sua empresa
  NOW(),
  NOW()
);
```

**Nota**: O campo `token` será usado como `apiKey` para autenticação do widget.

### 2. Testar Recebimento de Mensagem

```bash
curl -X POST http://localhost:8080/api/website/message \
  -H "Content-Type: application/json" \
  -H "X-API-Key: sua-api-key-unica-aqui" \
  -d '{
    "name": "João Silva",
    "email": "joao@exemplo.com",
    "message": "Olá, preciso de ajuda!",
    "phone": "5511999999999"
  }'
```

**Resposta esperada**:
```json
{
  "message": "Mensagem recebida com sucesso"
}
```

### 3. Verificar Status

```bash
curl -X GET "http://localhost:8080/api/website/status?apiKey=sua-api-key-unica-aqui"
```

**Resposta esperada**:
```json
{
  "status": "CONNECTED",
  "name": "Meu Website",
  "companyId": 1
}
```

### 4. Buscar Mensagens (Polling)

```bash
curl -X GET "http://localhost:8080/api/website/messages/1?apiKey=sua-api-key-unica-aqui&lastMessageId=0"
```

**Resposta esperada**:
```json
{
  "messages": [
    {
      "id": 123,
      "body": "Olá, preciso de ajuda!",
      "fromMe": false,
      "createdAt": "2024-01-01T10:00:00.000Z",
      "mediaUrl": null,
      "mediaType": "chat"
    }
  ]
}
```

---

## 📝 Próximos Passos

### Fase 2: Frontend - Interface de Conexões
- [ ] Adicionar opção "Website" na página de Conexões
- [ ] Criar `WebsiteModal` para configurar conexão
- [ ] Gerar `apiKey` automaticamente
- [ ] Listar conexões website

### Fase 3: Widget JavaScript
- [ ] Criar widget JavaScript básico
- [ ] Implementar envio de mensagens
- [ ] Implementar recebimento (polling)
- [ ] Interface básica de chat

### Fase 4: Melhorias
- [ ] WebSocket para tempo real (ao invés de polling)
- [ ] Personalização do widget
- [ ] Indicadores de status
- [ ] Suporte a mídia (imagens) no widget

---

## 🔑 Pontos Importantes

### Autenticação
- O widget deve enviar a `apiKey` no header `X-API-Key` ou no query param `apiKey`
- A `apiKey` é o campo `token` da conexão `Whatsapp` com `channel = "website"`

### Identificação de Contatos
- Para website, o número do contato é gerado como: `website_<hash_do_email>`
- O email é usado como identificador principal
- Contatos são únicos por `number` + `companyId` + `email`

### Sessão
- O widget pode enviar `sessionId` opcional para rastrear sessões
- O `sessionId` é armazenado no `dataJson` da mensagem

### Mensagens
- Mensagens são criadas normalmente no sistema
- O widget faz polling em `/api/website/messages/:ticketId` para buscar novas mensagens
- Futuramente, pode usar WebSocket para tempo real

---

## 🐛 Troubleshooting

### Erro: "API Key inválida"
- Verifique se a conexão existe no banco com `channel = "website"`
- Verifique se o `token` da conexão corresponde à `apiKey` enviada

### Erro: "Número inválido"
- Para website, o número é gerado automaticamente
- Certifique-se de que o email está sendo enviado corretamente

### Mensagens não aparecem
- Verifique se o ticket foi criado corretamente
- Verifique se as mensagens estão sendo salvas no banco
- Verifique os logs do backend para erros

---

## 📚 Arquivos Criados/Modificados

### Novos Arquivos
- `backend/src/controllers/WebsiteController.ts`
- `backend/src/services/WebsiteServices/websiteMessageListener.ts`
- `backend/src/services/WebsiteServices/sendWebsiteMessage.ts`
- `backend/src/routes/websiteRoutes.ts`

### Arquivos Modificados
- `backend/src/services/ContactServices/CreateOrUpdateContactService.ts`
- `backend/src/controllers/MessageController.ts`
- `backend/src/routes/index.ts`

---

## ✅ Status da Implementação

- ✅ Backend básico completo
- ✅ Frontend - Interface de conexões completo
- ✅ Widget JavaScript completo

---

## 🎨 Widget JavaScript

### Arquivos Criados
- `frontend/public/widget/helpchats-widget.js` - Widget principal
- `frontend/public/widget/widget.css` - Estilos do widget

### Funcionalidades do Widget
- ✅ Botão flutuante no canto inferior direito
- ✅ Modal de chat responsivo
- ✅ Formulário de contato (primeira vez)
- ✅ Envio de mensagens via API
- ✅ Recebimento de mensagens via polling
- ✅ Persistência de sessão (localStorage)
- ✅ Interface moderna e responsiva
- ✅ Animações suaves

### Como Integrar no Website

1. **Copie a API Key** da conexão website criada no sistema

2. **Adicione o código abaixo no seu website** (antes do `</body>`):

```html
<script>
  (function() {
    var script = document.createElement('script');
    script.src = 'https://seu-dominio.com/widget/helpchats-widget.js';
    script.setAttribute('data-api-key', 'SUA_API_KEY_AQUI');
    document.head.appendChild(script);
  })();
</script>
```

**Ou se o widget estiver em outro domínio:**

```html
<script>
  (function() {
    var script = document.createElement('script');
    script.src = 'https://seu-dominio.com/widget/helpchats-widget.js';
    script.setAttribute('data-api-key', 'SUA_API_KEY_AQUI');
    script.setAttribute('data-api-url', 'https://api.seudominio.com');
    document.head.appendChild(script);
  })();
</script>
```

### Personalização

O widget pode ser personalizado modificando as variáveis CSS ou adicionando estilos customizados:

```css
.helpchats-widget-button {
  background: #sua-cor !important;
}

.helpchats-widget-header {
  background: #sua-cor !important;
}
```

### Atributos do Script

- `data-api-key` (obrigatório): API Key da conexão website
- `data-api-url` (opcional): URL da API (padrão: mesmo domínio do script)

