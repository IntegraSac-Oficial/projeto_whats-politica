# 🔍 Diagnóstico: CRYPTO_SECRET_KEY ainda não funcionando

## ❌ Problema Atual

Erro 500 em `GET /companySettings/1` - backend ainda não tem `CRYPTO_SECRET_KEY`.

## ⚡ Solução Rápida (Script Automático)

Execute este script para diagnosticar e corrigir automaticamente:

```bash
cd ~/helpchatsv2
curl -o fix_crypto_secret_key.sh https://raw.githubusercontent.com/SEU_REPO/fix_crypto_secret_key.sh
chmod +x fix_crypto_secret_key.sh
bash fix_crypto_secret_key.sh
```

**OU copie o conteúdo do arquivo `fix_crypto_secret_key.sh` e execute localmente.**

## 🔍 Comandos para Diagnosticar

Execute estes comandos na produção para identificar o problema:

### 1. Verificar se está no .env
```bash
cd ~/helpchatsv2
grep CRYPTO_SECRET_KEY .env
```

### 2. Verificar se está no docker-compose.yml
```bash
cd ~/helpchatsv2
grep -A 2 "MASTER_KEY" docker-compose.yml | grep CRYPTO_SECRET_KEY
```

### 3. Verificar se está no container
```bash
docker exec backend env | grep CRYPTO_SECRET_KEY
```

### 4. Verificar logs do backend
```bash
docker logs backend --tail 50 | grep -i crypto
docker logs backend --tail 50 | grep -i "secret key not found"
```

## 🔧 Soluções Possíveis

### Solução A: Variável não está no .env

Se `grep CRYPTO_SECRET_KEY .env` retornar vazio:

```bash
cd ~/helpchatsv2

# Gerar e adicionar ao .env
echo "" >> .env
echo "# CRYPTO_SECRET_KEY: Chave para criptografia de API keys" >> .env
echo "CRYPTO_SECRET_KEY=$(openssl rand -hex 32)" >> .env

# Verificar
grep CRYPTO_SECRET_KEY .env
```

### Solução B: Variável não está no docker-compose.yml

Se `grep CRYPTO_SECRET_KEY docker-compose.yml` retornar vazio:

```bash
cd ~/helpchatsv2

# Backup
cp docker-compose.yml docker-compose.yml.backup

# Adicionar após MASTER_KEY
sed -i '/MASTER_KEY=${MASTER_KEY}/a\      - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}' docker-compose.yml

# Verificar
grep -A 2 "MASTER_KEY" docker-compose.yml | grep CRYPTO_SECRET_KEY
```

### Solução C: Container precisa ser reiniciado

Mesmo que a variável esteja no `.env` e no `docker-compose.yml`, o container precisa ser reiniciado para pegar as novas variáveis:

```bash
cd ~/helpchatsv2

# Parar o backend
docker compose stop backend

# Recriar o container (não recria volumes)
docker compose up -d backend

# Verificar se a variável está no container
sleep 5
docker exec backend env | grep CRYPTO_SECRET_KEY
```

### Solução D: Reexecutar a atualização com o instalador corrigido

Se você ainda não aplicou o instalador corrigido na produção:

```bash
cd ~/helpchatsv2-instalador

# Fazer pull das mudanças
git pull

# Reexecutar a atualização
bash install.sh
# Escolha: Atualizar → GHCR → etc.
```

## ✅ Verificação Final

Após aplicar qualquer solução acima, verifique:

```bash
# 1. Verificar no .env
grep CRYPTO_SECRET_KEY ~/helpchatsv2/.env

# 2. Verificar no docker-compose.yml
grep CRYPTO_SECRET_KEY ~/helpchatsv2/docker-compose.yml

# 3. Verificar no container
docker exec backend env | grep CRYPTO_SECRET_KEY

# 4. Verificar logs (não deve mais aparecer "Secret key not found")
docker logs backend --tail 20 | grep -i "secret key"

# 5. Testar endpoint (deve retornar 200, não 500)
curl -H "Authorization: Bearer SEU_TOKEN" https://chatapi.nowai.com.br/companySettings/1
```

## 🎯 Ordem Recomendada de Execução

1. **Primeiro**: Verifique onde está faltando (comandos de diagnóstico acima)
2. **Segundo**: Se faltar no `.env` → Aplicar Solução A
3. **Terceiro**: Se faltar no `docker-compose.yml` → Aplicar Solução B
4. **Quarto**: Sempre reinicie o container → Aplicar Solução C
5. **Quinto**: Se ainda não funcionar → Reexecutar atualização (Solução D)

## ⚠️ Importante

- **SEMPRE reinicie o container backend** após alterar variáveis de ambiente
- Use `docker compose restart backend` OU `docker compose up -d backend`
- Aguarde alguns segundos antes de verificar os logs

