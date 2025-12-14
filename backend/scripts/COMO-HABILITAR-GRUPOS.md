# 🔓 Como Habilitar Grupos - Guia Completo

## ❌ Erro Atual
```
403 Forbidden: "Groups not allowed for this WhatsApp instance"
```

---

## ✅ OPÇÃO 1: Via API (RECOMENDADO - Mais Profissional)

**Vantagens:**
- ✅ Passa por autenticação/autorização
- ✅ Validação automática
- ✅ Emite eventos WebSocket
- ✅ Rastreável via logs da API
- ✅ Não interfere em migrações futuras

### 🚀 Forma Mais Fácil: Script Automatizado

Um script foi criado para facilitar o processo:

```bash
# Opção 1: Busca automática do ID pelo token
npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD

# Opção 2: Com ID direto (mais rápido)
npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD 91
```

O script automaticamente:
1. Busca a instância WhatsApp pelo token (se ID não fornecido)
2. Faz a chamada PUT para habilitar grupos
3. Valida se foi habilitado com sucesso
4. Mostra informações da instância

### 📝 Forma Manual: Via cURL/Postman

#### Passo 1: Encontrar o ID da Instância WhatsApp

```bash
GET /whatsapp/
Authorization: Bearer FnoD9D5jTAZnnYJdTvTghaVAvru2RD
```

Procure o objeto com `token: "FnoD9D5jTAZnnYJdTvTghaVAvru2RD"` e anote o `id`.

#### Passo 2: Atualizar via API

```bash
PUT /whatsapp/{whatsappId}
Authorization: Bearer FnoD9D5jTAZnnYJdTvTghaVAvru2RD
Content-Type: application/json

{
  "allowGroup": true
}
```

**Exemplo completo (cURL):**
```bash
curl -X 'PUT' \
  'http://localhost:8080/whatsapp/91' \
  -H 'accept: application/json' \
  -H 'Authorization: Bearer FnoD9D5jTAZnnYJdTvTghaVAvru2RD' \
  -H 'Content-Type: application/json' \
  -d '{ "allowGroup": true }'
```

⚠️ **Nota:** Substitua `91` pelo ID real encontrado no Passo 1.

---

## ✅ OPÇÃO 2: Via SQL Direto (Rápido, mas menos ideal)

**Quando usar:** Se precisar fazer rápido em desenvolvimento/teste.

**Quando NÃO usar:** Em produção sem documentar ou se houver processo de deploy automatizado.

### Execute no PostgreSQL:

```sql
UPDATE "Whatsapps" 
SET "allowGroup" = true 
WHERE token = 'FnoD9D5jTAZnnYJdTvTghaVAvru2RD';

-- Verificar
SELECT id, name, token, "allowGroup", provider, channel 
FROM "Whatsapps" 
WHERE token = 'FnoD9D5jTAZnnYJdTvTghaVAvru2RD';
```

**⚠️ Considerações:**
- Não fica rastreável no código/versionamento
- Pode ser esquecido ao fazer deploy em produção
- Não passa pela validação/autorização do sistema

---

## ✅ OPÇÃO 3: Via Migration (Melhor para Produção)

Criar uma migration que habilite grupos para instâncias específicas.

**Vantagens:**
- ✅ Versionado no Git
- ✅ Executa automaticamente em todos os ambientes
- ✅ Documentado e rastreável

### Criar migration:

```bash
npm run migration:generate -- enable-groups-for-specific-instances
```

**Conteúdo da migration:**
```typescript
import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Habilitar grupos para tokens específicos (desenvolvimento/teste)
    await queryInterface.sequelize.query(`
      UPDATE "Whatsapps" 
      SET "allowGroup" = true 
      WHERE token IN (
        'FnoD9D5jTAZnnYJdTvTghaVAvru2RD',
        -- Adicione outros tokens se necessário
      )
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverter (desabilitar grupos para esses tokens)
    await queryInterface.sequelize.query(`
      UPDATE "Whatsapps" 
      SET "allowGroup" = false 
      WHERE token IN (
        'FnoD9D5jTAZnnYJdTvTghaVAvru2RD',
        -- Mesmos tokens
      )
    `);
  }
};
```

---

## 🎯 Recomendação Final

1. **Desenvolvimento/Teste:** Use **Opção 1 (API)** - é rápido e seguro
2. **Produção/Múltiplos ambientes:** Use **Opção 3 (Migration)** - versionado e automatizado
3. **Urgência/Quick fix:** Use **Opção 2 (SQL)** - mas documente depois!

---

## 🧪 Teste Após Habilitar

```bash
GET /api/groups?limit=50&offset=0
Authorization: Bearer FnoD9D5jTAZnnYJdTvTghaVAvru2RD
```

Deve retornar a lista de grupos! ✅

