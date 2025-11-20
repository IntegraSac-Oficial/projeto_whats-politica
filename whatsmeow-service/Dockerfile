# Build stage
FROM golang:1.24-alpine AS builder

WORKDIR /app

# Instalar dependências do sistema
RUN apk add --no-cache git

# Copiar tudo primeiro
COPY . .

# Baixar dependências, gerar go.sum e fazer build
RUN go mod download && go mod tidy
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o whatsmeow-service ./cmd/server

# Runtime stage
FROM alpine:latest

RUN apk --no-cache add ca-certificates tzdata
ENV TZ=America/Sao_Paulo

WORKDIR /app

# Copiar binário do builder
COPY --from=builder /app/whatsmeow-service .

# Criar diretório de sessões
RUN mkdir -p /app/sessions

EXPOSE 8080

CMD ["./whatsmeow-service"]

