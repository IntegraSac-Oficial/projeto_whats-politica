# 🔧 Solução Definitiva para LXC/Proxmox

## Opção 1: Configurar o Container LXC (Recomendado)

### No HOST Proxmox (via SSH):

```bash
# 1. Identifique o ID do container
pct list

# 2. Edite o arquivo de configuração (substitua 301 pelo seu ID)
nano /etc/pve/lxc/301.conf

# 3. Adicione no final do arquivo:
lxc.apparmor.profile = unconfined
lxc.cgroup2.devices.allow = a
lxc.cap.drop =
lxc.mount.auto = proc:rw sys:rw

# 4. Salve e saia (Ctrl+X, Y, Enter)

# 5. Reinicie o container
pct stop 301
pct start 301
```

### Dentro do Container:

```bash
# 1. Entre no container
pct enter 301

# 2. Configure o sysctl
echo "net.ipv4.ip_unprivileged_port_start=0" >> /etc/sysctl.conf
sysctl -p

# 3. Teste a instalação
cd /root/helpchatsv2-instalador
./install.sh
```

---

## Opção 2: Usar Portas Altas (Solução Rápida)

Se não tiver acesso ao host Proxmox, modifique o docker-compose para usar portas altas:

### Crie um arquivo override:

```bash
cd /root/helpchatsv2

cat > docker-compose.override.yml <<'EOF'
services:
  traefik:
    ports:
      - "8080:80"
      - "8443:443"
    command:
      - "--api.dashboard=true"
      - "--api.insecure=true"
      - "--providers.docker.endpoint=unix:///var/run/docker.sock"
      - "--providers.docker.exposedbydefault=false"
      - "--providers.docker.network=network_public"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.letsencryptresolver.acme.httpchallenge=true"
      - "--certificatesresolvers.letsencryptresolver.acme.httpchallenge.entrypoint=web"
      - "--certificatesresolvers.letsencryptresolver.acme.email=${EMAIL}"
      - "--certificatesresolvers.letsencryptresolver.acme.storage=/letsencrypt/acme.json"
      - "--log.level=INFO"
EOF

# Inicie os containers
docker compose up -d
```

**NOTA:** Com portas altas, você acessará:
- Frontend: https://seu-dominio:8443
- Backend: https://seu-backend:8443

---

## Opção 3: Remover Traefik Temporariamente

Para testar se o problema é só o Traefik:

```bash
cd /root/helpchatsv2

# Crie override sem Traefik
cat > docker-compose.override.yml <<'EOF'
services:
  traefik:
    deploy:
      replicas: 0
  
  backend:
    ports:
      - "8080:8080"
  
  frontend:
    ports:
      - "3000:3000"
EOF

# Inicie sem Traefik
docker compose up -d
```

---

## Por que parou de funcionar?

O Docker mudou como lida com sysctls em containers LXC. Antes ignorava, agora valida estritamente.

A solução definitiva é a **Opção 1** - configurar o container LXC corretamente no Proxmox.
