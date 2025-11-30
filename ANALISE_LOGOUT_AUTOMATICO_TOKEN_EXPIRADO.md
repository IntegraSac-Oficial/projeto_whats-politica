# 🔍 ANÁLISE: LOGOUT AUTOMÁTICO - TOKEN EXPIRADO

## 📋 PROBLEMA REPORTADO

**Situação:**
- Usuário estava usando o sistema normalmente
- Sistema deslogou automaticamente
- Log do backend mostra:
  ```
  WARN [30-11-2025 16:42:51]:
      message: "ERR_TOKEN_EXPIRED"
      statusCode: 401
  ```

---

## 🔎 ANÁLISE DETALHADA

### **1. CONFIGURAÇÃO DO TOKEN**

**Arquivo:** `backend/src/config/auth.ts`

```typescript
export default {
  secret: process.env.JWT_SECRET || "mysecret",
  expiresIn: "1h",              // ⚠️ Token expira em 1 hora
  refreshSecret: process.env.JWT_REFRESH_SECRET || "myanothersecret",
  refreshExpiresIn: "7d"         // Refresh token expira em 7 dias
};
```

**Conclusão:**
- ✅ Token de acesso expira em **1 hora**
- ✅ Refresh token expira em **7 dias**
- ⚠️ Se o usuário ficar mais de 1 hora sem fazer requisições, o token expira

---

### **2. FLUXO DE VALIDAÇÃO DO TOKEN**

**Arquivo:** `backend/src/middleware/isAuth.ts:47-64`

```typescript
} catch (err: any) {
  if (err.message === "ERR_SESSION_EXPIRED" && err.statusCode === 401) {
    throw new AppError(err.message, 401);
  } else if (err.name === "TokenExpiredError") {
    throw new AppError("ERR_TOKEN_EXPIRED", 401);  // ⚠️ Retorna 401
  } else if (err.name === "JsonWebTokenError") {
    throw new AppError(
      "Invalid token. We'll try to assign a new one on next request",
      403
    );
  }
}
```

**Conclusão:**
- ✅ Token expirado → Retorna **401** (`ERR_TOKEN_EXPIRED`)
- ✅ Token inválido → Retorna **403** (`Invalid token`)

---

### **3. TRATAMENTO NO FRONTEND**

**Arquivo:** `frontend/src/hooks/useAuth.js/index.js:39-63`

```javascript
const resId = api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    
    // ⚠️ SÓ TENTA REFRESH QUANDO RECEBE 403
    if (error?.response?.status === 403 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const { data } = await api.post("/auth/refresh_token");
        if (data) {
          localStorage.setItem("token", JSON.stringify(data.token));
          api.defaults.headers.Authorization = `Bearer ${data.token}`;
        }
        return api(originalRequest);
      } catch (e) {
        // Falha no refresh, continua para o fluxo de logout
      }
    }
    
    // ❌ QUANDO RECEBE 401, APENAS DESLOGA (NÃO TENTA REFRESH)
    if (error?.response?.status === 401) {
      localStorage.removeItem("token");
      api.defaults.headers.Authorization = undefined;
      setIsAuth(false);  // Desloga o usuário
    }
    return Promise.reject(error);
  }
);
```

**Problema Identificado:**
- ❌ **Token expirado (401)** → Frontend **NÃO tenta refresh**, apenas desloga
- ✅ **Token inválido (403)** → Frontend **tenta refresh** automaticamente
- ⚠️ **Inconsistência:** Token expirado deveria tentar refresh também!

---

### **4. LOGGING DO ERRO**

**Arquivo:** `backend/src/app.ts:54-62`

```typescript
app.use(async (err: Error, req: Request, res: Response, _: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn(err);  // ⚠️ AppError sempre é logado como WARN
    return res.status(err.statusCode).json({ error: err.message });
  }
  logger.error(err);
  return res.status(500).json({ error: "Internal server error" });
});
```

**Conclusão:**
- ✅ `ERR_TOKEN_EXPIRED` aparece como **WARN** porque é um `AppError`
- ⚠️ Isso é **comportamento esperado** - não é um bug
- ⚠️ Mas pode ser confuso ver WARN quando o usuário é deslogado

---

## 🎯 CAUSA RAIZ

### **PROBLEMA PRINCIPAL:**

**Incompatibilidade entre Backend e Frontend:**

1. **Backend:** Token expirado → Retorna **401** (`ERR_TOKEN_EXPIRED`)
2. **Frontend:** Recebe 401 → **NÃO tenta refresh**, apenas desloga
3. **Resultado:** Usuário é deslogado automaticamente quando o token expira

**Fluxo Atual (PROBLEMÁTICO):**
```
Token expira (1h)
  ↓
Backend valida token → TokenExpiredError
  ↓
Backend retorna 401 (ERR_TOKEN_EXPIRED)
  ↓
Frontend recebe 401
  ↓
Frontend remove token e desloga ❌
```

**Fluxo Esperado (CORRETO):**
```
Token expira (1h)
  ↓
Backend valida token → TokenExpiredError
  ↓
Backend retorna 401 (ERR_TOKEN_EXPIRED)
  ↓
Frontend recebe 401
  ↓
Frontend tenta refresh_token ✅
  ↓
Se refresh OK → Continua usando
Se refresh falha → Desloga
```

---

## 💡 SOLUÇÕES POSSÍVEIS

### **SOLUÇÃO 1: Frontend tenta refresh quando recebe 401 (RECOMENDADO)**

**Arquivo:** `frontend/src/hooks/useAuth.js/index.js`

**Mudança:**
- Adicionar lógica para tentar refresh quando recebe 401
- Só deslogar se o refresh falhar

**Vantagens:**
- ✅ Mantém usuário logado automaticamente
- ✅ Melhor experiência do usuário
- ✅ Não requer mudanças no backend

**Desvantagens:**
- ⚠️ Requer mudança no frontend

---

### **SOLUÇÃO 2: Backend retorna 403 para token expirado**

**Arquivo:** `backend/src/middleware/isAuth.ts`

**Mudança:**
- Token expirado → Retornar 403 ao invés de 401
- Frontend já trata 403 com refresh

**Vantagens:**
- ✅ Usa lógica existente do frontend
- ✅ Mudança simples no backend

**Desvantagens:**
- ⚠️ 403 normalmente significa "proibido", não "expirado"
- ⚠️ Semanticamente incorreto (401 = não autorizado, 403 = proibido)

---

### **SOLUÇÃO 3: Frontend tenta refresh proativamente antes de expirar**

**Arquivo:** `frontend/src/hooks/useAuth.js/index.js`

**Mudança:**
- Adicionar timer para refresh automático antes do token expirar
- Ex: Refresh a cada 50 minutos (antes de 1 hora)

**Vantagens:**
- ✅ Evita token expirar completamente
- ✅ Melhor experiência do usuário

**Desvantagens:**
- ⚠️ Mais complexo de implementar
- ⚠️ Requer decodificar token para ver expiração

---

## 📊 COMPARAÇÃO DAS SOLUÇÕES

| Solução | Complexidade | Experiência do Usuário | Semântica HTTP | Recomendação |
|---------|-------------|----------------------|----------------|--------------|
| **1. Frontend tenta refresh em 401** | ⭐⭐ Média | ⭐⭐⭐ Excelente | ⭐⭐⭐ Correta | ✅ **RECOMENDADO** |
| **2. Backend retorna 403** | ⭐ Baixa | ⭐⭐⭐ Excelente | ⭐ Ruim | ⚠️ Não recomendado |
| **3. Refresh proativo** | ⭐⭐⭐ Alta | ⭐⭐⭐ Excelente | ⭐⭐⭐ Correta | ⚠️ Opcional |

---

## 🔍 OBSERVAÇÕES ADICIONAIS

### **1. Por que aparece como WARN?**

- ✅ **Comportamento esperado:** `AppError` sempre é logado como `WARN`
- ✅ **Não é um bug:** É a forma como o sistema trata erros de aplicação
- ⚠️ **Pode ser confuso:** WARN sugere aviso, mas usuário foi deslogado

**Sugestão:** Considerar logar `ERR_TOKEN_EXPIRED` como `info` ou `debug` ao invés de `warn`, já que é um evento esperado.

---

### **2. Refresh Token no Cookie**

**Arquivo:** `backend/src/controllers/SessionController.ts:46`

```typescript
const token: string = req.cookies.jrt;  // Refresh token vem do cookie
```

**Observação:**
- ✅ Refresh token está em cookie HTTP-only (seguro)
- ✅ Frontend não precisa gerenciar refresh token manualmente
- ✅ Backend gerencia refresh token automaticamente

---

### **3. Tempo de Expiração**

**Token de acesso:** 1 hora
- ⚠️ Pode ser curto para sessões longas
- ⚠️ Usuário pode ser deslogado se ficar inativo

**Sugestão:** Considerar aumentar para 2-4 horas, ou implementar refresh proativo.

---

## ✅ RECOMENDAÇÃO FINAL

### **IMPLEMENTAR SOLUÇÃO 1: Frontend tenta refresh quando recebe 401**

**Justificativa:**
1. ✅ Melhor experiência do usuário (não desloga automaticamente)
2. ✅ Mantém semântica HTTP correta (401 = não autorizado)
3. ✅ Usa refresh token existente (cookie)
4. ✅ Mudança simples no frontend

**Implementação:**
- Modificar interceptor do axios para tentar refresh quando recebe 401
- Só deslogar se refresh falhar ou se não houver refresh token

---

## 📝 RESUMO

| Aspecto | Status | Observação |
|---------|--------|------------|
| **Causa Raiz** | ✅ Identificada | Incompatibilidade backend/frontend |
| **Severidade** | ⚠️ Média | Usuário é deslogado inesperadamente |
| **Impacto** | ⚠️ UX | Experiência ruim para o usuário |
| **Solução** | ✅ Definida | Frontend tentar refresh em 401 |
| **Prioridade** | ⭐⭐ Média | Melhorar experiência do usuário |

---

**Data:** 2025-01-27  
**Status:** 🔍 Análise completa  
**Próximo passo:** Implementar Solução 1 (frontend tenta refresh em 401)

