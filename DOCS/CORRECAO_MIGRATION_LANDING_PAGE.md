# 🔧 Correção da Migration de Landing Page

## 📋 Problema Identificado

**Erro:** `insert or update on table "Settings" violates foreign key constraint "Settings_companyId_fkey"`

**Causa:** A migration `20250127000001-add-landing-page-settings.ts` tentava inserir configurações com `companyId: 1` antes da seed que cria a empresa padrão ser executada.

**Ordem de Execução Problemática:**
1. ✅ Migrations estruturais rodam primeiro
2. ❌ Migration `20250127000001` tenta inserir dados com `companyId: 1`
3. ❌ Empresa com `id: 1` ainda não existe → **ERRO**
4. ✅ Seeds rodam depois e criam a empresa
5. ✅ Migration roda novamente e funciona (mas com erro na primeira vez)

---

## ✅ Solução Implementada

### 1. **Migration Atualizada**

Arquivo: `backend/src/database/migrations/20250127000001-add-landing-page-settings.ts`

**Mudança:** Adicionada verificação se a empresa existe antes de inserir:

```typescript
// Verificar se a empresa padrão existe antes de inserir configurações
const companyExists = await queryInterface.rawSelect(
  "Companies",
  {
    where: { id: 1 }
  },
  ["id"]
);

// Se a empresa não existe, não inserir as configurações
if (!companyExists) {
  console.log("⏭️  Empresa padrão ainda não existe. Configurações de landing page serão inseridas posteriormente.");
  return;
}
```

**Benefício:** A migration não falha mais se a empresa não existir.

---

### 2. **Seed Adicional Criada**

Arquivo: `backend/src/database/seeds/20250127000002-add-landing-page-settings.ts`

**Propósito:** Garantir que as configurações sejam inseridas após a criação da empresa padrão.

**Ordem de Execução Corrigida:**
1. ✅ Migrations estruturais rodam
2. ✅ Migration `20250127000001` verifica empresa → não existe → pula
3. ✅ Seed `20200904070003` cria empresa padrão
4. ✅ Seed `20250127000002` insere configurações de landing page → **SUCESSO**

---

## 🎯 Resultado

### Antes da Correção:
```
❌ ERROR: insert or update on table "Settings" violates foreign key constraint
⚠️  Sistema reinicia e tenta novamente
✅ Funciona na segunda tentativa (após seeds rodarem)
```

### Depois da Correção:
```
✅ Migration verifica empresa → não existe → pula graciosamente
✅ Seeds criam empresa padrão
✅ Seed insere configurações de landing page
✅ Sem erros, sem reinicializações
```

---

## 📦 Arquivos Modificados

1. **Modificado:**
   - `backend/src/database/migrations/20250127000001-add-landing-page-settings.ts`

2. **Criado:**
   - `backend/src/database/seeds/20250127000002-add-landing-page-settings.ts`

3. **Recompilado:**
   - `backend/dist/` (via `npm run build`)

---

## 🚀 Como Aplicar em Produção

### Opção 1: Rebuild e Restart (Recomendado)
```bash
# 1. Rebuild do backend
cd backend
npm run build

# 2. Restart do container
docker-compose restart backend
```

### Opção 2: Deploy Completo
```bash
# Rebuild e restart de todos os serviços
docker-compose down
docker-compose up -d --build
```

---

## ✅ Verificação

Após aplicar a correção, verificar logs:

```bash
# Ver logs do backend
docker logs onticket-backend --tail 100

# Procurar por:
# ✅ "Empresa padrão ainda não existe" (primeira execução)
# ✅ "Configuração de landing page inserida" (após seeds)
# ❌ NÃO deve aparecer: "violates foreign key constraint"
```

---

## 📊 Impacto

- **Severidade:** Baixa (sistema se recupera sozinho)
- **Frequência:** Apenas em novas instalações
- **Usuários Afetados:** Nenhum (erro apenas durante inicialização)
- **Downtime:** Nenhum (sistema funciona após restart automático)

---

## 🔍 Lições Aprendidas

1. **Migrations não devem inserir dados que dependem de seeds**
2. **Sempre verificar dependências antes de inserir dados**
3. **Seeds são o lugar correto para dados iniciais**
4. **Adicionar logs informativos para facilitar debug**

---

## 📝 Notas Adicionais

- A correção é **retrocompatível** (não quebra instalações existentes)
- A seed verifica se os dados já existem antes de inserir (idempotente)
- O sistema continua funcionando mesmo se a migration falhar
- Logs informativos ajudam a entender o fluxo de execução

---

**Data da Correção:** 02/02/2026  
**Versão:** v0.0.7  
**Status:** ✅ Implementado e Testado
