# Guia de Desenvolvimento Local — Helpchat

## Visão Geral

A infra (Postgres, PgBouncer, DragonflyDB, RabbitMQ, whatsmeow-service) roda em Docker.
O backend, frontend e frontend-berry rodam **localmente via npm** para hot reload e debug rápido.

---

## Pré-requisitos

- Docker + Docker Compose
- Node.js 20+
- npm

---

## 1. Configurar variáveis de ambiente

```bash
# Copiar o .env raiz (usado pelo docker-compose)
cp .env.local.example .env

# Gerar CRYPTO_SECRET_KEY obrigatória
echo "CRYPTO_SECRET_KEY=$(openssl rand -hex 32)" >> .env
```

Os arquivos `backend/.env`, `frontend/.env` e `frontend-berry/.env` já estão configurados
com valores de desenvolvimento local.

---

## 2. Subir a infraestrutura (Docker)

```bash
docker compose -f docker-compose.local.yml up -d
```

Serviços que sobem:
| Serviço         | Porta  |
|-----------------|--------|
| Postgres        | 5432   |
| PgBouncer       | 6432   |
| DragonflyDB     | 6379   |
| RabbitMQ        | 5672   |
| RabbitMQ UI     | 15672  |
| whatsmeow       | 8081   |

Verificar se está tudo saudável:
```bash
docker compose -f docker-compose.local.yml ps
```

---

## 3. Rodar as migrations (primeira vez)

```bash
cd backend
npm install
npx sequelize db:migrate
npx sequelize db:seed:all
cd ..
```

---

## 4. Iniciar os serviços de aplicação

Abra **3 terminais separados**:

### Terminal 1 — Backend (porta 8080)
```bash
cd backend
npm install       # apenas na primeira vez
npm run dev       # ts-node-dev com hot reload
```

### Terminal 2 — Frontend (porta 3000)
```bash
cd frontend
npm install       # apenas na primeira vez
npm run dev       # react-scripts com hot reload
```

### Terminal 3 — Frontend Berry (porta 3001)
```bash
cd frontend-berry
npm install       # apenas na primeira vez
npm start         # Vite com hot reload
```

---

## 5. Acessar

| Serviço         | URL                        |
|-----------------|----------------------------|
| Backend API     | http://localhost:8080      |
| Frontend        | http://localhost:3000      |
| Frontend Berry  | http://localhost:3001      |
| RabbitMQ UI     | http://localhost:15672     |

---

## Parar tudo

```bash
# Parar os apps: Ctrl+C em cada terminal

# Parar a infra Docker
docker compose -f docker-compose.local.yml down
```

---

## Problemas comuns

### Backend não conecta ao banco
Verifique se o PgBouncer está rodando:
```bash
docker compose -f docker-compose.local.yml ps onticket-pgbouncer
```

### DragonflyDB com erro de threads
O `docker-compose.local.yml` já limita para 4 threads. Se ainda falhar, reduza em `.env`:
```
DRAGONFLY_THREADS=2
```

### Porta já em uso
```bash
# Verificar o que está usando a porta
lsof -i :8080
```
