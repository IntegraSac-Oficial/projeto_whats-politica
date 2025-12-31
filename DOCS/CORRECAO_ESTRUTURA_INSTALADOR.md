# 🔧 Correção da Estrutura do Instalador

## ❌ Problema Identificado

A estrutura de pastas está duplicada:

```
helpchatsv2-instalador-main/
  ├── install.sh              ✅ Correto (raiz)
  ├── docker-compose.yml      ✅ Correto (raiz)
  ├── config/                 ✅ Correto (raiz)
  └── helpchatsv2-instalador-main/  ❌ DUPLICADO (pasta dentro de outra)
      ├── install.sh          ❌ Duplicado
      ├── docker-compose.yml  ❌ Duplicado
      └── config/             ❌ Duplicado
```

O problema é que o script usa `$(pwd)/docker-compose.yml`, então depende do diretório onde é executado. Se o usuário entrar na pasta interna, ele usa os arquivos errados.

## ✅ Solução

### Opção 1: Remover pasta duplicada (Recomendado)

```bash
cd helpchatsv2-instalador-main
rm -rf helpchatsv2-instalador-main/
```

### Opção 2: Ajustar script para detectar sua própria localização

Modificar o `install.sh` para detectar automaticamente sua localização e usar o caminho correto.

## 🔧 Implementação da Opção 2

Modificar o início do `install.sh`:

```bash
#!/bin/bash
set -e

# --- Detectar diretório do script ---
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"

# --- Global ---
SCRIPT_VERSION="1.0.0"
ENV_FILE=".env"
APP_DIR="/root/helpchatsv2"
DOCKER_COMPOSE_TEMPLATE_PATH="$SCRIPT_DIR/docker-compose.yml"
CONFIG_TEMPLATE_DIR="$SCRIPT_DIR/config"
```

Isso garante que o script sempre use os arquivos do mesmo diretório onde ele está, independentemente de onde é executado.

## 📋 Plano de Ação

1. ✅ Remover pasta duplicada `helpchatsv2-instalador-main/helpchatsv2-instalador-main/`
2. ✅ Ajustar `install.sh` para usar `SCRIPT_DIR` ao invés de `$(pwd)`
3. ✅ Testar que o script funciona corretamente

