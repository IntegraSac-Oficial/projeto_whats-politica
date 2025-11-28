# Resolução: Problema do WhatsMeow Service
**Data:** 27/11/2025 14:35

---

## 🔍 Problemas Identificados e Resolvidos

### 1. ✅ Container Fora do Projeto Docker Compose
**Problema:** Container criado manualmente não tinha labels do docker-compose, aparecendo "fora do projeto" no Docker Desktop.

**Solução:** Container recriado com labels corretas:
```bash
--label "com.docker.compose.project=helpchatsv2-production"
--label "com.docker.compose.service=whatsmeow-service"
```

### 2. ✅ API_KEY Incorreta
**Problema:** Container estava com `API_KEY="whatsmeow-api-key-2024"`, mas backend espera `"whatsmeow-secret-key-123"`.

**Solução:** Container recriado com API_KEY correta.

### 3. ✅ DATABASE_URL Incorreta
**Problema:** Container estava usando `postgres` como hostname, mas o banco se chama `onticket-postgres`.

**Solução:** DATABASE_URL corrigida para `onticket-postgres:5432`.

### 4. ✅ Erro 400 Bad Request no Start Session
**Problema:** Handler estava retornando 400 sem logs detalhados.

**Solução:** Adicionados logs detalhados para debug do request body.

---

## 📋 Comando Final para Recriar Container

```bash
docker rm -f whatsmeow-service

docker run -d \
  --name whatsmeow-service \
  --network helpchatsv2-production_default \
  --restart unless-stopped \
  --label "com.docker.compose.project=helpchatsv2-production" \
  --label "com.docker.compose.service=whatsmeow-service" \
  -e DATABASE_URL="postgres://postgres:postgres@onticket-postgres:5432/helpchats?sslmode=disable" \
  -e API_KEY="whatsmeow-secret-key-123" \
  helpchatsv2-production-whatsmeow-service:latest
```

---

## ✅ Status Atual

- ✅ Container no projeto correto (labels docker-compose aplicadas)
- ✅ API_KEY correta
- ✅ DATABASE_URL correta
- ✅ Servidor escutando na porta 8080
- ✅ Handler com logs detalhados para debug

---

## 🔍 Próximos Passos para Debug

1. **Verificar logs do whatsmeow quando backend tentar iniciar sessão:**
   ```bash
   docker logs whatsmeow-service -f
   ```
   Deve mostrar:
   - Request body recebido
   - CompanyID parseado
   - Erros de bind JSON (se houver)

2. **Verificar logs do backend:**
   - Deve mostrar tentativas de conexão
   - Deve mostrar erros de conexão (se houver)

3. **Testar conexão manual:**
   ```bash
   curl -X POST http://localhost:8080/api/v1/sessions/51/start \
     -H "X-API-Key: whatsmeow-secret-key-123" \
     -H "Content-Type: application/json" \
     -d '{"companyId": 1}'
   ```

---

## 📝 Notas

- O container agora aparece corretamente no Docker Desktop como parte do projeto
- Se ainda houver problemas de conexão, verificar:
  - Se o backend está rodando
  - Se o backend consegue acessar `http://whatsmeow-service:8080`
  - Se há erros de rede entre containers

