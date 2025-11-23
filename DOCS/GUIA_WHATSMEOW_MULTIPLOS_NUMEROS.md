# 🎯 Guia: Como Conectar Múltiplos Números no WhatsMeow

## ✅ Status Atual

- **ID 27 "julio" (558781434245)**: Conectado e funcionando ✅
- **ID 25 "tutu"**: Travado em "OPENING" ❌ → Precisa deletar
- **ID 21 "miu3"**: Desconectado ❌ → Precisa deletar

## 📋 Passos para Configurar Múltiplos Números

### **Passo 1: Limpar Conexões Travadas**

No frontend, delete as conexões:
- ❌ "tutu" (ID 25)
- ❌ "miu3" (ID 21)

**Como deletar:**
1. Vá em "Conexões"
2. Clique no botão de deletar (lixeira)
3. Se pedir para transferir tickets, escolha a conexão "julio"

---

### **Passo 2: Adicionar Nova Conexão (Teste)**

1. **Adicionar Conexão**:
   - Nome: `Numero2`
   - Provider: **WhatsMeow**
   - Salvar

2. **Aguardar QR Code**:
   - Deve aparecer um QR code
   - Escanear com um **número DIFERENTE** do julio

3. **Acompanhar Logs**:
   ```bash
   docker compose -f services-dev.yml logs whatsmeow-service -f
   ```

**Logs esperados:**
```
🆕 Nenhum mapeamento encontrado para WhatsApp ID X (nova conexão)
📱 Criado NOVO device vazio para WhatsApp ID: X (precisa escanear QR)
[WhatsMeow] Recebido evento QR com 1 códigos
[WhatsMeow] Pareamento bem-sucedido!
[WhatsMeow] Mapeamento salvo: WhatsApp ID X -> 5511999999999@s.whatsapp.net
```

---

### **Passo 3: Verificar Funcionamento**

1. **Testar Mensagens**:
   - Envie mensagem pelo "julio"
   - Envie mensagem pelo "Numero2"
   - Ambos devem funcionar

2. **Verificar Mapeamento no Banco**:
   ```bash
   docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT * FROM whatsmeow_device_mapping;"
   ```

   Deve mostrar:
   ```
   whatsapp_id |        device_jid              
   ------------+-------------------------------
   27          | 558781434245:19@s.whatsapp.net
   X           | 5511999999999@s.whatsapp.net  <- novo número
   ```

---

## 🐛 Problemas Comuns

### **Problema 1: Nova conexão aparece conectada automaticamente (sem QR)**

**Solução:**
1. Delete a conexão
2. Limpe o banco:
   ```bash
   docker exec onticket-postgres psql -U onticket -d onticket -c "DELETE FROM whatsmeow_device WHERE jid NOT IN (SELECT device_jid FROM whatsmeow_device_mapping);"
   ```
3. Tente novamente

---

### **Problema 2: Conexão fica em "OPENING" e não sai disso**

**Solução:**
1. Delete a conexão
2. Reinicie o whatsmeow-service:
   ```bash
   docker compose -f services-dev.yml restart whatsmeow-service
   ```
3. Tente novamente

---

### **Problema 3: Mensagens não enviam/recebem**

**Solução:**
1. Verifique o mapeamento no banco (comando acima)
2. Verifique se o device existe:
   ```bash
   docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT jid, push_name FROM whatsmeow_device;"
   ```
3. Se o device não existir, reconecte escaneando o QR novamente

---

##  Comandos Úteis

### **Ver todas as conexões WhatsMeow:**
```bash
docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT id, name, number, provider, status FROM \"Whatsapps\" WHERE provider = 'whatsmeow';"
```

### **Ver mapeamentos:**
```bash
docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT * FROM whatsmeow_device_mapping;"
```

### **Ver devices:**
```bash
docker exec onticket-postgres psql -U onticket -d onticket -c "SELECT jid, platform, push_name FROM whatsmeow_device;"
```

### **Limpar tudo e começar do zero:**
```bash
# 1. Limpar devices sem mapeamento
docker exec onticket-postgres psql -U onticket -d onticket -c "DELETE FROM whatsmeow_device WHERE jid NOT IN (SELECT device_jid FROM whatsmeow_device_mapping);"

# 2. Reiniciar serviço
docker compose -f services-dev.yml restart whatsmeow-service
```

### **Logs em tempo real:**
```bash
docker compose -f services-dev.yml logs whatsmeow-service -f --tail=50
```

---

## ✅ Resultado Esperado

Após seguir os passos:
- ✅ Cada conexão tem seu próprio device
- ✅ Cada device está mapeado para o whatsapp_id correto
- ✅ Mensagens funcionam independentemente
- ✅ Ao reconectar, não pede QR novamente (carrega o device salvo)

---

## 📞 Próximo Passo

**Delete as conexões "tutu" e "miu3" agora**, depois crie uma nova conexão WhatsMeow seguindo os passos acima e me avise se aparece o QR code corretamente!

