# 🚀 Como Aplicar a Correção do WhatsMeow

## ✅ Correção Já Implementada no Código

O código já foi modificado com a correção do bug de timing do Store.ID.

**Arquivos modificados:**
- `whatsmeow-service/internal/client/client.go`

---

## 📋 Passos para Aplicar

### Opção 1: Rebuild via Docker Compose (Mais Simples)

```bash
# 1. Parar o serviço whatsmeow
docker stop whatsmeow-service

# 2. Navegar até o diretório do whatsmeow-service
cd helpchatsV2-production/helpchatsV2-production/whatsmeow-service

# 3. Build da nova imagem
docker build -t whatsmeow-service:fixed .

# 4. Remover container antigo
docker rm whatsmeow-service

# 5. Iniciar novo container (ajuste as variáveis conforme seu ambiente)
docker run -d \
  --name whatsmeow-service \
  --restart unless-stopped \
  --network helpchatsv2-production_network_public \
  -e DATABASE_URL="postgres://USER:PASS@whaticket-pgbouncer:6432/DATABASE?sslmode=disable" \
  -e API_KEY="sua_api_key_aqui" \
  -e PORT=8080 \
  -e LOG_LEVEL=info \
  -v whatsmeow_sessions:/app/sessions \
  whatsmeow-service:fixed

# 6. Verificar logs
docker logs -f whatsmeow-service
```

### Opção 2: Rebuild via Docker Desktop (Interface Gráfica)

1. **Abrir Docker Desktop**
2. **Ir em "Containers"**
3. **Localizar "whatsmeow-service"**
4. **Clicar em "Stop"** (parar container)
5. **Ir em "Images"**
6. **Localizar imagem do whatsmeow-service**
7. **Clicar em "..." → "Delete"** (remover imagem antiga)
8. **Abrir terminal no diretório:**
   ```
   cd helpchatsV2-production/helpchatsV2-production/whatsmeow-service
   ```
9. **Executar build:**
   ```bash
   docker build -t whatsmeow-service:fixed .
   ```
10. **Voltar ao Docker Desktop → "Images"**
11. **Localizar "whatsmeow-service:fixed"**
12. **Clicar em "Run"**
13. **Configurar:**
    - Nome: `whatsmeow-service`
    - Network: `helpchatsv2-production_network_public`
    - Volumes: `/app/sessions` → `whatsmeow_sessions`
    - Environment Variables:
      - `DATABASE_URL=postgres://...`
      - `API_KEY=...`
      - `PORT=8080`
      - `LOG_LEVEL=info`
14. **Clicar em "Run"**
15. **Verificar logs** na aba "Logs"

### Opção 3: Usando Docker Compose com .env

Se você tem um arquivo `.env` configurado:

```bash
# 1. Navegar até o diretório raiz do projeto
cd /caminho/para/projeto

# 2. Rebuild apenas o whatsmeow-service
docker-compose -f docker-compose-sem-traefik.yml build whatsmeow-service

# 3. Restart do serviço
docker-compose -f docker-compose-sem-traefik.yml up -d whatsmeow-service

# 4. Verificar logs
docker-compose -f docker-compose-sem-traefik.yml logs -f whatsmeow-service
```

---

## 🧪 Como Verificar se Funcionou

### 1. Verificar Logs Durante Conexão

Após conectar um WhatsApp, procure por estas linhas nos logs:

```bash
docker logs whatsmeow-service | grep -A 5 "saveDeviceMappingWithRetry"
```

**Logs esperados (SUCESSO):**
```
[WhatsMeow] ✅ Evento Connected recebido para WhatsApp ID 123
[WhatsMeow] 🔄 Iniciando saveDeviceMappingWithRetry para WhatsApp ID 123
[WhatsMeow] ⏳ Store.ID ainda não disponível, aguardando... (tentativa 1/10)
[WhatsMeow] ⏳ Store.ID ainda não disponível, aguardando... (tentativa 2/10)
[WhatsMeow] ✅ Store.ID disponível após 3 tentativas (delay total: 1s)
[WhatsMeow] 🔍 saveDeviceMapping chamado para WhatsApp ID 123
[WhatsMeow] 📱 Device JID obtido: 557592314744 para WhatsApp ID 123
[WhatsMeow] ✅ Mapeamento salvo com sucesso: WhatsApp ID 123 -> 557592314744
```

### 2. Testar Envio de Mensagem

1. Conectar WhatsApp pelo frontend
2. Aguardar logs de salvamento do mapeamento (acima)
3. Tentar enviar mensagem para um contato
4. **Deve funcionar sem erro!**

### 3. Verificar Banco de Dados (Opcional)

```bash
# Conectar ao PostgreSQL
docker exec -it postgres-container psql -U postgres -d database_name

# Verificar mapeamento
SELECT * FROM whatsmeow_device_mapping WHERE whatsapp_id = 123;
```

**Esperado:**
```
whatsapp_id | device_jid    | created_at          | updated_at
123         | 557592314744  | 2026-02-02 14:30:00 | 2026-02-02 14:30:00
```

---

## 🔍 Comandos Úteis

### Ver Logs em Tempo Real:
```bash
docker logs -f whatsmeow-service
```

### Ver Logs Filtrados (Apenas Mapeamento):
```bash
docker logs whatsmeow-service 2>&1 | grep -E "saveDeviceMapping|Store.ID|Mapeamento"
```

### Verificar Status do Container:
```bash
docker ps | grep whatsmeow
```

### Entrar no Container:
```bash
docker exec -it whatsmeow-service sh
```

### Reiniciar Container:
```bash
docker restart whatsmeow-service
```

---

## ⚠️ Notas Importantes

1. **Backup:** Sempre faça backup do banco de dados antes de aplicar correções
2. **Downtime:** O rebuild causa ~30 segundos de downtime do serviço WhatsMeow
3. **Conexões Ativas:** Conexões WhatsApp ativas serão desconectadas durante restart
4. **Reconexão:** WhatsApp reconecta automaticamente após restart do serviço
5. **Variáveis de Ambiente:** Certifique-se de usar as mesmas variáveis do container anterior

---

## 🚨 Troubleshooting

### Problema: Container não inicia

**Verificar logs de erro:**
```bash
docker logs whatsmeow-service
```

**Verificar se porta 8080 está livre:**
```bash
netstat -ano | findstr :8080
```

### Problema: Erro de compilação Go

**Rebuild sem cache:**
```bash
docker build --no-cache -t whatsmeow-service:fixed .
```

### Problema: Ainda falha ao enviar mensagem

**Verificar:**
1. Logs mostram `✅ Mapeamento salvo com sucesso`?
2. Banco de dados tem o registro?
3. Container está usando a nova imagem?

**Verificar versão da imagem:**
```bash
docker inspect whatsmeow-service | grep -A 5 "Image"
```

---

## 📞 Suporte

Se após aplicar a correção o problema persistir:

1. Capture os logs completos:
   ```bash
   docker logs whatsmeow-service > whatsmeow-logs.txt
   ```

2. Verifique o banco de dados:
   ```sql
   SELECT * FROM whatsmeow_device_mapping;
   ```

3. Compartilhe os logs e resultado da query para análise

---

**Data:** 02/02/2026  
**Status:** ✅ Correção Pronta para Aplicar  
**Ação Necessária:** Rebuild do container whatsmeow-service
