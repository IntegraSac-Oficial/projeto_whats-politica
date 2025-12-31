# ✅ Correção do Instalador - CRYPTO_SECRET_KEY

## 📋 Resumo

O instalador foi corrigido para garantir que `CRYPTO_SECRET_KEY` seja automaticamente gerada, salva no `.env` e adicionada ao `docker-compose.yml` durante atualizações.

## 🔧 Mudanças Implementadas

### 1. Função de Segurança Adicionada

Nova função `ensure_crypto_secret_key_in_compose()` que:
- Verifica se `CRYPTO_SECRET_KEY` já está presente no `docker-compose.yml`
- Se não estiver, adiciona automaticamente após `MASTER_KEY`
- Funciona como fallback de segurança caso o template não tenha a variável

### 2. Integração nos Fluxos de Instalação

A função é chamada automaticamente em:
- `update_docker_compose_for_update()` - Durante atualizações (após copiar template)
- `copy_docker_compose_template_and_adjust()` - Durante novas instalações (após copiar template)

### 3. Fluxo Completo

Durante uma atualização:

1. ✅ `collect_data_update_simplified()` carrega `.env` existente
2. ✅ `generate_internal_secrets()` gera `CRYPTO_SECRET_KEY` se não existir
3. ✅ `run_update_ghcr_installation()` tem verificação adicional para garantir que a chave não está vazia
4. ✅ `save_env_file()` salva `CRYPTO_SECRET_KEY` no `.env`
5. ✅ `copy_docker_compose_template_and_adjust()` copia o template do `docker-compose.yml`
6. ✅ **NOVO**: `ensure_crypto_secret_key_in_compose()` garante que a variável está no `docker-compose.yml`

## 📝 Código Adicionado

```bash
ensure_crypto_secret_key_in_compose() {
  local target_compose_file="$APP_DIR/docker-compose.yml"
  
  if [ ! -f "$target_compose_file" ]; then
    return 0
  fi
  
  # Verificar se já existe
  if grep -A 50 "backend:" "$target_compose_file" 2>/dev/null | grep -q "CRYPTO_SECRET_KEY="; then
    return 0
  fi
  
  # Adicionar se não existir
  echo_info "Garantindo que CRYPTO_SECRET_KEY está presente no docker-compose.yml..."
  sed -i.bak '/MASTER_KEY=${MASTER_KEY}/a\      - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}' "$target_compose_file" 2>/dev/null
  rm -f "${target_compose_file}.bak" 2>/dev/null
  
  if grep -q "CRYPTO_SECRET_KEY=" "$target_compose_file" 2>/dev/null; then
    echo_success "CRYPTO_SECRET_KEY adicionada ao docker-compose.yml."
    return 0
  else
    echo_warning "Não foi possível adicionar CRYPTO_SECRET_KEY automaticamente."
    return 1
  fi
}
```

## ✅ Como Testar

1. Faça `git pull` do instalador na produção
2. Execute a atualização normalmente: `bash install.sh`
3. Após a atualização, verifique:
   ```bash
   # Verificar no .env
   grep CRYPTO_SECRET_KEY ~/helpchatsv2/.env
   
   # Verificar no docker-compose.yml
   grep CRYPTO_SECRET_KEY ~/helpchatsv2/docker-compose.yml
   
   # Verificar no container
   docker exec backend env | grep CRYPTO_SECRET_KEY
   ```

## 🎯 Resultado Esperado

- ✅ `CRYPTO_SECRET_KEY` gerada automaticamente se não existir
- ✅ `CRYPTO_SECRET_KEY` salva no `.env`
- ✅ `CRYPTO_SECRET_KEY` presente no `docker-compose.yml` (template + verificação de segurança)
- ✅ Container backend recebe a variável corretamente
- ✅ Sem mais erros "Secret key not found"

---

**Data:** 2025-12-30  
**Status:** ✅ Corrigido e pronto para uso

