# 🧪 GUIA COMPLETO DE TESTES - FLOWBUILDER

## ✅ TESTE 1: FLUXO BÁSICO (JÁ TESTADO) ✅

**Status:** ✅ Funcionando (conforme logs)

**O que foi validado:**
- ✅ FlowBuilder executou com sucesso
- ✅ Logs aparecem corretamente
- ✅ Cleanup job está rodando
- ✅ Mensagem foi enviada corretamente

---

## 🧪 TESTE 2: PRIMEIRA MENSAGEM vs MENSAGEM SUBSEQUENTE

### Objetivo
Validar que `isFirstMessage` está sendo calculado corretamente.

### Passos
1. **Criar contato NOVO** (número que nunca enviou mensagem)
2. **Enviar primeira mensagem**
3. **Verificar logs:**
   ```bash
   grep "\[FLOWBUILDER\] Tentando executar" logs/app.log | tail -1
   ```
   Deve mostrar: `isFirstMessage: true`, `messageCount: 1`

4. **Enviar segunda mensagem** (do mesmo contato)
5. **Verificar logs:**
   ```bash
   grep "\[FLOWBUILDER\] Tentando executar" logs/app.log | tail -1
   ```
   Deve mostrar: `isFirstMessage: false`, `messageCount: 2`

### Resultado Esperado
- ✅ Primeira mensagem: `isFirstMessage: true`
- ✅ Segunda mensagem: `isFirstMessage: false`
- ✅ Fluxo de boas-vindas executa apenas na primeira mensagem (se configurado)

---

## 🧪 TESTE 3: FLUXO DE BOAS-VINDAS CONFIGURADO

### Objetivo
Validar que fluxo de boas-vindas executa quando configurado.

### Passos
1. **Configurar fluxo de boas-vindas** na conexão WhatsApp
2. **Criar contato novo** e enviar primeira mensagem
3. **Verificar logs:**
   ```bash
   grep "Using welcome flow" logs/app.log | tail -1
   ```
   Deve mostrar: `reason: "welcome_flow_configured"`

4. **Verificar que fluxo executou:**
   ```bash
   grep "FlowBuilder executado com sucesso" logs/app.log | tail -1
   ```

### Resultado Esperado
- ✅ Log mostra: `Using welcome flow X (nome) from connection Y`
- ✅ Fluxo executa corretamente
- ✅ Mensagens do fluxo são enviadas

---

## 🧪 TESTE 4: FLUXO DE BOAS-VINDAS NÃO CONFIGURADO (FALLBACK)

### Objetivo
Validar que fallback para GetActiveFlowService funciona.

### Passos
1. **Remover/desmarcar** fluxo de boas-vindas da conexão
2. **Criar contato novo** e enviar primeira mensagem
3. **Verificar logs:**
   ```bash
   grep "No welcome flow configured" logs/app.log | tail -1
   grep "Found flow.*via GetActiveFlowService" logs/app.log | tail -1
   ```
   Deve mostrar: `reason: "no_welcome_flow_configured"` e depois `reason: "fallback_trigger_match"`

### Resultado Esperado
- ✅ Log mostra: `No welcome flow configured - fallback allowed`
- ✅ GetActiveFlowService encontra fluxo por triggers (se houver)
- ✅ Fluxo executa via fallback

---

## 🧪 TESTE 5: PRIORIDADE SOBRE INTEGRAÇÕES

### Objetivo
Validar que FlowBuilder tem prioridade sobre Dialogflow/Typebot.

### Passos
1. **Configurar integração** (Dialogflow ou Typebot) na conexão
2. **Configurar fluxo de boas-vindas** na mesma conexão
3. **Criar contato novo** e enviar primeira mensagem
4. **Verificar logs:**
   ```bash
   grep "\[FLOWBUILDER\]" logs/app.log | tail -5
   grep "\[INTEGRATION\]" logs/app.log | tail -5
   ```

### Resultado Esperado
- ✅ FlowBuilder executa PRIMEIRO
- ✅ Log mostra: `FlowBuilder executado com sucesso - pulando outras integrações`
- ✅ Integrações NÃO executam (não devem aparecer logs de `[INTEGRATION]`)

---

## 🧪 TESTE 6: BLOQUEIOS (CONDIÇÕES QUE IMPEDEM EXECUÇÃO)

### Objetivo
Validar que bloqueios são logados corretamente.

### Cenários a Testar

#### 6.1 Ticket Fechado
1. Fechar ticket manualmente
2. Enviar mensagem para esse ticket
3. Verificar logs:
   ```bash
   grep "\[FLOW_GATE\]" logs/app.log | grep "status_closed" | tail -1
   ```

#### 6.2 Ticket com Atendente
1. Atribuir atendente a um ticket
2. Enviar mensagem para esse ticket
3. Verificar logs:
   ```bash
   grep "\[shouldExecuteFlow\]" logs/app.log | grep "has_user" | tail -1
   ```

#### 6.3 Flow Stopped
1. Parar fluxo permanentemente para um ticket (se houver essa funcionalidade)
2. Enviar mensagem
3. Verificar logs:
   ```bash
   grep "flow_stopped" logs/app.log | tail -1
   ```

### Resultado Esperado
- ✅ Cada bloqueio aparece nos logs com motivo claro
- ✅ Logs estruturados com todos os dados necessários

---

## 🧪 TESTE 7: CACHE REDIS

### Objetivo
Validar que cache está funcionando e invalidando corretamente.

### Passos
1. **Primeira chamada** (sem cache):
   - Enviar mensagem de contato novo
   - Verificar logs:
     ```bash
     grep "Cached.*active flows" logs/app.log | tail -1
     ```
   - Deve mostrar: `cacheSet: true`

2. **Segunda chamada** (com cache):
   - Enviar outra mensagem (pode ser de outro contato da mesma empresa)
   - Verificar logs:
     ```bash
     grep "Cache hit for company" logs/app.log | tail -1
     ```
   - Deve mostrar: `cacheHit: true`

3. **Invalidar cache**:
   - Criar ou atualizar um fluxo
   - Verificar logs:
     ```bash
     grep "Cache invalidated" logs/app.log | tail -1
     ```

4. **Próxima chamada** (cache invalidado):
   - Enviar mensagem
   - Deve buscar do banco novamente e recachear

### Resultado Esperado
- ✅ Primeira chamada: busca do banco e cacheia
- ✅ Segunda chamada: usa cache (mais rápido)
- ✅ Após invalidação: busca do banco novamente

---

## 🧪 TESTE 8: MUTEX (RACE CONDITION)

### Objetivo
Validar que mutex previne execuções simultâneas.

### Passos
1. **Criar fluxo com node de Input** (que pausa execução)
2. **Enviar mensagem** que ativa o fluxo
3. **Enviar 2 mensagens simultâneas** (ou quase simultâneas) para o mesmo ticket
4. **Verificar logs:**
   ```bash
   grep "\[FlowExecutionLock\]" logs/app.log | tail -10
   ```

### Resultado Esperado
- ✅ Log mostra: `Lock acquired for ticket X`
- ✅ Apenas uma execução acontece
- ✅ Segunda tentativa aguarda ou falha graciosamente
- ✅ Log mostra: `Lock released`

**Nota:** Este teste é difícil de reproduzir manualmente. Pode ser testado com script ou em produção com tráfego real.

---

## 🧪 TESTE 9: CLEANUP JOB

### Objetivo
Validar que cleanup job está funcionando.

### Passos
1. **Aguardar 1 hora** (ou ajustar cron para teste)
2. **Verificar logs:**
   ```bash
   grep "\[FlowExecutionCleanupJob\]" logs/app.log | tail -5
   ```

### Resultado Esperado
- ✅ Job roda a cada hora
- ✅ Log mostra: `Cleanup completed: X executions cleaned`
- ✅ Execuções antigas são limpas

**Nota:** Para testar mais rápido, pode ajustar o cron no `server.ts` temporariamente.

---

## 🧪 TESTE 10: FLUXO DE NÃO ENTENDIMENTO

### Objetivo
Validar que fluxo de "não entendimento" executa quando chatbot antigo não encontra resposta.

### Passos
1. **Configurar fluxo de não entendimento** na conexão
2. **Configurar chatbot antigo** com menu de opções (1, 2, 3)
3. **Enviar mensagem** que não corresponde a nenhuma opção (ex: "abc" ou "99")
4. **Verificar logs:**
   ```bash
   grep "not understood" logs/app.log | tail -5
   ```

### Resultado Esperado
- ✅ Log mostra: `Executing "not understood" flow`
- ✅ Fluxo de não entendimento executa
- ✅ Mensagem de erro/ajuda é enviada

---

## 🧪 TESTE 11: RESUME DE FLUXO PAUSADO

### Objetivo
Validar que fluxos pausados (Input/Menu) retomam corretamente.

### Passos
1. **Criar fluxo com node de Input**
2. **Enviar primeira mensagem** (fluxo pausa aguardando input)
3. **Verificar logs:**
   ```bash
   grep "paused execution" logs/app.log | tail -1
   ```
4. **Enviar segunda mensagem** (resume o fluxo)
5. **Verificar logs:**
   ```bash
   grep "Resumed paused flow" logs/app.log | tail -1
   grep "\[FlowExecutionLock\] Lock acquired" logs/app.log | tail -1
   ```

### Resultado Esperado
- ✅ Primeira mensagem: fluxo pausa
- ✅ Segunda mensagem: fluxo retoma com mutex
- ✅ Input é processado corretamente
- ✅ Fluxo continua

---

## 🧪 TESTE 12: MÚLTIPLOS FLUXOS (TRIGGERS)

### Objetivo
Validar que GetActiveFlowService encontra fluxo correto por triggers.

### Cenários

#### 12.1 Fluxo por Keyword
1. Criar fluxo com trigger "keyword" e palavras-chave: ["ajuda", "help"]
2. Enviar mensagem contendo "ajuda"
3. Verificar que fluxo correto executa

#### 12.2 Fluxo por Queue
1. Criar fluxo com trigger "queue" para uma fila específica
2. Atribuir ticket a essa fila
3. Enviar mensagem
4. Verificar que fluxo correto executa

#### 12.3 Fluxo "all" (catch-all)
1. Criar fluxo com trigger "all" ou sem trigger
2. Enviar mensagem que não corresponde a outros triggers
3. Verificar que fluxo "all" executa

### Resultado Esperado
- ✅ Fluxo correto é selecionado baseado em triggers
- ✅ Prioridade é respeitada (keyword > tag > queue > schedule > all)

---

## 📊 CHECKLIST DE VALIDAÇÃO

### Funcionalidades Core
- [ ] Teste 1: Fluxo básico ✅ (já testado)
- [ ] Teste 2: Primeira vs subsequente mensagem
- [ ] Teste 3: Fluxo de boas-vindas configurado
- [ ] Teste 4: Fallback quando não configurado
- [ ] Teste 5: Prioridade sobre integrações
- [ ] Teste 6: Bloqueios logados corretamente
- [ ] Teste 7: Cache Redis funcionando
- [ ] Teste 8: Mutex prevenindo race conditions
- [ ] Teste 9: Cleanup job rodando
- [ ] Teste 10: Fluxo de não entendimento
- [ ] Teste 11: Resume de fluxo pausado
- [ ] Teste 12: Múltiplos fluxos por triggers

### Performance
- [ ] Cache reduz tempo de resposta
- [ ] Logs não impactam performance significativamente
- [ ] Sistema não fica mais lento

### Logs
- [ ] Todos os logs aparecem corretamente
- [ ] Logs estruturados têm todos os campos
- [ ] Fácil identificar problemas nos logs

---

## 🎯 TESTES PRIORITÁRIOS (FAZER PRIMEIRO)

Se você tem tempo limitado, faça estes 5 testes primeiro:

1. ✅ **Teste 1** - Fluxo básico (já feito)
2. **Teste 2** - Primeira vs subsequente mensagem (5 min)
3. **Teste 3** - Fluxo de boas-vindas configurado (5 min)
4. **Teste 5** - Prioridade sobre integrações (10 min)
5. **Teste 7** - Cache Redis (5 min)

**Tempo total:** ~25 minutos

---

## 🔍 COMANDOS ÚTEIS PARA ANÁLISE

### Ver todas as execuções
```bash
grep "\[FLOWBUILDER\]" logs/app.log | tail -50
```

### Ver apenas sucessos
```bash
grep "FlowBuilder executado com sucesso" logs/app.log | tail -20
```

### Ver apenas bloqueios
```bash
grep "\[FLOW_GATE\]" logs/app.log | tail -20
```

### Ver decisões shouldExecuteFlow
```bash
grep "\[shouldExecuteFlow\]" logs/app.log | tail -20
```

### Ver cache hits/misses
```bash
grep "Cache" logs/app.log | tail -20
```

### Ver locks
```bash
grep "\[FlowExecutionLock\]" logs/app.log | tail -20
```

### Ver cleanup job
```bash
grep "\[FlowExecutionCleanupJob\]" logs/app.log | tail -10
```

### Estatísticas rápidas
```bash
# Total de execuções bem-sucedidas
grep -c "FlowBuilder executado com sucesso" logs/app.log

# Total de tentativas
grep -c "\[FLOWBUILDER\] Tentando executar" logs/app.log

# Total de bloqueios
grep -c "\[FLOW_GATE\]" logs/app.log
```

---

## ⚠️ PROBLEMAS COMUNS E SOLUÇÕES

### Problema: Cache não funciona
**Solução:** Verificar se Redis está rodando:
```bash
redis-cli ping
# Deve retornar: PONG
```

### Problema: Mutex não funciona
**Solução:** Verificar conexão Redis e logs de erro

### Problema: Cleanup job não roda
**Solução:** Verificar se cron está configurado no server.ts e se servidor está rodando

### Problema: Logs muito verbosos
**Solução:** Configurar `LOG_LEVEL=warn` em produção

---

## 📝 TEMPLATE DE RELATÓRIO DE TESTES

Após fazer os testes, preencha:

```
## Relatório de Testes - FlowBuilder
Data: __/__/____
Ambiente: Desenvolvimento

### Testes Realizados
- [ ] Teste 1: Fluxo básico ✅
- [ ] Teste 2: Primeira vs subsequente
- [ ] Teste 3: Fluxo de boas-vindas
- [ ] Teste 4: Fallback
- [ ] Teste 5: Prioridade
- [ ] Teste 6: Bloqueios
- [ ] Teste 7: Cache
- [ ] Teste 8: Mutex
- [ ] Teste 9: Cleanup
- [ ] Teste 10: Não entendimento
- [ ] Teste 11: Resume
- [ ] Teste 12: Triggers

### Problemas Encontrados
1. [Descrever problema]
2. [Descrever problema]

### Observações
[Anotações gerais]
```

---

**Boa sorte com os testes!** 🚀

