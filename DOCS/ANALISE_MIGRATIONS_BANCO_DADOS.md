# 📊 ANÁLISE COMPLETA: BANCO DE DADOS vs MIGRATIONS

**Data da Análise:** 21/11/2025  
**Sistema:** HelpchatsV2 Production  
**Banco de Dados:** PostgreSQL  
**ORM:** Sequelize

---

## 📋 RESUMO EXECUTIVO

### Estatísticas Gerais
- **Total de Tabelas no Banco:** 70
- **Total de Migrations:** 268
- **Migrations Executadas:** 268 ✅
- **Migrations Não Executadas:** 0 ✅
- **Tabelas sem Migration Correspondente:** 18 ⚠️
- **Views sem Migration:** 0 ✅ (falso positivo corrigido)
- **Funções sem Migration:** 0 ✅ (extensões do PostgreSQL)
- **Triggers sem Migration:** 0 ✅

### Status Geral
🟢 **BOM** - A maioria das estruturas está coberta por migrations. As discrepâncias encontradas são principalmente de tabelas criadas por serviços externos ou com lógica condicional.

---

## 🔍 ANÁLISE DETALHADA

### 1. TABELAS SEM MIGRATION CORRESPONDENTE (18)

#### 1.1 Tabelas do Sistema (2)
- ✅ **SequelizeMeta** - Tabela de controle do Sequelize (normal, não precisa migration)
- ⚠️ **Prompts** - **TEM MIGRATION** mas com lógica condicional (`20230828144000-create-prompts.ts`)
  - **Status:** Migration existe, mas usa `showAllTables()` para verificar se já existe
  - **Ação:** Nenhuma necessária, está correta

#### 1.2 Tabelas do WhatsMeow Service (16)
Todas as tabelas `whatsmeow_*` são criadas automaticamente pelo serviço Go (`whatsmeow-service`):

- `whatsmeow_app_state_mutation_macs`
- `whatsmeow_app_state_sync_keys`
- `whatsmeow_app_state_version`
- `whatsmeow_chat_settings`
- `whatsmeow_contacts`
- `whatsmeow_device`
- `whatsmeow_device_mapping` ⚠️ (criada manualmente no código Go)
- `whatsmeow_event_buffer`
- `whatsmeow_identity_keys`
- `whatsmeow_lid_map`
- `whatsmeow_message_secrets`
- `whatsmeow_pre_keys`
- `whatsmeow_privacy_tokens`
- `whatsmeow_sender_keys`
- `whatsmeow_sessions`
- `whatsmeow_version`

**Análise:**
- Essas tabelas são gerenciadas pela biblioteca `go.mau.fi/whatsmeow/store/sqlstore`
- A tabela `whatsmeow_device_mapping` é criada manualmente no código Go (`client.go:62-69`)
- **Recomendação:** Criar migration para `whatsmeow_device_mapping` para garantir consistência

---

### 2. VIEWS E MATERIALIZED VIEWS

#### 2.1 Views Materializadas do Dashboard (6)
Todas têm migrations correspondentes:

1. ✅ `tickets_by_channel_mv` - Migration: `20250406084451-create-dashboard-views.ts`
2. ✅ `tickets_by_queue_mv` - Migration: `20250406084451-create-dashboard-views.ts`
3. ✅ `tickets_by_day_mv` - Migration: `20250406084451-create-dashboard-views.ts`
4. ✅ `tickets_by_hour_mv` - Migration: `20250406084451-create-dashboard-views.ts`
5. ✅ `tickets_by_status_mv` - Migration: `20250406084451-create-dashboard-views.ts`
6. ✅ `messages_stats_mv` - Migration: `20250405165521-create-dashboard-message-views.ts`

**Status:** ✅ Todas cobertas por migrations

---

### 3. FUNÇÕES DO POSTGRESQL

#### 3.1 Funções de Extensão (18)
As funções listadas são parte de extensões do PostgreSQL:

- **uuid_*** (8 funções) - Extensão `uuid-ossp`
  - Migration: `20230216173900-add-uuid-extension.ts`
  - Status: ✅ Coberto

- **unaccent_*** (4 funções) - Extensão `unaccent`
  - Migration: `20230911113900-add-unaccent-extension.ts`
  - Status: ✅ Coberto

#### 3.2 Funções Customizadas (4)
- ✅ `refresh_tickets_by_channel_mv()` - Migration: `20250406084451-create-dashboard-views.ts`
- ✅ `refresh_tickets_by_queue_mv()` - Migration: `20250406084451-create-dashboard-views.ts`
- ✅ `refresh_tickets_by_day_mv()` - Migration: `20250406084451-create-dashboard-views.ts`
- ✅ `refresh_tickets_by_hour_mv()` - Migration: `20250406084451-create-dashboard-views.ts` + `20250911000200-fix-dashboard-refresh-functions.ts`
- ✅ `refresh_tickets_by_status_mv()` - Migration: `20250406084451-create-dashboard-views.ts` + `20250911000200-fix-dashboard-refresh-functions.ts`
- ✅ `refresh_all_dashboard_views()` - Migration: `20250406084451-create-dashboard-views.ts`
- ✅ `refresh_messages_stats_mv()` - Migration: `20250405165521-create-dashboard-message-views.ts`

**Status:** ✅ Todas cobertas por migrations

---

### 4. TRIGGERS

**Total:** 0 triggers encontrados no banco

**Status:** ✅ Nenhum trigger sem migration

---

### 5. SCRIPTS SQL E JAVASCRIPT ENCONTRADOS

#### 5.1 Scripts SQL
1. **`backend/src/database/create-ia-agent-memory-table.sql`**
   - **Conteúdo:** SQL MySQL (sistema usa PostgreSQL)
   - **Status:** ⚠️ SQL incorreto (MySQL), mas há migration correta
   - **Migration Correspondente:** `20251115220000-create-ia-agent-memory.ts`
   - **Ação:** Remover arquivo SQL ou converter para PostgreSQL

2. **Arquivos SQL na raiz (não acessíveis):**
   - `fix_whatsmeow.sql`
   - `reset_whatsmeow.sql`
   - `status_query.sql`
   - **Ação:** Verificar se foram executados manualmente e criar migrations se necessário

#### 5.2 Scripts JavaScript de Manutenção
Scripts que fazem alterações diretas no banco (dados, não estrutura):

1. **`corrigir_tickets_queue.js`**
   - **Ação:** UPDATE em `Tickets` para preencher `queueId` NULL
   - **Tipo:** Correção de dados
   - **Status:** ⚠️ Script de manutenção, não migration
   - **Recomendação:** Mover para pasta `scripts/maintenance/` ou criar seed

2. **`ativar_flows.js`**
   - **Ação:** UPDATE em `FlowBuilders` para ativar flows
   - **Tipo:** Alteração de dados
   - **Status:** ⚠️ Script de manutenção
   - **Recomendação:** Mover para pasta `scripts/maintenance/`

3. **`salvar_flow_direto.js`** e **`corrigir_flow6_direto.js`**
   - **Ação:** UPDATE direto em `FlowBuilders`
   - **Tipo:** Scripts de debug/teste
   - **Status:** ⚠️ Scripts temporários
   - **Recomendação:** Remover ou mover para pasta `scripts/debug/`

---

### 6. MIGRATIONS COM LÓGICA CONDICIONAL

Algumas migrations verificam se a estrutura já existe antes de criar:

1. **`20230828144000-create-prompts.ts`**
   - Usa `showAllTables()` para verificar se tabela existe
   - **Status:** ✅ Correto, permite execução segura

2. **`20230912112028-insert-CompanieSettings.ts`**
   - Insere dados iniciais
   - **Status:** ✅ Correto (seed)

---

## 📝 TASKS DE CORREÇÃO

### 🔴 PRIORIDADE ALTA

#### Task 1: Criar Migration para `whatsmeow_device_mapping`
**Arquivo:** `backend/src/database/migrations/YYYYMMDDHHMMSS-create-whatsmeow-device-mapping.ts`

**Descrição:**  
A tabela `whatsmeow_device_mapping` é criada manualmente no código Go (`whatsmeow-service/internal/client/client.go:62-69`). Deve ter uma migration para garantir consistência.

**Ação:**
```typescript
// Migration: create-whatsmeow-device-mapping.ts
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS whatsmeow_device_mapping (
        whatsapp_id INTEGER PRIMARY KEY,
        device_jid TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable('whatsmeow_device_mapping');
  }
};
```

**Arquivos a Modificar:**
- `whatsmeow-service/internal/client/client.go` - Remover criação manual da tabela

---

#### Task 2: Verificar e Documentar Scripts SQL na Raiz
**Arquivos:**
- `fix_whatsmeow.sql`
- `reset_whatsmeow.sql`
- `status_query.sql`

**Ação:**
1. Ler conteúdo dos arquivos
2. Verificar se foram executados manualmente
3. Se sim, criar migrations correspondentes
4. Se não, documentar propósito e mover para pasta apropriada

---

### 🟡 PRIORIDADE MÉDIA

#### Task 3: Organizar Scripts de Manutenção
**Ação:**
1. Criar estrutura de pastas:
   ```
   backend/
   ├── scripts/
   │   ├── maintenance/    # Scripts de correção de dados
   │   ├── debug/          # Scripts temporários de debug
   │   └── utils/          # Scripts utilitários
   ```

2. Mover scripts:
   - `corrigir_tickets_queue.js` → `scripts/maintenance/`
   - `ativar_flows.js` → `scripts/maintenance/`
   - `salvar_flow_direto.js` → `scripts/debug/` (ou remover)
   - `corrigir_flow6_direto.js` → `scripts/debug/` (ou remover)

3. Adicionar README.md em cada pasta explicando o propósito

---

#### Task 4: Remover ou Corrigir SQL MySQL
**Arquivo:** `backend/src/database/create-ia-agent-memory-table.sql`

**Ação:**
- **Opção 1:** Remover arquivo (já existe migration correta)
- **Opção 2:** Converter para PostgreSQL e manter como referência

**Recomendação:** Remover, pois já existe migration TypeScript correta.

---

### 🟢 PRIORIDADE BAIXA

#### Task 5: Documentar Tabelas WhatsMeow
**Ação:**
Criar documentação explicando que as tabelas `whatsmeow_*` são gerenciadas automaticamente pela biblioteca `go.mau.fi/whatsmeow/store/sqlstore` e não precisam de migrations.

**Arquivo:** `backend/src/database/README_WHATSMEOW_TABLES.md`

---

#### Task 6: Melhorar Detecção de Migrations
**Ação:**
Melhorar o script `analisar_migrations.js` para:
1. Detectar migrations com lógica condicional
2. Ignorar extensões do PostgreSQL (uuid, unaccent)
3. Melhorar detecção de views e funções

---

## 📊 RESUMO DE DISCREPÂNCIAS

### Tabelas
| Tabela | Status | Migration | Ação Necessária |
|--------|--------|-----------|-----------------|
| SequelizeMeta | ✅ Normal | N/A | Nenhuma |
| Prompts | ✅ OK | `20230828144000-create-prompts.ts` | Nenhuma |
| whatsmeow_device_mapping | ⚠️ | Nenhuma | **Criar migration** |
| whatsmeow_* (15 outras) | ✅ OK | Gerenciadas pelo Go | Documentar |

### Views
| View | Status | Migration |
|------|--------|-----------|
| Todas as 6 views | ✅ OK | Cobertas |

### Funções
| Função | Status | Migration |
|--------|--------|-----------|
| Extensões PostgreSQL | ✅ OK | Cobertas |
| Funções customizadas | ✅ OK | Cobertas |

---

## 🎯 CONCLUSÃO

### Status Geral: 🟢 BOM

O sistema está **bem organizado** em relação a migrations. A maioria das estruturas está coberta por migrations do Sequelize.

### Principais Pontos:

1. ✅ **268 migrations executadas** - Todas as migrations existentes foram executadas
2. ✅ **Views e funções cobertas** - Todas as views materializadas e funções têm migrations
3. ⚠️ **1 tabela sem migration** - `whatsmeow_device_mapping` precisa de migration
4. ⚠️ **Scripts de manutenção** - Precisam ser organizados em estrutura apropriada
5. ⚠️ **SQL MySQL obsoleto** - Arquivo SQL incorreto precisa ser removido

### Próximos Passos:

1. **Imediato:** Criar migration para `whatsmeow_device_mapping`
2. **Curto Prazo:** Organizar scripts de manutenção
3. **Médio Prazo:** Verificar scripts SQL na raiz e criar migrations se necessário
4. **Longo Prazo:** Documentar tabelas WhatsMeow e melhorar processo de migrations

---

## 📚 ANEXOS

### A. Estrutura de Pastas Recomendada
```
backend/
├── src/
│   └── database/
│       ├── migrations/          # Migrations do Sequelize
│       ├── seeds/               # Seeds do Sequelize
│       └── README_WHATSMEOW_TABLES.md
├── scripts/
│   ├── maintenance/            # Scripts de correção de dados
│   ├── debug/                  # Scripts temporários
│   └── utils/                  # Scripts utilitários
└── analise_migrations/         # Resultados da análise
```

### B. Comandos Úteis

```bash
# Executar migrations
npm run db:migrate

# Verificar status das migrations
npx sequelize db:migrate:status

# Reverter última migration
npx sequelize db:migrate:undo

# Criar nova migration
npx sequelize migration:generate --name nome-da-migration
```

---

**Documento gerado automaticamente pela análise do banco de dados**  
**Última atualização:** 21/11/2025

