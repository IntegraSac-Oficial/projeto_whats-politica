# Documento de Design Técnico — Ambiente de Desenvolvimento Local

## Visão Geral

Este documento descreve o design técnico para configurar o ambiente de desenvolvimento local do projeto Helpchat em Pop!_OS 24.04 LTS com GPU NVIDIA. O objetivo é permitir que desenvolvedores executem todos os serviços localmente via Docker Compose, sem interferir no ambiente de produção (que usa Traefik + HTTPS).

A abordagem central é um arquivo `docker-compose.local.yml` dedicado, completamente separado do `docker-compose.yml` de produção. O acesso local é feito diretamente pelas portas expostas, sem proxy reverso. Todos os serviços são construídos a partir do código-fonte local.

### Princípios de Design

- **Isolamento total de produção**: nenhuma alteração nos arquivos `docker-compose.yml`, `.env` de produção ou configurações do Traefik.
- **Zero configuração manual**: copiar `.env.local.example` para `.env` e executar um único comando deve ser suficiente (exceto pela geração da `CRYPTO_SECRET_KEY`).
- **Paridade com produção**: mesmas imagens base, mesmas versões, mesma topologia de rede interna entre containers.
- **Segurança mínima**: credenciais de desenvolvimento explicitamente distintas das de produção, `.env` no `.gitignore`.

---

## Arquitetura

### Topologia dos Serviços

```mermaid
graph TD
    subgraph Host ["Host (Pop!_OS 24.04)"]
        subgraph Docker ["Rede Docker (bridge padrão)"]
            PG["onticket-postgres\n:5432"]
            PGB["onticket-pgbouncer\n:6432"]
            DF["onticket-dragonfly\n:6379"]
            RMQ["onticket-rabbitmq\n:5672 / :15672"]
            WM["whatsmeow-service\n:8080 (interno)"]
            BE["backend\n:8080"]
            FE["frontend (CRA)\n:3000"]
            FEB["frontend-berry\n:3001→:3000"]
        end

        DEV["Desenvolvedor\n(navegador / curl)"]
    end

    PG -->|service_healthy| PGB
    PG -->|service_healthy| WM
    PGB -->|service_started| BE
    DF -->|service_healthy| BE
    RMQ -->|service_healthy| BE
    WM --> BE
    BE --> FE
    BE --> FEB

    DEV -->|":8080"| BE
    DEV -->|":3000"| FE
    DEV -->|":3001"| FEB
    DEV -->|":15672"| RMQ
    DEV -->|":8081"| WM
```

### Ordem de Inicialização

```
Camada 1: onticket-postgres
Camada 2: onticket-pgbouncer + onticket-dragonfly + onticket-rabbitmq (paralelo)
Camada 3: whatsmeow-service
Camada 4: backend
Camada 5: frontend + frontend-berry (paralelo)
```

### Conexões entre Serviços

| Origem | Destino | Protocolo | Porta |
|--------|---------|-----------|-------|
| backend | onticket-pgbouncer | PostgreSQL | 6432 |
| backend | onticket-dragonfly | Redis | 6379 |
| backend | onticket-rabbitmq | AMQP | 5672 |
| backend | whatsmeow-service | HTTP/WS | 8080 |
| whatsmeow-service | onticket-postgres | PostgreSQL | 5432 |
| frontend | backend | HTTP | 8080 |
| frontend-berry | backend | HTTP | 8080 |

> **Nota**: O whatsmeow-service conecta diretamente ao PostgreSQL (não via PgBouncer) porque usa conexões persistentes de longa duração incompatíveis com o modo `transaction` do PgBouncer.

---

## Componentes e Interfaces

### 1. `docker-compose.local.yml`

Arquivo Compose dedicado ao ambiente local. Estrutura de serviços:

```
docker-compose.local.yml
├── x-logging (âncora YAML para logging padrão)
├── services/
│   ├── onticket-postgres      (infraestrutura)
│   ├── onticket-pgbouncer     (infraestrutura)
│   ├── onticket-dragonfly     (infraestrutura)
│   ├── onticket-rabbitmq      (infraestrutura)
│   ├── whatsmeow-service      (aplicação)
│   ├── backend                (aplicação)
│   ├── frontend               (aplicação)
│   └── frontend-berry         (aplicação)
└── volumes/
    ├── postgres_volume
    ├── dragonfly_volume
    ├── rabbitmq_volume
    ├── whatsmeow_sessions
    ├── backend_private
    └── backend_public
```

**Diferenças em relação ao `docker-compose.yml` de produção:**
- Sem labels Traefik
- Sem redes externas
- Portas expostas diretamente no host
- `restart: unless-stopped` nos serviços de infraestrutura
- Build a partir do código-fonte local (não imagens do GHCR)

### 2. `.env.local.example`

Arquivo de exemplo com todas as variáveis necessárias para o ambiente local. Diferenças em relação ao `.env.example` existente:

- Documenta explicitamente que os valores são apenas para desenvolvimento
- `CRYPTO_SECRET_KEY` sem valor padrão (obrigatória, gerada pelo desenvolvedor)
- `JWT_SECRET` e `JWT_REFRESH_SECRET` com valores de exemplo distintos dos de produção
- Inclui variáveis de grupo e misc que o backend precisa

### 3. `DEV_SETUP.md`

Guia de setup passo a passo. Seções:
1. Pré-requisitos
2. Instalação (clone, .env, CRYPTO_SECRET_KEY, build)
3. Migrations
4. Validação de cada serviço
5. Comandos úteis do dia a dia
6. Parar / destruir o ambiente
7. Troubleshooting

### 4. `.gitignore` (verificação)

O `.gitignore` atual já contém:
```
.env
.env.*
!.env.example
```

O padrão `.env.*` cobre `.env.local` mas **não** cobre `.env.local.example` (que deve ser commitado). A regra `!.env.example` só exclui exatamente `.env.example`. Precisamos adicionar `!.env.local.example` para garantir que o arquivo de exemplo seja commitado.

---

## Modelos de Dados

### Variáveis de Ambiente — Mapa Completo

As variáveis são agrupadas por responsabilidade:

#### Banco de Dados
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `DB_USER` | `onticket` | Sim |
| `DB_PASS` | `123456` | Sim |
| `DB_NAME` | `onticket` | Sim |

#### Redis / DragonflyDB
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `REDIS_PASSWORD` | `123456` | Sim |
| `DRAGONFLY_MAXMEMORY` | `2gb` | Não |

#### RabbitMQ
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `RABBITMQ_USER` | `admin` | Sim |
| `RABBITMQ_PASS` | `123456` | Sim |
| `RABBITMQ_ENABLE_DLX` | `false` | Sim |

#### URLs
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `BACKEND_URL` | `http://localhost:8080` | Sim |
| `FRONTEND_URL` | `http://localhost:3000` | Sim |

#### Autenticação
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `JWT_SECRET` | valor de exemplo | Sim |
| `JWT_REFRESH_SECRET` | valor de exemplo | Sim |
| `MASTER_KEY` | `senhamaster` | Sim |
| `CRYPTO_SECRET_KEY` | **(sem padrão)** | **Sim — gerar com openssl** |
| `ENV_TOKEN` | `whaticket` | Sim |
| `VERIFY_TOKEN` | `whaticket` | Sim |
| `COMPANY_TOKEN` | valor de exemplo | Sim |

#### WhatsApp / Whatsmeow
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `WHATSMEOW_API_KEY` | `whatsmeow-secret-key-123` | Sim |
| `WA_WSOCKETVERSION` | *(vazio)* | Não |

#### Misc
| Variável | Valor padrão (dev) | Obrigatória |
|----------|-------------------|-------------|
| `NODE_ENV` | `development` | Sim |
| `LOG_LEVEL` | `warn` | Não |
| `BAILEYS_LOG_LEVEL` | `error` | Não |
| `GH_TOKEN` | *(vazio)* | Não |
| `FACEBOOK_APP_ID` | *(vazio)* | Não |
| `NUMBER_SUPPORT` | *(vazio)* | Não |
| `REQUIRE_BUSINESS_MANAGEMENT` | `false` | Não |

### Mapeamento de Portas no Host

| Serviço | Porta no Host | Porta no Container | Protocolo |
|---------|--------------|-------------------|-----------|
| onticket-postgres | 5432 | 5432 | TCP |
| onticket-pgbouncer | 6432 | 6432 | TCP |
| onticket-dragonfly | 6379 | 6379 | TCP |
| onticket-rabbitmq | 5672 | 5672 | AMQP |
| onticket-rabbitmq | 15672 | 15672 | HTTP |
| whatsmeow-service | 8081 | 8080 | HTTP/WS |
| backend | 8080 | 8080 | HTTP/WS |
| frontend (CRA) | 3000 | 3000 | HTTP |
| frontend-berry | 3001 | 3000 | HTTP |

### Volumes Nomeados

| Volume | Montado em | Serviço | Conteúdo |
|--------|-----------|---------|----------|
| `postgres_volume` | `/var/lib/postgresql/data` | postgres | Dados do banco |
| `dragonfly_volume` | `/data` | dragonfly | Snapshots Redis |
| `rabbitmq_volume` | `/var/lib/rabbitmq` | rabbitmq | Filas e mensagens |
| `whatsmeow_sessions` | `/app/sessions` | whatsmeow | Sessões WhatsApp |
| `backend_private` | `/backend/private` | backend | Sessões Baileys |
| `backend_public` | `/backend/public` | backend | Uploads |

### Healthchecks

| Serviço | Comando | Intervalo | Timeout | Retries |
|---------|---------|-----------|---------|---------|
| postgres | `pg_isready -U ${DB_USER} -d ${DB_NAME} -h localhost` | 10s | 5s | 5 |
| dragonfly | `redis-cli -a ${REDIS_PASSWORD} ping \| grep PONG` | 10s | 5s | 5 |
| rabbitmq | `rabbitmqctl status` | 30s | 10s | 5 |

> PgBouncer não tem healthcheck próprio — o backend usa `condition: service_started` para ele, confiando no healthcheck do postgres como pré-condição.


---

## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquinas.*

A maioria dos critérios de aceitação deste spec é verificável estaticamente — analisando o conteúdo dos arquivos gerados (`docker-compose.local.yml`, `.env.local.example`) sem precisar subir containers. As propriedades abaixo refletem isso.

### Propriedade 1: Todos os serviços obrigatórios estão presentes

*Para qualquer* parse válido do `docker-compose.local.yml`, o conjunto de serviços declarados deve conter exatamente os 8 serviços obrigatórios: `onticket-postgres`, `onticket-pgbouncer`, `onticket-dragonfly`, `onticket-rabbitmq`, `whatsmeow-service`, `backend`, `frontend` e `frontend-berry`.

**Validates: Requirements 2.2**

---

### Propriedade 2: Cada serviço tem mapeamento de porta e nenhum tem labels Traefik

*Para qualquer* serviço declarado no `docker-compose.local.yml`, ele deve ter pelo menos um mapeamento de porta definido na seção `ports`, e nenhum serviço deve conter labels com prefixo `traefik`.

**Validates: Requirements 2.3, 11.5**

---

### Propriedade 3: O grafo de dependências respeita a ordem de inicialização

*Para qualquer* serviço que depende de outro no `docker-compose.local.yml`, a relação `depends_on` deve estar declarada com a `condition` correta: `service_healthy` para serviços com healthcheck configurado, `service_started` para os demais. Especificamente: `backend` deve depender de `onticket-postgres` (healthy), `onticket-dragonfly` (healthy), `onticket-rabbitmq` (healthy) e `onticket-pgbouncer` (started); `frontend` e `frontend-berry` devem depender de `backend`.

**Validates: Requirements 2.4, 9.1**

---

### Propriedade 4: Todos os volumes nomeados estão declarados e montados

*Para qualquer* volume listado na seção `volumes` do `docker-compose.local.yml`, ele deve estar montado em pelo menos um serviço com o caminho correto. Os 6 volumes obrigatórios são: `postgres_volume`, `dragonfly_volume`, `rabbitmq_volume`, `whatsmeow_sessions`, `backend_private` e `backend_public`.

**Validates: Requirements 2.6**

---

### Propriedade 5: As variáveis de ambiente dos serviços apontam para hosts internos Docker

*Para qualquer* variável de ambiente que referencia um host de serviço interno (banco de dados, Redis, RabbitMQ, whatsmeow), o valor deve usar o nome do container Docker (ex: `onticket-pgbouncer`, `onticket-dragonfly`, `onticket-rabbitmq`, `whatsmeow-service`) e não `localhost` ou `127.0.0.1`. Especificamente: `DB_HOST` deve ser `onticket-pgbouncer`, `REDIS_HOST` deve ser `onticket-dragonfly`, `RABBITMQ_HOST` deve ser `onticket-rabbitmq`, `WHATSMEOW_API_URL` deve usar `whatsmeow-service`.

**Validates: Requirements 3.5, 4.5, 5.3, 6.6, 7.4, 7.5, 7.6**

---

### Propriedade 6: O arquivo `.env.local.example` contém todas as variáveis obrigatórias

*Para qualquer* variável listada como obrigatória no mapa de variáveis de ambiente deste design, ela deve estar presente no arquivo `.env.local.example`. A variável `CRYPTO_SECRET_KEY` deve estar presente mas sem valor atribuído (valor vazio). A variável `RABBITMQ_ENABLE_DLX` deve ter valor `false`.

**Validates: Requirements 1.1, 1.3, 1.4, 1.5, 1.6**

---

## Tratamento de Erros

### Variável `CRYPTO_SECRET_KEY` ausente ou vazia

O Docker Compose não tem mecanismo nativo para tornar uma variável obrigatória com erro explícito. A estratégia é:

1. No `docker-compose.local.yml`, a variável é referenciada como `${CRYPTO_SECRET_KEY}` sem valor padrão (sem `:-`).
2. Se o `.env` não existir ou a variável estiver vazia, o Docker Compose passará string vazia ao container.
3. O backend já tem validação interna que falha na inicialização se `CRYPTO_SECRET_KEY` estiver vazia — esse comportamento é documentado no `DEV_SETUP.md`.
4. O `DEV_SETUP.md` instrui o desenvolvedor a gerar a chave antes de subir os serviços.

### Falha no build do `whatsmeow-service`

O serviço Go pode falhar no build se as dependências não estiverem disponíveis. Como o `whatsmeow-service` não é uma dependência direta dos frontends, sua falha não impede o restante do ambiente de subir. O desenvolvedor pode iniciar os demais serviços com:

```bash
docker compose -f docker-compose.local.yml up -d --build --scale whatsmeow-service=0
```

### Porta já em uso no host

Se uma porta já estiver em uso (ex: outro processo usando 5432), o Docker Compose falhará ao tentar mapear a porta. O `DEV_SETUP.md` documenta como verificar e liberar portas conflitantes.

### Healthcheck timeout

Se o PostgreSQL demorar mais que o esperado para iniciar (ex: primeira inicialização com volume vazio), os serviços dependentes ficarão em estado `waiting`. O healthcheck está configurado com `start_period: 30s` para dar tempo suficiente na primeira inicialização.

### Arquivo `.env` não encontrado

O Docker Compose carrega automaticamente o arquivo `.env` da raiz do projeto. Se não existir, as variáveis sem valor padrão ficarão vazias. O `DEV_SETUP.md` instrui o desenvolvedor a copiar `.env.local.example` para `.env` como primeiro passo.

---

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes de exemplo (verificação estática dos arquivos gerados) com testes de propriedade (verificação de invariantes sobre o conteúdo dos arquivos).

**Testes de exemplo** verificam casos concretos e específicos:
- Existência dos arquivos (`docker-compose.local.yml`, `.env.local.example`, `DEV_SETUP.md`)
- Conteúdo específico do `.env.local.example` (valores corretos para variáveis específicas)
- Configuração de build do backend (`context: .`, `dockerfile: backend/Dockerfile`)
- Dependências específicas de cada serviço

**Testes de propriedade** verificam invariantes universais sobre o conteúdo dos arquivos YAML:
- Para qualquer serviço no Compose, ele deve ter porta mapeada
- Para qualquer serviço no Compose, ele não deve ter labels Traefik
- Para qualquer variável de host interno, ela deve usar nome de container Docker

### Biblioteca de Testes de Propriedade

Para este spec, os arquivos gerados são YAML e texto. A biblioteca recomendada é **pytest + hypothesis** (Python) para testes de propriedade sobre o conteúdo parseado do YAML, ou alternativamente **jest + fast-check** (JavaScript/TypeScript) se o projeto já tiver infraestrutura de testes JS.

Cada teste de propriedade deve rodar com mínimo de **100 iterações**.

### Testes de Propriedade

Cada propriedade do design deve ser implementada por um único teste de propriedade:

**Tag format: `Feature: local-dev-environment, Property {N}: {texto}`**

```python
# Feature: local-dev-environment, Property 1: Todos os serviços obrigatórios estão presentes
@given(st.just(load_compose_file("docker-compose.local.yml")))
def test_all_required_services_present(compose):
    required = {
        "onticket-postgres", "onticket-pgbouncer", "onticket-dragonfly",
        "onticket-rabbitmq", "whatsmeow-service", "backend", "frontend", "frontend-berry"
    }
    assert set(compose["services"].keys()) == required

# Feature: local-dev-environment, Property 2: Cada serviço tem porta e sem labels Traefik
@given(st.sampled_from(list(load_compose_file("docker-compose.local.yml")["services"].items())))
def test_service_has_port_and_no_traefik(service_name, service_def):
    assert "ports" in service_def, f"{service_name} deve ter portas mapeadas"
    labels = service_def.get("labels", {})
    for label in (labels if isinstance(labels, list) else labels.keys()):
        assert not str(label).startswith("traefik"), f"{service_name} não deve ter labels Traefik"

# Feature: local-dev-environment, Property 3: Grafo de depends_on respeita a ordem
@given(st.just(load_compose_file("docker-compose.local.yml")))
def test_depends_on_order(compose):
    services = compose["services"]
    backend_deps = services["backend"].get("depends_on", {})
    assert "onticket-postgres" in backend_deps
    assert backend_deps["onticket-postgres"]["condition"] == "service_healthy"
    assert "onticket-dragonfly" in backend_deps
    assert backend_deps["onticket-dragonfly"]["condition"] == "service_healthy"
    assert "onticket-rabbitmq" in backend_deps
    assert backend_deps["onticket-rabbitmq"]["condition"] == "service_healthy"
    for frontend in ["frontend", "frontend-berry"]:
        assert "backend" in services[frontend].get("depends_on", {})

# Feature: local-dev-environment, Property 4: Todos os volumes declarados e montados
@given(st.just(load_compose_file("docker-compose.local.yml")))
def test_all_volumes_declared_and_mounted(compose):
    required_volumes = {
        "postgres_volume", "dragonfly_volume", "rabbitmq_volume",
        "whatsmeow_sessions", "backend_private", "backend_public"
    }
    declared = set(compose.get("volumes", {}).keys())
    assert required_volumes.issubset(declared)
    # Verificar que cada volume está montado em pelo menos um serviço
    mounted = set()
    for svc in compose["services"].values():
        for vol in svc.get("volumes", []):
            vol_name = vol.split(":")[0] if isinstance(vol, str) else vol.get("source", "")
            mounted.add(vol_name)
    assert required_volumes.issubset(mounted)

# Feature: local-dev-environment, Property 5: Variáveis de ambiente usam hosts internos Docker
@given(st.just(load_compose_file("docker-compose.local.yml")))
def test_env_vars_use_internal_docker_hosts(compose):
    backend_env = {e.split("=")[0]: e.split("=")[1] for e in compose["services"]["backend"].get("environment", []) if "=" in e}
    assert backend_env.get("DB_HOST") == "onticket-pgbouncer"
    assert backend_env.get("REDIS_HOST") == "onticket-dragonfly"
    assert backend_env.get("RABBITMQ_HOST") == "onticket-rabbitmq"
    whatsmeow_api = backend_env.get("WHATSMEOW_API_URL", "")
    assert "whatsmeow-service" in whatsmeow_api
    assert "localhost" not in whatsmeow_api

# Feature: local-dev-environment, Property 6: .env.local.example contém todas as variáveis obrigatórias
@given(st.just(parse_env_file(".env.local.example")))
def test_env_example_contains_required_vars(env_vars):
    required = {
        "DB_USER", "DB_PASS", "DB_NAME", "REDIS_PASSWORD",
        "RABBITMQ_USER", "RABBITMQ_PASS", "RABBITMQ_ENABLE_DLX",
        "BACKEND_URL", "FRONTEND_URL", "JWT_SECRET", "JWT_REFRESH_SECRET",
        "MASTER_KEY", "CRYPTO_SECRET_KEY", "ENV_TOKEN", "WHATSMEOW_API_KEY",
        "NODE_ENV"
    }
    assert required.issubset(set(env_vars.keys()))
    assert env_vars["RABBITMQ_ENABLE_DLX"] == "false"
    assert env_vars["CRYPTO_SECRET_KEY"] == ""  # sem valor padrão
    assert env_vars["NODE_ENV"] == "development"
```

### Testes de Exemplo (Unitários)

Focados em casos concretos e específicos que complementam os testes de propriedade:

```python
def test_compose_file_exists():
    assert os.path.exists("docker-compose.local.yml")

def test_env_example_exists():
    assert os.path.exists(".env.local.example")

def test_dev_setup_exists():
    assert os.path.exists("DEV_SETUP.md")

def test_backend_build_context():
    compose = load_compose_file("docker-compose.local.yml")
    build = compose["services"]["backend"]["build"]
    assert build["context"] == "."
    assert build["dockerfile"] == "backend/Dockerfile"

def test_whatsmeow_connects_to_postgres_directly():
    compose = load_compose_file("docker-compose.local.yml")
    env = dict(e.split("=", 1) for e in compose["services"]["whatsmeow-service"]["environment"] if "=" in e)
    db_url = env.get("DATABASE_URL", "")
    assert "onticket-postgres:5432" in db_url
    assert "pgbouncer" not in db_url

def test_gitignore_covers_env_files():
    with open(".gitignore") as f:
        content = f.read()
    assert ".env" in content
    assert ".env.*" in content

def test_env_example_not_ignored():
    # .env.local.example deve ser commitável
    with open(".gitignore") as f:
        content = f.read()
    assert "!.env.local.example" in content or "!.env.example" in content
```

### Testes de Integração (Manuais / CI)

Os seguintes testes requerem containers rodando e são executados manualmente ou em CI:

1. `docker compose -f docker-compose.local.yml up -d --build` deve completar sem erros
2. `curl -f http://localhost:8080/health` deve retornar HTTP 200
3. `curl -f http://localhost:3000` deve retornar HTTP 200
4. `curl -f http://localhost:3001` deve retornar HTTP 200
5. `curl -f http://localhost:15672` deve retornar HTTP 200
6. `docker exec onticket-dragonfly redis-cli -a 123456 ping` deve retornar `PONG`
7. `docker exec onticket-postgres pg_isready -U onticket` deve retornar sucesso
