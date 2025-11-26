# 🔧 Correção: Mensagens do Chatbot não Aparecem no Frontend (WhatsMeow)

## Problema Identificado

Quando o chatbot envia mensagens via WhatsMeow:
- ✅ Mensagem é enviada com sucesso para o cliente
- ✅ Cliente recebe a mensagem normalmente
- ✅ Preview da mensagem aparece na lista de conversas (seta verde)
- ❌ Mensagem **NÃO aparece** no chat ativo (seta vermelha)

## Causa Raiz

### Diferença entre Baileys e WhatsMeow

**Com Baileys:**
1. Mensagem é enviada
2. Baileys emite evento `messages.upsert` com a mensagem enviada
3. `wbotMessageListener` processa TODAS as mensagens (incluindo `fromMe: true`)
4. Mensagem é salva no banco via `verifyMessage` → `CreateMessageService`
5. `CreateMessageService` emite evento Socket.IO
6. Frontend recebe evento e exibe mensagem

**Com WhatsMeow:**
1. Mensagem é enviada com sucesso
2. **PROBLEMA:** Listener do WhatsMeow **IGNORA** mensagens com `fromMe: true` (linha 47-54 de `setupProviderMessageListener.ts`)
3. Mensagem **NÃO é salva** no banco
4. `updateOptimisticMessage` só funciona se já existir mensagem otimista
5. Sem mensagem no banco = não aparece no frontend

### Problemas Adicionais Encontrados

1. **Handler Go não retorna estrutura da mensagem:**
   - Retornava apenas `key` e `messageTimestamp`
   - Não retornava campo `message` com estrutura
   - `getTypeMessage()` retornava `null` porque não havia estrutura

2. **Erro ao salvar não mostrava detalhes:**
   - Erro estava sendo capturado mas não logado corretamente
   - `error: {}` não ajudava no debug

## Correções Implementadas

### 1. Handler Go - Retornar Estrutura da Mensagem
**Arquivo:** `whatsmeow-service/internal/api/handlers.go`

- ✅ Handler agora retorna campo `message` com estrutura completa
- ✅ Serializa `waE2E.Message` para JSON e inclui na resposta
- ✅ Fallback manual se serialização falhar
- ✅ Suporta texto, imagem, vídeo, áudio e documento

### 2. Salvar Mensagens Enviadas Diretamente
**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts`

- ✅ Após envio bem-sucedido, verifica se mensagem já existe
- ✅ Se não existir, salva diretamente no banco
- ✅ Fallback robusto para detectar tipo/corpo da mensagem
- ✅ Logs detalhados para debug
- ✅ Tratamento de erro melhorado com detalhes completos

### 3. Construir Estrutura da Mensagem no TypeScript
**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts`

- ✅ Se `providerMessage.message` estiver vazio, constrói estrutura manualmente
- ✅ Usa `formatted` (texto enviado) para construir `conversation`
- ✅ Garante que `fromMe: true` sempre seja definido

### 4. Correção Similar para Mídia
**Arquivo:** `backend/src/services/WbotServices/SendWhatsAppMedia.ts`

- ✅ Mesma lógica aplicada para mensagens de mídia
- ✅ Salva mensagem após envio bem-sucedido

## Como Funciona Agora

1. **Chatbot envia mensagem via WhatsMeow:**
   ```
   SendWhatsAppMessage → provider.sendTextMessage()
   ```

2. **Handler Go processa e retorna:**
   ```json
   {
     "key": { "id": "...", "remoteJid": "...", "fromMe": true },
     "message": { "conversation": "texto enviado" },
     "messageTimestamp": 1234567890
   }
   ```

3. **TypeScript recebe resposta e converte:**
   - Constrói `WAMessage` com estrutura completa
   - Se `message` vier vazio, constrói manualmente

4. **Salva no banco:**
   - Verifica se já existe
   - Detecta tipo/corpo (com fallback)
   - Salva via `CreateMessageService`
   - `CreateMessageService` emite evento Socket.IO

5. **Frontend recebe evento:**
   - Socket.IO emite `company-{id}-appMessage` com `action: "create"`
   - Frontend atualiza e exibe mensagem

## Arquivos Modificados

1. `whatsmeow-service/internal/api/handlers.go`
   - Retorna estrutura da mensagem na resposta
   - Serializa `waE2E.Message` para JSON

2. `backend/src/services/WbotServices/SendWhatsAppMessage.ts`
   - Salva mensagens enviadas diretamente após envio
   - Fallback robusto para tipo/corpo
   - Logs detalhados

3. `backend/src/services/WbotServices/SendWhatsAppMedia.ts`
   - Mesma correção para mídia

## Testes Recomendados

1. ✅ Enviar mensagem de texto via chatbot
2. ✅ Verificar se aparece no frontend
3. ✅ Verificar logs para confirmar salvamento
4. ✅ Enviar mensagem de mídia via chatbot
5. ✅ Verificar se aparece no frontend

## Logs Esperados

**Sucesso:**
```
✅ Mensagem enviada via WhatsMeow salva no banco
  whatsappId: 51
  messageId: 123
  wid: "3EB..."
  body: "texto enviado"
  mediaType: "conversation"
```

**Erro (se houver):**
```
❌ Erro ao criar mensagem via CreateMessageService
  error: "detalhes do erro"
  errorStack: "..."
  messageData: "{...}"
```

## Próximos Passos

Se ainda não funcionar:

1. Verificar logs detalhados do erro
2. Verificar se `CreateMessageService` está sendo chamado
3. Verificar se evento Socket.IO está sendo emitido
4. Verificar se frontend está escutando o evento correto

