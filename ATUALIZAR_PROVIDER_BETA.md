# Atualizar Provider de "beta" para "baileys"

## Problema
As conexões existentes podem ter o campo `provider` como `'beta'` no banco de dados, o que impede que o sistema detecte corretamente qual provider usar.

## Solução

### Opção 1: Atualizar via SQL (Recomendado)

Execute no banco de dados PostgreSQL:

```sql
-- Verificar conexões com provider = 'beta'
SELECT id, name, provider, channel, status 
FROM "Whatsapps" 
WHERE provider = 'beta' OR provider IS NULL;

-- Atualizar todas as conexões WhatsApp com provider 'beta' ou NULL para 'baileys'
UPDATE "Whatsapps" 
SET provider = 'baileys' 
WHERE (provider = 'beta' OR provider IS NULL) 
  AND channel = 'whatsapp';

-- Verificar resultado
SELECT id, name, provider, channel, status 
FROM "Whatsapps" 
WHERE channel = 'whatsapp';
```

### Opção 2: Recriar as conexões

1. Delete as conexões existentes que têm `provider = 'beta'`
2. Crie novas conexões selecionando o provider correto no frontend:
   - **Baileys (Padrão)** para Baileys
   - **WhatsMeow** para WhatsMeow

## Verificação

Após atualizar, verifique:

1. **No banco de dados:**
   ```sql
   SELECT id, name, provider, channel, status 
   FROM "Whatsapps" 
   WHERE channel = 'whatsapp';
   ```

2. **Nos logs do backend:**
   - Procure por: `🔍 StartWhatsAppSession: Verificando provider`
   - Deve mostrar: `provider: 'baileys'` ou `provider: 'whatsmeow'`
   - Deve mostrar: `useWhatsMeow = true` ou `useWhatsMeow = false`

3. **Teste criando uma nova conexão:**
   - Selecione "WhatsMeow" no frontend
   - Verifique no banco se `provider = 'whatsmeow'`
   - Verifique nos logs se aparece `🚀 WhatsMeowProvider: Iniciando sessão WhatsMeow`

## Logs para Debug

Os logs agora incluem:
- `🔍 StartWhatsAppSession: Verificando provider` - mostra o provider atual
- `🔍 StartWhatsAppSession: useWhatsMeow = true/false` - mostra se vai usar WhatsMeow
- `🚀 WhatsMeowProvider: Iniciando sessão WhatsMeow` - quando inicia sessão WhatsMeow
- `📡 WhatsMeowProvider: Fazendo requisição POST` - quando faz requisição ao serviço Go
- `✅ WhatsMeowProvider: Resposta recebida` - quando recebe resposta
- `❌ Failed to start WhatsMeow session` - se houver erro


