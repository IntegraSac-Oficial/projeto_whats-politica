# 📋 Análise Completa: Instalador e Ajustes Necessários

## 🎯 Objetivo da Análise

Analisar o instalador antigo (`instalador-master`) e o sistema atual (`helpchatsV2-production`) para identificar todos os ajustes necessários para:
1. Incluir o serviço **WhatsMeow** no instalador
2. Ajustar referências do GitHub (organização antiga → repositório pessoal)
3. Preparar para imagens prontas no GitHub Container Registry (GHCR)
4. Garantir compatibilidade com todas as implementações recentes

---

## 📊 Comparação: Instalador Antigo vs Sistema Atual

### 🔍 Serviços no Docker Compose

#### Instalador Antigo (`instalador-master/docker-compose.yml`)
- ✅ Traefik
- ✅ PostgreSQL (whaticket-postgres)
- ✅ PgBouncer (whaticket-pgbouncer)
- ✅ Dragonfly (whaticket-dragonfly) - Redis compatível
- ✅ RabbitMQ (whaticket-rabbitmq)
- ✅ Backend
- ✅ Frontend
- ❌ **WhatsMeow Service** - **FALTANDO**

#### Sistema Atual (`helpchatsV2-production/services-dev.yml`)
- ✅ PostgreSQL (onticket-postgres)
- ✅ PgBouncer (onticket-pgbouncer)
- ✅ Dragonfly (onticket-dragonfly)
- ✅ RabbitMQ (onticket-rabbitmq)
- ✅ **WhatsMeow Service** - **PRESENTE** ⭐

---

## 🔴 PONTOS CRÍTICOS A AJUSTAR

### 1. ⚠️ ADICIONAR SERVIÇO WHATSMEOW NO DOCKER-COMPOSE DO INSTALADOR

**Localização:** `instalador-master/instalador-master/docker-compose.yml`

**O que adicionar:**

```yaml
  whatsmeow-service:
    image: ghcr.io/${GHCR_IMAGE_USER}/${GHCR_IMAGE_REPO}/whatsmeow-service:${DOCKER_TAG}
    pull_policy: always
    container_name: whatsmeow-service
    restart: unless-stopped
    environment:
      - DATABASE_URL=postgres://${DB_USER}:${DB_PASS}@whaticket-pgbouncer:6432/${DB_NAME}?sslmode=disable
      - API_KEY=${WHATSMEOW_API_KEY}
      - PORT=8080
      - LOG_LEVEL=info
      - WHATSAPP_SESSION_DIR=/app/sessions
      - TZ=America/Sao_Paulo
    depends_on:
      whaticket-postgres:
        condition: service_healthy
      whaticket-pgbouncer:
        condition: service_started
    volumes:
      - whatsmeow_sessions:/app/sessions
    networks:
      - network_public
    logging: *default-logging
```

**E adicionar no volume:**
```yaml
volumes:
  # ... volumes existentes ...
  whatsmeow_sessions:
```

**Observações:**
- O serviço precisa de acesso ao PostgreSQL (via PgBouncer)
- Precisa de volume persistente para sessões WhatsApp
- API_KEY precisa ser gerada/configurada no instalador
- Porta interna 8080 (não exposta externamente, apenas na rede Docker)

---

### 2. 🔧 ADICIONAR VARIÁVEIS DE AMBIENTE NO INSTALADOR

**Localização:** `instalador-master/instalador-master/install.sh`

#### 2.1. Função para coletar API_KEY do WhatsMeow

**Adicionar nova função:**
```bash
collect_whatsmeow_config() {
  echo_info "Configuração do WhatsMeow Service:"
  prompt_for_variable "WHATSMEOW_API_KEY" "  API Key do WhatsMeow (deixe em branco para gerar automaticamente)" "${WHATSMEOW_API_KEY_CURRENT}"
  if [ -z "$WHATSMEOW_API_KEY" ]; then
    WHATSMEOW_API_KEY=$(generate_long_secure_string 32)
    echo_info "API Key do WhatsMeow gerada automaticamente."
  fi
}
```

#### 2.2. Adicionar no `.env` gerado

**No arquivo `save_env_file()`, adicionar:**
```bash
# --- WhatsMeow Service ---
WHATSMEOW_API_KEY=${WHATSMEOW_API_KEY}
WHATSMEOW_API_URL=http://whatsmeow-service:8080
WHATSMEOW_WS_URL=ws://whatsmeow-service:8080
```

#### 2.3. Carregar variável existente

**Na função `load_env_file()`, adicionar:**
```bash
WHATSMEOW_API_KEY_CURRENT="$WHATSMEOW_API_KEY"
```

#### 2.4. Incluir na coleta de dados

**Nas funções `collect_all_data_new_install()` e `collect_data_update()`, adicionar:**
```bash
collect_whatsmeow_config
```

---

### 3. 🌐 AJUSTAR REFERÊNCIAS DO GITHUB

#### 3.1. Organização Antiga → Repositório Pessoal

**Problema Atual:**
- Instalador usa: `oplanov2-entrega` (organização antiga)
- Repositório: `entrega-oplanov2` (organização antiga)
- Sistema atual está no seu GitHub pessoal

**O que ajustar:**

**Arquivo:** `instalador-master/instalador-master/install.sh`

**Linha 280-281:**
```bash
# ANTES:
prompt_for_variable "GHCR_IMAGE_USER" "  Usuário/Organização do GitHub para as imagens" "${GHCR_IMAGE_USER_CURRENT}" "oplanov2-entrega" "oplanov2-entrega"
prompt_for_variable "GHCR_IMAGE_REPO" "  Nome do Repositório no GitHub para as imagens" "${GHCR_IMAGE_REPO_CURRENT}" "entrega-oplanov2" "entrega-oplanov2"

# DEPOIS (ajustar para seu usuário/repositório):
prompt_for_variable "GHCR_IMAGE_USER" "  Usuário/Organização do GitHub para as imagens" "${GHCR_IMAGE_USER_CURRENT}" "SEU_USUARIO_GITHUB" "SEU_USUARIO_GITHUB"
prompt_for_variable "GHCR_IMAGE_REPO" "  Nome do Repositório no GitHub para as imagens" "${GHCR_IMAGE_REPO_CURRENT}" "SEU_REPOSITORIO" "SEU_REPOSITORIO"
```

**Arquivo:** `instalador-master/instalador-master/install.sh`

**Linha 527-528 (valores padrão no .env):**
```bash
# ANTES:
GHCR_IMAGE_USER=${GHCR_IMAGE_USER:-oplanov2-entrega}
GHCR_IMAGE_REPO=${GHCR_IMAGE_REPO:-entrega-oplanov2}

# DEPOIS:
GHCR_IMAGE_USER=${GHCR_IMAGE_USER:-SEU_USUARIO_GITHUB}
GHCR_IMAGE_REPO=${GHCR_IMAGE_REPO:-SEU_REPOSITORIO}
```

**Arquivo:** `instalador-master/instalador-master/README.md`

**Linha 124 (clone do repositório):**
```markdown
# ANTES:
git clone https://github.com/oplanov2-entrega/instalador.git

# DEPOIS:
git clone https://github.com/SEU_USUARIO_GITHUB/instalador.git
```

**Linha 147-148 (tabela de perguntas):**
```markdown
# ANTES:
| Usuário do GHCR                            | Pressione **Enter** para usar `oplanov2-entrega`.        |
| Repositório do GHCR                        | Pressione **Enter** para usar `entrega-oplanov2`.      |

# DEPOIS:
| Usuário do GHCR                            | Pressione **Enter** para usar `SEU_USUARIO_GITHUB`.        |
| Repositório do GHCR                        | Pressione **Enter** para usar `SEU_REPOSITORIO`.      |
```

---

### 4. 🐳 PREPARAR IMAGEM WHATSMEOW NO GHCR

#### 4.1. Criar GitHub Actions Workflow

**Criar arquivo:** `.github/workflows/deploy-whatsmeow.yml`

```yaml
name: 🚀 WhatsMeow Service CI/CD

on:
  push:
    branches:
      - develop
      - production
    paths:
      - "whatsmeow-service/**"
      - ".github/workflows/deploy-whatsmeow.yml"
  workflow_dispatch:

jobs:
  build-and-push-whatsmeow:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - name: Baixando código
        uses: actions/checkout@v4

      - name: Definindo metadados para a imagem Docker
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}/whatsmeow-service
          tags: |
            type=raw,value=latest,enable=${{ github.ref_name == 'production' }}
            type=raw,value=develop,enable=${{ github.ref_name == 'develop' }}
            type=sha,format=short

      - name: Login no GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Configurando Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Gerando e publicando imagem do WhatsMeow
        uses: docker/build-push-action@v6
        with:
          context: ./whatsmeow-service
          file: ./whatsmeow-service/Dockerfile
          push: true
          platforms: linux/amd64
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha,scope=whatsmeow
          cache-to: type=gha,scope=whatsmeow,mode=max
          provenance: false
          sbom: false
```

#### 4.2. Ajustar Workflow de Manutenção

**Arquivo:** `.github/workflows/repo-mainteinance.yml`

**Adicionar WhatsMeow na limpeza:**
```yaml
PACKAGE_WHATSMEOW: entrega-oplanov2%2Fwhatsmeow-service
```

**E incluir na lógica de limpeza de imagens antigas.**

---

### 5. 🔄 AJUSTAR NOMES DE SERVIÇOS (CONSISTÊNCIA)

**Problema:** O instalador usa prefixo `whaticket-*` e o sistema atual usa `onticket-*`

**Decisão necessária:**
- Manter `whaticket-*` no instalador (já está assim)
- OU migrar tudo para `onticket-*` (mais trabalho)

**Recomendação:** Manter `whaticket-*` no instalador para não quebrar instalações existentes, mas documentar que internamente pode variar.

---

### 6. 📝 ATUALIZAR README DO INSTALADOR

**Adicionar seção sobre WhatsMeow:**

```markdown
### 7. Serviços adicionais
8. **WhatsMeow Service** – Serviço Go para conexões WhatsApp via WhatsMeow (alternativa ao Baileys)
```

**Adicionar na tabela de serviços:**
```markdown
| WhatsMeow Service      | `ghcr.io/<org>/<repo>/whatsmeow-service:${DOCKER_TAG}` | Serviço Go para WhatsApp via WhatsMeow |
```

**Adicionar volume:**
```markdown
| `whatsmeow_sessions`   | Sessões WhatsApp do WhatsMeow                        |
```

---

### 7. 🔐 VARIÁVEIS DE AMBIENTE NO BACKEND

**Verificar se o backend precisa das variáveis:**

No `docker-compose.yml` do instalador, adicionar no serviço `backend`:

```yaml
environment:
  # ... variáveis existentes ...
  # WhatsMeow
  - WHATSMEOW_API_KEY=${WHATSMEOW_API_KEY}
  - WHATSMEOW_API_URL=http://whatsmeow-service:8080
  - WHATSMEOW_WS_URL=ws://whatsmeow-service:8080
```

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

### Fase 1: Ajustes no Instalador
- [ ] Adicionar serviço `whatsmeow-service` no `docker-compose.yml`
- [ ] Adicionar volume `whatsmeow_sessions`
- [ ] Criar função `collect_whatsmeow_config()` no `install.sh`
- [ ] Adicionar `WHATSMEOW_API_KEY` no `.env` gerado
- [ ] Incluir coleta de dados do WhatsMeow no fluxo de instalação
- [ ] Adicionar variáveis WhatsMeow no serviço `backend` do compose

### Fase 2: Ajustes GitHub
- [ ] Atualizar valores padrão de `GHCR_IMAGE_USER` e `GHCR_IMAGE_REPO`
- [ ] Atualizar README com novo repositório
- [ ] Atualizar exemplos no README
- [ ] Verificar todas as referências à organização antiga

### Fase 3: GitHub Actions
- [ ] Criar workflow `.github/workflows/deploy-whatsmeow.yml`
- [ ] Ajustar workflow de manutenção para incluir WhatsMeow
- [ ] Testar build e push da imagem WhatsMeow
- [ ] Verificar permissões do repositório para GHCR

### Fase 4: Documentação
- [ ] Atualizar README do instalador com WhatsMeow
- [ ] Adicionar WhatsMeow na lista de serviços
- [ ] Documentar variáveis de ambiente do WhatsMeow
- [ ] Atualizar comandos úteis (se necessário)

### Fase 5: Testes
- [ ] Testar instalação completa com WhatsMeow
- [ ] Verificar se o serviço inicia corretamente
- [ ] Testar conexão do backend com WhatsMeow
- [ ] Validar que as imagens são baixadas do GHCR corretamente

---

## 🚀 ORIENTAÇÕES PARA GITHUB

### 1. Configurar Repositório Pessoal

#### 1.1. Criar/Configurar Repositório
```bash
# Se ainda não criou o repositório no seu GitHub pessoal:
# 1. Acesse: https://github.com/new
# 2. Crie um repositório (ex: helpchatsv2-instalador)
# 3. Configure como público ou privado (GHCR funciona com ambos)
```

#### 1.2. Configurar GitHub Container Registry (GHCR)

**Passo 1: Habilitar Packages no Repositório**
- Vá em: `Settings` → `General` → `Features`
- Certifique-se que `Packages` está habilitado

**Passo 2: Configurar Permissões do Workflow**
- Vá em: `Settings` → `Actions` → `General`
- Em "Workflow permissions", selecione:
  - ✅ Read and write permissions
  - ✅ Allow GitHub Actions to create and approve pull requests

**Passo 3: Criar Personal Access Token (PAT)**
1. Acesse: https://github.com/settings/tokens
2. Clique em: `Generate new token (classic)`
3. Nome: `GHCR Push Token`
4. Escopos necessários:
   - ✅ `write:packages` (para fazer push de imagens)
   - ✅ `read:packages` (para ler imagens)
   - ✅ `delete:packages` (opcional, para limpeza)
5. Gere e copie o token (não será exibido novamente!)

**Passo 4: Configurar Secrets (se necessário)**
- Normalmente o `GITHUB_TOKEN` automático já funciona
- Se precisar de token customizado:
  - Vá em: `Settings` → `Secrets and variables` → `Actions`
  - Adicione: `GHCR_TOKEN` com o valor do PAT criado

---

### 2. Estrutura de Imagens no GHCR

Após configurar os workflows, as imagens serão publicadas em:

```
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/backend:latest
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/backend:develop
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/frontend:latest
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/frontend:develop
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/whatsmeow-service:latest
ghcr.io/SEU_USUARIO_GITHUB/SEU_REPOSITORIO/whatsmeow-service:develop
```

**Visualizar imagens:**
- Acesse: `https://github.com/SEU_USUARIO_GITHUB?tab=packages`
- Ou: `https://github.com/orgs/SEU_USUARIO_GITHUB/packages` (se for organização)

---

### 3. Configurar Visibilidade das Imagens

**Opção 1: Públicas (Recomendado para facilitar instalação)**
- Imagens públicas podem ser baixadas sem autenticação
- Mais fácil para instalações
- Qualquer um pode ver/puxar as imagens

**Como tornar pública:**
1. Acesse o pacote no GitHub
2. Vá em: `Package settings` → `Change visibility`
3. Selecione: `Public`

**Opção 2: Privadas**
- Requer autenticação para baixar
- Mais seguro, mas usuários precisam de token

**Recomendação:** Comece com públicas para facilitar, depois pode tornar privadas se necessário.

---

### 4. Migração de Organização para Pessoal

**Se você tem imagens na organização antiga:**

#### Opção A: Copiar Imagens (Manual)
```bash
# 1. Fazer pull da imagem antiga
docker pull ghcr.io/oplanov2-entrega/entrega-oplanov2/backend:latest

# 2. Fazer tag com novo nome
docker tag ghcr.io/oplanov2-entrega/entrega-oplanov2/backend:latest \
           ghcr.io/SEU_USUARIO/SEU_REPO/backend:latest

# 3. Fazer login no GHCR
echo "SEU_TOKEN" | docker login ghcr.io -u SEU_USUARIO --password-stdin

# 4. Fazer push
docker push ghcr.io/SEU_USUARIO/SEU_REPO/backend:latest
```

#### Opção B: Rebuild (Recomendado)
- Deixar os workflows fazerem rebuild automático
- Mais limpo e garante que está usando código atualizado

---

### 5. Configurar Branch Protection (Opcional mas Recomendado)

Para branches `production` e `develop`:

1. Vá em: `Settings` → `Branches`
2. Adicione regra para `production`:
   - ✅ Require pull request reviews
   - ✅ Require status checks to pass
   - ✅ Require branches to be up to date
3. Adicione regra para `develop`:
   - ✅ Require pull request reviews (opcional)

---

## 🔍 DIFERENÇAS IDENTIFICADAS ENTRE INSTALADOR E SISTEMA ATUAL

### 1. Nomes de Containers
- **Instalador:** `whaticket-*`
- **Sistema Atual:** `onticket-*`
- **Ação:** Manter no instalador como está (compatibilidade)

### 2. Estrutura de Rede
- **Instalador:** Usa `network_public` (bridge)
- **Sistema Atual:** Usa `default` network
- **Ação:** Manter `network_public` no instalador (mais explícito)

### 3. Variáveis de Ambiente
- **Instalador:** Gera `.env` completo
- **Sistema Atual:** Usa `services-dev.yml` com variáveis inline
- **Ação:** Manter `.env` no instalador (melhor para produção)

### 4. Portas Expostas
- **Instalador:** Apenas Traefik expõe 80/443
- **Sistema Atual:** Expõe várias portas (dev)
- **Ação:** Manter como está (instalador é para produção)

---

## ⚠️ PONTOS DE ATENÇÃO

### 1. Compatibilidade com Instalações Existentes
- Ao adicionar WhatsMeow, instalações antigas não terão o serviço
- Considerar fazer upgrade automático ou aviso

### 2. Dependências do WhatsMeow
- O serviço precisa do PostgreSQL rodando
- Precisa de volume persistente
- API_KEY deve ser segura

### 3. Recursos do Servidor
- WhatsMeow adiciona consumo de RAM/CPU
- Considerar nos requisitos mínimos do servidor

### 4. Migração de Dados
- Se houver instalações antigas, verificar se precisam migração
- Sessões do WhatsMeow são armazenadas no volume

---

## 📊 RESUMO EXECUTIVO

### O que precisa ser feito:

1. ✅ **Adicionar WhatsMeow Service** no docker-compose do instalador
2. ✅ **Criar função de coleta** de configuração do WhatsMeow
3. ✅ **Ajustar referências GitHub** (organização → pessoal)
4. ✅ **Criar workflow CI/CD** para build da imagem WhatsMeow
5. ✅ **Atualizar documentação** com informações do WhatsMeow
6. ✅ **Configurar GHCR** no repositório pessoal
7. ✅ **Testar instalação completa** com todos os serviços

### Prioridade:

1. **ALTA:** Ajustar referências GitHub (bloqueia uso)
2. **ALTA:** Adicionar WhatsMeow no compose (funcionalidade)
3. **MÉDIA:** Criar workflow CI/CD (automação)
4. **MÉDIA:** Atualizar documentação (usabilidade)
5. **BAIXA:** Otimizações e melhorias

---

## 🎯 PRÓXIMOS PASSOS

1. **Definir nome do repositório** no seu GitHub pessoal
2. **Criar repositório** (se ainda não existe)
3. **Configurar workflows** de CI/CD
4. **Fazer primeiro build** das imagens
5. **Ajustar instalador** com todas as mudanças
6. **Testar instalação** em ambiente limpo
7. **Documentar** processo completo

---

**Data da Análise:** $(date)
**Versão do Instalador Analisado:** 1.0.0
**Status:** ⏳ Aguardando implementação

