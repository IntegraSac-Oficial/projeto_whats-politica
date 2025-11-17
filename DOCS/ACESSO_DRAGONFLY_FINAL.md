# 🔐 ACESSO DRAGONFLY - GUIA DEFINITIVO

## ⚠️ PROBLEMA COM INTERFACE HTTP NATIVA

A interface HTTP nativa do Dragonfly (`http://localhost:6379/`) tem **limitações conhecidas** com autenticação Basic Auth. Por isso, mesmo com a senha correta, pode não funcionar.

---

## ✅ SOLUÇÕES PRÁTICAS

### Solução 1: Redis Commander (Interface Web) ⭐ RECOMENDADO

**Status:** ✅ Instalado e configurado

**Acessar:**
```
http://localhost:8081
```

**Credenciais:**
- ❌ **Não precisa de login!** (já configurado com senha do Dragonfly)
- ✅ Apenas abra o navegador e acesse

**O que você verá:**
- Interface web moderna
- Todas as chaves do Dragonfly
- Visualização de dados
- Execução de comandos
- Estatísticas

**Se não conectar automaticamente:**
1. Clique em "Add Redis Connection"
2. Preencha:
   - **Name:** Dragonfly
   - **Host:** `onticket-dragonfly` (ou `localhost`)
   - **Port:** `6379`
   - **Password:** `123456` (ou a senha do seu .env)
3. Clique em "Add"

---

### Solução 2: Another Redis Desktop Manager (Desktop App)

**Download:** https://github.com/qishibo/AnotherRedisDesktopManager/releases

**Configuração:**
1. Abra o aplicativo
2. Clique em "New Connection"
3. Preencha:
   - **Name:** Dragonfly
   - **Host:** `localhost`
   - **Port:** `6379`
   - **Password:** `123456` (ou a senha do seu .env)
   - **Type:** `Redis` (compatível com Dragonfly)
4. Clique em "Connect"

**Vantagens:**
- ✅ Interface muito melhor
- ✅ Não precisa de container
- ✅ Funciona offline
- ✅ Mais recursos

---

### Solução 3: Comandos CLI (Mais Rápido)

**Para tarefas rápidas, use CLI:**

```bash
# Ver todas as chaves
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "*"

# Ver chaves de sessão
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*"

# Ver informações
docker exec onticket-dragonfly redis-cli -a 123456 INFO

# Monitorar em tempo real
docker exec onticket-dragonfly redis-cli -a 123456 MONITOR
```

---

## 🔑 SOBRE A SENHA

### Qual Senha Usar?

**A senha está em um destes lugares:**

1. **No arquivo `.env`:**
   ```env
   REDIS_PASSWORD=sua_senha_aqui
   ```

2. **Ou na `REDIS_URI`:**
   ```env
   REDIS_URI=redis://:sua_senha_aqui@localhost:6379
   ```

3. **Se não encontrar:** A senha padrão é `123456`

### Como Verificar Qual Senha Está Sendo Usada:

```bash
# Ver senha configurada no Dragonfly
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG GET requirepass
```

**Atualmente configurada:** `123456`

---

## 📝 RESUMO RÁPIDO

### Para Acessar Visualmente:

1. **Redis Commander (Web):**
   - URL: `http://localhost:8081`
   - ✅ Já instalado
   - ✅ Sem login necessário (já configurado)

2. **Another Redis Desktop Manager (Desktop):**
   - Download e instalar
   - Host: `localhost`
   - Port: `6379`
   - Password: `123456` (ou do .env)

### Para Comandos Rápidos:

```bash
docker exec onticket-dragonfly redis-cli -a 123456 [COMANDO]
```

---

## ⚠️ NOTA SOBRE INTERFACE HTTP NATIVA

**Por que não funciona?**

A interface HTTP nativa do Dragonfly (`http://localhost:6379/`) tem problemas conhecidos com autenticação Basic Auth. Por isso:
- ❌ Login pode não funcionar mesmo com senha correta
- ✅ Use Redis Commander ou Desktop App (mais confiável)
- ✅ Ou use CLI (sempre funciona)

**Não é um problema do seu sistema** - é uma limitação conhecida do Dragonfly.

---

## ✅ RECOMENDAÇÃO FINAL

**Use Redis Commander:**
- ✅ Já está instalado
- ✅ Acesse: `http://localhost:8081`
- ✅ Funciona perfeitamente
- ✅ Interface moderna

**OU Another Redis Desktop Manager:**
- ✅ Melhor interface
- ✅ Mais recursos
- ✅ Não precisa de container

---

**Documento criado em:** 2025-11-17  
**Status:** Soluções práticas para acesso

