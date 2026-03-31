# Documento de Requisitos

## Introdução

Este documento descreve os requisitos para configurar o ambiente de desenvolvimento local do projeto Helpchat em uma máquina Pop!_OS 24.04 LTS com GPU NVIDIA. O objetivo é permitir que desenvolvedores executem todos os serviços da aplicação localmente via Docker Compose, sem interferir no ambiente de produção (que usa Traefik + Let's Encrypt com HTTPS). O acesso local é feito diretamente pelas portas expostas, sem proxy reverso.

O ambiente local abrange os seguintes serviços:
- **Infraestrutura:** PostgreSQL 16.10, PgBouncer, DragonflyDB (Redis-compatível), RabbitMQ 3.13
- **Aplicação:** Backend (Node.js/TypeScript), whatsmeow-service (Go), frontend (React CRA), frontend-berry (Vite/React + nginx)

---

## Glossário

- **Ambiente_Local**: Conjunto de containers Docker rodando na máquina do desenvolvedor via Docker Compose, sem Traefik ou HTTPS.
- **Ambiente_Producao**: Ambiente remoto com Traefik v2.11.7, Let's Encrypt e HTTPS. Não deve ser alterado por este spec.
- **Backend**: Serviço Node.js/TypeScript que expõe a API REST e WebSocket na porta 8080.
- **Frontend_CRA**: Serviço React (Create React App) que serve o painel principal na porta 3000.
- **Frontend_Berry**: Serviço React com Vite e nginx que serve o painel alternativo na porta 3001.
- **Whatsmeow_Service**: Serviço Go que gerencia conexões WhatsApp via biblioteca whatsmeow, exposto internamente na porta 8080 (mapeado para 8081 no host).
- **PgBouncer**: Pool de conexões PostgreSQL, exposto na porta 6432.
- **DragonflyDB**: Banco de dados compatível com Redis, exposto na porta 6379.
- **RabbitMQ**: Message broker AMQP, exposto nas portas 5672 (AMQP) e 15672 (Management UI).
- **CRYPTO_SECRET_KEY**: Chave de 32 bytes em hexadecimal usada pelo Backend para criptografia. Obrigatória. Gerada com `openssl rand -hex 32`.
- **WHATSMEOW_API_KEY**: Chave de autenticação entre o Backend e o Whatsmeow_Service.
- **docker-compose.local.yml**: Arquivo Docker Compose dedicado ao ambiente local, que não deve ser confundido com o `docker-compose.yml` de produção.
- **Arquivo_.env**: Arquivo de variáveis de ambiente na raiz do projeto, carregado automaticamente pelo Docker Compose.
- **Migrations**: Scripts Sequelize que criam e atualizam o esquema do banco de dados. Devem ser executados após o PostgreSQL estar saudável.
- **Healthcheck**: Verificação periódica do estado de um container, usada como condição de dependência entre serviços.

---

## Requisitos

### Requisito 1: Arquivo de Variáveis de Ambiente

**User Story:** Como desenvolvedor, quero um arquivo `.env` com todas as variáveis necessárias para o ambiente local, para que eu possa iniciar os serviços sem configuração manual adicional.

#### Critérios de Aceitação

1. THE Ambiente_Local SHALL disponibilizar um arquivo `.env.local.example` na raiz do projeto contendo todas as variáveis necessárias para o ambiente local, com valores padrão seguros para desenvolvimento.
2. WHEN o desenvolvedor copiar `.env.local.example` para `.env`, THE Ambiente_Local SHALL funcionar com os valores padrão sem necessidade de edição adicional, exceto pela `CRYPTO_SECRET_KEY`.
3. THE Arquivo_.env SHALL conter a variável `CRYPTO_SECRET_KEY` sem valor padrão, exigindo que o desenvolvedor a gere com `openssl rand -hex 32` antes de iniciar os serviços.
4. THE Arquivo_.env SHALL conter `RABBITMQ_ENABLE_DLX=false` para garantir compatibilidade com filas existentes no ambiente de produção.
5. THE Arquivo_.env SHALL conter `NODE_ENV=development` para ativar comportamentos de desenvolvimento no Backend.
6. THE Arquivo_.env SHALL conter `BACKEND_URL=http://localhost:8080` e `FRONTEND_URL=http://localhost:3000` refletindo o acesso direto por porta sem proxy reverso.
7. IF o arquivo `.env` não existir na raiz do projeto, THEN THE Docker_Compose SHALL falhar com mensagem de erro indicando a variável ausente, em vez de iniciar com valores indefinidos.

---

### Requisito 2: Arquivo Docker Compose para Desenvolvimento Local

**User Story:** Como desenvolvedor, quero um arquivo `docker-compose.local.yml` dedicado ao ambiente local, para que eu possa iniciar todos os serviços sem risco de alterar a configuração de produção.

#### Critérios de Aceitação

1. THE Ambiente_Local SHALL utilizar o arquivo `docker-compose.local.yml` como arquivo Compose dedicado, separado do `docker-compose.yml` usado em produção.
2. THE docker-compose.local.yml SHALL incluir todos os serviços necessários: `onticket-postgres`, `onticket-pgbouncer`, `onticket-dragonfly`, `onticket-rabbitmq`, `whatsmeow-service`, `backend`, `frontend` e `frontend-berry`.
3. THE docker-compose.local.yml SHALL expor as portas de todos os serviços diretamente no host, sem uso de Traefik ou qualquer proxy reverso.
4. THE docker-compose.local.yml SHALL definir a ordem de inicialização usando `depends_on` com `condition: service_healthy` para serviços com healthcheck configurado.
5. WHEN o Backend for construído, THE docker-compose.local.yml SHALL usar `context: .` (raiz do projeto) e `dockerfile: backend/Dockerfile` para garantir acesso à pasta `shared/`.
6. THE docker-compose.local.yml SHALL montar volumes nomeados para dados persistentes: `postgres_volume`, `dragonfly_volume`, `rabbitmq_volume`, `whatsmeow_sessions`, `backend_private` e `backend_public`.
7. THE docker-compose.local.yml SHALL configurar `restart: unless-stopped` para todos os serviços de infraestrutura.
8. THE docker-compose.local.yml SHALL configurar logging com `driver: json-file`, `max-size: 10m` e `max-file: 3` para todos os serviços.

---

### Requisito 3: Configuração do Banco de Dados PostgreSQL

**User Story:** Como desenvolvedor, quero que o PostgreSQL inicie corretamente com as configurações de performance adequadas para desenvolvimento local, para que o Backend possa conectar via PgBouncer.

#### Critérios de Aceitação

1. THE onticket-postgres SHALL iniciar com a imagem `postgres:16.10` e as configurações de performance definidas no `services-dev.yml` existente (`--max_connections=200`, `--work_mem=8MB`, etc.).
2. WHEN o onticket-postgres estiver pronto para aceitar conexões, THE Healthcheck SHALL retornar sucesso usando `pg_isready -U ${DB_USER} -d ${DB_NAME} -h localhost`.
3. THE onticket-pgbouncer SHALL iniciar somente após o onticket-postgres reportar `service_healthy`.
4. THE onticket-pgbouncer SHALL montar os arquivos `./config/pgbouncer/pgbouncer.ini` e `./config/pgbouncer/userlist.txt` como volumes somente-leitura.
5. THE Backend SHALL conectar ao banco de dados exclusivamente via `onticket-pgbouncer` na porta 6432, nunca diretamente ao PostgreSQL.
6. WHEN as migrations do Sequelize forem executadas, THE Backend SHALL rodar `npx sequelize db:migrate` após o PgBouncer estar acessível.

---

### Requisito 4: Configuração do DragonflyDB

**User Story:** Como desenvolvedor, quero que o DragonflyDB inicie com senha configurada e healthcheck funcional, para que o Backend possa usar cache e pub/sub normalmente.

#### Critérios de Aceitação

1. THE onticket-dragonfly SHALL iniciar com a imagem `docker.dragonflydb.io/dragonflydb/dragonfly:latest` com senha definida via `REDIS_PASSWORD`.
2. THE onticket-dragonfly SHALL configurar `--notify_keyspace_events Ex` para suportar notificações de expiração de chaves usadas pelo Socket.io.
3. THE onticket-dragonfly SHALL configurar `--cache_mode false` para não evictar sessões WhatsApp ativas.
4. WHEN o onticket-dragonfly estiver pronto, THE Healthcheck SHALL retornar sucesso usando `redis-cli -a ${REDIS_PASSWORD} ping | grep PONG`.
5. THE Backend SHALL conectar ao DragonflyDB usando `REDIS_URI=redis://:${REDIS_PASSWORD}@onticket-dragonfly:6379`.
6. THE onticket-dragonfly SHALL configurar `ulimits.nofile` com `soft: 50000` e `hard: 100000` para suportar múltiplas conexões simultâneas.

---

### Requisito 5: Configuração do RabbitMQ

**User Story:** Como desenvolvedor, quero que o RabbitMQ inicie com as configurações corretas de memória e timeout, para que o Backend processe mensagens sem travamentos.

#### Critérios de Aceitação

1. THE onticket-rabbitmq SHALL iniciar com a imagem `rabbitmq:3.13-management` montando o arquivo `./config/rabbitmq/rabbitmq.conf` como volume somente-leitura.
2. WHEN o onticket-rabbitmq estiver pronto, THE Healthcheck SHALL retornar sucesso usando `rabbitmqctl status`.
3. THE Backend SHALL conectar ao RabbitMQ usando `RABBITMQ_URI=amqp://${RABBITMQ_USER}:${RABBITMQ_PASS}@onticket-rabbitmq:5672`.
4. THE Backend SHALL iniciar com `RABBITMQ_ENABLE_DLX=false` para compatibilidade com filas existentes.
5. THE onticket-rabbitmq SHALL expor a porta 15672 no host para acesso à Management UI em `http://localhost:15672`.
6. THE onticket-rabbitmq SHALL configurar `ulimits.nofile` com `soft: 65536` e `hard: 65536`.

---

### Requisito 6: Configuração do Whatsmeow Service

**User Story:** Como desenvolvedor, quero que o whatsmeow-service seja construído a partir do código-fonte local e conecte ao PostgreSQL, para que o Backend possa gerenciar sessões WhatsApp via provider whatsmeow.

#### Critérios de Aceitação

1. THE Whatsmeow_Service SHALL ser construído a partir do `./whatsmeow-service/Dockerfile` com `context: ./whatsmeow-service`.
2. THE Whatsmeow_Service SHALL conectar ao PostgreSQL diretamente (não via PgBouncer) usando `DATABASE_URL=postgres://${DB_USER}:${DB_PASS}@onticket-postgres:5432/${DB_NAME}?sslmode=disable`.
3. THE Whatsmeow_Service SHALL autenticar requisições do Backend usando a variável `API_KEY=${WHATSMEOW_API_KEY}`.
4. THE Whatsmeow_Service SHALL persistir sessões WhatsApp no volume `whatsmeow_sessions` montado em `/app/sessions`.
5. THE Whatsmeow_Service SHALL ser exposto no host na porta 8081 (mapeando a porta interna 8080).
6. THE Backend SHALL conectar ao Whatsmeow_Service usando `WHATSMEOW_API_URL=http://whatsmeow-service:8080` e `WHATSMEOW_WS_URL=ws://whatsmeow-service:8080`.
7. THE Whatsmeow_Service SHALL iniciar somente após o onticket-postgres reportar `service_healthy`.

---

### Requisito 7: Configuração do Backend

**User Story:** Como desenvolvedor, quero que o Backend seja construído a partir do código-fonte local com todas as variáveis de ambiente corretas, para que a API REST e WebSocket funcionem no ambiente local.

#### Critérios de Aceitação

1. THE Backend SHALL ser construído usando `context: .` (raiz do projeto) e `dockerfile: backend/Dockerfile` para garantir acesso à pasta `shared/` durante o build.
2. THE Backend SHALL iniciar somente após `onticket-postgres` (healthy), `onticket-dragonfly` (healthy), `onticket-rabbitmq` (healthy) e `onticket-pgbouncer` (started) estarem disponíveis.
3. THE Backend SHALL receber a variável `CRYPTO_SECRET_KEY` obrigatória via arquivo `.env`, sem valor padrão no Compose.
4. THE Backend SHALL receber `DB_HOST=onticket-pgbouncer` e `DB_PORT=6432` para conectar via pool de conexões.
5. THE Backend SHALL receber `REDIS_HOST=onticket-dragonfly` e `REDIS_PORT=6379` para conectar ao DragonflyDB.
6. THE Backend SHALL receber `RABBITMQ_HOST=onticket-rabbitmq` e `RABBITMQ_PORT=5672` para conectar ao RabbitMQ.
7. THE Backend SHALL ser exposto no host na porta 8080.
8. THE Backend SHALL montar volumes `backend_private` em `/backend/private` e `backend_public` em `/backend/public` para persistir sessões Baileys e uploads.
9. IF a variável `CRYPTO_SECRET_KEY` estiver vazia ou ausente, THEN THE Backend SHALL falhar na inicialização com erro explícito indicando a variável ausente.

---

### Requisito 8: Configuração dos Frontends

**User Story:** Como desenvolvedor, quero que ambos os frontends sejam construídos a partir do código-fonte local e apontem para o Backend local, para que eu possa testar a interface completa.

#### Critérios de Aceitação

1. THE Frontend_CRA SHALL ser construído a partir de `./frontend/Dockerfile` com `context: ./frontend`.
2. THE Frontend_CRA SHALL receber `REACT_APP_BACKEND_URL=http://localhost:8080` para apontar ao Backend local.
3. THE Frontend_CRA SHALL ser exposto no host na porta 3000.
4. THE Frontend_Berry SHALL ser construído a partir de `./frontend-berry/Dockerfile` com `context: ./frontend-berry`.
5. THE Frontend_Berry SHALL receber `BACKEND_URL=http://localhost:8080` para apontar ao Backend local.
6. THE Frontend_Berry SHALL ser exposto no host na porta 3001.
7. WHEN o Frontend_CRA ou o Frontend_Berry forem iniciados, THE docker-compose.local.yml SHALL garantir que o Backend já esteja em execução usando `depends_on: backend`.

---

### Requisito 9: Ordem de Inicialização dos Serviços

**User Story:** Como desenvolvedor, quero que os serviços iniciem na ordem correta automaticamente, para que não ocorram falhas de conexão durante a subida do ambiente.

#### Critérios de Aceitação

1. THE Ambiente_Local SHALL garantir a seguinte ordem de inicialização: (1) onticket-postgres → (2) onticket-pgbouncer + onticket-dragonfly + onticket-rabbitmq → (3) whatsmeow-service → (4) backend → (5) frontend + frontend-berry.
2. WHEN o onticket-postgres não estiver healthy após 30 segundos com 5 tentativas, THE Docker_Compose SHALL manter os serviços dependentes em estado de espera sem encerrar o processo.
3. THE Backend SHALL usar o mecanismo `dockerize` já presente no Dockerfile para aguardar `tcp://${DB_HOST}:${DB_PORT}`, `tcp://${REDIS_HOST}:${REDIS_PORT}` e `tcp://${RABBITMQ_HOST}:${RABBITMQ_PORT}` com timeout de 60 segundos.
4. WHEN o whatsmeow-service falhar no build ou na inicialização, THE Ambiente_Local SHALL registrar o erro nos logs sem impedir a inicialização dos demais serviços.

---

### Requisito 10: Validação do Ambiente

**User Story:** Como desenvolvedor, quero poder verificar que todos os serviços estão funcionando corretamente após a inicialização, para que eu possa confirmar que o ambiente está pronto para desenvolvimento.

#### Critérios de Aceitação

1. WHEN todos os serviços estiverem iniciados, THE Backend SHALL responder com HTTP 200 em `GET http://localhost:8080/health`.
2. WHEN todos os serviços estiverem iniciados, THE Frontend_CRA SHALL responder com HTTP 200 em `GET http://localhost:3000`.
3. WHEN todos os serviços estiverem iniciados, THE Frontend_Berry SHALL responder com HTTP 200 em `GET http://localhost:3001`.
4. WHEN todos os serviços estiverem iniciados, THE onticket-rabbitmq SHALL responder com HTTP 200 em `GET http://localhost:15672` (Management UI).
5. WHEN todos os serviços estiverem iniciados, THE onticket-dragonfly SHALL responder com `PONG` ao comando `docker exec onticket-dragonfly redis-cli -a ${REDIS_PASSWORD} ping`.
6. WHEN todos os serviços estiverem iniciados, THE onticket-postgres SHALL responder com sucesso ao comando `docker exec onticket-postgres pg_isready -U ${DB_USER}`.
7. THE Backend SHALL expor o endpoint `GET http://localhost:8080/health/all` retornando o status de todos os serviços dependentes (banco, Redis, RabbitMQ).

---

### Requisito 11: Segurança no Ambiente Local

**User Story:** Como desenvolvedor, quero que o ambiente local use credenciais separadas das de produção e não exponha serviços desnecessariamente, para que não haja risco de vazamento de dados ou acesso indevido.

#### Critérios de Aceitação

1. THE Arquivo_.env SHALL usar senhas padrão de desenvolvimento (ex: `123456`) distintas das senhas de produção, documentando explicitamente que não devem ser usadas em produção.
2. THE Arquivo_.env SHALL incluir o arquivo `.env` no `.gitignore` do projeto para evitar commit acidental de credenciais.
3. THE CRYPTO_SECRET_KEY SHALL ser gerada localmente por cada desenvolvedor com `openssl rand -hex 32` e nunca compartilhada ou commitada no repositório.
4. WHERE o ambiente for de desenvolvimento local, THE Ambiente_Local SHALL não expor portas de infraestrutura (PostgreSQL 5432, PgBouncer 6432, DragonflyDB 6379, RabbitMQ 5672) para interfaces de rede externas, apenas para `127.0.0.1` ou sem bind explícito de IP.
5. THE docker-compose.local.yml SHALL não conter nenhuma configuração de Traefik, labels de roteamento ou referências a certificados SSL, preservando a configuração de produção intacta.
6. THE Arquivo_.env SHALL conter `JWT_SECRET` e `JWT_REFRESH_SECRET` com valores gerados localmente via `openssl rand -base64 32`, distintos dos valores de produção.

---

### Requisito 12: Documentação do Processo de Setup

**User Story:** Como desenvolvedor novo no projeto, quero um guia passo a passo para configurar o ambiente local, para que eu possa começar a desenvolver sem depender de outros membros da equipe.

#### Critérios de Aceitação

1. THE Ambiente_Local SHALL disponibilizar um arquivo `DEV_SETUP.md` na raiz do projeto com instruções completas de setup.
2. THE DEV_SETUP.md SHALL documentar os pré-requisitos: Docker Engine 24+, Docker Compose v2, Git e `openssl` instalados no Pop!_OS 24.04 LTS.
3. THE DEV_SETUP.md SHALL documentar o passo a passo: (1) clonar repositório, (2) copiar `.env.local.example` para `.env`, (3) gerar `CRYPTO_SECRET_KEY`, (4) executar `docker compose -f docker-compose.local.yml up -d --build`, (5) executar migrations, (6) validar serviços.
4. THE DEV_SETUP.md SHALL documentar os comandos de validação para cada serviço conforme o Requisito 10.
5. THE DEV_SETUP.md SHALL documentar como executar as migrations do Sequelize após a primeira inicialização: `docker exec onticket-backend npx sequelize db:migrate`.
6. THE DEV_SETUP.md SHALL documentar como parar o ambiente: `docker compose -f docker-compose.local.yml down` e como destruir volumes: `docker compose -f docker-compose.local.yml down -v`.
7. THE DEV_SETUP.md SHALL documentar as portas de acesso de cada serviço no ambiente local.
