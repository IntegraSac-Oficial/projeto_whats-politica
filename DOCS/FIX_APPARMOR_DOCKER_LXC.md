# 🔧 Fix AppArmor Docker em LXC - SOLUÇÃO IMEDIATA

## ⚡ Execute AGORA (dentro do container):

```bash
# 1. Criar/editar daemon.json
sudo mkdir -p /etc/docker

# 2. Adicionar configuração para ignorar AppArmor
sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  },
  "storage-driver": "overlay2",
  "default-ulimits": {
    "nofile": {
      "Name": "nofile",
      "Hard": 65536,
      "Soft": 65536
    }
  },
  "security-opt": [
    "apparmor=unconfined"
  ]
}
EOF

# 3. Reiniciar Docker
sudo systemctl restart docker
sleep 3

# 4. Verificar se funcionou
docker info | grep -i apparmor

# 5. Testar um container
docker run --rm hello-world

# 6. Se funcionou, tentar o postgres
cd /root/helpchatsv2
docker compose up -d whaticket-postgres
```

## 🔍 Se ainda não funcionar:

### Verificar versão do Docker:

```bash
docker version
```

### Se Docker > 24.0, fazer downgrade:

```bash
# Parar Docker
sudo systemctl stop docker

# Instalar versão 24.0
sudo apt-get update
sudo apt-get install -y docker-ce=5:24.0.7-1~ubuntu.22.04~jammy docker-ce-cli=5:24.0.7-1~ubuntu.22.04~jammy containerd.io

# Fixar versão
sudo apt-mark hold docker-ce docker-ce-cli containerd.io

# Reiniciar
sudo systemctl start docker
```

## 📋 Configuração LXC no HOST Proxmox:

Certifique-se que o arquivo `/etc/pve/lxc/301.conf` tem:

```
features: nesting=1
lxc.apparmor.profile: unconfined
lxc.cgroup2.devices.allow: a
lxc.cap.drop:
lxc.mount.auto: proc:rw sys:rw
```

## ✅ Teste Final:

```bash
cd /root/helpchatsv2
docker compose up -d
docker compose ps
```

Se todos os containers iniciarem, está resolvido! 🎉

