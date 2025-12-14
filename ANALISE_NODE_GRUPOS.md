# 📋 ANÁLISE: Implementação do Node de Grupos no FlowBuilder

## 🎯 Objetivo
Criar um novo node no FlowBuilder para manipular grupos de WhatsApp, seguindo o padrão estabelecido pelo `agendamentoNode`.

---

## 🔍 ANÁLISE DO FLOWBUILDER

### 1. Arquitetura Geral

O FlowBuilder é um sistema de fluxos visuais baseado em **React Flow** que permite criar fluxos de conversação automatizados. A estrutura é dividida em:

#### **Frontend** (`frontend/src/pages/FlowBuilderConfig/`)
- **`index.js`**: Componente principal que gerencia o canvas do React Flow
- **`nodes/`**: Componentes visuais de cada tipo de node
- **`actions.js`**: Configuração de todos os nodes disponíveis (drag & drop)
- **`types.js`**: Definições de tipos, cores e categorias
- **`components/FlowBuilderNodeModals/`**: Modais de configuração dos nodes

#### **Backend** (`backend/src/services/FlowBuilderService/`)
- **`ExecuteFlowBuilderService.ts`**: Executa os fluxos em runtime
- **`NodeExecutors/`**: Executores específicos para cada tipo de node
- **`controllers/FlowBuilderController.ts`**: Endpoints REST para testes e execução

#### **Shared Types** (`shared/types/FlowbuilderNodes.ts`)
- Definições TypeScript compartilhadas entre frontend e backend

---

## 📊 ANÁLISE DO AGENDAMENTO NODE

### 2.1 Estrutura Frontend

#### **Componente Visual** (`nodes/agendamentoNode.js`)
```javascript
// Características principais:
- Usa Material-UI para estilização
- Recebe props: { data, selected }
- Exibe informações do node (operação, endpoint, status)
- Usa getNodeColorByCategory('agendamento') para cor (INTEGRATION - ciano)
- Tem handles (target/source) para conexões
```

**Estrutura de `data` esperada:**
```javascript
{
  label: 'Agendamento',
  operation: 'listar_agendamentos' | 'criar_agendamento' | ...,
  endpoint: '/appointments',
  apiUrl: 'https://agenda4.nowai.com.br/api/v1',
  configured: false
}
```

#### **Modal de Configuração** (`components/FlowBuilderAddAgendamentoModal/index.js`)
```javascript
// Funcionalidades:
1. Seleção de operação (dropdown com todas as operações disponíveis)
2. Configuração de API (URL e Token)
3. Configuração de parâmetros (dinâmico baseado na operação)
4. Configuração de setters (variáveis de retorno)
5. Teste da operação (chama /flowbuilder/test/agendamento)
6. Visualização de resposta JSON
```

**Operações disponíveis:**
- `listar_agendamentos`, `criar_agendamento`, `verificar_disponibilidade`, etc.
- Cada operação tem: `method`, `endpoint`, `parameters[]`, `description`

#### **Registro no FlowBuilder**
1. **`actions.js`**: Adiciona o node na lista de nodes arrastáveis
   ```javascript
   {
     icon: <CalendarToday />,
     name: 'Agendamento',
     type: 'agendamento',
     category: 'system',
     description: 'Integração com sistema de agendamento',
     onDragStart: (event) => onDragStart(event, 'agendamento'),
   }
   ```

2. **`index.js`**: Registra o componente no `nodeTypes`
   ```javascript
   import AgendamentoNode from './nodes/agendamentoNode';
   const nodeTypes = {
     agendamento: withNodeHeader(AgendamentoNode),
     // ...
   };
   ```

3. **`FlowBuilderNodeModals/index.js`**: Registra o modal
   ```javascript
   case 'agendamento':
     return <FlowBuilderAddAgendamentoModal ... />;
   ```

4. **`index.js` (modalAddFunctions)**: Registra handler de salvamento
   ```javascript
   agendamento: handleNodeConfigSave,
   ```

### 2.2 Estrutura Backend

#### **Executor** (`NodeExecutors/AgendamentoNodeExecutor.ts`)
```typescript
// Responsabilidades:
1. Recebe node configurado e variáveis do contexto
2. Mapeia operação para método HTTP e endpoint
3. Constrói URL completa (apiUrl + endpoint)
4. Substitui variáveis nos parâmetros
5. Executa requisição HTTP usando HttpNodeExecutor
6. Retorna resultado formatado
```

**Fluxo de execução:**
```
AgendamentoNodeExecutor.execute(node, variables)
  ↓
getOperationConfig(operation) → { method, endpoint, parameters }
  ↓
buildUrl(apiUrl, endpoint, parameters) → URL completa
  ↓
buildQueryParams/buildBody(parameters, variables) → Parâmetros processados
  ↓
HttpNodeExecutor.execute(httpNode, variables) → Resultado HTTP
  ↓
Aplicar setters nas variáveis (se configurado)
```

#### **Controller de Teste** (`FlowBuilderController.ts`)
```typescript
// Endpoint: POST /flowbuilder/test/agendamento
export const testAgendamento = async (req, res) => {
  // Cria mock node com dados do teste
  // Chama AgendamentoNodeExecutor.test()
  // Retorna resultado
}
```

#### **Execução no Fluxo** (`ExecuteFlowBuilderService.ts`)
```typescript
// No switch case de executeNode():
case "agendamento":
  await this.executeAgendamentoNode(node as IAgendamentoNode);
  break;

// executeAgendamentoNode():
// - Chama AgendamentoNodeExecutor.execute()
// - Aplica setters nas variáveis do contexto
// - Registra ação para logs/testes
```

### 2.3 Tipos TypeScript (`shared/types/FlowbuilderNodes.ts`)
```typescript
export type TAgendamentoOperation = 
  | 'listar_agendamentos'
  | 'criar_agendamento'
  | ...;

export interface IAgendamentoNode extends IBaseNode {
  type: 'agendamento';
  data: {
    apiUrl: string;
    apiToken: string;
    operation: TAgendamentoOperation;
    endpoint: string;
    parameters: Record<string, any>;
    setters: Record<string, string>;
    variablesTestValues: Record<string, string>;
    configured: boolean;
  };
}
```

---

## 🔗 ANÁLISE DOS ENDPOINTS DE GRUPOS

### 3.1 Endpoints Disponíveis (`backend/src/controllers/ApiGroupController.ts`)

Todos os endpoints usam autenticação via **Bearer Token** (header `Authorization: Bearer <token>`).

#### **1. Criar Grupo**
```
POST /api/groups
Body: {
  subject: string (obrigatório)
  participants: string[] (obrigatório, array de números)
  description?: string (opcional)
}
Response: {
  success: true,
  data: {
    groupId: string,
    subject: string,
    description: string,
    participants: Array<{id: string, admin?: string}>,
    validParticipantsCount: number,
    invalidParticipantsCount: number
  }
}
```

#### **2. Listar Grupos**
```
GET /api/groups?limit=50&offset=0
Response: {
  success: true,
  data: Array<{
    groupId: string,
    subject: string,
    description: string,
    participants: Array<{id: string, admin?: string}>,
    size: number
  }>,
  total: number,
  limit: number,
  offset: number
}
```

#### **3. Buscar Grupo por JID**
```
GET /api/groups/:groupId
Params: groupId (aceita número ou JID completo)
Response: {
  success: true,
  data: {
    groupId: string,
    subject: string,
    description: string,
    participants: Array<{id: string, admin?: string}>,
    size: number
  }
}
```

#### **4. Obter Membros do Grupo**
```
GET /api/groups/:groupId/members
Response: {
  success: true,
  data: {
    groupId: string,
    subject: string,
    participants: Array<{id: string, admin?: string, isAdmin: boolean}>,
    admins: Array<{id: string}>,
    regularMembers: Array<{id: string}>,
    total: number,
    totalAdmins: number,
    totalRegular: number
  }
}
```

#### **5. Gerenciar Membros (Adicionar/Remover/Promover/Rebaixar)**
```
PUT /api/groups/:groupId/members
Body: {
  action: "add" | "remove" | "promote" | "demote" (obrigatório)
  participants: string[] (obrigatório, array de números)
}
Response: {
  success: true,
  data: {
    groupId: string,
    action: string,
    participants: string[],
    invalidParticipants?: Array<{participant: string, error: string}>
  }
}
```

#### **6. Atualizar Nome do Grupo**
```
PUT /api/groups/:groupId/subject
Body: {
  subject: string (obrigatório, min 1 char, max 255)
}
Response: {
  success: true,
  data: {
    groupId: string,
    subject: string
  }
}
```

#### **7. Atualizar Descrição do Grupo**
```
PUT /api/groups/:groupId/description
Body: {
  description: string (opcional, max 1024)
}
Response: {
  success: true,
  data: {
    groupId: string,
    description: string
  }
}
```

#### **8. Obter Código de Convite**
```
GET /api/groups/:groupId/invite-code
Response: {
  success: true,
  data: {
    groupId: string,
    inviteCode: string,
    inviteUrl: string
  }
}
```

#### **9. Revogar Código de Convite**
```
POST /api/groups/:groupId/revoke-invite
Response: {
  success: true,
  data: {
    groupId: string,
    newInviteCode: string,
    newInviteUrl: string
  }
}
```

#### **10. Sair do Grupo**
```
DELETE /api/groups/:groupId/leave
Response: {
  success: true,
  data: {
    groupId: string
  }
}
```

#### **11. Buscar Grupo por Código de Convite**
```
GET /api/groups/find-by-invite/:inviteCode
Response: {
  success: true,
  data: {
    id: string,
    subject: string,
    description: string,
    participants: Array<{id: string, admin?: string}>,
    inviteCode: string
  }
}
```

### 3.2 Autenticação

Todos os endpoints requerem:
- **Header**: `Authorization: Bearer <token>`
- O token é o `token` do modelo `Whatsapp` (não é JWT)
- O sistema valida o token e busca a instância WhatsApp correspondente
- Verifica se `whatsapp.allowGroup === true`

---

## 💡 PROPOSTA DE IMPLEMENTAÇÃO DO NODE DE GRUPOS

### 4.1 Estrutura Proposta

Seguindo o padrão do `agendamentoNode`, o node de grupos terá:

#### **Operações Disponíveis:**
```typescript
type TGrupoOperation =
  | 'criar_grupo'
  | 'listar_grupos'
  | 'obter_grupo'
  | 'obter_membros'
  | 'adicionar_membros'
  | 'remover_membros'
  | 'promover_admin'
  | 'rebaixar_admin'
  | 'atualizar_nome'
  | 'atualizar_descricao'
  | 'obter_codigo_convite'
  | 'revogar_codigo_convite'
  | 'sair_grupo'
  | 'buscar_por_convite';
```

#### **Estrutura de Dados do Node:**
```typescript
interface IGrupoNode extends IBaseNode {
  type: 'grupo';
  data: {
    operation: TGrupoOperation;
    apiUrl: string; // Base URL da API (ex: https://api.helpchats.com)
    apiToken: string; // Token do WhatsApp (Bearer token)
    endpoint: string; // Endpoint calculado (ex: /api/groups)
    parameters: Record<string, any>; // Parâmetros da operação
    setters: Record<string, string>; // Mapeamento de retorno para variáveis
    variablesTestValues: Record<string, string>; // Valores para teste
    configured: boolean;
    label: string;
  };
}
```

### 4.2 Arquivos a Criar/Modificar

#### **Frontend:**

1. **`frontend/src/pages/FlowBuilderConfig/nodes/grupoNode.js`**
   - Componente visual do node
   - Similar ao `agendamentoNode.js`
   - Cores: usar `getNodeColorByCategory('grupo')` → categoria `INTEGRATION` (ciano)
   - Ícone: `Group` ou `GroupAdd` do Material-UI

2. **`frontend/src/components/FlowBuilderAddGrupoModal/index.js`**
   - Modal de configuração
   - Similar ao `FlowBuilderAddAgendamentoModal`
   - Lista de operações com métodos HTTP e endpoints
   - Campos dinâmicos baseados na operação selecionada
   - Teste via `/flowbuilder/test/grupo`

3. **`frontend/src/pages/FlowBuilderConfig/actions.js`**
   - Adicionar entrada na lista de nodes:
   ```javascript
   {
     icon: <Group />,
     name: 'Grupo WhatsApp',
     type: 'grupo',
     category: 'system', // ou 'integration'
     description: 'Gerenciar grupos de WhatsApp',
     onDragStart: (event) => onDragStart(event, 'grupo'),
   }
   ```

4. **`frontend/src/pages/FlowBuilderConfig/index.js`**
   - Importar e registrar o node:
   ```javascript
   import GrupoNode from './nodes/grupoNode';
   const nodeTypes = {
     grupo: withNodeHeader(GrupoNode),
     // ...
   };
   ```

5. **`frontend/src/components/FlowBuilderNodeModals/index.js`**
   - Adicionar case para o modal:
   ```javascript
   case 'grupo':
     return <FlowBuilderAddGrupoModal ... />;
   ```

6. **`frontend/src/pages/FlowBuilderConfig/types.js`**
   - Adicionar 'grupo' na função `getNodeColorByCategory` (categoria INTEGRATION)

#### **Backend:**

1. **`backend/src/services/FlowBuilderService/NodeExecutors/GrupoNodeExecutor.ts`**
   - Executor principal
   - Mapeia operações para endpoints
   - Constrói requisições HTTP
   - Usa `HttpNodeExecutor` internamente
   - Similar ao `AgendamentoNodeExecutor`

2. **`backend/src/controllers/FlowBuilderController.ts`**
   - Adicionar endpoint de teste:
   ```typescript
   export const testGrupo = async (req, res) => {
     // Similar ao testAgendamento
   }
   ```

3. **`backend/src/routes/flowBuilderRoutes.ts`**
   - Registrar rota de teste:
   ```typescript
   flowBuilderRoutes.post("/flowbuilder/test/grupo", isAuth, FlowBuilderController.testGrupo);
   ```

4. **`backend/src/services/FlowBuilderService/ExecuteFlowBuilderService.ts`**
   - Adicionar case no switch:
   ```typescript
   case "grupo":
     await this.executeGrupoNode(node as IGrupoNode);
     break;
   ```
   - Implementar `executeGrupoNode()` similar a `executeAgendamentoNode()`

5. **`shared/types/FlowbuilderNodes.ts`**
   - Adicionar tipos:
   ```typescript
   export type TGrupoOperation = 'criar_grupo' | 'listar_grupos' | ...;
   export interface IGrupoNode extends IBaseNode {
     type: 'grupo';
     data: { ... };
   }
   export type TNodes = ... | IGrupoNode;
   ```

### 4.3 Mapeamento de Operações para Endpoints

```typescript
const GRUPO_OPERATIONS = {
  'criar_grupo': {
    method: 'POST',
    endpoint: '/api/groups',
    parameters: ['subject', 'participants', 'description']
  },
  'listar_grupos': {
    method: 'GET',
    endpoint: '/api/groups',
    parameters: ['limit', 'offset']
  },
  'obter_grupo': {
    method: 'GET',
    endpoint: '/api/groups/{groupId}',
    parameters: ['groupId']
  },
  'obter_membros': {
    method: 'GET',
    endpoint: '/api/groups/{groupId}/members',
    parameters: ['groupId']
  },
  'adicionar_membros': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/members',
    parameters: ['groupId', 'action', 'participants']
  },
  'remover_membros': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/members',
    parameters: ['groupId', 'action', 'participants']
  },
  'promover_admin': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/members',
    parameters: ['groupId', 'action', 'participants']
  },
  'rebaixar_admin': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/members',
    parameters: ['groupId', 'action', 'participants']
  },
  'atualizar_nome': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/subject',
    parameters: ['groupId', 'subject']
  },
  'atualizar_descricao': {
    method: 'PUT',
    endpoint: '/api/groups/{groupId}/description',
    parameters: ['groupId', 'description']
  },
  'obter_codigo_convite': {
    method: 'GET',
    endpoint: '/api/groups/{groupId}/invite-code',
    parameters: ['groupId']
  },
  'revogar_codigo_convite': {
    method: 'POST',
    endpoint: '/api/groups/{groupId}/revoke-invite',
    parameters: ['groupId']
  },
  'sair_grupo': {
    method: 'DELETE',
    endpoint: '/api/groups/{groupId}/leave',
    parameters: ['groupId']
  },
  'buscar_por_convite': {
    method: 'GET',
    endpoint: '/api/groups/find-by-invite/{inviteCode}',
    parameters: ['inviteCode']
  }
};
```

### 4.4 Considerações Especiais

#### **Autenticação:**
- O token do WhatsApp deve ser configurado no modal
- O executor deve adicionar header `Authorization: Bearer {token}`
- Não precisa de `apiUrl` separada (usa a URL base da API atual)

#### **Parâmetros Especiais:**
- `participants`: Array de strings (números de telefone)
- `action`: Para operações de membros ('add', 'remove', 'promote', 'demote')
- `groupId`: Aceita número ou JID completo (o executor deve normalizar)

#### **Variáveis de Retorno:**
- `groupId`: ID do grupo criado/obtido
- `inviteCode`: Código de convite
- `inviteUrl`: URL completa do convite
- `participants`: Lista de participantes
- `admins`: Lista de administradores
- `total`: Total de membros

---

## 📝 CHECKLIST DE IMPLEMENTAÇÃO

### Fase 1: Frontend - Componente Visual
- [ ] Criar `grupoNode.js` com visual similar ao `agendamentoNode`
- [ ] Adicionar ícone `Group` do Material-UI
- [ ] Implementar exibição de operação, endpoint e status
- [ ] Adicionar cores da categoria INTEGRATION (ciano)

### Fase 2: Frontend - Modal de Configuração
- [ ] Criar `FlowBuilderAddGrupoModal/index.js`
- [ ] Implementar lista de operações com dropdown
- [ ] Adicionar campos de configuração (apiUrl, apiToken)
- [ ] Implementar campos dinâmicos de parâmetros
- [ ] Adicionar aba de setters (variáveis de retorno)
- [ ] Implementar botão de teste
- [ ] Adicionar visualização de resposta JSON

### Fase 3: Frontend - Registro no FlowBuilder
- [ ] Adicionar entrada em `actions.js`
- [ ] Registrar node em `index.js` (nodeTypes)
- [ ] Registrar modal em `FlowBuilderNodeModals/index.js`
- [ ] Adicionar handler em `modalAddFunctions`
- [ ] Adicionar cor em `types.js`

### Fase 4: Backend - Executor
- [ ] Criar `GrupoNodeExecutor.ts`
- [ ] Implementar mapeamento de operações para endpoints
- [ ] Implementar construção de URLs e parâmetros
- [ ] Integrar com `HttpNodeExecutor`
- [ ] Adicionar tratamento de erros

### Fase 5: Backend - Integração
- [ ] Adicionar tipos em `FlowbuilderNodes.ts`
- [ ] Criar endpoint de teste em `FlowBuilderController.ts`
- [ ] Registrar rota em `flowBuilderRoutes.ts`
- [ ] Adicionar case em `ExecuteFlowBuilderService.ts`
- [ ] Implementar `executeGrupoNode()`

### Fase 6: Testes
- [ ] Testar criação de grupo
- [ ] Testar listagem de grupos
- [ ] Testar operações de membros
- [ ] Testar atualização de nome/descrição
- [ ] Testar códigos de convite
- [ ] Testar variáveis de retorno
- [ ] Testar integração no fluxo completo

---

## 🎨 DIFERENÇAS CHAVE ENTRE AGENDAMENTO E GRUPOS

| Aspecto | Agendamento | Grupos |
|---------|-------------|--------|
| **API Externa** | Sim (agenda4.nowai.com.br) | Não (API interna) |
| **URL Base** | Configurável no modal | Fixa (URL da API atual) |
| **Autenticação** | X-API-Token header | Authorization Bearer token |
| **Token** | Token da API externa | Token do WhatsApp |
| **Parâmetros** | IDs de serviços/profissionais | IDs de grupos/participantes |
| **Operações** | CRUD de agendamentos | CRUD de grupos + membros |

---

## ✅ CONCLUSÃO

A implementação do node de grupos deve seguir **exatamente** o padrão do `agendamentoNode`, com as seguintes adaptações:

1. **API Interna**: Não precisa de `apiUrl` configurável (usa URL base)
2. **Autenticação**: Usa `Authorization: Bearer {token}` ao invés de `X-API-Token`
3. **Operações**: 14 operações específicas de grupos
4. **Parâmetros**: Focados em grupos, participantes e ações de membros

A estrutura de código será praticamente idêntica, facilitando a manutenção e garantindo consistência no sistema.

