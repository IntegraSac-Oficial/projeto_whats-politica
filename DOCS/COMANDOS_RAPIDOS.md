# ⚡ Comandos Rápidos - Swagger/OpenAPI

## 🚀 Início Rápido

### 1. Instalar Dependências
```bash
cd helpchatsV2-production/helpchatsV2-production/backend
npm install
```

### 2. Iniciar Servidor
```bash
npm run dev
```

### 3. Acessar Documentação
Abra no navegador:
- http://localhost:8080/docs
- http://localhost:8080/api-docs

## ✅ Verificação Rápida

### Verificar Dependências Instaladas
```bash
cd backend
npm list swagger-jsdoc swagger-ui-express
```

### Verificar Compilação
```bash
cd backend
npx tsc --noEmit --skipLibCheck
```

### Verificar Rotas
```bash
# Verificar se as rotas estão registradas
grep -r "docsRoutes" backend/src/routes/index.ts
```

## 🔧 Configuração

### Habilitar em Produção
Adicione no `.env`:
```env
ENABLE_API_DOCS=true
```

### Personalizar Título
Adicione no `.env`:
```env
COMPANY_NAME=SeuNome
APP_NAME=SeuNome
```

## 📝 Documentar Novo Endpoint

Adicione JSDoc antes da rota em `routes/apiRoutes.ts`:

```typescript
/**
 * @swagger
 * /api/messages/novo-endpoint:
 *   post:
 *     summary: Descrição do endpoint
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               campo:
 *                 type: string
 *     responses:
 *       200:
 *         description: Sucesso
 */
ApiRoutes.post("/novo-endpoint", tokenAuth, ApiController.novo);
```

## 🐛 Troubleshooting Rápido

### Problema: Documentação não aparece
```bash
# Verificar variável de ambiente
echo $NODE_ENV
# ou
echo $ENABLE_API_DOCS

# Se não estiver definido, adicione ao .env
NODE_ENV=development
```

### Problema: Erro ao carregar
```bash
# Verificar se dependências estão instaladas
cd backend
npm install

# Verificar logs do servidor
# Procure por: "Erro ao gerar specs dinâmicos"
```

### Problema: Endpoints não aparecem
```bash
# Verificar JSDoc
grep -A 5 "@swagger" backend/src/routes/apiRoutes.ts

# Verificar se arquivo está listado em swagger.ts
grep "apiRoutes" backend/src/config/swagger.ts
```

## 📚 Documentação Completa

- **Guia Completo**: `DOCS/GUIA_SWAGGER_API.md`
- **Implementação**: `DOCS/IMPLEMENTACAO_SWAGGER.md`
- **Testes**: `DOCS/TESTE_SWAGGER.md`
- **Resumo**: `DOCS/RESUMO_IMPLEMENTACAO_COMPLETA.md`

---

**Última atualização**: Janeiro 2025

