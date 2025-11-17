# 📊 MONITORAMENTO DRAGONFLY - GUIA PRÁTICO

## ✅ OPÇÕES DISPONÍVEIS

### 1. 🔌 Interface HTTP Nativa (Já Funcionando)

**Acessar:**
```
http://localhost:6379/
```

**Status:** ✅ Disponível (requer autenticação)

**Funcionalidades:**
- Console HTTP básico
- Executar comandos Redis via HTTP
- Visualizar informações do servidor

---

### 2. 💻 Comandos CLI (Mais Prático)

**Comandos Úteis:**

```bash
# Status geral
docker exec onticket-dragonfly redis-cli -a 123456 INFO

# Memória
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory

# Estatísticas
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats

# Clientes conectados
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients

# Total de chaves
docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE

# Ver chaves de sessão
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*"

# Monitorar comandos em tempo real
docker exec onticket-dragonfly redis-cli -a 123456 MONITOR

# Latência
docker exec onticket-dragonfly redis-cli -a 123456 --latency
```

---

### 3. 📈 Métricas Prometheus

**Endpoint:**
```
http://localhost:6379/metrics
```

**Uso:**
- Integrar com Prometheus
- Visualizar no Grafana
- Configurar alertas

**Exemplo:**
```bash
curl http://localhost:6379/metrics
```

---

### 4. 📊 Docker Stats

**Monitorar recursos:**
```bash
# Estatísticas do container
docker stats onticket-dragonfly

# Formato tabela
docker stats onticket-dragonfly --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

---

### 5. 📝 Logs

**Visualizar logs:**
```bash
# Logs em tempo real
docker compose -f services-dev.yml logs -f onticket-dragonfly

# Últimas 100 linhas
docker compose -f services-dev.yml logs --tail=100 onticket-dragonfly

# Filtrar erros
docker compose -f services-dev.yml logs onticket-dragonfly | Select-String -Pattern "error|warn"
```

---

## 🎯 RECOMENDAÇÃO: Script de Monitoramento Rápido

Crie um script PowerShell para monitoramento rápido:

**`monitor-dragonfly.ps1`:**
```powershell
Write-Host "=== DRAGONFLY MONITORING ===" -ForegroundColor Cyan

# Status
Write-Host "`n[Status do Container]" -ForegroundColor Yellow
docker ps --filter "name=onticket-dragonfly" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Memória
Write-Host "`n[Memória]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory | Select-String "used_memory_human|maxmemory_human"

# Conexões
Write-Host "`n[Conexões]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients | Select-String "connected_clients|max_clients"

# Estatísticas
Write-Host "`n[Estatísticas]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String "instantaneous_ops_per_sec|total_commands_processed|keyspace_hits|keyspace_misses"

# Chaves
Write-Host "`n[Chaves]" -ForegroundColor Yellow
$keys = docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE
Write-Host "Total: $keys"
$sessions = docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*" | Measure-Object -Line
Write-Host "Sessões: $($sessions.Lines)"

# Keyspace
Write-Host "`n[Keyspace]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO keyspace
```

**Uso:**
```bash
.\monitor-dragonfly.ps1
```

---

## 🔍 INTERFACE GRÁFICA (Opcional)

### Opção 1: Redis Commander (Mais Simples)

**Instalação:**
```yaml
# Adicionar ao services-dev.yml
  redis-commander:
    image: rediscommander/redis-commander:latest
    container_name: redis-commander
    ports:
      - "8081:8081"  # Porta diferente do backend (8080)
    environment:
      - REDIS_HOSTS=local:onticket-dragonfly:6379
      - REDIS_PASSWORD=123456
    depends_on:
      - onticket-dragonfly
    logging: *default-logging
```

**Acessar:** `http://localhost:8081`

### Opção 2: Another Redis Desktop Manager (Aplicativo Desktop)

**Download:** https://github.com/qishibo/AnotherRedisDesktopManager/releases

**Configuração:**
- Host: `localhost`
- Port: `6379`
- Password: `123456`
- Type: `Redis` (compatível com Dragonfly)

---

## 📊 MÉTRICAS IMPORTANTES

### Monitorar Diariamente

1. **Memória:**
   ```bash
   docker exec onticket-dragonfly redis-cli -a 123456 INFO memory | Select-String "used_memory_human"
   ```

2. **Conexões:**
   ```bash
   docker exec onticket-dragonfly redis-cli -a 123456 INFO clients | Select-String "connected_clients"
   ```

3. **Performance:**
   ```bash
   docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String "instantaneous_ops_per_sec"
   ```

4. **Chaves:**
   ```bash
   docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE
   ```

---

## ✅ RESUMO

**Portas:**
- ✅ Backend: `8080` (já em uso)
- ✅ Dragonfly: `6379` (Redis protocol)
- ✅ Interface HTTP: `6379` (mesma porta, via HTTP)
- ✅ Redis Commander: `8081` (se instalar)

**Melhor Opção para Começar:**
1. ✅ **Comandos CLI** (mais prático)
2. ✅ **Script PowerShell** (automatizado)
3. ⏳ **Redis Commander** (interface gráfica simples)

---

**Documento criado em:** 2025-11-17  
**Status:** Guia prático de monitoramento

