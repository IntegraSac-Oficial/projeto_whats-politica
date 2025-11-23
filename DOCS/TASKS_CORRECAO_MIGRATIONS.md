# ✅ TASKS DE CORREÇÃO - MIGRATIONS E BANCO DE DADOS

**Data de Criação:** 21/11/2025  
**Prioridade:** Verificar cada task antes de executar

---

## 🔴 PRIORIDADE ALTA

### Task 1: Criar Migration para `whatsmeow_device_mapping`

**Status:** ⏳ Pendente  
**Estimativa:** 30 minutos  
**Dificuldade:** Baixa

#### Passos:

- [ ] 1. Criar arquivo de migration:
  ```
  backend/src/database/migrations/YYYYMMDDHHMMSS-create-whatsmeow-device-mapping.ts
  ```

- [ ] 2. Implementar migration com o seguinte conteúdo:
  ```typescript
  import { QueryInterface, DataTypes } from "sequelize";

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
      
      // Criar índice se necessário
      await queryInterface.addIndex('whatsmeow_device_mapping', ['device_jid'], {
        name: 'whatsmeow_device_mapping_device_jid_idx'
      });
    },

    down: async (queryInterface: QueryInterface) => {
      await queryInterface.dropTable('whatsmeow_device_mapping');
    }
  };
  ```

- [ ] 3. Remover criação manual da tabela em:
  ```
  whatsmeow-service/internal/client/client.go
  ```
  Remover linhas 62-69 (criação manual da tabela)

- [ ] 4. Testar migration:
  ```bash
  cd backend
  npm run db:migrate
  ```

- [ ] 5. Verificar se tabela foi criada corretamente:
  ```sql
  SELECT * FROM whatsmeow_device_mapping LIMIT 1;
  ```

---

### Task 2: Verificar Scripts SQL na Raiz

**Status:** ⏳ Pendente  
**Estimativa:** 1 hora  
**Dificuldade:** Média

#### Arquivos a Verificar:
- [ ] `fix_whatsmeow.sql`
- [ ] `reset_whatsmeow.sql`
- [ ] `status_query.sql`

#### Passos para cada arquivo:

- [ ] 1. Ler conteúdo do arquivo SQL
- [ ] 2. Identificar o que o script faz:
  - [ ] Cria tabelas?
  - [ ] Altera estrutura?
  - [ ] Insere dados?
  - [ ] Apenas consulta?

- [ ] 3. Verificar se já existe migration correspondente
- [ ] 4. Se não existir e fizer alterações de estrutura:
  - [ ] Criar migration correspondente
  - [ ] Testar migration
  - [ ] Documentar no arquivo SQL que foi migrado

- [ ] 5. Se for apenas consulta ou dados:
  - [ ] Mover para pasta `scripts/utils/`
  - [ ] Adicionar comentário explicando propósito

- [ ] 6. Se já foi migrado:
  - [ ] Mover para pasta `scripts/archive/`
  - [ ] Adicionar nota de que foi migrado

---

## 🟡 PRIORIDADE MÉDIA

### Task 3: Organizar Scripts de Manutenção

**Status:** ⏳ Pendente  
**Estimativa:** 1 hora  
**Dificuldade:** Baixa

#### Passos:

- [ ] 1. Criar estrutura de pastas:
  ```bash
  mkdir -p backend/scripts/maintenance
  mkdir -p backend/scripts/debug
  mkdir -p backend/scripts/utils
  mkdir -p backend/scripts/archive
  ```

- [ ] 2. Mover `corrigir_tickets_queue.js`:
  ```bash
  mv backend/corrigir_tickets_queue.js backend/scripts/maintenance/
  ```

- [ ] 3. Mover `ativar_flows.js`:
  ```bash
  mv backend/ativar_flows.js backend/scripts/maintenance/
  ```

- [ ] 4. Decidir sobre scripts de debug:
  - [ ] `salvar_flow_direto.js` - Mover para `scripts/debug/` ou remover?
  - [ ] `corrigir_flow6_direto.js` - Mover para `scripts/debug/` ou remover?
  - [ ] Outros scripts de debug encontrados

- [ ] 5. Criar README.md em cada pasta:
  ```
  backend/scripts/maintenance/README.md
  backend/scripts/debug/README.md
  backend/scripts/utils/README.md
  ```

- [ ] 6. Documentar cada script movido:
  - [ ] Propósito
  - [ ] Quando usar
  - [ ] Parâmetros necessários
  - [ ] Exemplo de uso

---

### Task 4: Remover ou Corrigir SQL MySQL

**Status:** ⏳ Pendente  
**Estimativa:** 15 minutos  
**Dificuldade:** Baixa

#### Arquivo: `backend/src/database/create-ia-agent-memory-table.sql`

- [ ] 1. Verificar se migration TypeScript está correta:
  ```
  backend/src/database/migrations/20251115220000-create-ia-agent-memory.ts
  ```

- [ ] 2. Decidir ação:
  - [ ] **Opção A:** Remover arquivo SQL (recomendado)
  - [ ] **Opção B:** Converter para PostgreSQL e manter como referência

- [ ] 3. Se remover:
  ```bash
  rm backend/src/database/create-ia-agent-memory-table.sql
  ```

- [ ] 4. Se converter:
  - [ ] Converter sintaxe MySQL para PostgreSQL
  - [ ] Adicionar comentário indicando que é apenas referência
  - [ ] Mover para `backend/scripts/utils/`

---

## 🟢 PRIORIDADE BAIXA

### Task 5: Documentar Tabelas WhatsMeow

**Status:** ⏳ Pendente  
**Estimativa:** 30 minutos  
**Dificuldade:** Baixa

#### Passos:

- [ ] 1. Criar arquivo:
  ```
  backend/src/database/README_WHATSMEOW_TABLES.md
  ```

- [ ] 2. Documentar:
  - [ ] Que as tabelas `whatsmeow_*` são gerenciadas automaticamente
  - [ ] Biblioteca responsável: `go.mau.fi/whatsmeow/store/sqlstore`
  - [ ] Lista de todas as tabelas WhatsMeow
  - [ ] Quando são criadas
  - [ ] Quando são atualizadas
  - [ ] Não precisam de migrations do Sequelize

- [ ] 3. Adicionar referência no README principal do backend

---

### Task 6: Melhorar Script de Análise

**Status:** ⏳ Pendente  
**Estimativa:** 2 horas  
**Dificuldade:** Média

#### Melhorias a Implementar:

- [ ] 1. Detectar migrations com lógica condicional:
  - [ ] Buscar por `showAllTables()`
  - [ ] Buscar por `IF NOT EXISTS`
  - [ ] Marcar como "condicional" no relatório

- [ ] 2. Ignorar extensões do PostgreSQL:
  - [ ] Filtrar funções `uuid_*` (extensão uuid-ossp)
  - [ ] Filtrar funções `unaccent_*` (extensão unaccent)
  - [ ] Adicionar nota no relatório

- [ ] 3. Melhorar detecção de views:
  - [ ] Buscar por `CREATE MATERIALIZED VIEW`
  - [ ] Buscar por `CREATE VIEW`
  - [ ] Comparar nomes corretamente (case-insensitive)

- [ ] 4. Melhorar detecção de funções:
  - [ ] Buscar por `CREATE FUNCTION`
  - [ ] Buscar por `CREATE OR REPLACE FUNCTION`
  - [ ] Extrair nome da função corretamente

- [ ] 5. Adicionar validação de colunas:
  - [ ] Comparar colunas do banco com migrations
  - [ ] Identificar colunas sem migration
  - [ ] Identificar colunas com tipos diferentes

- [ ] 6. Adicionar validação de índices:
  - [ ] Comparar índices do banco com migrations
  - [ ] Identificar índices sem migration
  - [ ] Identificar índices duplicados

---

## 📋 CHECKLIST DE VALIDAÇÃO

Após completar todas as tasks, validar:

- [ ] Todas as migrations executam sem erros
- [ ] Todas as tabelas têm migrations correspondentes (exceto WhatsMeow)
- [ ] Scripts de manutenção estão organizados
- [ ] Documentação está completa
- [ ] Script de análise funciona corretamente
- [ ] Nenhum SQL obsoleto no repositório
- [ ] README.md atualizado com nova estrutura

---

## 🧪 TESTES RECOMENDADOS

### Teste 1: Executar Todas as Migrations em Banco Limpo
```bash
# Criar banco de teste
createdb helpchats_test

# Executar migrations
cd backend
NODE_ENV=test npm run db:migrate

# Verificar se todas as tabelas foram criadas
psql helpchats_test -c "\dt"
```

### Teste 2: Reverter e Reexecutar Migrations
```bash
# Reverter todas
npm run db:migrate:undo:all

# Reexecutar
npm run db:migrate

# Verificar se resultado é idêntico
```

### Teste 3: Validar Schema
```bash
# Executar script de análise novamente
node analisar_migrations.js

# Verificar se não há novas discrepâncias
```

---

## 📝 NOTAS IMPORTANTES

1. **Backup:** Sempre fazer backup do banco antes de executar migrations em produção
2. **Testes:** Testar todas as migrations em ambiente de desenvolvimento primeiro
3. **Documentação:** Atualizar documentação conforme mudanças são feitas
4. **Versionamento:** Commitar migrations em ordem cronológica
5. **Rollback:** Garantir que todas as migrations têm `down()` implementado

---

**Última atualização:** 21/11/2025

