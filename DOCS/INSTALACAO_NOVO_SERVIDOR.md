# 🚀 INSTALAÇÃO EM NOVO SERVIDOR - DRAGONFLY

## ✅ STATUS: CONFIGURADO AUTOMATICAMENTE

**Resposta direta:** Sim! Quando você reinstalar o sistema em outro servidor usando o instalador, **já virá com Dragonfly configurado automaticamente**.

---

## 📋 O QUE FOI ATUALIZADO

### 1. Arquivo do Instalador Atualizado

**Arquivo:** `instalador-master/instalador-master/docker-compose.yml`

**Mudanças aplicadas:**
- ✅ **Valkey → Dragonfly:** Substituído `valkey/valkey:7.2-alpine` por `docker.dragonflydb.io/dragonflydb/dragonfly:latest`
- ✅ **Volumes atualizados:** `redis_volume` → `dragonfly_volume`
- ✅ **Variáveis de ambiente:** Todas as referências a `whaticket-redis` atualizadas para `whaticket-dragonfly`
- ✅ **Healthcheck atualizado:** Usando `redis-cli` (compatível com Dragonfly)

### 2. README do Instalador Atualizado

**Arquivo:** `instalador-master/instalador-master/README.md`

**Mudanças:**
- ✅ Documentação atualizada para mencionar Dragonfly
- ✅ Volume atualizado na documentação

---

## 🎯 O QUE SERÁ INSTALADO AUTOMATICAMENTE

### Serviços Principais:

| Serviço              | Imagem                                    | Status        |
| -------------------- | ----------------------------------------- | ------------- |
| Traefik              | `traefik:v2.11.7`                         | ✅ Mantido     |
| Backend              | `ghcr.io/.../backend:${DOCKER_TAG}`       | ✅ Mantido     |
| Frontend             | `ghcr.io/.../frontend:${DOCKER_TAG}`      | ✅ Mantido     |
| PostgreSQL           | `postgres:16.10`                          | ✅ Mantido     |
| PgBouncer            | `edoburu/pgbouncer`                       | ✅ Mantido     |
| **Dragonfly**        | `docker.dragonflydb.io/.../dragonfly:latest` | ✅ **NOVO** |
| RabbitMQ             | `rabbitmq:3.13-management`                | ✅ Mantido     |

### Volumes Criados:

- ✅ `traefik_letsencrypt` - Certificados SSL
- ✅ `postgres_volume` - Dados do PostgreSQL
- ✅ **`dragonfly_volume`** - Dados do Dragonfly (snapshots)
- ✅ `rabbitmq_volume` - Filas persistidas
- ✅ `backend_private` - Sessões WhatsApp
- ✅ `backend_public` - Uploads públicos

---

## 🔐 CREDENCIAIS PADRÃO

### Dragonfly:
- **Host:** `whaticket-dragonfly` (interno) ou `localhost:6379` (externo)
- **Senha:** Configurada via `${REDIS_PASSWORD}` no `.env`
- **Porta:** `6379`

**Acesso local via CLI:**
```bash
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} [COMANDO]
```


---

## 📝 VARIÁVEIS DE AMBIENTE

### Obrigatórias (já existentes):
```env
REDIS_PASSWORD=sua_senha_forte_aqui
```


---

## 🚀 PROCESSO DE INSTALAÇÃO

### 1. Executar o Instalador

O instalador automaticamente:
- ✅ Baixa a imagem do Dragonfly
- ✅ Configura os volumes
- ✅ Configura as variáveis de ambiente
- ✅ Inicia todos os serviços

### 2. Verificar Instalação

**Verificar Dragonfly:**
```bash
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} ping
# Deve retornar: PONG
```

**Acessar Dragonfly via CLI:**
```bash
# Conectar ao Dragonfly
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD}

# Ou executar comandos diretos
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} ping
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} INFO
```

### 3. Verificar Logs

```bash
docker compose logs whaticket-dragonfly
```

---

## 🔄 COMPATIBILIDADE

### ✅ Totalmente Compatível

- ✅ **Backend:** Usa `ioredis`, que é 100% compatível com Dragonfly
- ✅ **Código:** Nenhuma mudança necessária no código
- ✅ **Sessões WhatsApp:** Funcionam normalmente
- ✅ **Cache:** Funciona normalmente
- ✅ **Pub/Sub (Socket.io):** Funciona normalmente

### ⚠️ Diferenças (Transparentes)

- **Persistência:** Dragonfly usa snapshots (RDB), não AOF
- **Performance:** Dragonfly é mais rápido e usa menos memória
- **Threading:** Dragonfly é multi-threaded por padrão

**Todas essas diferenças são transparentes para o código!**

---

## 🛡️ SEGURANÇA EM PRODUÇÃO

### Dragonfly:

- ✅ Senha configurada via `REDIS_PASSWORD`
- ✅ Acesso apenas na rede interna do Docker
- ✅ Porta 6379 não exposta publicamente (apenas interna)

---

## 📊 MONITORAMENTO

### Via CLI:
```bash
# Informações do servidor
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} INFO

# Estatísticas
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} INFO stats

# Memória
docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} INFO memory
```

---

## ✅ CHECKLIST DE INSTALAÇÃO

### Antes de Instalar:
- [ ] Ter Docker e Docker Compose instalados
- [ ] Ter acesso ao repositório de imagens (GHCR)
- [ ] Preparar variáveis de ambiente (`.env`)

### Durante a Instalação:
- [ ] Instalador baixa Dragonfly automaticamente
- [ ] Volumes são criados automaticamente
- [ ] Serviços iniciam automaticamente

### Após a Instalação:
- [ ] Verificar Dragonfly está rodando: `docker ps | grep dragonfly`
- [ ] Testar conexão: `docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} ping`
- [ ] Verificar informações: `docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD} INFO`

---

## 🔧 TROUBLESHOOTING

### Dragonfly não inicia:
```bash
docker compose logs whaticket-dragonfly
# Verificar erros de configuração
```


### Backend não conecta ao Dragonfly:
```bash
# Verificar variável REDIS_URI no backend
docker exec backend env | grep REDIS

# Verificar se Dragonfly está acessível
docker exec backend ping whaticket-dragonfly
```

---

## 📚 DOCUMENTAÇÃO RELACIONADA

- `ANALISE_DRAGONFLY_MIGRACAO.md` - Análise da migração
- `GUIA_MIGRACAO_DRAGONFLY.md` - Guia de migração
- `GUIA_MONITORAMENTO_DRAGONFLY.md` - Monitoramento

---

## ✅ CONCLUSÃO

**Sim, está tudo configurado!** Quando você usar o instalador em um novo servidor:

1. ✅ **Dragonfly será instalado automaticamente** (substituindo Valkey)
2. ✅ **Tudo funcionará sem mudanças no código**
3. ✅ **Compatibilidade 100% garantida**
4. ✅ **Mais seguro** (sem interface web exposta)

**Acesso ao Dragonfly:**
- Via CLI local: `docker exec whaticket-dragonfly redis-cli -a ${REDIS_PASSWORD}`
- Ou usando ferramentas desktop locais (Another Redis Desktop Manager, etc.)

---

**Documento criado em:** 2025-11-17  
**Status:** Instalador atualizado e pronto para uso

