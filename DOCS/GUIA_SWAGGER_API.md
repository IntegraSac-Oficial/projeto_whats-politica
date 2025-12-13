# 📚 Guia de Documentação Swagger/OpenAPI

## 📋 Visão Geral

A documentação interativa da API foi implementada usando **Swagger/OpenAPI 3.0**, permitindo que desenvolvedores testem e explorem os endpoints diretamente no navegador.

## 🚀 Como Acessar

### Desenvolvimento
A documentação está disponível automaticamente em desenvolvimento:
- **URL Principal**: `http://localhost:8080/docs`
- **URL Alternativa**: `http://localhost:8080/api-docs`

### Produção
Para habilitar em produção, defina a variável de ambiente:
```bash
ENABLE_API_DOCS=true
```

## 📦 Instalação de Dependências

As dependências já foram adicionadas ao `package.json`. Para instalar:

```bash
cd backend
npm install
```

Dependências instaladas:
- `swagger-jsdoc@^6.2.8` - Geração de specs OpenAPI a partir de JSDoc
- `swagger-ui-express@^5.0.1` - Interface Swagger UI
- `@types/swagger-jsdoc@^6.0.4` - Types TypeScript
- `@types/swagger-ui-express@^4.1.6` - Types TypeScript

## 🔧 Configuração

### Variáveis de Ambiente

```env
# Nome da empresa (usado no título da documentação)
COMPANY_NAME=HelpChatsV2
APP_NAME=HelpChatsV2

# URL base da API
APP_URL=https://api.seudominio.com.br
BACKEND_URL=https://api.seudominio.com.br

# Habilitar documentação em produção (opcional)
ENABLE_API_DOCS=true
```

## 📝 Como Documentar Novos Endpoints

### 1. Adicionar JSDoc no arquivo de rotas

Exemplo em `routes/apiRoutes.ts`:

```typescript
/**
 * @swagger
 * /api/messages/send:
 *   post:
 *     summary: Enviar mensagem via WhatsApp
 *     description: |
 *       Descrição detalhada do endpoint.
 *       
 *       ### Funcionalidades:
 *       - ✅ Funcionalidade 1
 *       - ✅ Funcionalidade 2
 *     tags:
 *       - Mensagens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MessageRequest'
 *     responses:
 *       200:
 *         description: Sucesso
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
ApiRoutes.post("/send", tokenAuth, ApiController.index);
```

### 2. Adicionar Schemas (se necessário)

Edite `config/swagger.ts` na seção `components.schemas`:

```typescript
components: {
  schemas: {
    NovoRequest: {
      type: 'object',
      required: ['campo1'],
      properties: {
        campo1: {
          type: 'string',
          description: 'Descrição do campo',
          example: 'exemplo'
        }
      }
    }
  }
}
```

## 🎯 Endpoints Documentados

Atualmente documentados:
- ✅ `POST /api/messages/send` - Enviar mensagem
- ✅ `POST /api/messages/send/linkImage` - Enviar imagem via URL
- ✅ `POST /api/messages/checkNumber` - Verificar número

## 🔐 Autenticação

A documentação suporta autenticação Bearer Token:
1. Clique no botão **"Authorize"** no topo da página
2. Digite seu token: `Bearer {seu_token}`
3. O token será salvo para todas as requisições

## 🧪 Testando Endpoints

1. Acesse `/docs` ou `/api-docs`
2. Expanda o endpoint desejado
3. Clique em **"Try it out"**
4. Preencha os parâmetros
5. Clique em **"Execute"**
6. Veja a resposta em tempo real

## 📚 Estrutura de Arquivos

```
backend/src/
├── config/
│   └── swagger.ts          # Configuração do Swagger
├── routes/
│   ├── docsRoutes.ts       # Rotas de documentação
│   └── apiRoutes.ts        # Rotas de API (com JSDoc)
└── controllers/
    └── ApiController.ts    # Controllers (pode ter JSDoc também)
```

## 🔄 Atualização Automática

A documentação é gerada dinamicamente a cada requisição, então:
- ✅ Mudanças no código são refletidas imediatamente
- ✅ Não precisa reiniciar o servidor
- ✅ Sem cache (headers anti-cache configurados)

## 🐛 Troubleshooting

### Documentação não aparece
1. Verifique se `NODE_ENV=development` ou `ENABLE_API_DOCS=true`
2. Verifique se as dependências foram instaladas: `npm install`
3. Verifique os logs do servidor para erros

### Erro ao gerar specs
1. Verifique se os arquivos de rotas estão corretos
2. Verifique se o JSDoc está formatado corretamente
3. Verifique os logs: `Erro ao gerar specs dinâmicos`

### Endpoints não aparecem
1. Verifique se o JSDoc está no formato correto
2. Verifique se o arquivo está listado em `config/swagger.ts` → `apis`
3. Verifique se há erros de sintaxe no JSDoc

## 📖 Recursos Adicionais

- [OpenAPI 3.0 Specification](https://swagger.io/specification/)
- [Swagger JSDoc](https://github.com/Surnet/swagger-jsdoc)
- [Swagger UI Express](https://github.com/scottie1984/swagger-ui-express)

## 🎨 Personalização

Para personalizar a interface, edite `routes/docsRoutes.ts`:

```typescript
const swaggerOptions = {
  customCss: `
    /* Seu CSS personalizado aqui */
  `,
  customSiteTitle: "Título Personalizado",
  swaggerOptions: {
    // Opções do Swagger UI
  }
};
```

## ✅ Próximos Passos

- [ ] Documentar endpoints de grupos (quando implementados)
- [ ] Adicionar mais exemplos de requisições
- [ ] Adicionar schemas para todos os endpoints
- [ ] Criar Postman Collection a partir do OpenAPI

---

**Última atualização**: Janeiro 2025

