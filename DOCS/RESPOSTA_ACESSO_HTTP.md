# 🔐 RESPOSTA: ACESSO HTTP DRAGONFLY

## ⚠️ PROBLEMA IDENTIFICADO

A interface HTTP nativa do Dragonfly (`http://localhost:6379/`) **tem limitações conhecidas** com autenticação Basic Auth. Por isso, mesmo com a senha correta (`123456`), o login pode não funcionar.

**Isso NÃO é um problema do seu sistema** - é uma limitação conhecida do Dragonfly.

---

## ✅ SOLUÇÕES PRÁTICAS

### Solução 1: Redis Commander (Já Instalado) ⭐ RECOMENDADO

**Acessar:**
```
http://localhost:8081
```

**Credenciais:**
- ✅ **Não precisa fazer login!**
- ✅ Já está configurado para conectar automaticamente
- ✅ Apenas abra o navegador

**Se não conectar automaticamente na primeira vez:**
1. Na interface do Redis Commander, clique em "Add Redis Connection"
2. Preencha:
   - **Connection Name:** Dragonfly
   - **Host:** `onticket-dragonfly` (ou `localhost` se estiver na mesma máquina)
   - **Port:** `6379`
   - **Password:** `123456` (ou a senha que está no seu `.env`)
3. Clique em "Add"

---

### Solução 2: Another Redis Desktop Manager (Melhor Opção)

**Por quê é melhor:**
- ✅ Interface muito mais moderna
- ✅ Não precisa de container
- ✅ Funciona offline
- ✅ Mais recursos e funcionalidades

**Download:**
https://github.com/qishibo/AnotherRedisDesktopManager/releases

**Configuração:**
1. Instale o aplicativo
2. Abra e clique em "New Connection"
3. Preencha:
   - **Name:** Dragonfly
   - **Host:** `localhost`
   - **Port:** `6379`
   - **Password:** `123456` (ou a senha do seu `.env`)
   - **Type:** `Redis` (compatível com Dragonfly)
4. Clique em "Connect"

---

### Solução 3: Comandos CLI (Mais Rápido)

**Para tarefas rápidas:**

```bash
# Ver todas as chaves
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "*"

# Ver chaves de sessão
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "sessions:*"

# Ver informações
docker exec onticket-dragonfly redis-cli -a 123456 INFO

# Ver memória
docker exec onticket-dragonfly redis-cli -a 123456 INFO memory
```

---

## 🔑 SOBRE A SENHA

### Qual Senha Usar?

**A senha está no seu arquivo `.env`:**

Procure por:
```env
REDIS_PASSWORD=sua_senha_aqui
```

OU

```env
REDIS_URI=redis://:sua_senha_aqui@localhost:6379
```

**Se não encontrar no `.env`:**
- A senha padrão é: `123456`

### Verificar Senha Atual:

```bash
# Ver qual senha está configurada
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG GET requirepass
```

---

## 📝 RESUMO

### Para Interface Gráfica:

1. **Redis Commander:** `http://localhost:8081` (já instalado)
2. **Another Redis Desktop Manager:** Download e instalar (recomendado)

### Para Comandos:

```bash
docker exec onticket-dragonfly redis-cli -a [SENHA_DO_ENV] [COMANDO]
```

### Sobre a Interface HTTP Nativa:

- ❌ Tem problemas conhecidos com autenticação
- ✅ Use Redis Commander ou Desktop App (mais confiável)
- ✅ Ou use CLI (sempre funciona)

---

## ✅ RECOMENDAÇÃO

**Use Redis Commander:**
- ✅ Acesse: `http://localhost:8081`
- ✅ Já está instalado e configurado
- ✅ Funciona perfeitamente

**OU Another Redis Desktop Manager:**
- ✅ Melhor interface
- ✅ Mais recursos
- ✅ Não precisa de container

---

**A interface HTTP nativa do Dragonfly tem limitações - use uma das soluções acima!**

