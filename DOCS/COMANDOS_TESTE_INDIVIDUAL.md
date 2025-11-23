# 🔍 Comandos para Testar Containers Individualmente

## 1. Parar tudo e limpar

```bash
cd /root/helpchatsv2
docker compose down -v
docker system prune -f
```

## 2. Testar containers UM POR UM

```bash
# Teste 1: PostgreSQL
docker compose up -d whaticket-postgres
docker compose ps
docker compose logs whaticket-postgres

# Teste 2: Dragonfly (Redis)
docker compose up -d whaticket-dragonfly
docker compose ps
docker compose logs whaticket-dragonfly

# Teste 3: RabbitMQ  
docker compose up -d whaticket-rabbitmq
docker compose ps
docker compose logs whaticket-rabbitmq

# Teste 4: PgBouncer
docker compose up -d whaticket-pgbouncer
docker compose ps
docker compose logs whaticket-pgbouncer

# Teste 5: WhatsMeow
docker compose up -d whatsmeow-service
docker compose ps
docker compose logs whatsmeow-service

# Teste 6: Backend
docker compose up -d backend
docker compose ps
docker compose logs backend --tail=50

# Teste 7: Frontend
docker compose up -d frontend
docker compose ps
docker compose logs frontend --tail=50

# Teste 8: Traefik (esse deve falhar)
docker compose up -d traefik
docker compose ps
docker compose logs traefik
```

## 3. Ver qual container falhou

```bash
docker compose ps -a
```

## 4. Ver logs de erro

```bash
docker compose logs --tail=100
```

## 5. Solução RÁPIDA - Remover Traefik manualmente

```bash
cd /root/helpchatsv2

# Backup
cp docker-compose.yml docker-compose.yml.backup

# Remover Traefik comentando as linhas
sed -i '/^  traefik:/,/^  [a-z]/ { /^  traefik:/,/^  [a-z]/ { /^  [a-z][^t]/! s/^/#/ } }' docker-compose.yml

# OU deletar o override se existir
rm -f docker-compose.override.yml

# Criar novo override simples
cat > docker-compose.override.yml <<'EOF'
services:
  backend:
    ports:
      - "8080:8080"
  
  frontend:
    ports:
      - "3000:3000"
EOF

# Iniciar SEM o Traefik
docker compose up -d whaticket-postgres whaticket-dragonfly whaticket-rabbitmq whaticket-pgbouncer whatsmeow-service backend frontend
```

## 6. Verificar se funcionou

```bash
docker compose ps
curl http://localhost:8080
curl http://localhost:3000
```

## 7. Se AINDA não funcionar - ÚLTIMA SOLUÇÃO

Execute no HOST Proxmox:

```bash
nano /etc/pve/lxc/301.conf

# Adicione:
lxc.apparmor.profile = unconfined
lxc.cgroup2.devices.allow = a
lxc.cap.drop =
lxc.mount.auto = proc:rw sys:rw

# Reinicie
pct stop 301 && pct start 301
```

