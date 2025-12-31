# 🔍 Comandos para Verificar CRYPTO_SECRET_KEY

## 📋 Verificações Necessárias

### 1. Verificar se `CRYPTO_SECRET_KEY` existe no `.env` do host

```bash
# Verificar se a variável existe no .env
cd ~/helpchatsv2
grep CRYPTO_SECRET_KEY .env
```

**Resultado esperado:**
```
CRYPTO_SECRET_KEY=affe0a5f6e7ab64c4d9c4160c420749375d0a05676d5bf2d02cb69caaeee6c9e
```

**Se não aparecer nada ou aparecer vazio:** A variável não está no `.env`

---

### 2. Verificar se `CRYPTO_SECRET_KEY` está disponível dentro do container do backend

```bash
# Verificar a variável dentro do container
docker exec backend env | grep CRYPTO_SECRET_KEY
```

**Resultado esperado:**
```
CRYPTO_SECRET_KEY=affe0a5f6e7ab64c4d9c4160c420749375d0a05676d5bf2d02cb69caaeee6c9e
```

**Se não aparecer nada:** A variável não está sendo passada para o container

---

### 3. Verificar se `CRYPTO_SECRET_KEY` está no docker-compose.yml

```bash
# Verificar se está no docker-compose.yml
cd ~/helpchatsv2
grep -A 50 "backend:" docker-compose.yml | grep CRYPTO_SECRET_KEY
```

**Se não aparecer nada:** A variável precisa ser adicionada ao docker-compose.yml

---

### 4. Verificar os logs do backend para ver o erro completo

```bash
# Ver os últimos logs do backend
docker logs backend --tail 100

# Ou verificar erros específicos
docker logs backend 2>&1 | grep -i "crypto\|secret"
```

---

## ⚠️ PROBLEMA IDENTIFICADO

Olhando o `docker-compose.yml`, **a variável `CRYPTO_SECRET_KEY` NÃO está sendo passada ao container do backend!**

O `docker-compose.yml` precisa ser atualizado para incluir:

```yaml
environment:
  # ... outras variáveis ...
  - MASTER_KEY=${MASTER_KEY}
  - CRYPTO_SECRET_KEY=${CRYPTO_SECRET_KEY}  # <-- FALTA ESTA LINHA
  # ... outras variáveis ...
```

---

## 🔧 Solução

### Passo 1: Verificar se está no .env
```bash
cd ~/helpchatsv2
grep CRYPTO_SECRET_KEY .env
```

### Passo 2: Se não estiver, adicionar ao .env (se necessário)
O instalador já deve ter adicionado, mas verifique.

### Passo 3: Adicionar ao docker-compose.yml
Editar o `docker-compose.yml` e adicionar `CRYPTO_SECRET_KEY` na seção `environment` do serviço `backend`, após `MASTER_KEY`.

### Passo 4: Reiniciar o container
```bash
cd ~/helpchatsv2
docker compose restart backend
```

---

## 📝 Comandos Rápidos (Copy & Paste)

```bash
# 1. Verificar no .env
cd ~/helpchatsv2 && grep CRYPTO_SECRET_KEY .env

# 2. Verificar no container
docker exec backend env | grep CRYPTO_SECRET_KEY

# 3. Verificar no docker-compose.yml
grep -A 50 "backend:" docker-compose.yml | grep CRYPTO_SECRET_KEY

# 4. Ver logs do backend
docker logs backend --tail 50
```

