# ✅ INSTALADOR CORRIGIDO - CRYPTO_SECRET_KEY

## 📝 Resumo da Correção

O instalador foi atualizado para garantir que `CRYPTO_SECRET_KEY` seja:

1. **Gerada automaticamente** durante atualizações se não existir no `.env`
2. **Salva no `.env`** durante o processo de atualização
3. **Garantida no `docker-compose.yml`** através de uma função de segurança que verifica e adiciona se necessário

## 🔧 O que foi corrigido:

1. A função `generate_internal_secrets()` já gerava a chave corretamente
2. O `save_env_file()` já salvava a chave no `.env`
3. **NOVO**: Adicionada função `ensure_crypto_secret_key_in_compose()` que garante que a variável esteja no `docker-compose.yml`
4. A função é chamada após copiar o template em:
   - `update_docker_compose_for_update()` (atualizações)
   - `copy_docker_compose_template_and_adjust()` (novas instalações)

## ⚠️ Se ainda precisar aplicar manualmente (não recomendado):

---

# 🔧 Solução Manual: Adicionar CRYPTO_SECRET_KEY na Produção (APENAS SE NECESSÁRIO)

## 🚨 Problema

A `CRYPTO_SECRET_KEY` não está no `.env` nem no `docker-compose.yml` na produção, causando erro 500 ao acessar configurações.

**NOTA**: O instalador foi corrigido para fazer isso automaticamente. Use a solução manual apenas se realmente necessário.

## ✅ Solução Manual (Aplicar Agora)

Execute os seguintes comandos no servidor de produção:

### 1. Adicionar CRYPTO_SECRET_KEY no .env

```bash
cd ~/helpchatsv2

# Gerar a chave e adicionar ao .env
echo "" >> .env
echo "# CRYPTO_SECRET_KEY: Chave para criptografia de API keys (adicionada manualmente)" >> .env
echo "CRYPTO_SECRET_KEY=$(openssl rand -hex 32)" >> .env

# Verificar se foi adicionada
grep CRYPTO_SECRET_KEY .env
```

### 2. Adicionar CRYPTO_SECRET_KEY no docker-compose.yml

```bash
cd ~/helpchatsv2

# Criar backup
cp docker-compose.yml docker-compose.yml.backup

# Adicionar a variável após MASTER_KEY
sed -i '/MASTER_KEY=${MASTER_KEY}/a\      - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}' docker-compose.yml

# Verificar se foi adicionada
grep -A 2 "MASTER_KEY" docker-compose.yml | grep CRYPTO_SECRET_KEY
```

**OU editar manualmente:**

Abra o arquivo `docker-compose.yml` e na seção `environment` do serviço `backend`, encontre:

```yaml
      - MASTER_KEY=${MASTER_KEY}
      # BAILEYS
```

E altere para:

```yaml
      - MASTER_KEY=${MASTER_KEY}
      - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}
      # BAILEYS
```

### 3. Reiniciar o container do backend

```bash
cd ~/helpchatsv2
docker compose restart backend
```

### 4. Verificar se funcionou

```bash
# Verificar se a variável está no container
docker exec backend env | grep CRYPTO_SECRET_KEY

# Verificar logs (não deve mais aparecer erro "Secret key not found")
docker logs backend --tail 20
```

## 📝 Script Completo (Copy & Paste)

Execute tudo de uma vez:

```bash
cd ~/helpchatsv2

# 1. Adicionar CRYPTO_SECRET_KEY no .env
if ! grep -q "CRYPTO_SECRET_KEY=" .env; then
  echo "" >> .env
  echo "# CRYPTO_SECRET_KEY: Chave para criptografia de API keys" >> .env
  echo "CRYPTO_SECRET_KEY=$(openssl rand -hex 32)" >> .env
  echo "✅ CRYPTO_SECRET_KEY adicionada ao .env"
else
  echo "⚠️  CRYPTO_SECRET_KEY já existe no .env"
fi

# 2. Adicionar CRYPTO_SECRET_KEY no docker-compose.yml
if ! grep -q "CRYPTO_SECRET_KEY=" docker-compose.yml; then
  cp docker-compose.yml docker-compose.yml.backup
  sed -i '/MASTER_KEY=${MASTER_KEY}/a\      - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}' docker-compose.yml
  echo "✅ CRYPTO_SECRET_KEY adicionada ao docker-compose.yml"
else
  echo "⚠️  CRYPTO_SECRET_KEY já existe no docker-compose.yml"
fi

# 3. Reiniciar backend
echo "🔄 Reiniciando container backend..."
docker compose restart backend

# 4. Aguardar alguns segundos
sleep 5

# 5. Verificar
echo ""
echo "🔍 Verificando:"
docker exec backend env | grep CRYPTO_SECRET_KEY && echo "✅ CRYPTO_SECRET_KEY está no container" || echo "❌ CRYPTO_SECRET_KEY NÃO está no container"
```

## ⚠️ Importante

- Se você já tinha API keys configuradas (OpenAI, Groq, Gemini), elas precisarão ser reconfiguradas porque foram criptografadas com uma chave diferente (ou nenhuma chave).
- A nova chave será usada para criptografar novas API keys.
- API keys antigas não poderão ser descriptografadas com a nova chave.

---

**Data:** 2025-12-30  
**Status:** Solução manual para aplicar imediatamente

