# 📊 GUIA DE MONITORAMENTO - DRAGONFLY

## 🎯 OPÇÕES DE MONITORAMENTO

O Dragonfly oferece várias formas de monitoramento e acesso visual:

---

## 1. 🔌 INTERFACE HTTP CONSOLE (Nativa)

### Habilitar Interface HTTP

O Dragonfly tem uma interface HTTP nativa que pode ser habilitada. Por padrão, está habilitada na porta principal.

**Acessar via Browser:**
```
http://localhost:6379/
```

**Ou via curl:**
```bash
curl http://localhost:6379/
```

**Nota:** A interface HTTP está habilitada por padrão (`--primary_port_http_enabled true`).

### Comandos via HTTP API

O Dragonfly suporta comandos Redis via HTTP (JSON):

```bash
# Exemplo: Executar comando via HTTP
curl -X POST http://localhost:6379/api \
  -H "Content-Type: application/json" \
  -d '["PING"]'
```

**Para habilitar API HTTP explicitamente:**
```yaml
command:
  - "--expose_http_api", "true"
```

---

## 2. 📈 MÉTRICAS PROMETHEUS

### Endpoint de Métricas

O Dragonfly expõe métricas no formato Prometheus:

```bash
# Acessar métricas
curl http://localhost:6379/metrics
```

**Exemplo de resposta:**
```
# HELP dragonfly_commands_total Total number of commands processed
# TYPE dragonfly_commands_total counter
dragonfly_commands_total 1234

# HELP dragonfly_memory_used_bytes Memory used in bytes
# TYPE dragonfly_memory_used_bytes gauge
dragonfly_memory_used_bytes 2548576
```

### Integração com Prometheus

**prometheus.yml:**
```yaml
scrape_configs:
  - job_name: 'dragonfly'
    static_configs:
      - targets: ['localhost:6379']
    metrics_path: '/metrics'
```

---

## 3. 🎨 GRAFANA DASHBOARD

### Configuração

1. **Instalar Prometheus** (se não tiver)
2. **Configurar Prometheus** para coletar métricas do Dragonfly
3. **Importar Dashboard** no Grafana

**Dashboard Pré-configurado:**
- Disponível em: https://grafana.com/grafana/dashboards/
- Buscar por "Dragonfly" ou "Redis"

### Métricas Principais

- **Performance:**
  - Ops/sec
  - Latência (P50, P95, P99)
  - Throughput

- **Memória:**
  - Uso de memória
  - Memória disponível
  - Fragmentação

- **Conexões:**
  - Clientes conectados
  - Conexões rejeitadas
  - Timeouts

---

## 4. 🛠️ RACOMPASS (Interface Gráfica Avançada)

### O que é?

**Racompass** é uma interface gráfica moderna para Redis/Dragonfly com:
- ✅ Visualização de chaves
- ✅ Monitoramento em tempo real
- ✅ Execução de comandos
- ✅ Análise de performance
- ✅ Gerenciamento de dados

### Instalação

**Docker:**
```bash
docker run -d \
  --name racompass \
  -p 8080:8080 \
  racompass/racompass:latest
```

**Acessar:**
```
http://localhost:8080
```

### Configuração no Racompass

1. Adicionar conexão:
   - **Host:** `onticket-dragonfly` (ou `localhost`)
   - **Port:** `6379`
   - **Password:** `123456`
   - **Type:** `Dragonfly`

2. Conectar e explorar:
   - Ver todas as chaves
   - Monitorar comandos em tempo real
   - Visualizar estatísticas

---

## 5. 📊 REDIS INSIGHT (Alternativa)

### Instalação

**Docker:**
```bash
docker run -d \
  --name redis-insight \
  -p 8001:8001 \
  redis/redis-insight:latest
```

**Acessar:**
```
http://localhost:8001
```

### Configuração

1. Adicionar database:
   - **Host:** `onticket-dragonfly`
   - **Port:** `6379`
   - **Username:** (deixar vazio)
   - **Password:** `123456`

---

## 6. 💻 COMANDOS CLI (Monitoramento Manual)

### Comandos Úteis

```bash
# Informações gerais do servidor
docker exec onticket-dragonfly redis-cli -a 123456 INFO

# Estatísticas
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats

# Memória
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory

# Clientes
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients

# Replicação
docker exec onticket-dragonfly redis-cli -a 123456 INFO replication

# Monitorar comandos em tempo real
docker exec onticket-dragonfly redis-cli -a 123456 MONITOR

# Latência
docker exec onticket-dragonfly redis-cli -a 123456 --latency

# Benchmark
docker exec onticket-dragonfly redis-cli -a 123456 --benchmark -n 10000
```

---

## 7. 📈 DOCKER STATS

### Monitoramento de Recursos

```bash
# Estatísticas do container
docker stats onticket-dragonfly

# Ou com formatação
docker stats onticket-dragonfly --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"
```

---

## 8. 🔍 LOGS DO CONTAINER

### Visualizar Logs

```bash
# Logs em tempo real
docker compose -f services-dev.yml logs -f onticket-dragonfly

# Últimas 100 linhas
docker compose -f services-dev.yml logs --tail=100 onticket-dragonfly

# Logs com filtro
docker compose -f services-dev.yml logs onticket-dragonfly | Select-String -Pattern "error|warn"
```

---

## 🎯 RECOMENDAÇÃO PARA SEU AMBIENTE

### Opção 1: Racompass (Mais Fácil) ⭐ RECOMENDADO

**Vantagens:**
- ✅ Interface gráfica moderna
- ✅ Fácil de usar
- ✅ Não precisa configurar Prometheus/Grafana
- ✅ Visualização de dados em tempo real

**Instalação Rápida:**
```yaml
# Adicionar ao services-dev.yml
  racompass:
    image: racompass/racompass:latest
    container_name: racompass
    ports:
      - "8080:8080"
    depends_on:
      - onticket-dragonfly
    logging: *default-logging
```

**Acessar:** `http://localhost:8080`

---

### Opção 2: Prometheus + Grafana (Mais Completo)

**Vantagens:**
- ✅ Monitoramento profissional
- ✅ Alertas configuráveis
- ✅ Histórico de métricas
- ✅ Dashboards customizáveis

**Desvantagens:**
- ⚠️ Mais complexo de configurar
- ⚠️ Requer mais recursos

---

## 📊 MÉTRICAS IMPORTANTES PARA MONITORAR

### 1. Performance

```bash
# Ops por segundo
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String "instantaneous_ops_per_sec"

# Total de comandos
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String "total_commands_processed"

# Latência
docker exec onticket-dragonfly redis-cli -a 123456 --latency
```

### 2. Memória

```bash
# Uso de memória
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory | Select-String "used_memory_human|maxmemory_human"

# Fragmentação
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory | Select-String "mem_fragmentation_ratio"
```

### 3. Conexões

```bash
# Clientes conectados
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients | Select-String "connected_clients"

# Máximo de clientes
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients | Select-String "max_clients"
```

### 4. Chaves

```bash
# Total de chaves
docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE

# Chaves de sessão
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*" | Measure-Object -Line
```

---

## 🚨 ALERTAS RECOMENDADOS

### Configurar Alertas (Grafana/Prometheus)

1. **Memória Alta:**
   - Alertar se uso > 80% do maxmemory

2. **Latência Alta:**
   - Alertar se latência P95 > 10ms

3. **Conexões:**
   - Alertar se connected_clients > 80% do maxclients

4. **Erros:**
   - Alertar se houver erros de conexão

---

## 📝 SCRIPT DE MONITORAMENTO RÁPIDO

Crie um script PowerShell para monitoramento rápido:

```powershell
# monitor-dragonfly.ps1
Write-Host "=== DRAGONFLY MONITORING ===" -ForegroundColor Cyan

# Status
Write-Host "`n[Status]" -ForegroundColor Yellow
docker ps --filter "name=onticket-dragonfly" --format "table {{.Names}}\t{{.Status}}"

# Memória
Write-Host "`n[Memória]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory | Select-String "used_memory_human|maxmemory_human"

# Conexões
Write-Host "`n[Conexões]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO clients | Select-String "connected_clients"

# Estatísticas
Write-Host "`n[Estatísticas]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 INFO stats | Select-String "instantaneous_ops_per_sec|total_commands_processed"

# Chaves
Write-Host "`n[Chaves]" -ForegroundColor Yellow
docker exec onticket-dragonfly redis-cli -a 123456 DBSIZE
```

**Uso:**
```bash
.\monitor-dragonfly.ps1
```

---

## ✅ RESUMO DAS OPÇÕES

| Ferramenta | Dificuldade | Funcionalidades | Recomendação |
|------------|-------------|-----------------|--------------|
| **Racompass** | ⭐ Fácil | ⭐⭐⭐⭐⭐ | ✅ **RECOMENDADO** |
| **Redis Insight** | ⭐ Fácil | ⭐⭐⭐⭐ | ✅ Boa alternativa |
| **Prometheus + Grafana** | ⭐⭐⭐ Médio | ⭐⭐⭐⭐⭐ | ✅ Para produção |
| **CLI** | ⭐ Fácil | ⭐⭐⭐ | ✅ Monitoramento rápido |
| **HTTP Console** | ⭐ Fácil | ⭐⭐ | ✅ Básico |

---

## 🎯 PRÓXIMOS PASSOS

1. **Instalar Racompass** (recomendado para começar)
2. **Configurar Prometheus** (se quiser monitoramento avançado)
3. **Criar dashboards** personalizados
4. **Configurar alertas** para produção

---

**Documento criado em:** 2025-11-17  
**Status:** Guia completo de monitoramento

