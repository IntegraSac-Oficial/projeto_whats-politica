# Plano de Implementação: Ambiente de Desenvolvimento Local

## Visão Geral

Implementar os arquivos de configuração do ambiente de desenvolvimento local (`docker-compose.local.yml`, `.env.local.example`, `DEV_SETUP.md`) e ajustar o `.gitignore`, garantindo isolamento total do ambiente de produção.

## Tarefas

- [x] 1. Ajustar `.gitignore` para cobrir `.env.local.example`
  - Adicionar a linha `!.env.local.example` ao `.gitignore` para garantir que o arquivo de exemplo seja commitável
  - O padrão `.env.*` já cobre `.env.local`, mas a exceção `!.env.example` não cobre `.env.local.example`
  - _Requisitos: 11.2_

- [x] 2. Criar `.env.local.example`
  - [x] 2.1 Criar o arquivo `.env.local.example` na raiz do projeto com todas as variáveis necessárias
    - Incluir seções: Banco de Dados, Redis/Dragonfly, RabbitMQ, URLs, Autenticação, WhatsApp/Whatsmeow, Integrações Opcionais, Misc
    - `CRYPTO_SECRET_KEY` deve estar presente mas sem valor (string vazia)
    - `RABBITMQ_ENABLE_DLX=false`
    - `NODE_ENV=development`
    - `BACKEND_URL=http://localhost:8080` e `FRONTEND_URL=http://localhost:3000`
    - Comentários explicando que os valores são apenas para desenvolvimento
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 11.1, 11.6_

  - [ ]* 2.2 Escrever teste de propriedade para `.env.local.example` (Property 6)
    - **Property 6: `.env.local.example` contém todas as variáveis obrigatórias**
    - Verificar que todas as variáveis obrigatórias estão presentes
    - Verificar que `CRYPTO_SECRET_KEY` está presente com valor vazio
    - Verificar que `RABBITMQ_ENABLE_DLX=false` e `NODE_ENV=development`
    - **Validates: Requirements 1.1, 1.3, 1.4, 1.5, 1.6**

- [x] 3. Criar `docker-compose.local.yml`
  - [x] 3.1 Criar estrutura base do arquivo com âncora de logging e serviços de infraestrutura
    - Adicionar âncora YAML `x-logging` com `driver: json-file`, `max-size: 10m`, `max-file: 3`
    - Implementar serviço `onticket-postgres` (imagem `postgres:16.10`, healthcheck, `restart: unless-stopped`)
    - Implementar serviço `onticket-pgbouncer` com volumes dos arquivos de config em `./config/pgbouncer/`
    - Implementar serviço `onticket-dragonfly` com `--notify_keyspace_events Ex`, `--cache_mode false`, ulimits
    - Implementar serviço `onticket-rabbitmq` com volume `./config/rabbitmq/rabbitmq.conf`, healthcheck, ulimits
    - _Requisitos: 2.1, 2.2, 2.7, 2.8, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.6, 5.1, 5.2, 5.6_

  - [x] 3.2 Adicionar serviço `whatsmeow-service`
    - `context: ./whatsmeow-service`, `dockerfile: Dockerfile`
    - `DATABASE_URL` apontando para `onticket-postgres:5432` (direto, não via pgbouncer)
    - `API_KEY=${WHATSMEOW_API_KEY}`
    - Porta `8081:8080` no host
    - `depends_on: onticket-postgres: condition: service_healthy`
    - Volume `whatsmeow_sessions:/app/sessions`
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7_

  - [x] 3.3 Adicionar serviço `backend`
    - `context: .` (raiz), `dockerfile: backend/Dockerfile`
    - Todas as variáveis de ambiente: DB (via pgbouncer porta 6432), Redis, RabbitMQ, JWT, CRYPTO_SECRET_KEY sem valor padrão, Whatsmeow, grupos, misc
    - `depends_on`: postgres (healthy), dragonfly (healthy), rabbitmq (healthy), pgbouncer (started)
    - Porta `8080:8080`
    - Volumes `backend_private:/backend/private` e `backend_public:/backend/public`
    - _Requisitos: 2.4, 2.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [x] 3.4 Adicionar serviços `frontend` e `frontend-berry`
    - `frontend`: `context: ./frontend`, porta `3000:3000`, `REACT_APP_BACKEND_URL=http://localhost:8080`, `depends_on: backend`
    - `frontend-berry`: `context: ./frontend-berry`, porta `3001:3000`, `BACKEND_URL=http://localhost:8080`, `depends_on: backend`
    - Ambos com `restart: unless-stopped` e logging padrão
    - _Requisitos: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

  - [x] 3.5 Declarar todos os volumes nomeados na seção `volumes`
    - Declarar: `postgres_volume`, `dragonfly_volume`, `rabbitmq_volume`, `whatsmeow_sessions`, `backend_private`, `backend_public`
    - _Requisitos: 2.6_

  - [ ]* 3.6 Escrever testes de propriedade para `docker-compose.local.yml` (Properties 1–5)
    - Criar arquivo `tests/test_local_compose.py` com pytest + hypothesis
    - **Property 1: Todos os 8 serviços obrigatórios estão presentes**
    - **Validates: Requirements 2.2**
    - **Property 2: Cada serviço tem porta mapeada e nenhum tem labels Traefik**
    - **Validates: Requirements 2.3, 11.5**
    - **Property 3: Grafo de `depends_on` respeita a ordem de inicialização**
    - **Validates: Requirements 2.4, 9.1**
    - **Property 4: Todos os volumes declarados e montados**
    - **Validates: Requirements 2.6**
    - **Property 5: Variáveis de ambiente usam hosts internos Docker**
    - **Validates: Requirements 3.5, 4.5, 5.3, 6.6, 7.4, 7.5, 7.6**

  - [ ]* 3.7 Escrever testes de exemplo (unitários) para os arquivos gerados
    - Criar testes de exemplo no mesmo arquivo `tests/test_local_compose.py`
    - Verificar existência dos arquivos (`docker-compose.local.yml`, `.env.local.example`, `DEV_SETUP.md`)
    - Verificar `context: .` e `dockerfile: backend/Dockerfile` no serviço backend
    - Verificar que whatsmeow conecta direto ao postgres (não via pgbouncer)
    - Verificar que `.gitignore` cobre `.env` e `.env.*`
    - Verificar que `.env.local.example` não é ignorado pelo `.gitignore`
    - _Requisitos: 2.5, 6.2, 11.2_

- [x] 4. Checkpoint — Verificar arquivos gerados
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 5. Criar `DEV_SETUP.md`
  - Criar o arquivo `DEV_SETUP.md` na raiz do projeto com guia completo de setup
  - Seção 1: Pré-requisitos (Docker Engine 24+, Docker Compose v2, Git, openssl, Pop!_OS 24.04 LTS)
  - Seção 2: Instalação passo a passo (clone, `.env`, `CRYPTO_SECRET_KEY`, build)
  - Seção 3: Migrations (`docker exec onticket-backend npx sequelize db:migrate`)
  - Seção 4: Validação de cada serviço com comandos curl e docker exec
  - Seção 5: Comandos úteis do dia a dia
  - Seção 6: Parar (`down`) e destruir volumes (`down -v`)
  - Seção 7: Troubleshooting (porta em uso, CRYPTO_SECRET_KEY vazia, healthcheck timeout)
  - Tabela de portas de acesso de cada serviço
  - _Requisitos: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [x] 6. Checkpoint final — Garantir que todos os testes passam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia os requisitos específicos para rastreabilidade
- Os testes de propriedade usam pytest + hypothesis com mínimo de 100 iterações
- Os testes de exemplo verificam casos concretos e complementam os testes de propriedade
- O `docker-compose.yml` de produção NÃO deve ser alterado em nenhuma tarefa
