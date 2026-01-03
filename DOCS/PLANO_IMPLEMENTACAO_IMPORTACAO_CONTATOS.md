# 📋 Plano de Implementação - Importação de Contatos via Planilha

## 🎯 Objetivo
Otimizar o processo de importação de contatos via planilha (ContactList) implementando processamento assíncrono, bulk operations e validação inteligente de números WhatsApp.

---

## 📦 Pré-requisitos

### Tecnologias Utilizadas (Já Existentes)
- ✅ **RabbitMQ** - Já configurado e funcionando com múltiplas filas
- ✅ **Dragonfly** - Já configurado (compatível com Redis) para cache
- ✅ **ioredis** - Já instalado (v5.4.1)
- ✅ **Socket.IO** - Já configurado para feedback em tempo real
- ✅ **Fila Maintenance** - Já processa tarefas em background

### ⚠️ Decisão Arquitetural: RabbitMQ vs BullMQ

**Escolha: Usar RabbitMQ existente** (não instalar BullMQ)

| Aspecto | BullMQ (Descartado) | RabbitMQ (Escolhido) |
|---------|---------------------|----------------------|
| Nova dependência | ❌ Precisa instalar | ✅ Já existe |
| Curva de aprendizado | ⚠️ Nova biblioteca | ✅ Padrão já conhecido |
| Código novo | ~8-10 arquivos | ~2-3 arquivos |
| Integração | Precisa configurar | Basta adicionar tipo |
| Tempo de implementação | ~2-3 semanas | ~3-4 dias |

**Justificativa:**
- O sistema já possui infraestrutura robusta de RabbitMQ
- A fila `maintenance` já processa tarefas pesadas (ex: `deleteAllContacts`)
- Padrão producer/consumer já estabelecido e testado
- Menos risco e manutenção mais fácil

---

## 🏗️ Arquitetura Atual

### Infraestrutura RabbitMQ Existente

```
backend/src/rabbitmq/
├── connection.ts                    # Conexão com RabbitMQ
├── index.ts                         # Inicializador
├── consumers/
│   ├── maintenanceConsumer.ts       # ← Vamos usar esta fila
│   ├── incomingConsumer.ts
│   ├── outgoingConsumer.ts
│   ├── campaignConsumer.ts
│   └── ...
└── producers/
    └── messageProducer.ts           # publishMessage()
```

### Fluxo Atual (Problema)
```
1. Upload arquivo
   ↓
2. Controller processa SÍNCRONAMENTE
   ↓
3. Loop sequencial (findOrCreate por contato)
   ↓
4. Validação WhatsApp um a um
   ↓
5. Timeout em arquivos grandes ❌
```

### Fluxo Novo (Solução)
```
1. Upload arquivo
   ↓
2. Controller envia para fila RabbitMQ
   ↓
3. Retorna imediatamente ao frontend
   ↓
4. Consumer processa em background:
   - Bulk insert (500 por lote)
   - Validação em batch
   - Feedback via Socket.IO
   ↓
5. Sem timeout, escalável ✅
```

---

## 🗂️ Estrutura de Tarefas

### **FASE 1: Processamento Assíncrono via RabbitMQ**

#### Task 1.1: Adicionar Tipo "contactImport" no RabbitMQService
**Prioridade:** 🔴 Alta  
**Estimativa:** 30 minutos

**Ações:**
1. Modificar `RabbitMQService.processMaintenanceMessage()`:
   ```typescript
   if (messageData.maintenanceType === "contactImport") {
     await this.processContactImport(messageData);
   }
   ```

2. Definir interface para dados de importação:
   ```typescript
   interface ContactImportData extends MessageData {
     maintenanceType: "contactImport";
     contactListId: number;
     companyId: number;
     userId: number;
     filePath: string;
     fileName: string;
     options: {
       validateNumbers: boolean;
       batchSize: number;
     };
   }
   ```

**Arquivos a Modificar:**
- `backend/src/services/RabbitMQService/RabbitMQService.ts`

---

#### Task 1.2: Criar Método processContactImport no RabbitMQService
**Prioridade:** 🔴 Alta  
**Estimativa:** 2 horas

**Ações:**
1. Criar método `processContactImport()` no RabbitMQService:
   - Ler arquivo Excel do caminho recebido
   - Parsear e validar dados
   - Chamar serviço de importação otimizado
   - Emitir progresso via Socket.IO
   - Tratar erros e emitir feedback

2. Seguir padrão existente de `processDeleteAllContacts()`:
   - Emitir evento "started"
   - Processar em lotes
   - Emitir evento "completed" ou "error"

**Código base:**
```typescript
private async processContactImport(messageData: MessageData): Promise<void> {
  const io = getIO();
  const { companyId, contactListId, filePath, options } = messageData;

  try {
    io.of(String(companyId)).emit(`company-${companyId}-contactList-import`, {
      action: "started",
      contactListId,
      timestamp: new Date()
    });

    const result = await ImportContactsAsync({
      contactListId,
      companyId,
      filePath,
      options,
      onProgress: (progress) => {
        io.of(String(companyId)).emit(`company-${companyId}-contactList-import`, {
          action: "progress",
          contactListId,
          ...progress
        });
      }
    });

    io.of(String(companyId)).emit(`company-${companyId}-contactList-import`, {
      action: "completed",
      contactListId,
      ...result
    });
  } catch (error) {
    io.of(String(companyId)).emit(`company-${companyId}-contactList-import`, {
      action: "error",
      contactListId,
      error: error.message
    });
  }
}
```

**Arquivos a Modificar:**
- `backend/src/services/RabbitMQService/RabbitMQService.ts`

---

#### Task 1.3: Criar Serviço ImportContactsAsync
**Prioridade:** 🔴 Alta  
**Estimativa:** 3 horas

**Ações:**
1. Criar novo serviço otimizado:
   - Leitura de arquivo Excel
   - Parsing de dados com validação prévia
   - Bulk insert com `bulkCreate`
   - Validação de números em lotes (opcional)
   - Callback de progresso

2. Implementar bulk insert:
   ```typescript
   // Ao invés de:
   for (const contact of contacts) {
     await ContactListItem.findOrCreate({ where: {...}, defaults: contact });
   }
   
   // Usar:
   await ContactListItem.bulkCreate(contactsBatch, {
     updateOnDuplicate: ['name', 'email', 'updatedAt'],
     ignoreDuplicates: false
   });
   ```

3. Processar em chunks de 500 contatos

**Arquivos a Criar:**
- `backend/src/services/ContactListService/ImportContactsAsync.ts`

**Interface do serviço:**
```typescript
interface ImportContactsAsyncParams {
  contactListId: number;
  companyId: number;
  filePath: string;
  options: {
    validateNumbers: boolean;
    batchSize: number;
  };
  onProgress: (progress: ImportProgress) => void;
}

interface ImportProgress {
  processed: number;
  total: number;
  validCount: number;
  invalidCount: number;
  progress: number;
  message: string;
}

interface ImportResult {
  totalProcessed: number;
  validCount: number;
  invalidCount: number;
  duration: number;
}
```

---

#### Task 1.4: Refatorar ContactListController.upload
**Prioridade:** 🔴 Alta  
**Estimativa:** 1 hora

**Ações:**
1. Modificar método `upload` para usar fila:
   ```typescript
   export const upload = async (req: Request, res: Response) => {
     const files = req.files as Express.Multer.File[];
     const file = head(files);
     const { id } = req.params;
     const { companyId, id: userId } = req.user;

     // Emitir evento inicial
     const io = getIO();
     io.of(String(companyId)).emit(`contactList-import`, {
       action: "queued",
       contactListId: +id,
       message: "Importação adicionada à fila",
       timestamp: new Date().getTime()
     });

     // Publicar na fila RabbitMQ
     await publishMessage("maintenance", {
       maintenanceType: "contactImport",
       companyId,
       userId,
       contactListId: +id,
       filePath: file.path,
       fileName: file.originalname,
       options: {
         validateNumbers: true,
         batchSize: 500
       },
       timestamp: new Date()
     });

     return res.status(202).json({
       status: "queued",
       message: "Importação iniciada em segundo plano",
       contactListId: +id
     });
   };
   ```

2. Retornar status 202 (Accepted) ao invés de aguardar processamento

**Arquivos a Modificar:**
- `backend/src/controllers/ContactListController.ts`

---

### **FASE 2: Otimizações de Performance**

#### Task 2.1: Migrar Cache de Validação para Dragonfly
**Prioridade:** 🟡 Média  
**Estimativa:** 2 horas

**Ações:**
1. Modificar `CheckNumber.ts`:
   - Substituir `Map` em memória por cache Redis/Dragonfly
   - Usar `redisClient` existente
   - TTL de 30 minutos (configurável)

2. Estrutura de cache:
   ```typescript
   // Chave: contact:check:{normalizedNumber}:{companyId}
   // Valor: { exists: boolean, jid: string, timestamp: number }
   // TTL: 30 minutos
   
   const cacheKey = `contact:check:${normalizedNumber}:${companyId}`;
   const cached = await redisClient.get(cacheKey);
   
   if (cached) {
     const data = JSON.parse(cached);
     return data.exists ? data.jid.split("@")[0] : throw new AppError(...);
   }
   
   // ... validar no WhatsApp ...
   
   await redisClient.setex(cacheKey, 1800, JSON.stringify({
     exists: true,
     jid: result.jid,
     timestamp: Date.now()
   }));
   ```

**Vantagens:**
- Cache persiste entre reinicializações
- Compartilhado entre múltiplas instâncias
- Reduz chamadas ao WhatsApp

**Arquivos a Modificar:**
- `backend/src/services/WbotServices/CheckNumber.ts`

---

#### Task 2.2: Implementar Validação em Lote (Opcional)
**Prioridade:** 🟢 Baixa  
**Estimativa:** 2-3 horas

**Ações:**
1. Criar serviço `CheckNumbersBatch.ts`:
   - Verificar múltiplos números de uma vez
   - Usar cache para evitar revalidação
   - Rate limiting adaptativo

2. Otimizar uso de cache:
   - Antes de validar, buscar todos do cache
   - Validar apenas os que não estão em cache
   - Salvar resultados em lote

**Arquivos a Criar:**
- `backend/src/services/WbotServices/CheckNumbersBatch.ts`

---

#### Task 2.3: Melhorar Feedback via Socket.IO
**Prioridade:** 🟡 Média  
**Estimativa:** 1 hora

**Ações:**
1. Adicionar estimativa de tempo:
   - Calcular baseado em velocidade de processamento
   - Atualizar estimativa dinamicamente

2. Melhorar granularidade de eventos:
   - Emitir a cada 1% de progresso
   - Incluir contatos/segundo processados
   - Últimos contatos processados

3. Estrutura de evento melhorada:
   ```typescript
   {
     action: "progress",
     contactListId: number,
     processed: number,
     total: number,
     validCount: number,
     invalidCount: number,
     progress: number,           // 0-100
     speed: number,              // contatos/segundo
     estimatedTimeRemaining: number, // segundos
     lastContacts: [{ name, number, isValid }],
     timestamp: number
   }
   ```

**Arquivos a Modificar:**
- `backend/src/services/ContactListService/ImportContactsAsync.ts`

---

### **FASE 3: Melhorias Adicionais (Opcional)**

#### Task 3.1: Validação Prévia de Dados
**Prioridade:** 🟢 Baixa  
**Estimativa:** 1-2 horas

**Ações:**
1. Criar endpoint de preview:
   - `POST /contact-lists/:id/import/preview`
   - Validar formato de números
   - Detectar duplicatas no arquivo
   - Retornar estatísticas sem importar

2. Retornar:
   ```typescript
   {
     totalRows: number,
     validRows: number,
     invalidRows: number,
     duplicates: number,
     errors: [{ row: number, field: string, error: string }]
   }
   ```

**Arquivos a Criar:**
- `backend/src/services/ContactListService/ValidateImportFile.ts`

---

#### Task 3.2: Suporte a Cancelamento
**Prioridade:** 🟢 Baixa  
**Estimativa:** 1-2 horas

**Ações:**
1. Adicionar flag de cancelamento no Dragonfly:
   - Chave: `import:cancel:{contactListId}`
   - Verificar periodicamente durante processamento

2. Criar endpoint:
   - `POST /contact-lists/:id/import/cancel`
   - Define flag no Redis
   - Job verifica e para processamento

**Arquivos a Modificar:**
- `backend/src/services/ContactListService/ImportContactsAsync.ts`
- `backend/src/controllers/ContactListController.ts`

---

#### Task 3.3: Histórico de Importações (Opcional)
**Prioridade:** 🟢 Baixa  
**Estimativa:** 2-3 horas

**Ações:**
1. Criar tabela `ContactImportHistory`:
   - id, contactListId, companyId, userId
   - status, totalContacts, processedContacts
   - validContacts, invalidContacts
   - startedAt, completedAt, errorMessage

2. Criar endpoints:
   - `GET /contact-lists/:id/imports` - Lista histórico
   - `GET /contact-lists/:id/import/:importId` - Detalhes

**Arquivos a Criar:**
- Migration para tabela
- `backend/src/models/ContactImportHistory.ts`

---

## 📊 Ordem de Implementação Recomendada

### Sprint 1 (Crítico - 3-4 dias)

| # | Task | Estimativa | Prioridade |
|---|------|------------|------------|
| 1 | Task 1.1: Adicionar tipo "contactImport" | 30 min | 🔴 Alta |
| 2 | Task 1.2: Criar processContactImport | 2h | 🔴 Alta |
| 3 | Task 1.3: Criar ImportContactsAsync | 3h | 🔴 Alta |
| 4 | Task 1.4: Refatorar controller | 1h | 🔴 Alta |

**Resultado:** Importação assíncrona funcionando com bulk insert

### Sprint 2 (Importante - 2 dias)

| # | Task | Estimativa | Prioridade |
|---|------|------------|------------|
| 5 | Task 2.1: Cache no Dragonfly | 2h | 🟡 Média |
| 6 | Task 2.3: Melhorar feedback | 1h | 🟡 Média |

**Resultado:** Cache distribuído + feedback melhorado

### Sprint 3 (Opcional - conforme necessidade)

| # | Task | Estimativa | Prioridade |
|---|------|------------|------------|
| 7 | Task 2.2: Validação em lote | 2-3h | 🟢 Baixa |
| 8 | Task 3.1: Validação prévia | 1-2h | 🟢 Baixa |
| 9 | Task 3.2: Cancelamento | 1-2h | 🟢 Baixa |
| 10 | Task 3.3: Histórico | 2-3h | 🟢 Baixa |

---

## 🔧 Detalhes Técnicos

### Estrutura de Mensagem RabbitMQ

```typescript
// Publicar na fila maintenance
await publishMessage("maintenance", {
  maintenanceType: "contactImport",
  companyId: number,
  userId: number,
  contactListId: number,
  filePath: string,           // Caminho do arquivo no servidor
  fileName: string,           // Nome original do arquivo
  options: {
    validateNumbers: boolean, // Validar no WhatsApp
    batchSize: number         // Tamanho do lote (padrão: 500)
  },
  timestamp: Date
});
```

### Eventos Socket.IO

```typescript
// Eventos emitidos durante importação
socket.on(`company-${companyId}-contactList-import`, (data) => {
  switch (data.action) {
    case "queued":    // Adicionado à fila
    case "started":   // Processamento iniciado
    case "progress":  // Atualização de progresso
    case "completed": // Finalizado com sucesso
    case "error":     // Erro durante processamento
  }
});
```

### Bulk Insert Otimizado

```typescript
// Processar em chunks de 500
const BATCH_SIZE = 500;

for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
  const batch = contacts.slice(i, i + BATCH_SIZE);
  
  await ContactListItem.bulkCreate(batch, {
    updateOnDuplicate: ['name', 'email', 'updatedAt'],
    ignoreDuplicates: false,
    validate: true
  });
  
  // Emitir progresso
  onProgress({
    processed: Math.min(i + BATCH_SIZE, contacts.length),
    total: contacts.length,
    progress: Math.round(((i + BATCH_SIZE) / contacts.length) * 100)
  });
}
```

---

## 📈 Métricas de Sucesso

### Performance Esperada

| Cenário | Antes | Depois |
|---------|-------|--------|
| Salvar 1000 contatos | ~10 min | ~10 seg |
| Salvar 10000 contatos | Timeout ❌ | ~2 min |
| Com validação WhatsApp | ~1-2 cont/s | ~20-50 cont/s |
| Sem validação | ~5 cont/s | ~500-1000 cont/s |

### Melhorias

- ✅ Processamento assíncrono (sem timeout)
- ✅ Bulk insert (50-100x mais rápido)
- ✅ Feedback em tempo real mantido
- ✅ Cache distribuído (Dragonfly)
- ✅ Zero novas dependências
- ✅ Padrão consistente com sistema existente

---

## 🧪 Testes Necessários

### Testes Manuais

1. **Importação pequena (100 contatos)**
   - Verificar se processa corretamente
   - Verificar feedback no frontend

2. **Importação grande (10.000 contatos)**
   - Verificar se não dá timeout
   - Verificar progresso em tempo real

3. **Importação com validação**
   - Verificar cache funcionando
   - Verificar rate limiting

4. **Cenários de erro**
   - Arquivo inválido
   - Campos obrigatórios faltando
   - Conexão WhatsApp perdida

### Testes de Regressão

- Frontend continua funcionando normalmente
- Eventos Socket.IO compatíveis
- Outras funcionalidades não afetadas

---

## 📝 Notas Importantes

1. **Compatibilidade:** Manter compatibilidade com código existente durante transição
2. **Rollback:** Manter versão antiga disponível para rollback se necessário
3. **Monitoramento:** Adicionar logs detalhados para debugging
4. **RabbitMQ UI:** Usar interface de gerenciamento para monitorar fila
5. **Arquivo temporário:** Limpar arquivo após processamento

---

## 🚀 Próximos Passos

1. ✅ Revisar e aprovar plano
2. Começar implementação pela Task 1.1
3. Testar incrementalmente cada fase
4. Deploy gradual

---

## 📁 Resumo de Arquivos

### Arquivos a MODIFICAR:

| Arquivo | Mudança |
|---------|---------|
| `RabbitMQService.ts` | Adicionar `processContactImport()` |
| `ContactListController.ts` | Usar `publishMessage()` ao invés de processar síncrono |
| `CheckNumber.ts` | Migrar cache para Dragonfly |

### Arquivos a CRIAR:

| Arquivo | Descrição |
|---------|-----------|
| `ImportContactsAsync.ts` | Serviço de importação otimizado |
| `CheckNumbersBatch.ts` | Validação em lote (opcional) |
| `ValidateImportFile.ts` | Validação prévia (opcional) |

### Arquivos NÃO necessários (diferente do plano original):

- ~~`config/queue.ts`~~ — Usar RabbitMQ existente
- ~~`queues/contactImportQueue.ts`~~ — Usar fila maintenance
- ~~`jobs/ContactImportJob.ts`~~ — Usar RabbitMQService

---

**Última atualização:** 2025-01-02  
**Versão do Plano:** 2.0 (Simplificado - RabbitMQ)
