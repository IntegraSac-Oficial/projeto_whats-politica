# WhatsMeow Service

Serviço Go para gerenciar conexões WhatsApp usando a biblioteca WhatsMeow.

## 📋 Pré-requisitos

- Go 1.21 ou superior
- Docker e Docker Compose (para containerização)
- PostgreSQL (já configurado no docker-compose)

## 🚀 Instalação e Build

### Opção 1: Build Local (com Go instalado)

```bash
# Instalar dependências
go mod download

# Atualizar dependências do WhatsMeow
go get go.mau.fi/whatsmeow@latest
go get go.mau.fi/util@latest

# Build
go build -o whatsmeow-service ./cmd/server

# Executar
./whatsmeow-service
```

### Opção 2: Build via Docker (Recomendado)

```bash
# Build da imagem
docker compose -f ../services-dev.yml build whatsmeow-service

# Iniciar serviço
docker compose -f ../services-dev.yml up -d whatsmeow-service

# Ver logs
docker compose -f ../services-dev.yml logs -f whatsmeow-service
```

## ⚙️ Configuração

Variáveis de ambiente (definidas no `services-dev.yml`):

- `DATABASE_URL`: URL de conexão PostgreSQL
- `API_KEY`: Chave de API para autenticação
- `PORT`: Porta do serviço (padrão: 8080)
- `LOG_LEVEL`: Nível de log (info, debug, error)
- `WHATSAPP_SESSION_DIR`: Diretório para armazenar sessões

## 📡 API Endpoints

### REST API

- `POST /api/v1/sessions/:id/start` - Iniciar sessão
- `POST /api/v1/sessions/:id/stop` - Parar sessão
- `GET /api/v1/sessions/:id/qr` - Obter QR Code
- `GET /api/v1/sessions/:id/status` - Status da sessão
- `GET /api/v1/sessions/:id/info` - Informações da sessão
- `POST /api/v1/sessions/:id/send` - Enviar mensagem
- `GET /api/v1/sessions/:id/events` - WebSocket para eventos

### Autenticação

Todas as requisições (exceto `/health`) requerem header:
```
X-API-Key: <API_KEY>
```

## 🔧 Desenvolvimento

### Estrutura do Projeto

```
whatsmeow-service/
├── cmd/
│   └── server/
│       └── main.go          # Entry point
├── internal/
│   ├── api/
│   │   ├── server.go        # Servidor HTTP
│   │   ├── handlers.go      # Handlers REST
│   │   └── websocket.go     # WebSocket handlers
│   ├── client/
│   │   ├── client.go        # Cliente WhatsMeow
│   │   └── manager.go       # Gerenciador de clientes
│   └── config/
│       └── config.go        # Configuração
├── go.mod
├── go.sum
└── Dockerfile
```

## 🐛 Troubleshooting

### Erro: "go.mau.fi/whatsmeow: no matching versions"

Execute:
```bash
go get go.mau.fi/whatsmeow@latest
go mod tidy
```

### Erro: "failed to connect to database"

Verifique se o PostgreSQL está rodando:
```bash
docker compose -f ../services-dev.yml ps onticket-postgres
```

### Erro de compilação no Docker

Limpe o cache e rebuild:
```bash
docker compose -f ../services-dev.yml build --no-cache whatsmeow-service
```

## 📝 Notas

- O serviço usa PostgreSQL para armazenar sessões do WhatsMeow
- Cada WhatsApp ID tem sua própria sessão isolada
- Eventos são enviados via WebSocket em tempo real
- QR Codes são enviados via WebSocket quando necessário

