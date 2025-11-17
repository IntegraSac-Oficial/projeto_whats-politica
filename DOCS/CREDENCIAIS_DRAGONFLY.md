# 🔐 CREDENCIAIS DE ACESSO - DRAGONFLY

## ✅ INFORMAÇÃO IMPORTANTE

**SIM, é a mesma senha do Redis!** 

O Dragonfly é 100% compatível com Redis, então usa **exatamente as mesmas credenciais**.

---

## 🔑 CREDENCIAIS

### Para Acessar o Dragonfly

**Usuário:** ❌ **NÃO TEM** (Redis/Dragonfly não usa usuário por padrão)

**Senha:** ✅ **A mesma do Redis configurada no `.env`**

### Onde Encontrar

No seu arquivo `.env`, procure por:

```env
REDIS_PASSWORD=sua_senha_aqui
```

OU

```env
REDIS_URI=redis://:sua_senha_aqui@localhost:6379
```

**Se não encontrar `REDIS_PASSWORD` no .env:**
- A senha padrão é: `123456` (conforme `services-dev.yml`)

---

## 📝 FORMATO DAS CREDENCIAIS

### 1. Via CLI (redis-cli)

```bash
# Formato: redis-cli -a SENHA
docker exec onticket-dragonfly redis-cli -a SUA_SENHA_AQUI ping
```

**Exemplo:**
```bash
# Se a senha for "123456"
docker exec onticket-dragonfly redis-cli -a 123456 ping

# Se a senha for "minhasenha123"
docker exec onticket-dragonfly redis-cli -a minhasenha123 ping
```

### 2. Via URL de Conexão (REDIS_URI)

**Formato:**
```
redis://:SENHA@HOST:PORT
```

**Exemplos:**
```env
# Com senha
REDIS_URI=redis://:123456@localhost:6379

# Ou com hostname do container
REDIS_URI=redis://:123456@onticket-dragonfly:6379

# Sem senha (não recomendado)
REDIS_URI=redis://localhost:6379
```

### 3. Via Interface HTTP

**URL:** `http://localhost:6379/`

**Autenticação:**
- Método: Basic Auth
- Usuário: (deixar vazio ou qualquer valor)
- Senha: A senha do Redis configurada

**Exemplo com curl:**
```bash
curl -u :SUA_SENHA http://localhost:6379/
```

---

## 🔍 COMO VERIFICAR A SENHA ATUAL

### Opção 1: Verificar no .env

```bash
# No PowerShell
Get-Content .env | Select-String -Pattern "REDIS"
```

### Opção 2: Verificar no Container

```bash
# Ver senha configurada no Dragonfly
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG GET requirepass
```

### Opção 3: Testar Conexão

```bash
# Testar com a senha que você acha que é
docker exec onticket-dragonfly redis-cli -a SUA_SENHA ping

# Se retornar "PONG", a senha está correta!
```

---

## 🎯 RESUMO RÁPIDO

### Para Acessar:

1. **CLI:**
   ```bash
   docker exec onticket-dragonfly redis-cli -a [SENHA_DO_ENV] [COMANDO]
   ```

2. **URL de Conexão:**
   ```
   redis://:[SENHA_DO_ENV]@localhost:6379
   ```

3. **Interface HTTP:**
   - URL: `http://localhost:6379/`
   - Usuário: (vazio)
   - Senha: [SENHA_DO_ENV]

### Onde Está a Senha:

- ✅ No arquivo `.env` como `REDIS_PASSWORD`
- ✅ Ou na `REDIS_URI` no formato `redis://:senha@host:port`
- ✅ Se não encontrar, padrão é `123456`

---

## ⚠️ IMPORTANTE

1. **Não há usuário:** Redis/Dragonfly não usa autenticação por usuário por padrão
2. **Apenas senha:** Apenas a senha é necessária
3. **Mesma senha:** É a mesma senha que você usava para o Valkey/Redis
4. **Segurança:** Se a senha estiver no `.env`, use essa mesma senha

---

## 🔒 SEGURANÇA

**Recomendações:**
- ✅ Use senha forte em produção
- ✅ Não commite o `.env` no Git
- ✅ Altere a senha padrão `123456` em produção

---

**Documento criado em:** 2025-11-17  
**Status:** Guia de credenciais

