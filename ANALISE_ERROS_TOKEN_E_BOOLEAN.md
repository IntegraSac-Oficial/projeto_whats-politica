# 🔍 ANÁLISE: ERROS TOKEN E BOOLEAN

## 📋 ERROS IDENTIFICADOS

### **1. WARN: Invalid token (403)**

```
WARN [29-11-2025 23:59:29]:
    message: "Invalid token. We'll try to assign a new one on next request"
    statusCode: 403
```

**Localização:** Middlewares de autenticação
- `tokenAuth.ts:29`
- `isAuth.ts:52`
- `isAuthCompany.ts:29`

---

### **2. ERROR: invalid input syntax for type boolean: "disabled"**

```
ERROR [30-11-2025 00:00:15]: 📛 Erro ao obter lista de empresas: invalid input syntax for type boolean: "disabled"
```

**Localização:** `DashboardViewsRefreshJob.ts:140`

---

## 🔎 ANÁLISE DETALHADA

### **ERROR 1: Invalid token (403)**

#### **Contexto:**
Os middlewares de autenticação estão lançando `AppError` com status 403 quando há qualquer erro na validação do token.

#### **Problema:**
1. **`tokenAuth.ts`**: Captura qualquer erro no `catch` e lança mensagem genérica
2. **`isAuth.ts`**: Captura qualquer erro (exceto `ERR_SESSION_EXPIRED`) e lança mensagem genérica
3. **`isAuthCompany.ts`**: Captura qualquer erro e lança mensagem genérica

#### **Código Atual:**

**`tokenAuth.ts:27-32`:**
```typescript
} catch (err) {
  throw new AppError(
    "Invalid token. We'll try to assign a new one on next request",
    403
  );
}
```

**Problema:** Captura TODOS os erros, incluindo erros de banco de dados, conexão, etc., e trata como erro de token.

#### **Impacto:**
- ⚠️ **Médio:** Logs confusos - erros que não são de token aparecem como "Invalid token"
- ⚠️ Pode mascarar problemas reais (banco de dados, conexão)
- ⚠️ Dificulta debugging

#### **Severidade:**
- **Nível:** WARNING (não é ERROR fatal)
- **Ação necessária:** Melhorar tratamento de erros para distinguir erros reais de token de outros erros

---

### **ERROR 2: invalid input syntax for type boolean: "disabled"**

#### **Contexto:**
O código está tentando comparar o campo `status` (que é `boolean`) com a string `"disabled"`.

#### **Código Problemático:**

**`DashboardViewsRefreshJob.ts:140`:**
```typescript
const companies = await Company.findAll({
  where: { status: { [Op.not]: "disabled" } },
  attributes: ["id"]
});
```

#### **Modelo Company:**

**`Company.ts:54`:**
```typescript
@Column
status: boolean;
```

#### **Problema:**
- Campo `status` é do tipo **`boolean`** no banco de dados
- Código está tentando comparar com a string **`"disabled"**
- PostgreSQL rejeita: `invalid input syntax for type boolean: "disabled"`

#### **Solução:**
O campo `status` é boolean, então:
- `true` = empresa ativa
- `false` = empresa desabilitada

**Código correto:**
```typescript
const companies = await Company.findAll({
  where: { status: true },  // Empresas ativas
  attributes: ["id"]
});
```

#### **Impacto:**
- ❌ **Alto:** Job falha completamente
- ❌ Views do dashboard não são atualizadas
- ❌ Erro impede execução do job

#### **Severidade:**
- **Nível:** ERROR (fatal para o job)
- **Ação necessária:** Corrigir imediatamente

---

## 💡 SOLUÇÕES

### **SOLUÇÃO 1: Corrigir Comparação Boolean**

**Arquivo:** `DashboardViewsRefreshJob.ts:140`

**Mudança:**
```typescript
// ANTES (ERRADO):
where: { status: { [Op.not]: "disabled" } }

// DEPOIS (CORRETO):
where: { status: true }
```

**Justificativa:**
- Campo `status` é boolean, não string
- `true` = empresa ativa
- `false` = empresa desabilitada

---

### **SOLUÇÃO 2: Melhorar Tratamento de Erros nos Middlewares**

**Arquivos:** `tokenAuth.ts`, `isAuth.ts`, `isAuthCompany.ts`

**Melhorias:**
1. **Distinguir tipos de erro:**
   - Erros de token inválido/expirado → 401
   - Erros de banco de dados/conexão → 500
   - Outros erros → 403

2. **Logar erros não relacionados a token:**
   - Se for erro de banco/conexão, logar como ERROR
   - Se for erro de token, manter como está

**Exemplo para `tokenAuth.ts`:**
```typescript
} catch (err: any) {
  // Se for erro de banco de dados ou conexão, logar e relançar
  if (err?.name === 'SequelizeDatabaseError' || err?.name === 'SequelizeConnectionError') {
    logger.error('Erro de banco de dados ao validar token:', err);
    throw new AppError("ERR_DATABASE_ERROR", 500);
  }
  
  // Se for erro de token, lançar erro de autenticação
  throw new AppError(
    "Invalid token. We'll try to assign a new one on next request",
    403
  );
}
```

---

## ✅ IMPLEMENTAÇÃO RECOMENDADA

### **Prioridade 1: Corrigir Boolean (CRÍTICO)**
- Corrigir `DashboardViewsRefreshJob.ts:140`
- Mudar de `status: { [Op.not]: "disabled" }` para `status: true`

### **Prioridade 2: Melhorar Middlewares (OPCIONAL)**
- Melhorar tratamento de erros para distinguir tipos
- Reduzir ruído nos logs

---

## 📝 RESUMO

| Erro | Severidade | Impacto | Ação |
|------|-----------|---------|------|
| **Invalid token (403)** | ⚠️ Média | Logs confusos | Melhorar tratamento (opcional) |
| **Boolean "disabled"** | ❌ Alta | Job falha completamente | **Corrigir imediatamente** |

---

**Data:** 2025-01-27  
**Status:** 🔍 Análise completa  
**Recomendação:** Corrigir erro boolean primeiro (crítico), depois melhorar middlewares (opcional)


