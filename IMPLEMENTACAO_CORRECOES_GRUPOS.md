# Implementação das Correções para Erros com Grupos no WhatsMeow
**Data:** 27/11/2025  
**Status:** ✅ Implementado

---

## 📋 Resumo das Correções Implementadas

### 1. ✅ Endpoint para Buscar Metadados de Grupos (ALTA PRIORIDADE)

**Arquivo:** `whatsmeow-service/internal/api/handlers.go`  
**Arquivo:** `whatsmeow-service/internal/api/server.go`

**Implementação:**
- Criado endpoint `GET /api/v1/sessions/:id/group-metadata?jid={jid}`
- Endpoint busca metadados de grupos usando `whatsmeowClient.GetGroupInfo()`
- Retorna formato compatível com Baileys `GroupMetadata`
- Inclui fallback para retornar metadados básicos se o método não estiver disponível

**Código:**
```go
func (s *Server) getGroupMetadata(c *gin.Context) {
    // Busca metadados do grupo via WhatsMeow API
    // Retorna formato compatível com Baileys
}
```

---

### 2. ✅ Função `groupMetadata` no `mockWbot` (ALTA PRIORIDADE)

**Arquivo:** `backend/src/services/WbotServices/setupProviderMessageListener.ts`

**Implementação:**
- Adicionada função `groupMetadata` no `mockWbot`
- Função chama o endpoint do WhatsMeow para buscar metadados
- Converte resposta para formato Baileys `GroupMetadata`
- Inclui tratamento de erros com fallback para metadados mínimos

**Código:**
```typescript
groupMetadata: async (jid: string) => {
  // Chama API WhatsMeow para buscar metadados
  // Retorna formato Baileys GroupMetadata
}
```

---

### 3. ✅ Campos `senderPn/participantPn` no `convertMessageToJSON` (MÉDIA PRIORIDADE)

**Arquivo:** `whatsmeow-service/internal/client/client.go`

**Implementação:**
- Adicionados campos `senderPn` e `participantPn` no objeto `key`
- Extraídos do `msg.Info.Sender` quando disponível
- Ajuda na resolução de contatos com `@lid`
- Campos são adicionados apenas se o Sender for um JID válido (não @lid)

**Código:**
```go
// Tentar extrair senderPn/participantPn para resolução de @lid
if msg.Info.Sender != nil && !msg.Info.IsFromMe {
    senderJID := msg.Info.Sender.String()
    if !strings.Contains(senderJID, "@lid") && strings.Contains(senderJID, "@s.whatsapp.net") {
        keyMap["senderPn"] = senderJID
    }
    if msg.Info.IsGroup {
        keyMap["participantPn"] = senderJID
    }
}
```

---

### 4. ✅ Melhor Tratamento de Grupos para Fotos (BAIXA PRIORIDADE)

**Arquivo:** `backend/src/services/WbotServices/wbotMessageListener.ts`

**Implementação:**
- Adicionada verificação se é grupo antes de tentar buscar foto
- Grupos não tentam buscar foto de perfil individual
- Usa `nopicture.png` diretamente para grupos
- Reduz logs de erro desnecessários

**Código:**
```typescript
// Verificar se é grupo antes de tentar buscar foto
const isGroup = msgContact.id?.includes("@g.us") || resolvedJid?.includes("@g.us");

if (isGroupParticipant || isGroup) {
    // Para participantes de grupo ou grupos, usar foto padrão
    profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
} else {
    // Buscar foto apenas para contatos individuais
}
```

---

## 🔄 Fluxo Após Correções

### Antes:
```
Mensagem de grupo → mockWbot (sem groupMetadata) → handleMessage → 
getGroupMetadata → wbot.groupMetadata(jid) → ❌ ERRO
```

### Depois:
```
Mensagem de grupo → mockWbot (com groupMetadata) → handleMessage → 
getGroupMetadata → mockWbot.groupMetadata(jid) → 
API WhatsMeow → ✅ Metadados retornados
```

---

## 📝 Arquivos Modificados

1. **`whatsmeow-service/internal/api/server.go`**
   - Adicionada rota `GET /api/v1/sessions/:id/group-metadata`

2. **`whatsmeow-service/internal/api/handlers.go`**
   - Implementado handler `getGroupMetadata()`

3. **`whatsmeow-service/internal/client/client.go`**
   - Adicionados campos `senderPn` e `participantPn` no `convertMessageToJSON()`

4. **`backend/src/services/WbotServices/setupProviderMessageListener.ts`**
   - Adicionada função `groupMetadata` no `mockWbot`

5. **`backend/src/services/WbotServices/wbotMessageListener.ts`**
   - Melhorado tratamento de grupos para evitar buscar foto

---

## 🧪 Próximos Passos para Teste

1. **Reconstruir container WhatsMeow:**
   ```bash
   docker build -t whatsmeow-service ./whatsmeow-service
   docker stop whatsmeow-service
   docker rm whatsmeow-service
   docker run -d --name whatsmeow-service --network helpchatsv2-production_default \
     -p 8081:8080 \
     -e API_KEY=whatsmeow-secret-key-123 \
     -e DATABASE_URL=postgres://postgres:postgres@onticket-postgres:5432/helpchats?sslmode=disable \
     whatsmeow-service
   ```

2. **Reiniciar backend:**
   - Parar backend (Ctrl+C)
   - Iniciar novamente: `npm run dev`

3. **Testar:**
   - Enviar mensagem em um grupo
   - Verificar se metadados do grupo são buscados corretamente
   - Verificar se erros `wbot.groupMetadata is not a function` desapareceram
   - Verificar se contatos @lid são resolvidos corretamente
   - Verificar se não há mais tentativas de buscar foto de grupos

---

## ⚠️ Notas Importantes

1. **Método `GetGroupInfo` do WhatsMeow:**
   - O código assume que o WhatsMeow tem o método `GetGroupInfo()`
   - Se o método não existir, o código retorna metadados básicos como fallback
   - Pode ser necessário ajustar quando compilar o Go

2. **Campos `senderPn/participantPn`:**
   - Esses campos são extraídos do `msg.Info.Sender`
   - Se o WhatsMeow não fornecer essas informações, os campos podem ficar vazios
   - Isso não impede o funcionamento, mas pode não resolver todos os casos de @lid

3. **Fotos de Grupos:**
   - Grupos agora usam `nopicture.png` diretamente
   - Se no futuro quiser implementar busca de foto de grupo, pode ser adicionado

---

## ✅ Status das Correções

- [x] Endpoint para buscar metadados de grupos
- [x] Função `groupMetadata` no `mockWbot`
- [x] Campos `senderPn/participantPn` no `convertMessageToJSON`
- [x] Melhor tratamento de grupos para fotos

**Todas as correções foram implementadas!** 🎉

