# Análise Analítica: Erros com Grupos no WhatsMeow
**Data da Análise:** 27/11/2025 16:10  
**Ambiente:** Produção/Staging  
**Contexto:** Grupos habilitados, sistema funcionando mas com erros recorrentes

---

## 📊 Resumo Executivo

O sistema está **funcionando** e **processando mensagens de grupos**, mas apresenta **3 tipos de erros recorrentes** que não impedem o funcionamento, mas geram logs excessivos e podem impactar a experiência do usuário:

1. ❌ **`wbot.groupMetadata is not a function`** - Erro ao buscar metadados de grupos
2. ⚠️ **`@lid sem senderPn/participantPn válido`** - Avisos sobre IDs @lid não resolvidos
3. ❌ **Erro ao buscar foto para contatos de grupo** - Tentativas de buscar foto de grupos como se fossem contatos

---

## 🔍 Análise Detalhada dos Erros

### 1. ❌ Erro: `wbot.groupMetadata is not a function`

#### Frequência:
- **Alto** - Aparece em praticamente todas as mensagens de grupos
- Múltiplas tentativas (1/5, 2/5, etc.) antes de desistir

#### Fluxo do Erro:
```
1. Mensagem de grupo chega via WhatsMeow
2. setupProviderMessageListener recebe mensagem
3. Cria mockWbot (sem função groupMetadata)
4. Chama handleMessage(waMessage, mockWbot, companyId)
5. handleMessage detecta isGroup = true
6. Tenta: const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid)
7. getGroupMetadata chama getGroupMetadataCached
8. getGroupMetadataCached tenta: await wbot.groupMetadata(jid)
9. ❌ ERRO: wbot.groupMetadata is not a function
10. Fallback: Cria contato com ID do grupo (sem metadados)
```

#### Código Envolvido:

**`wbotMessageListener.ts:4425`**
```typescript
const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
```

**`getGroupMetadataCached.ts:112`**
```typescript
const metadata = (await (wbot as any)?.store?.fetchGroupMetadata?.(jid, wbot)) ||
                 (await wbot.groupMetadata(jid)); // ← FALHA AQUI
```

**`setupProviderMessageListener.ts:118-139`**
```typescript
const mockWbot = {
  id: whatsappId,
  whatsappId,
  provider: "whatsmeow",
  // ... outros campos ...
  // ❌ FALTA: groupMetadata function
} as any;
```

#### Causa Raiz:
- O `mockWbot` criado para compatibilidade com `handleMessage` **não implementa** a função `groupMetadata`
- O código foi escrito para Baileys, que tem `wbot.groupMetadata()` nativo
- WhatsMeow não expõe essa função diretamente, precisa ser implementada via API

#### Impacto:
- ⚠️ **Médio** - Grupos funcionam, mas sem metadados (nome do grupo, participantes, etc.)
- Fallback cria contato com ID do grupo como nome
- Não consegue obter informações completas do grupo

---

### 2. ⚠️ Aviso: `@lid sem senderPn/participantPn válido`

#### Frequência:
- **Alto** - Aparece para contatos que usam Linked Device IDs (@lid)

#### O que são @lid?
- **Linked Device IDs** - Novo formato de identificação do WhatsApp
- Usado quando contatos têm múltiplos dispositivos conectados
- Formato: `{number}@lid` em vez de `{number}@s.whatsapp.net`

#### Fluxo do Problema:
```
1. Mensagem chega com contato usando @lid (ex: 64206137229336@lid)
2. verifyContact detecta @lid no resolvedJid
3. Tenta resolver usando senderPn/participantPn/peerRecipientPn
4. Busca esses campos em: rawMsg?.key?.senderPn || rawMsg?.key?.sender_pn
5. ❌ CAMPOS NÃO EXISTEM no objeto key
6. Mantém @lid original e loga aviso
```

#### Código Envolvido:

**`wbotMessageListener.ts:1474-1504`**
```typescript
if (resolvedJid?.endsWith("@lid")) {
  const senderPn: string | undefined = keyAny.senderPn || keyAny.sender_pn;
  const participantPn: string | undefined = keyAny.participantPn || keyAny.participant_pn;
  const peerRecipientPn: string | undefined = keyAny.peerRecipientPn || keyAny.peer_recipient_pn;
  
  const prefer = [senderPn, participantPn, peerRecipientPn].find(
    v => typeof v === "string" && /@s\.whatsapp\.net$/.test(v)
  );
  
  if (prefer) {
    resolvedJid = prefer; // ✅ Resolve corretamente
  } else {
    // ❌ AVISO: Campos não encontrados
    logger.warn(`@lid sem senderPn/participantPn válido. Mantendo id original: ${resolvedJid}`);
  }
}
```

#### Causa Raiz:
- O `convertMessageToJSON` no Go **não inclui** os campos `senderPn`, `participantPn`, `peerRecipientPn` no objeto `key`
- Esses campos existem no `events.Message` do WhatsMeow, mas não estão sendo extraídos e enviados

#### Código Go Atual (`client.go:402-417`):
```go
result := map[string]interface{}{
    "key": map[string]interface{}{
        "id":         msg.Info.ID,
        "remoteJid":  msg.Info.Chat.String(),
        "fromMe":     msg.Info.IsFromMe,
        "participant": "",
    },
    // ... outros campos ...
}
// ❌ FALTA: senderPn, participantPn, peerRecipientPn
```

#### Impacto:
- ⚠️ **Baixo** - Sistema funciona, mas contatos com @lid não são resolvidos corretamente
- Contatos podem aparecer com IDs estranhos em vez de números normais
- Pode causar problemas de identificação de contatos

---

### 3. ❌ Erro: `Erro ao buscar foto para novo contato {grupo}@s.whatsapp.net`

#### Frequência:
- **Alto** - Aparece após cada tentativa falha de obter metadados de grupo

#### Fluxo do Erro:
```
1. Erro ao obter metadados do grupo (erro #1)
2. Fallback cria contato com ID do grupo: {groupId}@s.whatsapp.net
3. verifyContact é chamado com esse "contato"
4. verifyContact tenta buscar foto usando GetProfilePicUrl
5. GetProfilePicUrl chama WhatsMeow API para buscar foto
6. ❌ ERRO: "item-not-found" ou "Timed Out"
7. Retorna nopicture.png
```

#### Exemplos de Erros:
```
ERROR: Erro ao buscar foto para novo contato 9627951600981453536684@s.whatsapp.net: item-not-found
ERROR: Erro ao buscar foto para novo contato 120363417654554985@s.whatsapp.net: Timed Out
```

#### Causa Raiz:
- Quando não consegue obter metadados do grupo, o código cria um "contato" usando o ID do grupo
- Esse "contato" tem formato `{groupId}@s.whatsapp.net` (formato incorreto para grupos)
- O sistema tenta buscar foto desse "contato" como se fosse um contato individual
- Grupos não têm foto de perfil no mesmo formato que contatos individuais

#### Impacto:
- ⚠️ **Baixo** - Não impede funcionamento, mas gera logs de erro desnecessários
- Grupos aparecem sem foto (usando nopicture.png)
- Tentativas repetidas de buscar foto que sempre falham

---

## 📋 Análise de Dependências

### Dependências Identificadas:

1. **`handleMessage` depende de `wbot.groupMetadata()`**
   - Função escrita para Baileys
   - Espera que `wbot` seja um `WASocket` do Baileys
   - Não funciona com `mockWbot` do WhatsMeow

2. **`verifyContact` depende de campos `senderPn/participantPn`**
   - Esses campos existem no Baileys quando há mensagens de grupos
   - WhatsMeow não está enviando esses campos no JSON

3. **`GetProfilePicUrl` tenta buscar foto de grupos**
   - Não diferencia entre contato individual e grupo
   - Tenta buscar foto mesmo quando é um grupo

---

## 🎯 Problemas por Prioridade

### 🔴 ALTA PRIORIDADE

#### 1. `wbot.groupMetadata is not a function`
- **Impacto:** Grupos funcionam parcialmente (sem metadados)
- **Frequência:** Muito alta (todas as mensagens de grupo)
- **Solução Necessária:** Implementar `groupMetadata` no `mockWbot` ou criar endpoint no WhatsMeow para buscar metadados de grupos

---

### 🟡 MÉDIA PRIORIDADE

#### 2. Campos `senderPn/participantPn` ausentes
- **Impacto:** Contatos @lid não são resolvidos corretamente
- **Frequência:** Alta (quando há contatos com @lid)
- **Solução Necessária:** Adicionar extração desses campos no `convertMessageToJSON` do Go

---

### 🟢 BAIXA PRIORIDADE

#### 3. Tentativas de buscar foto de grupos
- **Impacto:** Logs de erro desnecessários
- **Frequência:** Alta (após cada erro de metadados)
- **Solução Necessária:** Verificar se é grupo antes de tentar buscar foto, ou implementar busca de foto de grupo

---

## 🔍 Análise Técnica Detalhada

### Arquitetura Atual:

```
WhatsApp → WhatsMeow (Go) → WebSocket → Backend (TypeScript)
                                    ↓
                            setupProviderMessageListener
                                    ↓
                            Cria mockWbot (sem groupMetadata)
                                    ↓
                            handleMessage (espera Baileys wbot)
                                    ↓
                            getGroupMetadata (chama wbot.groupMetadata)
                                    ↓
                            ❌ ERRO: função não existe
```

### O que funciona:
- ✅ Mensagens de grupos são recebidas
- ✅ Mensagens são salvas no banco
- ✅ Tickets são criados para grupos
- ✅ Sistema continua funcionando apesar dos erros

### O que não funciona:
- ❌ Metadados de grupos (nome, participantes, etc.)
- ❌ Resolução de contatos @lid
- ✅ Fotos de grupos (usa nopicture.png, que é aceitável)

---

## 📊 Estatísticas dos Erros (Baseado nos Logs)

| Tipo de Erro | Frequência | Severidade | Impacto no Funcionamento |
|--------------|------------|------------|--------------------------|
| `wbot.groupMetadata is not a function` | Muito Alta | Média | Parcial - grupos funcionam sem metadados |
| `@lid sem senderPn/participantPn válido` | Alta | Baixa | Baixo - contatos funcionam com IDs estranhos |
| `Erro ao buscar foto para grupo` | Alta | Baixa | Mínimo - grupos aparecem sem foto |

---

## 🎯 Conclusão da Análise

### Status Geral: ⚠️ **FUNCIONANDO COM LIMITAÇÕES**

O sistema está **operacional** e **processando mensagens de grupos corretamente**, mas com **limitações funcionais**:

1. **Grupos funcionam, mas sem metadados completos**
   - Nome do grupo pode não aparecer corretamente
   - Participantes não são listados
   - Informações do grupo são limitadas

2. **Contatos @lid não são resolvidos**
   - Aparecem com IDs estranhos
   - Não afeta funcionalidade principal, mas prejudica identificação

3. **Fotos de grupos não são carregadas**
   - Sempre usam nopicture.png
   - Não é crítico, mas gera logs de erro

### Recomendações:

1. **Implementar `groupMetadata` no mockWbot** (ALTA)
   - Criar endpoint no WhatsMeow para buscar metadados de grupos
   - Implementar função no mockWbot que chama esse endpoint

2. **Adicionar campos senderPn/participantPn no Go** (MÉDIA)
   - Extrair esses campos do `events.Message` do WhatsMeow
   - Incluir no objeto `key` do JSON enviado

3. **Melhorar tratamento de grupos** (BAIXA)
   - Verificar se é grupo antes de tentar buscar foto
   - Implementar busca de foto de grupo (se necessário)

---

**Análise realizada em:** 27/11/2025 16:10

