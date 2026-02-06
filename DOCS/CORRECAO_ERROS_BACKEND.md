# Correção de Erros do Backend

## Data: 06/02/2026

## Resumo
Correções implementadas para resolver erros no backend relacionados a processamento de mensagens e metadados de grupo.

---

## 1. ERRO: Tentativa de buscar metadados de grupo para contatos individuais

### Problema Identificado
```
ERROR: Falha ao buscar metadados do grupo 557592314744@s.whatsapp.net (tentativa 1/5): Timed Out
ERROR: Não foi possível obter metadados do grupo após várias tentativas (557592314744@s.whatsapp.net): Timed Out
ERROR: Álbum: falha ao obter metadados do grupo; usando fallback. Err: Timed Out
```

**Análise**:
- O número `557592314744@s.whatsapp.net` tem sufixo `@s.whatsapp.net` = **contato individual**
- Grupos usam sufixo `@g.us`
- O código estava tentando buscar metadados de grupo para um contato individual
- Isso causava timeout e múltiplas tentativas desnecessárias

### Arquivo Afetado
`backend/src/services/WbotServices/wbotMessageListener.ts` (linha ~4945)

### Causa Raiz
No processamento de álbuns (múltiplas mídias), o código tentava buscar metadados de grupo **sem verificar se era realmente um grupo**.

```typescript
// ❌ ANTES
try {
  const participantContactData = await getContactMessage(msg, wbot);
  
  let groupContactForTicket: Contact | undefined = undefined;
  try {
    // Tenta buscar metadados de grupo SEM verificar se é grupo
    const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
    // ...
  } catch (groupErr) {
    logger.error(`Álbum: falha ao obter metadados do grupo; usando fallback. Err: ${groupErr?.message || groupErr}`);
    // ...
  }
}
```

### Solução Implementada
Adicionar verificação se o JID é realmente de um grupo antes de tentar buscar metadados:

```typescript
// ✅ DEPOIS
try {
  const participantContactData = await getContactMessage(msg, wbot);
  
  let groupContactForTicket: Contact | undefined = undefined;
  
  // CORREÇÃO: Só tentar buscar metadados se for realmente um grupo
  const isGroup = msg.key.remoteJid?.includes("@g.us");
  
  if (isGroup) {
    try {
      const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
      const msgGroupContact = {
        id: grupoMeta.id,
        name: grupoMeta.subject
      };
      groupContactForTicket = await verifyContact(
        msgGroupContact,
        wbot,
        companyId,
        false,
        msg
      );
    } catch (groupErr) {
      logger.error(
        `Álbum: falha ao obter metadados do grupo; usando fallback. Err: ${
          groupErr?.message || groupErr
        }`
      );
      const groupId = msg.key.remoteJid;
      const msgGroupContact = {
        id: groupId,
        name: groupId.split("@")[0]
      };
      groupContactForTicket = await verifyContact(
        msgGroupContact,
        wbot,
        companyId,
        false,
        msg
      );
    }
  }
}
```

### Benefícios
- ✅ Elimina tentativas desnecessárias de buscar metadados de grupo para contatos individuais
- ✅ Reduz timeouts e erros nos logs
- ✅ Melhora performance ao evitar 5 tentativas de retry para cada álbum de contato individual
- ✅ Reduz carga no WhatsApp API

---

## 2. ERRO: Logs de erro sem informações suficientes

### Problema Identificado
```
ERROR: Erro ao processar mensagem com ticket 1604:
ERROR: Erro ao processar mensagem com ticket 1604:
ERROR: Erro ao processar mensagem com ticket 1604:
... (17 vezes)
```

**Análise**:
- Erro repetido 17 vezes sem detalhes do que causou o erro
- Log só mostrava `err.message` sem contexto adicional
- Impossível debugar sem saber:
  - Qual mensagem causou o erro
  - Qual tipo de mídia
  - Stack trace do erro
  - Se tinha mídia ou não

### Arquivo Afetado
`backend/src/services/RabbitMQService/RabbitMQService.ts` (linha ~954)

### Causa Raiz
Log de erro muito simplificado:

```typescript
// ❌ ANTES
} catch (err) {
  Sentry.captureException(err);
  logger.error(
    `Erro ao processar mensagem com ticket ${ticket.id}:`,
    err.message  // ❌ Só mostra a mensagem, sem contexto
  );
}
```

### Solução Implementada
Adicionar contexto completo ao log de erro:

```typescript
// ✅ DEPOIS
} catch (err) {
  Sentry.captureException(err);
  logger.error(
    `Erro ao processar mensagem com ticket ${ticket.id}:`,
    {
      error: err.message,
      stack: err.stack,                          // Stack trace completo
      messageId: messageData.messageId || messageData.id,  // ID da mensagem
      ticketId: ticket.id,                       // ID do ticket
      companyId: messageData.companyId,          // ID da empresa
      hasMedia: !!messageData.mediaUrl,          // Se tem mídia
      mediaType: messageData.mediaType           // Tipo de mídia
    }
  );
}
```

### Benefícios
- ✅ Logs com contexto completo para debugging
- ✅ Stack trace permite identificar exatamente onde o erro ocorreu
- ✅ Informações sobre mídia ajudam a identificar problemas de download/upload
- ✅ Facilita reprodução e correção de bugs em produção

---

## 3. PADRÕES DE IDENTIFICAÇÃO DE GRUPOS

### Documentação
Para referência futura, aqui estão os padrões de JID do WhatsApp:

| Tipo | Sufixo | Exemplo |
|------|--------|---------|
| Contato Individual | `@s.whatsapp.net` | `5511999999999@s.whatsapp.net` |
| Grupo | `@g.us` | `120363404845642390@g.us` |
| Broadcast | `@broadcast` | `status@broadcast` |
| LID (Linked Device) | `@lid` | `0:123456789@lid` |

### Função Helper Recomendada
Para evitar erros futuros, considere criar uma função helper:

```typescript
// utils/whatsapp.ts
export function isGroupJid(jid: string): boolean {
  return jid?.includes("@g.us") || false;
}

export function isIndividualJid(jid: string): boolean {
  return jid?.includes("@s.whatsapp.net") || false;
}

export function isBroadcastJid(jid: string): boolean {
  return jid?.includes("@broadcast") || false;
}

export function isLidJid(jid: string): boolean {
  return jid?.includes("@lid") || false;
}
```

**Uso**:
```typescript
import { isGroupJid } from "../../utils/whatsapp";

if (isGroupJid(msg.key.remoteJid)) {
  const grupoMeta = await getGroupMetadata(wbot, msg.key.remoteJid);
  // ...
}
```

---

## IMPACTO DAS CORREÇÕES

### Antes
- ❌ Múltiplos timeouts tentando buscar metadados de grupo para contatos individuais
- ❌ 5 tentativas de retry para cada álbum de contato individual (25+ segundos de atraso)
- ❌ Logs de erro sem contexto suficiente para debugging
- ❌ Impossível identificar causa raiz de erros em produção

### Depois
- ✅ Sem tentativas desnecessárias de buscar metadados de grupo
- ✅ Processamento mais rápido de álbuns de contatos individuais
- ✅ Logs detalhados com stack trace e contexto completo
- ✅ Debugging facilitado em produção

---

## TESTES RECOMENDADOS

### Teste 1: Álbum de Contato Individual
1. Enviar múltiplas imagens/vídeos para um contato individual
2. Verificar logs - não deve haver erros de "metadados do grupo"
3. Verificar que álbum é processado corretamente

### Teste 2: Álbum de Grupo
1. Enviar múltiplas imagens/vídeos em um grupo
2. Verificar que metadados do grupo são buscados corretamente
3. Verificar que participante é identificado corretamente

### Teste 3: Erro de Processamento
1. Simular erro no processamento de mensagem
2. Verificar que log contém todas as informações necessárias:
   - Stack trace
   - Message ID
   - Ticket ID
   - Company ID
   - Media info

---

## MELHORIAS FUTURAS RECOMENDADAS

### 1. Validação de JID
- [ ] Criar funções helper para validação de JID
- [ ] Adicionar validação em todas as funções que processam JID
- [ ] Adicionar testes unitários para validação de JID

### 2. Tratamento de Erros
- [ ] Implementar retry logic com backoff exponencial
- [ ] Adicionar circuit breaker para evitar sobrecarga
- [ ] Implementar dead letter queue para mensagens que falharam múltiplas vezes

### 3. Monitoramento
- [ ] Adicionar métricas de performance (tempo de processamento)
- [ ] Adicionar alertas para erros repetidos
- [ ] Implementar dashboard de monitoramento em tempo real

### 4. Otimizações
- [ ] Cache de metadados de grupo com TTL configurável
- [ ] Batch processing de mensagens para reduzir overhead
- [ ] Implementar rate limiting para evitar sobrecarga do WhatsApp API

---

## CONCLUSÃO

As correções implementadas resolvem dois problemas críticos:
1. Tentativas desnecessárias de buscar metadados de grupo para contatos individuais
2. Logs de erro sem contexto suficiente para debugging

Ambas as correções são **backwards compatible** e melhoram significativamente a performance e observabilidade do sistema.
