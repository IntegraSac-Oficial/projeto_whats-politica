# Análise: Erro "the store doesn't contain a device JID" - WhatsMeow

## 🔴 Problema Identificado

### Erro Reportado:
```
ERROR [02-02-2026 14:05:18]: Failed to send message
whatsappId: 123
to: "557592314744@s.whatsapp.net"
error: {"error": "the store doesn't contain a device JID"}
```

### Contexto:
- ✅ **Recebimento de mensagens:** Funcionando normalmente
- ❌ **Envio de mensagens:** Falhando com erro de device JID
- ✅ **Status da conexão:** CONNECTED
- ✅ **Ticket:** Aberto e funcional (ID: 1592)

---

## 🔍 Causa Raiz

O erro **"the store doesn't contain a device JID"** ocorre quando o WhatsMeow tenta enviar uma mensagem mas o `Store.ID` (identificador do dispositivo) está **NULL ou vazio**.

### Fluxo do Problema:

1. **Conexão estabelecida** → WhatsApp conectado, status = CONNECTED
2. **Mensagens recebidas** → Funcionando (não precisa de device JID para receber)
3. **Tentativa de envio** → `client.SendMessage()` é chamado
4. **Verificação interna do WhatsMeow** → Verifica se `Store.ID` existe
5. **Erro lançado** → `Store.ID` está NULL/vazio → "the store doesn't contain a device JID"

---

## 📊 Análise Técnica

### 1. Onde o Device JID Deveria Estar

**Arquivo:** `whatsmeow-service/internal/client/client.go`

**Função:** `saveDeviceMapping()` (linha ~545)

```go
func (c *Client) saveDeviceMapping() {
    if c.client.Store.ID == nil {
        fmt.Printf("[WhatsMeow] ❌ Store.ID é nil para WhatsApp ID %d\n", c.whatsappID)
        return
    }
    
    deviceJID := c.client.Store.ID.User
    
    // Salvar no banco de dados
    _, err := c.db.Exec(`
        INSERT INTO whatsmeow_device_mapping (whatsapp_id, device_jid, updated_at)
        VALUES ($1, $2, CURRENT_TIMESTAMP)
        ON CONFLICT (whatsapp_id) 
        DO UPDATE SET device_jid = EXCLUDED.device_jid, updated_at = CURRENT_TIMESTAMP
    `, c.whatsappID, deviceJID)
}
```

**Quando é chamado:**
- ✅ Evento `Connected` (linha ~271)
- ✅ Evento `PairSuccess` (linha ~337)

### 2. Possíveis Causas

#### Causa A: Store.ID Não Foi Populado na Conexão
**Sintoma:** Conexão estabelecida mas `Store.ID` permanece NULL

**Possível razão:**
- Sessão foi restaurada de cache/banco mas o device JID não foi carregado corretamente
- Problema na inicialização do `deviceStore` (linha ~66-122)

#### Causa B: Mapeamento Não Foi Salvo
**Sintoma:** `saveDeviceMapping()` foi chamado mas falhou silenciosamente

**Possível razão:**
- Erro ao salvar no banco (linha ~575-582)
- `Store.ID` estava NULL no momento da chamada

#### Causa C: Sessão Restaurada Sem Device JID
**Sintoma:** Sessão antiga carregada mas device JID perdido

**Possível razão:**
- Tabela `whatsmeow_device_mapping` vazia ou desatualizada
- Device foi deletado do store mas mapeamento permaneceu (linha ~107-111)

---

## 🔎 Pontos de Verificação

### 1. Verificar Banco de Dados

```sql
-- Verificar se existe mapeamento para whatsappId 123
SELECT * FROM whatsmeow_device_mapping WHERE whatsapp_id = 123;

-- Verificar todos os mapeamentos
SELECT * FROM whatsmeow_device_mapping ORDER BY updated_at DESC;
```

**Esperado:** Deve existir um registro com `device_jid` preenchido

### 2. Verificar Logs do WhatsMeow Service

Procurar por estas mensagens nos logs:

```bash
# Logs de sucesso (esperado)
"✅ Device existente carregado: WhatsApp ID 123 -> [device_jid]"
"✅ Mapeamento salvo com sucesso: WhatsApp ID 123 -> [device_jid]"

# Logs de problema (indicam causa)
"❌ Store.ID é nil para WhatsApp ID 123"
"❌ Device JID vazio para WhatsApp ID 123"
"⚠️ Device mapeado não encontrado no store, limpando mapeamento antigo"
```

### 3. Verificar Store do WhatsMeow

O store do WhatsMeow é salvo em:
- **Banco de dados:** Tabela `whatsmeow_device` (gerenciada pelo sqlstore)
- **Mapeamento:** Tabela `whatsmeow_device_mapping` (custom)

---

## 🛠️ Soluções Possíveis

### Solução 1: Reconectar WhatsApp (Mais Simples)

**Ação:** Desconectar e reconectar o WhatsApp ID 123

**Passos:**
1. No frontend, ir em Conexões
2. Desconectar WhatsApp ID 123
3. Reconectar (escanear QR code novamente)
4. Aguardar evento `PairSuccess` ou `Connected`
5. Verificar se `saveDeviceMapping()` foi chamado com sucesso

**Por que funciona:**
- Força novo pareamento
- `Store.ID` será populado corretamente
- `saveDeviceMapping()` será chamado novamente

### Solução 2: Limpar Sessão e Reconectar

**Ação:** Fazer logout completo e reconectar

**Passos:**
```bash
# Via API ou banco de dados
DELETE FROM whatsmeow_device_mapping WHERE whatsapp_id = 123;
DELETE FROM whatsmeow_device WHERE id IN (
    SELECT id FROM whatsmeow_device 
    WHERE -- critério para identificar device do whatsapp 123
);
```

Depois reconectar normalmente.

### Solução 3: Adicionar Verificação Antes de Enviar (Preventivo)

**Arquivo:** `whatsmeow-service/internal/client/client.go`

**Modificação na função `SendMessage`:**

```go
func (c *Client) SendMessage(ctx context.Context, jid types.JID, message *events.Message) (whatsmeow.SendResponse, error) {
    if c.client == nil {
        return whatsmeow.SendResponse{}, fmt.Errorf("client not initialized")
    }
    
    // ADICIONAR ESTA VERIFICAÇÃO
    if c.client.Store == nil || c.client.Store.ID == nil {
        return whatsmeow.SendResponse{}, fmt.Errorf("the store doesn't contain a device JID")
    }
    
    if message.Message == nil {
        return whatsmeow.SendResponse{}, fmt.Errorf("message is nil")
    }

    resp, err := c.client.SendMessage(ctx, jid, message.Message)
    if err != nil {
        return whatsmeow.SendResponse{}, fmt.Errorf("failed to send message: %w", err)
    }

    return resp, nil
}
```

**Benefício:** Erro mais claro e precoce

### Solução 4: Forçar Salvamento do Device JID ao Conectar

**Arquivo:** `whatsmeow-service/internal/client/client.go`

**Modificação no evento `Connected`:**

```go
case *events.Connected:
    fmt.Printf("[WhatsMeow] ✅ Evento Connected recebido para WhatsApp ID %d\n", c.whatsappID)
    c.stopAutoReconnect()
    
    // ADICIONAR RETRY SE FALHAR
    maxRetries := 3
    for i := 0; i < maxRetries; i++ {
        if c.client.Store != nil && c.client.Store.ID != nil {
            c.saveDeviceMapping()
            break
        }
        fmt.Printf("[WhatsMeow] ⚠️ Store.ID ainda não disponível, tentativa %d/%d\n", i+1, maxRetries)
        time.Sleep(1 * time.Second)
    }
    
    // Resto do código...
```

---

## 🎯 Recomendação Imediata

### Para Resolver Agora (Produção):

**Opção A - Reconexão Simples:**
1. Desconectar WhatsApp ID 123 pelo frontend
2. Reconectar escaneando QR code
3. Testar envio de mensagem

**Opção B - Verificação do Banco:**
```sql
-- Ver se existe mapeamento
SELECT * FROM whatsmeow_device_mapping WHERE whatsapp_id = 123;

-- Se não existir ou estiver vazio, deletar e reconectar
DELETE FROM whatsmeow_device_mapping WHERE whatsapp_id = 123;
```

### Para Prevenir no Futuro (Desenvolvimento):

1. ✅ Adicionar verificação de `Store.ID` antes de enviar mensagem
2. ✅ Adicionar retry ao salvar device mapping
3. ✅ Adicionar logs mais detalhados sobre estado do Store
4. ✅ Criar endpoint de diagnóstico para verificar estado da sessão

---

## 📝 Checklist de Diagnóstico

Antes de aplicar solução, verificar:

- [ ] WhatsApp está realmente conectado? (status = CONNECTED)
- [ ] Existe registro em `whatsmeow_device_mapping` para whatsappId 123?
- [ ] O `device_jid` no banco está preenchido?
- [ ] Logs do WhatsMeow mostram `Store.ID é nil`?
- [ ] Problema ocorre apenas no envio ou também no recebimento?
- [ ] Problema começou após restart do serviço?
- [ ] Outros WhatsApps conectados funcionam normalmente?

---

## 🔄 Próximos Passos

1. **Verificar banco de dados** - Confirmar estado do mapeamento
2. **Analisar logs** - Identificar quando Store.ID ficou NULL
3. **Aplicar solução** - Reconectar ou limpar sessão
4. **Implementar preventivos** - Adicionar verificações no código
5. **Monitorar** - Observar se problema se repete

---

**Data:** 02/02/2026  
**Status:** 🔴 Problema Identificado - Aguardando Ação  
**Severidade:** Alta (impede envio de mensagens)  
**Impacto:** WhatsApp ID 123 não consegue enviar mensagens
