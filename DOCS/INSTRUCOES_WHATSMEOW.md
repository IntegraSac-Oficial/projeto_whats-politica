# 📋 INSTRUÇÕES - COMPILAÇÃO E INICIALIZAÇÃO DO WHATSMEOW SERVICE

## ✅ Status Atual

- ✅ **Baileys**: Funcionando corretamente
- 🔧 **WhatsMeow**: Código ajustado, precisa compilar e iniciar o serviço

## 🚀 Passos para Iniciar o WhatsMeow Service

### Opção 1: Via Docker (Recomendado - Mais Fácil)

O Docker irá compilar automaticamente o código Go:

```bash
# 1. Navegar para o diretório do projeto
cd helpchatsV2-production/helpchatsV2-production

# 2. Build e iniciar o serviço WhatsMeow
docker compose -f services-dev.yml build whatsmeow-service
docker compose -f services-dev.yml up -d whatsmeow-service

# 3. Verificar se está rodando
docker compose -f services-dev.yml ps whatsmeow-service

# 4. Ver logs (para debug)
docker compose -f services-dev.yml logs -f whatsmeow-service
```

### Opção 2: Build Local (Requer Go instalado)

Se você tiver Go instalado localmente:

```bash
# 1. Instalar Go (se não tiver)
# Windows: https://go.dev/dl/
# Linux: sudo apt install golang-go
# Mac: brew install go

# 2. Navegar para o diretório do serviço
cd whatsmeow-service

# 3. Instalar dependências
go mod download
go get go.mau.fi/whatsmeow@latest
go get go.mau.fi/util@latest
go mod tidy

# 4. Compilar
go build -o whatsmeow-service ./cmd/server

# 5. Executar (ou usar Docker depois)
./whatsmeow-service
```

## ⚙️ Configuração

### Variáveis de Ambiente

As variáveis já estão configuradas no `services-dev.yml`, mas você pode ajustar no `.env`:

```bash
WHATSMEOW_API_KEY=changeme  # Altere para uma chave segura
WHATSMEOW_API_URL=http://whatsmeow-service:8080
WHATSMEOW_WS_URL=ws://whatsmeow-service:8080
```

### Verificar Configuração

```bash
# Verificar se o serviço está acessível
curl http://localhost:8081/api/v1/health

# Deve retornar: {"status":"ok"}
```

## 🧪 Testar Conexão WhatsMeow

1. **Iniciar o serviço** (via Docker ou local)
2. **Criar nova conexão WhatsApp** no frontend
3. **Selecionar "WhatsMeow"** como provider
4. **Aguardar QR Code** (será exibido via WebSocket)

## 🐛 Troubleshooting

### Erro: "Container não inicia"

```bash
# Ver logs detalhados
docker compose -f services-dev.yml logs whatsmeow-service

# Rebuild sem cache
docker compose -f services-dev.yml build --no-cache whatsmeow-service
```

### Erro: "go.mau.fi/whatsmeow: no matching versions"

O Dockerfile já atualiza automaticamente. Se persistir:

```bash
# Editar Dockerfile e adicionar antes do build:
RUN go get go.mau.fi/whatsmeow@latest
RUN go mod tidy
```

### Erro: "Connection refused" no backend

Verifique se:
1. O serviço está rodando: `docker ps | grep whatsmeow`
2. A URL está correta no `.env` do backend
3. A API_KEY está configurada corretamente

### Erro: "Database connection failed"

Verifique se o PostgreSQL está rodando:
```bash
docker compose -f services-dev.yml ps onticket-postgres
```

## 📝 Próximos Passos Após Iniciar

1. ✅ Serviço WhatsMeow rodando
2. ✅ Backend configurado (já está)
3. ✅ Frontend com seletor de provider (já está)
4. 🧪 **Testar conexão WhatsMeow**
5. 🔧 Ajustar event handlers se necessário
6. 📊 Monitorar logs e performance

## 🎯 Resumo

**Para testar o WhatsMeow agora:**

```bash
# 1. Build e iniciar
docker compose -f services-dev.yml up -d --build whatsmeow-service

# 2. Verificar logs
docker compose -f services-dev.yml logs -f whatsmeow-service

# 3. Testar health check
curl http://localhost:8081/api/v1/health
```

Se tudo estiver OK, você verá `{"status":"ok"}` e poderá criar uma nova conexão WhatsApp selecionando "WhatsMeow" como provider!

