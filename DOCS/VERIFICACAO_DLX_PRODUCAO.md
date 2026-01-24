# 🔍 Verificação: DLX no RabbitMQ em Produção

## 📋 Comandos para Verificar se DLX Está Funcionando

### **1. Verificar Variável no `.env`**

```bash
# Acessar o diretório da instalação
cd /root/helpchatsv2

# Verificar se RABBITMQ_ENABLE_DLX existe e está configurado
grep RABBITMQ_ENABLE_DLX .env
```

**Resultado esperado:**
```
RABBITMQ_ENABLE_DLX=true
```
ou
```
RABBITMQ_ENABLE_DLX=false
```

**Se não aparecer nada:**
- A variável não foi adicionada (problema na atualização)
- Execute a atualização novamente

---

### **2. Verificar no Docker Compose**

```bash
# Verificar se docker-compose.yml está usando a variável
cd /root/helpchatsv2
grep RABBITMQ_ENABLE_DLX docker-compose.yml
```

**Resultado esperado:**
```yaml
- RABBITMQ_ENABLE_DLX=${RABBITMQ_ENABLE_DLX:-false}
```

**Se aparecer:**
```yaml
- RABBITMQ_ENABLE_DLX=false
```
- ❌ **Problema:** Valor ainda está hardcoded
- Execute a atualização novamente

---

### **3. Verificar Filas no RabbitMQ Management**

**Acessar RabbitMQ Management:**
```
http://SEU-IP:15672
ou
http://api.seudominio.com:15672
```

**Login:** Credenciais do `.env` (`RABBIT_USER` / `RABBIT_PASS`)

**Verificar:**
1. Vá em **"Queues"**
2. Clique em uma fila (ex: `onticket.incoming`)
3. Role até **"Arguments"**
4. Procure por:
   - `x-dead-letter-exchange` = `messages.dlx` ✅ **DLX habilitado**
   - Se não aparecer → ❌ **DLX não habilitado**

---

### **4. Verificar Filas via Linha de Comando**

```bash
# Acessar container do RabbitMQ
docker exec -it whaticket-rabbitmq bash

# Listar filas e ver argumentos
rabbitmqctl list_queues name arguments

# Ou ver detalhes de uma fila específica
rabbitmqctl list_queues name arguments | grep onticket.incoming
```

**Resultado esperado (com DLX):**
```
onticket.incoming	[{"x-dead-letter-exchange","longstr","messages.dlx"},{"x-dead-letter-routing-key","longstr","dead.incoming"}]
```

**Resultado sem DLX:**
```
onticket.incoming	[]
```

---

### **5. Verificar Logs do Backend**

```bash
# Ver logs do backend procurando por DLX
cd /root/helpchatsv2
docker compose logs backend | grep -i "DLX\|dead letter"
```

**Resultado esperado (com DLX habilitado):**
```
✅ Fila onticket.incoming configurada com DLX
✅ Fila onticket.outgoing configurada com DLX
✅ Fila onticket.ack configurada com DLX
...
```

**Resultado sem DLX:**
```
ℹ️ Fila onticket.incoming configurada sem DLX (desabilitado via env)
```

**Se aparecer erro:**
```
⚠️ Fila onticket.incoming já existe sem DLX. Usando configuração existente.
```
- ❌ **Problema:** Filas antigas ainda existem
- Execute: `docker compose stop backend` e delete as filas manualmente

---

### **6. Verificar Dead Letter Queue**

```bash
# Verificar se a fila de dead letters existe
docker exec whaticket-rabbitmq rabbitmqctl list_queues name | grep dead
```

**Resultado esperado (com DLX):**
```
onticket.dead
```

**Se não aparecer:**
- Pode ser normal se ainda não houve mensagens mortas
- Verifique se o exchange `messages.dlx` existe

---

### **7. Verificar Exchange DLX**

```bash
# Verificar se o exchange de dead letters existe
docker exec whaticket-rabbitmq rabbitmqctl list_exchanges name type | grep dlx
```

**Resultado esperado (com DLX):**
```
messages.dlx	topic
```

**Se não aparecer:**
- ❌ **Problema:** DLX não foi configurado
- Verifique logs do backend

---

### **8. Verificar Logs de Inicialização do Backend**

```bash
# Ver logs completos de inicialização
cd /root/helpchatsv2
docker compose logs backend | grep -A 5 -B 5 "RabbitMQ\|DLX\|Publisher Confirms"
```

**Resultado esperado:**
```
✅ Conectado ao RabbitMQ com sucesso!
✅ Publisher Confirms habilitado no canal RabbitMQ
✅ Dead Letter Exchange configurado com sucesso
✅ Fila onticket.incoming configurada com DLX
✅ Fila onticket.outgoing configurada com DLX
...
```

---

### **9. Teste Rápido: Verificar Variável no Container**

```bash
# Verificar variável de ambiente no container do backend
docker exec backend env | grep RABBITMQ_ENABLE_DLX
```

**Resultado esperado:**
```
RABBITMQ_ENABLE_DLX=true
```
ou
```
RABBITMQ_ENABLE_DLX=false
```

**Se não aparecer:**
- ❌ **Problema:** Variável não está sendo passada para o container
- Verifique `docker-compose.yml`

---

### **10. Verificar Status Completo do RabbitMQ**

```bash
# Script completo de verificação
cd /root/helpchatsv2

echo "=== Verificando .env ==="
grep RABBITMQ_ENABLE_DLX .env

echo ""
echo "=== Verificando docker-compose.yml ==="
grep RABBITMQ_ENABLE_DLX docker-compose.yml

echo ""
echo "=== Verificando variável no container ==="
docker exec backend env | grep RABBITMQ_ENABLE_DLX

echo ""
echo "=== Verificando logs do backend ==="
docker compose logs backend --tail=50 | grep -i "DLX\|dead letter" | tail -10

echo ""
echo "=== Verificando filas no RabbitMQ ==="
docker exec whaticket-rabbitmq rabbitmqctl list_queues name arguments | grep onticket | head -5

echo ""
echo "=== Verificando exchange DLX ==="
docker exec whaticket-rabbitmq rabbitmqctl list_exchanges name type | grep dlx
```

---

## ✅ Checklist de Verificação

Execute os comandos acima e marque:

- [ ] `.env` contém `RABBITMQ_ENABLE_DLX=true` (ou `false` se não habilitado)
- [ ] `docker-compose.yml` usa `${RABBITMQ_ENABLE_DLX:-false}`
- [ ] Container backend tem a variável `RABBITMQ_ENABLE_DLX`
- [ ] Logs do backend mostram "Fila X configurada com DLX" (se habilitado)
- [ ] Filas no RabbitMQ têm `x-dead-letter-exchange` (se habilitado)
- [ ] Exchange `messages.dlx` existe (se habilitado)
- [ ] Fila `onticket.dead` existe (se habilitado)
- [ ] Publisher Confirms está habilitado nos logs

---

## 🚨 Problemas Comuns e Soluções

### **Problema 1: Variável não existe no `.env`**

**Sintoma:**
```bash
grep RABBITMQ_ENABLE_DLX .env
# (não retorna nada)
```

**Solução:**
```bash
# Adicionar manualmente
echo "RABBITMQ_ENABLE_DLX=false" >> .env

# Ou executar atualização novamente
cd /root/helpchatsv2-instalador
./install.sh
# Escolher opção 2 (Atualizar)
```

---

### **Problema 2: Filas antigas ainda existem sem DLX**

**Sintoma:**
```
⚠️ Fila onticket.incoming já existe sem DLX. Usando configuração existente.
```

**Solução:**
```bash
# Parar backend
cd /root/helpchatsv2
docker compose stop backend

# Deletar filas manualmente
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.incoming
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.outgoing
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.ack
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.campaign
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.campaign.start
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.schedule
docker exec whaticket-rabbitmq rabbitmqctl delete_queue onticket.maintenance

# Editar .env para habilitar DLX
nano .env
# Mudar: RABBITMQ_ENABLE_DLX=true

# Reiniciar backend
docker compose up -d backend
```

---

### **Problema 3: Docker Compose ainda tem valor hardcoded**

**Sintoma:**
```bash
grep RABBITMQ_ENABLE_DLX docker-compose.yml
# Retorna: - RABBITMQ_ENABLE_DLX=false
```

**Solução:**
```bash
# Editar docker-compose.yml
nano docker-compose.yml

# Procurar linha 228 e mudar:
# De: - RABBITMQ_ENABLE_DLX=false
# Para: - RABBITMQ_ENABLE_DLX=${RABBITMQ_ENABLE_DLX:-false}

# Recriar containers
docker compose up -d --force-recreate backend
```

---

### **Problema 4: Variável não está no container**

**Sintoma:**
```bash
docker exec backend env | grep RABBITMQ_ENABLE_DLX
# (não retorna nada)
```

**Solução:**
```bash
# Verificar se docker-compose.yml está correto
grep RABBITMQ_ENABLE_DLX docker-compose.yml

# Se estiver correto, recriar container
docker compose up -d --force-recreate backend

# Verificar novamente
docker exec backend env | grep RABBITMQ_ENABLE_DLX
```

---

## 📊 Comando de Verificação Rápida (One-Liner)

```bash
cd /root/helpchatsv2 && echo "=== .env ===" && grep RABBITMQ_ENABLE_DLX .env && echo "" && echo "=== docker-compose.yml ===" && grep RABBITMQ_ENABLE_DLX docker-compose.yml && echo "" && echo "=== Container ===" && docker exec backend env | grep RABBITMQ_ENABLE_DLX && echo "" && echo "=== Logs (últimas 3 linhas com DLX) ===" && docker compose logs backend | grep -i "DLX\|dead letter" | tail -3
```

---

## 🎯 Resultado Esperado (DLX Habilitado)

Se tudo estiver correto, você deve ver:

```bash
=== .env ===
RABBITMQ_ENABLE_DLX=true

=== docker-compose.yml ===
      - RABBITMQ_ENABLE_DLX=${RABBITMQ_ENABLE_DLX:-false}

=== Container ===
RABBITMQ_ENABLE_DLX=true

=== Logs (últimas 3 linhas com DLX) ===
✅ Dead Letter Exchange configurado com sucesso
✅ Fila onticket.incoming configurada com DLX
✅ Fila onticket.outgoing configurada com DLX
```

---

**Data:** 22 de Janeiro de 2025  
**Última Atualização:** 22 de Janeiro de 2025

