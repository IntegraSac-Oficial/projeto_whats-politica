# 🗑️ Como Deletar Filas do RabbitMQ

## 📋 Método 1: Interface Web (RabbitMQ Management)

### Passo a Passo:

1. **Acesse o RabbitMQ Management:**
   - URL: `http://seu-ip:15672` ou `http://localhost:15672`
   - Login: credenciais configuradas (geralmente `admin`)

2. **Vá para a aba "Queues and Streams"**

3. **Para cada fila que deseja deletar:**
   - Clique no **nome da fila** (ex: `onticket.incoming`)
   - Role até o final da página de detalhes
   - Clique no botão **"Delete"** ou **"Delete queue"**
   - Confirme a exclusão

4. **Filas a deletar (para habilitar DLX):**
   - ✅ `onticket.incoming`
   - ✅ `onticket.outgoing`
   - ✅ `onticket.ack`
   - ✅ `onticket.campaign`
   - ✅ `onticket.campaign.start`
   - ✅ `onticket.schedule`
   - ✅ `onticket.maintenance`

5. **NÃO deletar:**
   - ❌ `onticket.dead` (fila de Dead Letter - pode manter)

---

## 📋 Método 2: Via Linha de Comando (RabbitMQ CLI)

### Pré-requisitos:
- Acesso ao container/servidor onde RabbitMQ está rodando
- RabbitMQ Management Plugin habilitado

### Comandos:

#### Se RabbitMQ está em Docker:
```bash
# Acessar o container
docker exec -it nome-do-container-rabbitmq bash

# Deletar filas individualmente
rabbitmqctl delete_queue onticket.incoming
rabbitmqctl delete_queue onticket.outgoing
rabbitmqctl delete_queue onticket.ack
rabbitmqctl delete_queue onticket.campaign
rabbitmqctl delete_queue onticket.campaign.start
rabbitmqctl delete_queue onticket.schedule
rabbitmqctl delete_queue onticket.maintenance
```

#### Se RabbitMQ está instalado diretamente:
```bash
# Deletar filas individualmente
rabbitmqctl delete_queue onticket.incoming
rabbitmqctl delete_queue onticket.outgoing
rabbitmqctl delete_queue onticket.ack
rabbitmqctl delete_queue onticket.campaign
rabbitmqctl delete_queue onticket.campaign.start
rabbitmqctl delete_queue onticket.schedule
rabbitmqctl delete_queue onticket.maintenance
```

---

## 📋 Método 3: Via HTTP API

### Usando curl:

```bash
# Configurações
RABBITMQ_HOST="localhost"
RABBITMQ_PORT="15672"
RABBITMQ_USER="admin"
RABBITMQ_PASS="sua-senha"
VHOST="%2F"  # / codificado (default vhost)

# Deletar fila
curl -u ${RABBITMQ_USER}:${RABBITMQ_PASS} \
  -X DELETE \
  http://${RABBITMQ_HOST}:${RABBITMQ_PORT}/api/queues/${VHOST}/onticket.incoming
```

### Script para deletar todas de uma vez:

```bash
#!/bin/bash
RABBITMQ_HOST="localhost"
RABBITMQ_PORT="15672"
RABBITMQ_USER="admin"
RABBITMQ_PASS="sua-senha"
VHOST="%2F"

QUEUES=(
  "onticket.incoming"
  "onticket.outgoing"
  "onticket.ack"
  "onticket.campaign"
  "onticket.campaign.start"
  "onticket.schedule"
  "onticket.maintenance"
)

for queue in "${QUEUES[@]}"; do
  echo "Deletando fila: $queue"
  curl -u ${RABBITMQ_USER}:${RABBITMQ_PASS} \
    -X DELETE \
    http://${RABBITMQ_HOST}:${RABBITMQ_PORT}/api/queues/${VHOST}/${queue}
  echo ""
done

echo "✅ Todas as filas foram deletadas!"
```

---

## ⚠️ IMPORTANTE

### Antes de Deletar:

1. **Parar o Backend:**
   ```bash
   docker-compose stop backend
   # ou
   pm2 stop backend
   ```

2. **Verificar Mensagens Pendentes:**
   - Se houver mensagens importantes nas filas, processe-as primeiro
   - Ou faça backup se necessário

3. **Deletar as Filas:**
   - Use um dos métodos acima

4. **Verificar `.env`:**
   - Certifique-se que `RABBITMQ_ENABLE_DLX=true` está configurado

5. **Reiniciar o Backend:**
   ```bash
   docker-compose up -d backend
   # ou
   pm2 start backend
   ```

6. **Verificar Logs:**
   - As filas devem ser recriadas automaticamente com DLX habilitado
   - Procure por: `✅ Fila onticket.incoming configurada com DLX`

---

## 🔍 Verificação Pós-Deleção

### Na Interface Web:
1. Vá para "Queues and Streams"
2. Verifique que as filas foram recriadas
3. Clique em uma fila para ver detalhes
4. Verifique se há configuração de "Dead letter exchange" (deve mostrar `messages.dlx`)

### Via Logs:
```bash
# Verificar logs do backend
docker-compose logs backend | grep "DLX"
# ou
pm2 logs backend | grep "DLX"
```

### Resultado Esperado:
```
✅ Fila onticket.incoming configurada com DLX
✅ Fila onticket.outgoing configurada com DLX
✅ Fila onticket.ack configurada com DLX
...
```

---

## 🚨 Troubleshooting

### Erro: "Queue is in use"
- **Causa:** Backend ainda está rodando e usando as filas
- **Solução:** Pare o backend antes de deletar

### Erro: "Queue not found"
- **Causa:** Fila já foi deletada ou não existe
- **Solução:** Ignore e continue com as outras

### Filas não são recriadas com DLX
- **Causa:** `RABBITMQ_ENABLE_DLX` não está como `true`
- **Solução:** Verifique o `.env` e reinicie o backend

---

**Data:** 22 de Janeiro de 2025  
**Última Atualização:** 22 de Janeiro de 2025

