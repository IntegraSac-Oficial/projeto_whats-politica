# 📋 Análise: Problemas com LID no WhatsMeow

## 🔍 Problemas Reportados

1. ❌ **Não está puxando foto do usuário**
2. ❌ **Não envia mensagens** 
3. ✅ **Recebe mensagens** (funciona)

---

## ✅ O QUE ESTÁ FUNCIONANDO

Baseado nos logs do serviço Go (`whatsmeow-service`):

1. **Resolução de LID funciona corretamente:**
   ```
   [WhatsMeow] ✅ LID resolvido do cache próprio: 29244482691183@lid → 557592314744@s.whatsapp.net
   ```

2. **senderPn está sendo adicionado no keyMap:**
   ```
   [WhatsMeow] ✅ senderPn/sender_pn adicionado ao keyMap: 557592314744@s.whatsapp.net (original: 29244482691183@lid)
   ```

3. **Foto é encontrada no WhatsMeow:**
   ```
   [WhatsMeow] ✅ Foto de perfil encontrada para JID 29244482691183@lid
   ```

---

## ❌ PROBLEMAS IDENTIFICADOS

### 1. **verifyContact não encontra senderPn**

**Localização:** `backend/src/services/WbotServices/wbotMessageListener.ts:1574-1607`

**Problema:**
- O código verifica `rawMsg?.key.senderPn` ou `rawMsg?.key.sender_pn`
- Nos logs do backend vemos: `[WPP][CONTACT][verifyContact] @lid sem senderPn/participantPn válido. Mantendo id original: 29244482691183@lid`
- Isso significa que o `senderPn` que o Go está adicionando não está chegando no `rawMsg.key` do TypeScript

**Possível causa:**
- A conversão da mensagem do formato Go para formato Baileys pode não estar preservando campos customizados como `senderPn`
- O `convertToBaileysFormat` pode estar perdendo esses campos extras

**Código relevante:**
```typescript
// Linha 1575-1607
if (resolvedJid?.endsWith("@lid")) {
  const keyAny: any = rawMsg?.key || {};
  const senderPn: string | undefined = keyAny.senderPn || keyAny.sender_pn;
  // ...
  if (!prefer) {
    logger.warn(`@lid sem senderPn/participantPn válido. Mantendo id original: ${resolvedJid}`);
  }
}
```

---

### 2. **GetProfilePicUrl recebe número extraído de @lid**

**Localização:** `backend/src/services/WbotServices/wbotMessageListener.ts:1507-1518`

**Problema:**
- Quando `msgContact.id` é `29244482691183@lid`, o código extrai o número: `29244482691183`
- Esse número é passado para `GetProfilePicUrl`, que então constrói: `29244482691183@s.whatsapp.net`
- Mas o contato real é `557592314744@s.whatsapp.net` (o número resolvido)
- Resultado: busca foto do número errado → não encontra → usa nopicture.png

**Código problemático:**
```typescript
// Linha 1507
const number = msgContact.id.replace(/@.*$/, '').replace(/\D/g, '');
// Se msgContact.id = "29244482691183@lid"
// number = "29244482691183" (ERRADO - deveria ser o número resolvido)
```

**Solução necessária:**
- Usar `resolvedJid` (se disponível) ao invés de `msgContact.id` para extrair o número
- OU passar o JID completo resolvido para GetProfilePicUrl

---

### 3. **sendMessage pode receber @lid como 'to'**

**Localização:** `backend/src/services/WbotServices/SendWhatsAppMessage.ts` e `WhatsMeowProvider.sendTextMessage`

**Problema:**
- Quando envia mensagem, o `number` pode vir do contato que tem `remoteJid` com `@lid`
- O WhatsMeow pode não aceitar `@lid` como destinatário válido
- Precisa converter `@lid` para JID válido antes de enviar

**Código relevante:**
```typescript
// SendWhatsAppMessage.ts:395-397
const normalizedRemoteJid = number; // number pode conter @lid se vier do contato
```

**Análise dos logs:**
```
INFO: 📤 Mensagem convertida - remoteJid normalizado para salvar
  providerRemoteJid: "29244482691183@s.whatsapp.net"
  normalizedRemoteJid: "29244482691183@s.whatsapp.net"
```
- Parece que está funcionando (está usando @s.whatsapp.net), mas pode ser que o número esteja sendo extraído de um contato que tem @lid como remoteJid

---

## 🔍 ANÁLISE DETALHADA DOS LOGS

### Log do Backend:
```
WARN: [WPP][CONTACT][verifyContact] @lid sem senderPn/participantPn válido. Mantendo id original: 29244482691183@lid
INFO: 📸 Iniciando atualização de foto de perfil
  contactId: 296
  hasValidImage: false
INFO: 📸 Usando foto padrão (nopicture.png)
```

### Log do WhatsMeow Service:
```
[WhatsMeow] ✅ LID resolvido do cache próprio: 29244482691183@lid → 557592314744@s.whatsapp.net
[WhatsMeow] ✅ senderPn/sender_pn adicionado ao keyMap: 557592314744@s.whatsapp.net
[WhatsMeow] 🔍 DEBUG: senderPn no resultado final: 557592314744@s.whatsapp.net
[WhatsMeow] ✅ Foto de perfil encontrada para JID 29244482691183@lid
```

**Conclusão:**
- O Go está resolvendo e adicionando `senderPn` corretamente
- Mas o TypeScript não está recebendo esse `senderPn` no `rawMsg.key`
- O problema está na conversão/transmissão da mensagem do Go para o TypeScript

---

## 🎯 CAUSA RAIZ PROVÁVEL

### Problema Principal: Conversão de Mensagem Perde Campos Customizados

O fluxo é:
1. **Go Service** recebe mensagem com `@lid`
2. **Go Service** resolve `@lid` → `@s.whatsapp.net`
3. **Go Service** adiciona `senderPn: "557592314744@s.whatsapp.net"` ao `keyMap`
4. **Go Service** retorna mensagem convertida para formato Baileys
5. **TypeScript** recebe mensagem via WebSocket/HTTP
6. **❌ PROBLEMA:** O `senderPn` não está chegando no `rawMsg.key`

**Possíveis causas:**
1. A função `convertToBaileysFormat` no Go não está incluindo campos customizados como `senderPn`
2. O protocolo de comunicação (WebSocket/HTTP) não está transmitindo esses campos
3. A deserialização no TypeScript está ignorando campos extras

---

## 📍 PONTOS CRÍTICOS PARA CORRIGIR

### 1. Verificar Conversão de Mensagem (Go → TypeScript)

**Arquivo:** `whatsmeow-service/internal/client/client.go:convertToBaileysFormat()`

**Verificar:**
- Se `senderPn` e `sender_pn` estão sendo incluídos no resultado
- Se esses campos estão sendo serializados corretamente para JSON

### 2. Verificar Recepção no TypeScript

**Arquivo:** `backend/src/services/WhatsappService/helpers/messageConverter.ts`

**Verificar:**
- Se `convertFromWAMessage` preserva campos extras do `key`
- Se há algum filtro que remove campos não-padrão

### 3. Usar resolvedJid para Foto e Envio

**Arquivos:**
- `wbotMessageListener.ts:verifyContact()` - linha 1507
- `SendWhatsAppMessage.ts` - normalização de remoteJid

**Solução:**
- Quando `resolvedJid` estiver disponível (depois de resolver @lid), usar ele ao invés de `msgContact.id`
- Passar `resolvedJid` completo para GetProfilePicUrl
- Garantir que sendMessage sempre receba JID válido, não @lid

---

## 🔧 POSSÍVEIS SOLUÇÕES (Não implementadas - apenas análise)

### Solução 1: Garantir que senderPn chegue no rawMsg
- Verificar se `convertToBaileysFormat` no Go inclui todos os campos do keyMap
- Verificar serialização JSON (pode estar perdendo campos)
- Verificar deserialização no TypeScript

### Solução 2: Resolver LID antes de buscar foto/enviar mensagem
- Se `msgContact.id` contém `@lid`, tentar buscar o contato pelo número extraído
- Usar o `remoteJid` do contato encontrado (que deve ter o JID resolvido)
- Se não encontrar contato, tentar resolver via LIDStore/cache

### Solução 3: Normalizar sempre para JID válido
- Sempre converter `@lid` para JID válido antes de qualquer operação
- Criar função helper que resolve LID → JID usando cache/banco
- Usar essa função antes de buscar foto e antes de enviar mensagem

---

## 📊 IMPACTO

- **Alto:** Usuários não veem fotos de perfil
- **Alto:** Mensagens não são enviadas (ou falham silenciosamente)
- **Médio:** Contatos podem ficar com remoteJid incorreto (@lid ao invés de @s.whatsapp.net)

---

## ⚠️ NOTAS IMPORTANTES

1. O WhatsMeow **ESTÁ** resolvendo o LID corretamente
2. O WhatsMeow **ESTÁ** encontrando a foto (mesmo com @lid)
3. O problema é na **transmissão/conversão** da mensagem entre Go e TypeScript
4. O problema é no **uso** do resolvedJid no TypeScript (não está usando o JID resolvido)

---

## 📝 PRÓXIMOS PASSOS (Quando for desenvolver)

1. ✅ Adicionar logs detalhados na conversão de mensagem (Go)
2. ✅ Verificar se senderPn está no JSON retornado pelo Go
3. ✅ Verificar se senderPn está chegando no rawMsg.key do TypeScript
4. ✅ Modificar verifyContact para usar resolvedJid quando disponível
5. ✅ Modificar GetProfilePicUrl para aceitar JID resolvido
6. ✅ Adicionar normalização de @lid antes de sendMessage

