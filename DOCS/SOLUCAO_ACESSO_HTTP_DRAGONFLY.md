# 🔧 SOLUÇÃO: ACESSO HTTP DRAGONFLY

## ⚠️ PROBLEMA IDENTIFICADO

A interface HTTP do Dragonfly (`http://localhost:6379/`) está pedindo autenticação, mas o login não está funcionando mesmo com a senha correta.

---

## ✅ SOLUÇÕES

### Solução 1: Desabilitar Autenticação HTTP (Mais Fácil) ⭐ RECOMENDADO

**Habilitar acesso sem senha na interface HTTP:**

```bash
# Desabilitar autenticação HTTP (apenas para interface web)
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG SET admin_nopass true
```

**Depois disso:**
- ✅ Acesse `http://localhost:6379/` sem autenticação
- ⚠️ A porta Redis (6379) ainda requer senha para comandos
- ✅ Seguro: apenas a interface web fica sem senha

**Para tornar permanente, adicione ao services-dev.yml:**
```yaml
command:
  - "--admin_nopass", "true"  # Acesso HTTP sem senha
```

---

### Solução 2: Usar Ferramenta Gráfica Externa (Melhor UX)

**Recomendação:** Use uma ferramenta gráfica externa ao invés da interface HTTP nativa.

#### Opção A: Redis Commander (Interface Web)

**Adicionar ao `services-dev.yml`:**
```yaml
  redis-commander:
    image: rediscommander/redis-commander:latest
    container_name: redis-commander
    ports:
      - "8081:8081"  # Porta diferente do backend (8080)
    environment:
      - REDIS_HOSTS=local:onticket-dragonfly:6379
      - REDIS_PASSWORD=123456
    depends_on:
      - onticket-dragonfly
    logging: *default-logging
```

**Acessar:** `http://localhost:8081`

**Vantagens:**
- ✅ Interface moderna e fácil de usar
- ✅ Não precisa de autenticação HTTP complicada
- ✅ Visualização de dados melhor
- ✅ Porta diferente (não conflita com backend)

#### Opção B: Another Redis Desktop Manager (Desktop App)

**Download:** https://github.com/qishibo/AnotherRedisDesktopManager/releases

**Configuração:**
- Host: `localhost`
- Port: `6379`
- Password: `123456` (a senha do Redis)
- Type: `Redis` (compatível com Dragonfly)

**Vantagens:**
- ✅ Aplicativo standalone
- ✅ Não precisa de container
- ✅ Interface muito melhor
- ✅ Funciona offline

---

### Solução 3: Usar Apenas CLI (Mais Prático)

**Se não precisar de interface gráfica:**

```bash
# Comandos úteis
docker exec onticket-dragonfly redis-cli -a 123456 INFO
docker exec onticket-dragonfly redis-cli -a 123456 KEYS "*"
docker exec onticket-dragonfly redis-cli -a 123456 MONITOR
```

**Vantagens:**
- ✅ Funciona sempre
- ✅ Sem problemas de autenticação
- ✅ Mais rápido para tarefas simples

---

## 🎯 RECOMENDAÇÃO FINAL

### Para Uso Diário:

1. **Desabilitar autenticação HTTP** (Solução 1)
   - Mais rápido
   - Funciona imediatamente

2. **OU instalar Redis Commander** (Solução 2A)
   - Melhor experiência
   - Interface profissional

3. **OU usar Another Redis Desktop Manager** (Solução 2B)
   - Melhor de todas
   - Não precisa de container

### Para Produção:

- ⚠️ **NÃO desabilitar autenticação HTTP** em produção
- ✅ Usar ferramenta externa (Redis Commander ou Desktop App)
- ✅ Ou usar apenas CLI/Prometheus

---

## 🔧 IMPLEMENTAÇÃO RÁPIDA

### Opção 1: Desabilitar Auth HTTP (Agora)

```bash
docker exec onticket-dragonfly redis-cli -a 123456 CONFIG SET admin_nopass true
```

Depois acesse: `http://localhost:6379/` (sem login)

### Opção 2: Instalar Redis Commander

```bash
# Adicionar ao services-dev.yml (já documentado acima)
docker compose -f services-dev.yml up -d redis-commander
```

Acessar: `http://localhost:8081`

---

## 📝 NOTA IMPORTANTE

**Por que a interface HTTP não funciona com senha?**

A interface HTTP do Dragonfly pode ter limitações na autenticação Basic Auth. Por isso:
- ✅ CLI funciona perfeitamente (usa protocolo Redis)
- ⚠️ HTTP pode ter problemas de autenticação
- ✅ Ferramentas externas são mais confiáveis

**Solução:** Use ferramenta externa ou desabilite auth HTTP apenas para desenvolvimento.

---

**Documento criado em:** 2025-11-17  
**Status:** Soluções práticas para acesso HTTP

