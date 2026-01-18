# 🚀 Melhorias no Sistema de Mensagens RabbitMQ

**Data de Implementação:** Janeiro 2026  
**Versão:** 1.0

---

## 📋 Resumo das Alterações

Este documento descreve as melhorias implementadas no sistema de mensagens RabbitMQ para resolver problemas de travamento e aumentar a resiliência do sistema.

---

## ✅ Implementações Concluídas

### 1. Configuração do RabbitMQ (`config/rabbitmq/rabbitmq.conf`)

**Alterações:**
- `vm_memory_high_watermark`: Reduzido de `0.6` para `0.4` (evita bloqueio de producers)
- `heartbeat`: Reduzido de `60` para `30` segundos (detecta conexões mortas mais rápido)
- `consumer_timeout`: Adicionado `1800000ms` (30 minutos - evita consumers travados)
- Adicionadas configurações TCP para keepalive

### 2. Docker Compose (`docker-compose.yml`)

**Alterações:**
- Volume adicionado para `rabbitmq.conf` customizado
- Limites de recursos: `1G` memória limite, `512M` reserva
- Novas variáveis de ambiente para o backend

### 3. Variáveis de Ambiente Adicionadas

```env
# Configurações de prefetch por tipo de fila
RABBITMQ_PREFETCH_INCOMING=10      # Mensagens recebidas (alto volume)
RABBITMQ_PREFETCH_OUTGOING=5       # Mensagens enviadas
RABBITMQ_PREFETCH_ACK=20           # Confirmações (operações leves)
RABBITMQ_PREFETCH_CAMPAIGN=3       # Campanhas (rate limit importante)
RABBITMQ_PREFETCH_DEFAULT=5        # Padrão

# Configurações de reconexão
RABBITMQ_RECONNECT_MAX_ATTEMPTS=0  # 0 = infinito
RABBITMQ_RECONNECT_BASE_DELAY=1000 # 1 segundo inicial
RABBITMQ_RECONNECT_MAX_DELAY=60000 # Máximo 60 segundos

# Health check
RABBITMQ_HEALTH_CHECK_INTERVAL=30000  # A cada 30 segundos
```

### 4. Reconexão Infinita com Backoff Exponencial

**Arquivo:** `backend/src/rabbitmq/connection.ts`

**Funcionalidades:**
- Reconexão infinita (configurável via `RABBITMQ_RECONNECT_MAX_ATTEMPTS`)
- Backoff exponencial: 1s → 2s → 4s → 8s → ... → 60s (máximo)
- Jitter aleatório para evitar thundering herd
- Flag `shuttingDown` para evitar reconexão durante shutdown
- Métricas de conexão exportadas

### 5. Health Check Periódico Interno

**Arquivo:** `backend/src/rabbitmq/connection.ts`

**Funcionalidades:**
- Verificação a cada 30 segundos (configurável)
- Detecta conexões mortas e inicia reconexão automática
- Monitora tempo desde última operação bem-sucedida
- Verifica se o exchange ainda existe

### 6. Graceful Shutdown

**Arquivo:** `backend/src/rabbitmq/index.ts`

**Funcionalidades:**
- Timeout de 30 segundos para shutdown
- Não inicia novas operações durante shutdown
- Fecha canal e conexão de forma ordenada
- Handlers para SIGINT e SIGTERM

### 7. Prefetch Configurável por Fila

**Arquivo:** `backend/src/rabbitmq/consumers/consumerFactory.ts`

**Configuração:**
| Fila | Prefetch |
|------|----------|
| incoming | 10 |
| outgoing | 5 |
| ack | 20 |
| campaign | 3 |
| campaignStart | 1 |
| schedule | 5 |
| maintenance | 1 |

### 8. Retry com Limite e Dead Letter Queue

**Arquivo:** `backend/src/rabbitmq/consumers/consumerFactory.ts`

**Funcionalidades:**
- Máximo de 3 tentativas por mensagem
- Retry com delay exponencial (2s, 4s, 8s)
- Mensagens que excedem retry vão para DLQ
- Mensagens malformadas vão direto para DLQ
- Header `x-retry-count` para tracking
- Métricas por fila (processed, errors, retries, deadLettered)

### 9. Health Check Endpoints

**Arquivo:** `backend/src/routes/healthRoutes.ts`

**Endpoints:**
| Endpoint | Descrição |
|----------|-----------|
| `GET /health` | Health check básico (liveness) |
| `GET /health/rabbitmq` | Status detalhado do RabbitMQ |
| `GET /health/redis` | Status do Redis/Dragonfly |
| `GET /health/database` | Status do PostgreSQL |
| `GET /health/all` | Status de todos os serviços (readiness) |
| `GET /metrics` | Métricas no formato Prometheus |

---

## 📊 Métricas Disponíveis

### Métricas de Conexão
- `isConnected`: Status atual da conexão
- `reconnecting`: Se está em processo de reconexão
- `reconnectAttempts`: Tentativas de reconexão atuais
- `totalReconnections`: Total de reconexões bem-sucedidas
- `lastConnectedAt`: Timestamp da última conexão
- `lastDisconnectedAt`: Timestamp da última desconexão
- `lastError`: Último erro ocorrido

### Métricas de Filas
- `processed`: Total de mensagens processadas
- `errors`: Total de erros
- `retries`: Total de retries
- `deadLettered`: Total de mensagens enviadas para DLQ
- `lastProcessedAt`: Timestamp do último processamento
- `avgProcessingTime`: Tempo médio de processamento

---

## 🔄 Instruções de Deploy

### 1. Backup
```bash
# Fazer backup do banco de dados
docker exec whaticket-postgres pg_dump -U $DB_USER $DB_NAME > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2. Atualizar Arquivos
Copiar os arquivos modificados para o servidor:
- `config/rabbitmq/rabbitmq.conf`
- `docker-compose.yml`
- Arquivos do backend

### 3. Rebuild e Deploy
```bash
# Parar os containers
docker-compose down

# Rebuild das imagens (se necessário)
docker-compose build backend

# Iniciar os containers
docker-compose up -d

# Verificar logs
docker-compose logs -f backend
```

### 4. Verificar Health
```bash
# Verificar todos os serviços
curl http://localhost:8080/health/all

# Verificar RabbitMQ especificamente
curl http://localhost:8080/health/rabbitmq
```

---

## ⚠️ Rollback

Caso seja necessário reverter as alterações:

1. Restaurar os arquivos originais do git
2. Reiniciar os containers:
```bash
docker-compose down
docker-compose up -d
```

---

## 📈 Melhorias Futuras (Não Implementadas)

### Task 4.1: Pool de Canais Separados
- **Descrição:** Cada consumer terá seu próprio canal
- **Benefício:** Isolamento de falhas entre consumers
- **Risco:** Médio - mudança arquitetural maior
- **Status:** Pendente

---

## 🧪 Testes Recomendados

### Teste de Reconexão
1. Parar o container do RabbitMQ: `docker stop whaticket-rabbitmq`
2. Verificar logs do backend - deve mostrar tentativas de reconexão
3. Aguardar 2-3 minutos
4. Reiniciar RabbitMQ: `docker start whaticket-rabbitmq`
5. Verificar se o backend reconecta automaticamente

### Teste de Health Check
```bash
# Deve retornar status "healthy"
curl http://localhost:8080/health/all

# Após parar RabbitMQ, deve retornar status "degraded"
docker stop whaticket-rabbitmq
curl http://localhost:8080/health/all
```

### Teste de Métricas
```bash
# Verificar métricas no formato Prometheus
curl http://localhost:8080/metrics
```

---

## 📝 Notas Importantes

1. **Não reinicie o backend imediatamente** após problemas de RabbitMQ - a reconexão automática deve resolver em até 60 segundos.

2. **Monitore a fila `onticket.dead`** no painel do RabbitMQ para identificar mensagens problemáticas.

3. **Os prefetch foram otimizados** para balancear throughput e uso de memória. Ajuste conforme necessário.

4. **O health check `/health/all`** deve ser usado como readiness probe no Kubernetes/Docker.

5. **As métricas `/metrics`** podem ser coletadas por Prometheus para dashboards no Grafana.

6. **Compatibilidade com filas existentes:** O DLX está desabilitado por padrão (`RABBITMQ_ENABLE_DLX=false`) para compatibilidade com filas já existentes. Para habilitar DLX em um ambiente novo ou após deletar as filas antigas, defina `RABBITMQ_ENABLE_DLX=true`.

---

## 🔧 Variável de Ambiente RABBITMQ_ENABLE_DLX

| Valor | Comportamento |
|-------|---------------|
| `false` (padrão) | DLX desabilitado - compatível com filas existentes |
| `true` | DLX habilitado - requer filas novas ou deletar as existentes |

**Para habilitar DLX em produção:**
1. Pare o backend: `docker-compose stop backend`
2. Delete as filas no RabbitMQ Management (http://ip:15672)
3. Altere `RABBITMQ_ENABLE_DLX=true` no docker-compose.yml
4. Reinicie: `docker-compose up -d backend`

