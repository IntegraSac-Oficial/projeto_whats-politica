# 🔒 SEGURANÇA - REDIS COMMANDER

## ⚠️ PROBLEMA DE SEGURANÇA IDENTIFICADO

Você está **100% correto**! O Redis Commander sem autenticação HTTP é um **risco de segurança**, especialmente se:
- A porta 8081 estiver exposta na internet
- Múltiplas pessoas tiverem acesso à rede
- Estiver em ambiente de produção

---

## ✅ SOLUÇÃO IMPLEMENTADA

### Autenticação HTTP Adicionada

**Configuração aplicada:**
```yaml
environment:
  - HTTP_USER=${REDIS_COMMANDER_USER:-admin}
  - HTTP_PASSWORD=${REDIS_COMMANDER_PASSWORD:-admin123}
```

**Credenciais Padrão (Desenvolvimento):**
- **Usuário:** `admin`
- **Senha:** `admin123`

**⚠️ IMPORTANTE:** Altere essas credenciais em produção!

---

## 🔐 COMO CONFIGURAR SENHA PERSONALIZADA

### Opção 1: Via Variáveis de Ambiente (.env)

**Adicione ao seu arquivo `.env`:**
```env
REDIS_COMMANDER_USER=seu_usuario_aqui
REDIS_COMMANDER_PASSWORD=sua_senha_forte_aqui
```

**Depois reinicie:**
```bash
docker compose -f services-dev.yml restart redis-commander
```

### Opção 2: Via services-dev.yml (Direto)

**Edite o `services-dev.yml`:**
```yaml
environment:
  - HTTP_USER=seu_usuario
  - HTTP_PASSWORD=sua_senha_forte
```

---

## 🎯 ACESSO AGORA

**URL:** `http://localhost:8081`

**Credenciais:**
- **Usuário:** `admin` (ou o que você configurou)
- **Senha:** `admin123` (ou a que você configurou)

**Depois do login:**
- ✅ Você verá a interface do Redis Commander
- ✅ Já conectado ao Dragonfly (senha do Redis já configurada)
- ✅ Pode visualizar todas as chaves

---

## 🔒 RECOMENDAÇÕES DE SEGURANÇA

### Para Desenvolvimento:

✅ **Aceitável:**
- Usar credenciais simples (`admin/admin123`)
- Acesso apenas na rede local
- Porta não exposta na internet

### Para Produção:

⚠️ **OBRIGATÓRIO:**
1. **Alterar credenciais:**
   ```env
   REDIS_COMMANDER_USER=usuario_forte
   REDIS_COMMANDER_PASSWORD=senha_muito_forte_aqui
   ```

2. **Restringir acesso:**
   - Não expor porta 8081 na internet
   - Usar VPN ou rede privada
   - Ou usar reverse proxy com autenticação adicional

3. **Considerar remover em produção:**
   - Se não precisar de interface gráfica
   - Usar apenas CLI ou ferramentas desktop
   - Ou usar apenas em ambiente de desenvolvimento

---

## 🛡️ ALTERNATIVAS MAIS SEGURAS

### Opção 1: Another Redis Desktop Manager (Desktop)

**Vantagens:**
- ✅ Não expõe porta HTTP
- ✅ Acesso apenas local
- ✅ Mais seguro

**Desvantagens:**
- ⚠️ Precisa instalar no computador
- ⚠️ Não acessível remotamente

### Opção 2: CLI Apenas

**Mais seguro:**
```bash
docker exec onticket-dragonfly redis-cli -a 123456 [COMANDO]
```

**Vantagens:**
- ✅ Sem interface web exposta
- ✅ Mais seguro
- ✅ Funciona sempre

### Opção 3: Redis Commander com VPN/Proxy

**Para acesso remoto seguro:**
- ✅ Usar VPN para acessar
- ✅ Ou usar reverse proxy (Nginx) com autenticação
- ✅ Ou usar túnel SSH

---

## 📝 CHECKLIST DE SEGURANÇA

### Desenvolvimento:
- [x] Autenticação HTTP configurada
- [ ] Alterar credenciais padrão (recomendado)
- [ ] Porta 8081 apenas na rede local

### Produção:
- [ ] Credenciais fortes configuradas
- [ ] Porta 8081 não exposta na internet
- [ ] Acesso via VPN ou rede privada
- [ ] Ou considerar remover Redis Commander

---

## ✅ STATUS ATUAL

**Configuração:**
- ✅ Autenticação HTTP habilitada
- ✅ Credenciais: `admin` / `admin123`
- ⚠️ **Ação necessária:** Alterar credenciais em produção

**Acesso:**
1. Abra: `http://localhost:8081`
2. Faça login com: `admin` / `admin123`
3. Interface já conectada ao Dragonfly

---

## 🔧 ALTERAR CREDENCIAIS AGORA

**Para alterar as credenciais:**

1. **Adicione ao `.env`:**
   ```env
   REDIS_COMMANDER_USER=meu_usuario_seguro
   REDIS_COMMANDER_PASSWORD=minha_senha_forte_123
   ```

2. **Reinicie:**
   ```bash
   docker compose -f services-dev.yml restart redis-commander
   ```

3. **Acesse novamente:**
   - URL: `http://localhost:8081`
   - Use as novas credenciais

---

**Documento criado em:** 2025-11-17  
**Status:** Segurança configurada

