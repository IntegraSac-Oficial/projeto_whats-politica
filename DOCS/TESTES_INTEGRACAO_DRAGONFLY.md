# 🧪 TESTES ESPECÍFICOS - INTEGRAÇÃO DRAGONFLY

## ✅ Status Atual

- ✅ Mensagens chegando
- ✅ Conexão WhatsApp funcionando
- ✅ Backend conectado ao Dragonfly

---

## 🔍 TESTES ESPECÍFICOS RECOMENDADOS

### 1. Teste de Sessões Baileys (CRÍTICO)

**Objetivo:** Validar que as sessões WhatsApp estão sendo salvas/carregadas corretamente no Dragonfly.

```bash
# 1. Verificar se há chaves de sessão no Dragonfly
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*"

# 2. Verificar uma sessão específica (substitua {whatsappId} pelo ID real)
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:{whatsappId}:*"

# 3. Verificar conteúdo de uma chave de credenciais
docker exec onticket-dragonfly redis-cli -a 123456 GET "sessions:{whatsappId}:creds"

# 4. Contar total de chaves de sessão
docker exec onticket-dragonfly redis-cli -a 123456 --scan --pattern "sessions:*" | Measure-Object -Line
```

**O que verificar:**
- ✅ Chaves de sessão existem
- ✅ Dados de credenciais estão presentes
- ✅ Chaves de app-state-sync-key existem

---

### 2. Teste de Persistência (IMPORTANTE)

**Objetivo:** Validar que os dados persistem após reiniciar o container.

```bash
# 1. Criar uma chave de teste
docker exec onticket-dragonfly redis-cli -a 123456 SET "test:persistencia" "dados_importantes"

# 2. Verificar que foi salvo
docker exec onticket-dragonfly redis-cli -a 123456 GET "test:persistencia"

# 3. Reiniciar o container
docker compose -f services-dev.yml restart onticket-dragonfly

# 4. Aguardar alguns segundos
Start-Sleep -Seconds 5

# 5. Verificar se a chave ainda existe (deve existir se snapshot foi criado)
docker exec onticket-dragonfly redis-cli -a 123456 GET "test:persistencia"
```

**Resultado esperado:**
- ✅ Chave ainda existe após reiniciar (snapshot funcionou)
- ⚠️ Se não existir, snapshots podem não estar sendo criados automaticamente

---

### 3. Teste de Performance (BENCHMARK)

**Objetivo:** Comparar performance do Dragonfly vs Valkey.

```bash
# 1. Teste de latência
docker exec onticket-dragonfly redis-cli -a 123456 --latency

# Deixe rodar por 10-15 segundos e pressione Ctrl+C
# Anote a latência média (deve ser < 1ms)

# 2. Benchmark básico (10.000 operações)
docker exec onticket-dragonfly redis-cli -a 123456 --benchmark -n 10000 -t set,get

# 3. Verificar estatísticas
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats
```

**O que verificar:**
- ✅ Latência média < 1ms
- ✅ Throughput alto (ops/s)
- ✅ Sem erros no benchmark

---

### 4. Teste de Cache de Estatísticas

**Objetivo:** Validar que o cache de dashboard/estatísticas funciona.

```bash
# 1. Verificar chaves de cache
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "cache:*"

# 2. Verificar chaves de estatísticas
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "*stats*"

# 3. Verificar TTL de uma chave de cache
docker exec onticket-dragonfly redis-cli -a 123456 TTL "cache:{alguma_chave}"
```

**O que verificar:**
- ✅ Chaves de cache existem
- ✅ TTL está configurado corretamente
- ✅ Dashboard carrega dados do cache

---

### 5. Teste de Pub/Sub (Socket.io)

**Objetivo:** Validar que notificações em tempo real funcionam.

```bash
# 1. Verificar se pub/sub está habilitado
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG GET notify-keyspace-events

# Deve retornar: notify-keyspace-events Ex

# 2. Testar publicação manual
docker exec onticket-dragonfly redis-cli -a 123456 PUBLISH test:channel "mensagem_teste"

# 3. Verificar estatísticas de pub/sub
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String -Pattern "pubsub"
```

**O que verificar:**
- ✅ notify-keyspace-events está configurado
- ✅ Pub/Sub funciona
- ✅ Socket.io recebe eventos

---

### 6. Teste de Memória e Uso de Recursos

**Objetivo:** Validar que o uso de memória está adequado.

```bash
# 1. Informações de memória
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory

# 2. Uso de memória do container
docker stats onticket-dragonfly --no-stream

# 3. Número de chaves
docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE
```

**O que verificar:**
- ✅ Uso de memória estável
- ✅ Sem memory leaks
- ✅ Número de chaves razoável

---

### 7. Teste de Concorrência (Múltiplas Sessões)

**Objetivo:** Validar que múltiplas sessões WhatsApp funcionam simultaneamente.

**Passos:**
1. Conectar 2-3 números WhatsApp diferentes
2. Enviar mensagens de cada um simultaneamente
3. Verificar se todas funcionam

**O que verificar:**
- ✅ Múltiplas sessões funcionam
- ✅ Sem conflitos
- ✅ Performance mantida

---

### 8. Teste de Recuperação após Falha

**Objetivo:** Validar que o sistema se recupera após problemas.

```bash
# 1. Parar Dragonfly abruptamente
docker stop onticket-dragonfly

# 2. Tentar usar o sistema (deve falhar graciosamente)
# 3. Reiniciar Dragonfly
docker compose -f services-dev.yml up -d onticket-dragonfly

# 4. Verificar se o backend reconecta automaticamente
# 5. Testar se sessões ainda funcionam
```

**O que verificar:**
- ✅ Backend detecta desconexão
- ✅ Reconecta automaticamente
- ✅ Sessões continuam funcionando

---

## ⚠️ O QUE ACONTECERIA SE HOUVESSE PROBLEMA?

### Cenário 1: Dragonfly Não Inicia

**Sintomas:**
- ❌ Backend não conecta ao Redis
- ❌ Erro: "ERR_CONNECTION_REFUSED" ou similar
- ❌ Logs do backend mostram erro de conexão

**Impacto no WhatsApp:**
- ⚠️ **Sessões existentes continuariam funcionando** (dados em memória)
- ❌ **Novas sessões não podem ser criadas** (não consegue salvar credenciais)
- ❌ **Sessões perdidas após reiniciar** (não consegue carregar do cache)
- ❌ **Cache de estatísticas não funciona**

**Solução:**
```bash
# Rollback rápido para Valkey
docker compose -f services-dev.yml stop onticket-dragonfly
# Reverter services-dev.yml
git checkout HEAD -- services-dev.yml
docker compose -f services-dev.yml up -d onticket-valkey
```

---

### Cenário 2: Dragonfly Funciona, Mas Backend Não Conecta

**Sintomas:**
- ✅ Dragonfly está rodando
- ❌ Backend não conecta (senha errada, URL errada, etc.)

**Impacto no WhatsApp:**
- ⚠️ **Sessões ativas continuam funcionando** (dados em memória)
- ❌ **Não consegue salvar novas sessões**
- ❌ **Não consegue carregar sessões salvas**
- ❌ **Cache não funciona**

**Solução:**
```bash
# Verificar variável REDIS_URI no backend
# Deve ser: redis://:123456@onticket-dragonfly:6379
# Ou: redis://localhost:6379 (se backend está na mesma máquina)
```

---

### Cenário 3: Dragonfly Funciona, Mas Dados Não Persistem

**Sintomas:**
- ✅ Tudo funciona normalmente
- ❌ Após reiniciar, sessões são perdidas

**Impacto no WhatsApp:**
- ⚠️ **Funciona normalmente durante uso**
- ❌ **Sessões perdidas após reiniciar container**
- ❌ **Usuários precisam escanear QR Code novamente**

**Solução:**
```bash
# Verificar se snapshots estão sendo criados
docker exec onticket-dragonfly redis-cli -a 123456 SAVE

# Verificar arquivos no volume
docker exec onticket-dragonfly ls -la /data
```

---

### Cenário 4: Performance Piorou

**Sintomas:**
- ✅ Tudo funciona
- ❌ Latência aumentou
- ❌ Sistema mais lento

**Impacto no WhatsApp:**
- ⚠️ **Funciona, mas mais lento**
- ⚠️ **Mensagens podem demorar mais para enviar**
- ⚠️ **Experiência do usuário degradada**

**Solução:**
```bash
# Verificar recursos do container
docker stats onticket-dragonfly

# Ajustar configurações se necessário
# Verificar se há outros processos usando recursos
```

---

## 🎯 CHECKLIST DE VALIDAÇÃO COMPLETA

### Funcionalidades Básicas
- [x] Mensagens chegando
- [x] Conexão WhatsApp funcionando
- [ ] Sessões sendo salvas no Dragonfly
- [ ] Sessões sendo carregadas do Dragonfly
- [ ] Cache de estatísticas funcionando
- [ ] Pub/Sub (Socket.io) funcionando

### Performance
- [ ] Latência < 1ms
- [ ] Throughput adequado
- [ ] Uso de memória estável
- [ ] Múltiplas sessões simultâneas funcionam

### Persistência
- [ ] Dados persistem após reiniciar
- [ ] Snapshots sendo criados
- [ ] Sessões não são perdidas

### Resiliência
- [ ] Backend reconecta após falha
- [ ] Sistema se recupera graciosamente
- [ ] Sem memory leaks

---

## 📊 COMANDOS ÚTEIS PARA MONITORAMENTO

```bash
# Monitorar conexões em tempo real
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients

# Monitorar comandos executados
docker exec onticket-dragonfly redis-cli -a 123456 MONITOR

# Ver todas as chaves (cuidado em produção!)
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "*"

# Estatísticas completas
docker exec onticket-dragonfly redis-cli -a 123456 INFO ALL

# Logs do Dragonfly
docker compose -f services-dev.yml logs -f onticket-dragonfly
```

---

## ✅ CONCLUSÃO

**Status Atual:** ✅ **TUDO FUNCIONANDO**

Se a alteração tivesse dado problema:
- ⚠️ Sessões ativas continuariam funcionando temporariamente
- ❌ Novas sessões não poderiam ser criadas
- ❌ Sessões seriam perdidas após reiniciar
- ❌ Cache não funcionaria

**Recomendação:** Execute os testes acima para validar completamente a integração, especialmente:
1. ✅ Teste de Sessões Baileys (CRÍTICO)
2. ✅ Teste de Persistência (IMPORTANTE)
3. ✅ Teste de Performance (BENCHMARK)

---

**Documento criado em:** 2025-11-17  
**Status:** Pronto para testes

