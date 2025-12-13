# 📋 PLANO DE IMPLEMENTAÇÃO: Endpoints de Grupos na API

## 🎯 Objetivo
Adicionar endpoints de gerenciamento de grupos do WhatsApp na API REST, funcionando tanto com **Baileys** quanto com **WhatsMeow**, seguindo os padrões já estabelecidos e evitando os erros corrigidos anteriormente.

---

## 🔍 ANÁLISE DO CÓDIGO EXISTENTE

### ✅ Funcionalidades Já Implementadas (helpchats21-main)
O sistema antigo (`helpchats21-main`) já possui um `GroupController.ts` completo com:
- ✅ Criação de grupos
- ✅ Listagem de grupos
- ✅ Busca de grupo por JID ou código de convite
- ✅ Obter metadados do grupo
- ✅ Obter membros do grupo
- ✅ Adicionar/remover/promover/rebaixar membros
- ✅ Atualizar nome/descrição do grupo
- ✅ Atualizar foto do grupo
- ✅ Gerenciar códigos de convite
- ✅ Sair do grupo
- ✅ Atualizar configurações (anúncios, bloqueio)
- ✅ Mensagens temporárias (ephemeral)

### ⚠️ O Que FALTA no helpchatsV2-production
1. ❌ **Nenhum endpoint de grupos na API REST** (`/api/groups/*`)
2. ❌ **Métodos de grupos na interface `IWhatsAppProvider`**
3. ❌ **Implementação de métodos de grupos no `WhatsMeowProvider`**
4. ❌ **Rotas API para grupos** (arquivo `apiGroupRoutes.ts` não existe)

### 📊 Métodos Baileys Disponíveis (via wbot)
```typescript
// Métodos do Baileys já testados no helpchats21-main:
wbot.groupCreate(subject: string, participants: string[]): Promise<GroupMetadata>
wbot.groupMetadata(groupId: string): Promise<GroupMetadata>
wbot.groupParticipantsUpdate(groupId: string, participants: string[], action: 'add'|'remove'|'promote'|'demote'): Promise<any>
wbot.groupUpdateSubject(groupId: string, subject: string): Promise<void>
wbot.groupUpdateDescription(groupId: string, description: string): Promise<void>
wbot.updateProfilePicture(groupId: string, imageBuffer: Buffer): Promise<void>
wbot.groupInviteCode(groupId: string): Promise<string>
wbot.groupRevokeInvite(groupId: string): Promise<string>
wbot.groupGetInviteInfo(inviteCode: string): Promise<GroupMetadata>
wbot.groupFetchAllParticipating(): Promise<{[jid: string]: GroupMetadata}>
wbot.groupSettingUpdate(groupId: string, setting: string): Promise<void>
wbot.groupToggleEphemeral(groupId: string, duration: number): Promise<void>
wbot.groupLeave(groupId: string): Promise<void>
```

### 📊 Métodos WhatsMeow Disponíveis (Go service)
**ATENÇÃO**: O Go service (`whatsmeow-service`) atualmente **apenas tem**:
- ✅ `GET /api/v1/sessions/:id/group-metadata?jid=...` → Buscar metadados do grupo

**FALTA IMPLEMENTAR NO GO SERVICE:**
- ❌ Criação de grupos
- ❌ Adicionar/remover participantes
- ❌ Atualizar nome/descrição
- ❌ Atualizar foto
- ❌ Gerenciar códigos de convite
- ❌ Sair do grupo
- ❌ Configurações do grupo

---

## 🚨 LIÇÕES DOS ERROS ANTERIORES

### Erro 1: `createContact(undefined, ...)` 
**Problema**: Não passar `whatsapp.id` do token fazia usar WhatsApp "default"
**Solução**: ✅ **SEMPRE passar `whatsapp.id`** (derivado do token) em todas as operações

### Erro 2: Buscar tickets sem filtrar `whatsappId`
**Problema**: Buscar tickets apenas por `contactId + companyId` pegava tickets de qualquer instância
**Solução**: ✅ **SEMPRE filtrar por `whatsappId: whatsapp.id`** em queries de tickets/contatos

### Erro 3: Falta de validação de token/whatsapp
**Problema**: Alguns endpoints não validavam token, causando `whatsapp = null`
**Solução**: ✅ **SEMPRE validar `Authorization` header** e retornar 401 se inválido

### 📝 Checklist de Segurança (aplicar em TODOS os endpoints):
- [ ] Validar `Authorization` header
- [ ] Extrair token e buscar `whatsapp` do banco
- [ ] Verificar se `whatsapp` existe (retornar 401 se não)
- [ ] Verificar `whatsapp.allowGroup` (retornar 403 se false)
- [ ] Usar `whatsapp.id` em todas as queries/operações
- [ ] Filtrar grupos por `whatsappId: whatsapp.id` nas queries do banco

---

## 📦 ESTRUTURA DE ENDPOINTS PROPOSTA

### Endpoint 1: Criar Grupo
```
POST /api/groups
Body: {
  subject: string (obrigatório, min 1 char)
  participants: string[] (obrigatório, min 1, max ~256)
  description?: string (opcional)
}
```
**Validações**:
- Validar token e buscar `whatsapp`
- Verificar `whatsapp.allowGroup === true`
- Validar `subject` não vazio
- Validar `participants` array não vazio
- Formatar participantes (normalizar números → JID)
- Verificar se participantes existem no WhatsApp (opcional, pode timeout)
- Usar `whatsapp.id` ao salvar grupo no banco via `CreateOrUpdateContactService`

### Endpoint 2: Listar Grupos
```
GET /api/groups
Query: ?limit=50&offset=0 (opcional)
```
**Validações**:
- Validar token e buscar `whatsapp`
- Filtrar por `whatsappId: whatsapp.id` + `isGroup: true`
- Retornar apenas grupos da instância do token

### Endpoint 3: Buscar Grupo por JID
```
GET /api/groups/:groupId
Params: groupId (aceita número puro ou JID completo)
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId` (normalizar para JID completo)
- Buscar grupo do banco filtrando por `remoteJid + whatsappId`
- Se não encontrar no banco, buscar metadados do WhatsApp (via provider)
- Retornar erro 404 se grupo não existir ou não pertencer à instância

### Endpoint 4: Obter Membros do Grupo
```
GET /api/groups/:groupId/members
Params: groupId
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Buscar metadados via provider (`getGroupMetadata` ou `groupMetadata`)
- Retornar lista de participantes com informações de admin

### Endpoint 5: Adicionar/Remover/Promover/Rebaixar Membros
```
PUT /api/groups/:groupId/members
Body: {
  action: "add" | "remove" | "promote" | "demote" (obrigatório)
  participants: string[] (obrigatório, min 1)
}
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Validar `action` (deve ser um dos 4 valores)
- Formatar `participants` (normalizar números → JID)
- Verificar se grupo existe e pertence à instância
- Chamar método do provider (Baileys: `groupParticipantsUpdate`, WhatsMeow: TBD)

### Endpoint 6: Atualizar Nome do Grupo
```
PUT /api/groups/:groupId/subject
Body: {
  subject: string (obrigatório, min 1 char)
}
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Validar `subject` não vazio
- Chamar método do provider (Baileys: `groupUpdateSubject`, WhatsMeow: TBD)
- Atualizar `Contact.name` no banco (filtrar por `remoteJid + whatsappId`)

### Endpoint 7: Atualizar Descrição do Grupo
```
PUT /api/groups/:groupId/description
Body: {
  description: string (opcional, pode ser vazio para remover)
}
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Chamar método do provider (Baileys: `groupUpdateDescription`, WhatsMeow: TBD)

### Endpoint 8: Obter Código de Convite
```
GET /api/groups/:groupId/invite-code
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Chamar método do provider (Baileys: `groupInviteCode`, WhatsMeow: TBD)
- Retornar código e URL completa (`https://chat.whatsapp.com/{code}`)

### Endpoint 9: Revogar Código de Convite
```
POST /api/groups/:groupId/revoke-invite
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Chamar método do provider (Baileys: `groupRevokeInvite`, WhatsMeow: TBD)
- Retornar novo código gerado

### Endpoint 10: Buscar Grupo por Código de Convite
```
GET /api/groups/find-by-invite/:inviteCode
Params: inviteCode
```
**Validações**:
- Validar token e buscar `whatsapp`
- Chamar método do provider (Baileys: `groupGetInviteInfo`, WhatsMeow: TBD)
- Retornar informações do grupo (sem precisar estar no grupo)

### Endpoint 11: Sair do Grupo
```
DELETE /api/groups/:groupId/leave
```
**Validações**:
- Validar token e buscar `whatsapp`
- Formatar `groupId`
- Chamar método do provider (Baileys: `groupLeave`, WhatsMeow: TBD)
- Marcar `Contact.active = false` no banco (filtrar por `remoteJid + whatsappId`)

---

## 🏗️ ARQUITETURA E ESTRUTURA DE ARQUIVOS

### Arquivos a CRIAR:
1. **`backend/src/routes/api/apiGroupRoutes.ts`**
   - Rotas REST para grupos (seguindo padrão de `apiTicketRoutes.ts`)
   - Middleware `tokenAuth` em todas as rotas
   - Documentação Swagger inline (JSDoc)

2. **`backend/src/controllers/ApiGroupController.ts`**
   - Controllers para cada endpoint
   - Validações Yup
   - Chamadas aos providers via `WhatsAppServiceFactory`
   - Tratamento de erros padronizado

### Arquivos a ALTERAR:

1. **`backend/src/services/WhatsappService/interfaces/IWhatsAppProvider.ts`**
   ```typescript
   // Adicionar métodos de grupos:
   getGroupMetadata?(whatsappId: number, groupId: string): Promise<IGroupMetadata>;
   createGroup?(whatsappId: number, subject: string, participants: string[]): Promise<IGroupMetadata>;
   updateGroupParticipants?(whatsappId: number, groupId: string, participants: string[], action: 'add'|'remove'|'promote'|'demote'): Promise<any>;
   updateGroupSubject?(whatsappId: number, groupId: string, subject: string): Promise<void>;
   updateGroupDescription?(whatsappId: number, groupId: string, description: string): Promise<void>;
   updateGroupPicture?(whatsappId: number, groupId: string, imageBuffer: Buffer): Promise<void>;
   getGroupInviteCode?(whatsappId: number, groupId: string): Promise<string>;
   revokeGroupInvite?(whatsappId: number, groupId: string): Promise<string>;
   getGroupInviteInfo?(whatsappId: number, inviteCode: string): Promise<IGroupMetadata>;
   listGroups?(whatsappId: number): Promise<IGroupMetadata[]>;
   leaveGroup?(whatsappId: number, groupId: string): Promise<void>;
   updateGroupSettings?(whatsappId: number, groupId: string, setting: string): Promise<void>;
   toggleGroupEphemeral?(whatsappId: number, groupId: string, duration: number): Promise<void>;
   ```

2. **`backend/src/services/WhatsappService/providers/BaileysProvider.ts`**
   - Implementar TODOS os métodos de grupos usando `getWbot(whatsappId)`
   - Tratar erros e converter para formato `IWhatsAppMessage` quando necessário

3. **`backend/src/services/WhatsappService/providers/WhatsMeowProvider.ts`**
   - Implementar métodos de grupos chamando Go service (`/api/v1/sessions/:id/...`)
   - **NOTA**: Muitos métodos precisarão ser implementados primeiro no Go service
   - Retornar `501 Not Implemented` ou fazer fallback para Baileys quando não disponível

4. **`backend/src/routes/index.ts`**
   - Adicionar: `routes.use("/api", apiGroupRoutes);`

5. **`whatsmeow-service/internal/api/handlers.go`** (Go service)
   - Implementar endpoints REST para grupos:
     - `POST /api/v1/sessions/:id/create-group`
     - `POST /api/v1/sessions/:id/group-participants` (adicionar/remover)
     - `PUT /api/v1/sessions/:id/group-subject`
     - `PUT /api/v1/sessions/:id/group-description`
     - `GET /api/v1/sessions/:id/group-invite-code`
     - `POST /api/v1/sessions/:id/group-revoke-invite`
     - `GET /api/v1/sessions/:id/group-invite-info`
     - `GET /api/v1/sessions/:id/list-groups`
     - `POST /api/v1/sessions/:id/leave-group`
     - etc.

6. **`whatsmeow-service/internal/api/server.go`**
   - Registrar novas rotas no `setupRoutes()`

---

## 🔐 PADRÕES DE VALIDAÇÃO E SEGURANÇA

### Template de Controller (para cada endpoint):
```typescript
export const endpointName = async (req: Request, res: Response): Promise<Response> => {
  // 1. VALIDAR TOKEN E BUSCAR WHATSAPP
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }
  
  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp not found", 401);
  }
  
  // 2. VERIFICAR allowGroup
  if (!whatsapp.allowGroup) {
    throw new AppError("Groups not allowed for this WhatsApp instance", 403);
  }
  
  const companyId = whatsapp.companyId;
  
  // 3. VALIDAR BODY/PARAMS (Yup schema)
  const schema = Yup.object().shape({ ... });
  try {
    await schema.validate(req.body);
  } catch (err: any) {
    throw new AppError(err.message, 400);
  }
  
  // 4. FORMATAR IDs (groupId, participants, etc)
  const formattedGroupId = formatGroupId(groupId); // helper function
  
  // 5. VERIFICAR SE GRUPO EXISTE E PERTENCE À INSTÂNCIA (se necessário)
  const groupContact = await Contact.findOne({
    where: {
      remoteJid: formattedGroupId,
      whatsappId: whatsapp.id,  // ⚠️ IMPORTANTE: Filtrar por whatsappId
      companyId,
      isGroup: true
    }
  });
  
  // 6. CHAMAR PROVIDER
  const useProvider = whatsapp?.channel === "whatsapp" && 
                     (whatsapp?.provider === "whatsmeow" || ...);
  
  if (useProvider) {
    const provider = WhatsAppServiceFactory.getProvider(whatsapp);
    if (provider.createGroup) {
      const result = await provider.createGroup(whatsapp.id, subject, participants);
      // Processar resultado...
    } else {
      throw new AppError("Group creation not supported by this provider", 501);
    }
  } else {
    // Usar Baileys diretamente via getWbot
    const wbot = getWbot(whatsapp.id);
    const result = await wbot.groupCreate(subject, participants);
    // Processar resultado...
  }
  
  // 7. SALVAR/ATUALIZAR NO BANCO (se necessário)
  await CreateOrUpdateContactService({
    name: subject,
    number: groupId.replace(/\D/g, ""),
    isGroup: true,
    companyId,
    remoteJid: formattedGroupId,
    whatsappId: whatsapp.id,  // ⚠️ IMPORTANTE: Sempre passar whatsapp.id
    profilePicUrl: "",
  });
  
  // 8. RETORNAR RESPOSTA
  return res.status(200).json({
    success: true,
    message: "Operation completed successfully",
    data: { ... }
  });
};
```

---

## 📝 HELPERS E UTILITÁRIOS NECESSÁRIOS

### 1. Função `formatGroupId` (copiar de helpchats21-main)
```typescript
// backend/src/helpers/formatGroupId.ts
export const formatGroupId = (groupId: string): { formattedId: string | null; error: string | null } => {
  // Aceita: número puro, JID completo, número com @g.us
  // Retorna: JID completo normalizado ou erro
};
```

### 2. Função `formatParticipant` (copiar de helpchats21-main)
```typescript
// backend/src/helpers/formatParticipant.ts
export const formatParticipant = (participant: string): { jid: string | null; error: string | null } => {
  // Normalizar número → JID completo (sem @g.us, apenas @s.whatsapp.net)
  // Validar formato brasileiro (55 + DDD + número)
};
```

### 3. Interface `IGroupMetadata`
```typescript
// backend/src/services/WhatsappService/interfaces/IWhatsAppProvider.ts
export interface IGroupMetadata {
  id: string; // JID completo
  subject: string;
  desc?: string;
  participants: Array<{
    id: string;
    admin?: 'admin' | 'superadmin';
  }>;
  creation?: number;
  owner?: string;
  size?: number;
}
```

---

## 🚧 IMPLEMENTAÇÃO NO GO SERVICE (WhatsMeow)

### Endpoints a Implementar no `handlers.go`:

1. **`createGroup`**
   ```go
   POST /api/v1/sessions/:id/create-group
   Body: {
     subject: string
     participants: []string
     description?: string
   }
   ```
   - Usar `whatsmeowClient.NewGroup(ctx, ...)` (verificar documentação WhatsMeow)

2. **`updateGroupParticipants`**
   ```go
   POST /api/v1/sessions/:id/group-participants
   Body: {
     groupId: string
     action: "add" | "remove" | "promote" | "demote"
     participants: []string
   }
   ```
   - Usar `whatsmeowClient.UpdateGroupParticipants(ctx, groupJID, participants, action)`

3. **`updateGroupSubject`** / **`updateGroupDescription`**
   ```go
   PUT /api/v1/sessions/:id/group-subject
   PUT /api/v1/sessions/:id/group-description
   ```
   - Usar `whatsmeowClient.UpdateGroupName(ctx, groupJID, name)`
   - Usar `whatsmeowClient.UpdateGroupTopic(ctx, groupJID, topic)` (se disponível)

4. **`getGroupInviteCode`** / **`revokeGroupInvite`**
   ```go
   GET /api/v1/sessions/:id/group-invite-code
   POST /api/v1/sessions/:id/group-revoke-invite
   ```
   - Usar `whatsmeowClient.GetGroupInviteLink(ctx, groupJID)`
   - Usar `whatsmeowClient.RevokeGroupInviteLink(ctx, groupJID)`

5. **`listGroups`**
   ```go
   GET /api/v1/sessions/:id/list-groups
   ```
   - Usar `whatsmeowClient.GetJoinedGroups(ctx)` ou similar

6. **`leaveGroup`**
   ```go
   POST /api/v1/sessions/:id/leave-group
   ```
   - Usar `whatsmeowClient.LeaveGroup(ctx, groupJID)`

**⚠️ ATENÇÃO**: Consultar documentação oficial do WhatsMeow (`go.mau.fi/whatsmeow`) para verificar métodos exatos e disponibilidade.

---

## 📚 DOCUMENTAÇÃO SWAGGER

### Estrutura de Documentação (seguir padrão de `apiRoutes.ts`):
```typescript
/**
 * @swagger
 * /api/groups:
 *   post:
 *     summary: Criar novo grupo
 *     description: |
 *       Cria um novo grupo do WhatsApp com participantes especificados.
 *       
 *       **Suporte:**
 *       - ✅ **Baileys:** Suportado
 *       - ⚠️ **WhatsMeow:** Requer implementação no Go service
 *     tags:
 *       - Grupos
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateGroupRequest'
 *           examples:
 *             exemplo_simples:
 *               summary: Criar grupo simples
 *               value:
 *                 subject: "Grupo de Teste"
 *                 participants: ["5585999999999", "5585888888888"]
 *             curl_example:
 *               summary: Exemplo cURL
 *               value: |
 *                 curl -X POST \
 *                   http://localhost:8080/api/groups \
 *                   -H 'Content-Type: application/json' \
 *                   -H 'Authorization: Bearer SEU_TOKEN' \
 *                   -d '{
 *                         "subject": "Grupo de Teste",
 *                         "participants": ["5585999999999"]
 *                       }'
 *     responses:
 *       201:
 *         description: Grupo criado com sucesso
 *       400:
 *         description: Erro na validação dos dados
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       403:
 *         description: Grupos não permitidos para esta instância
 */
```

### Schemas Swagger a Adicionar (`swagger.ts`):
```typescript
CreateGroupRequest: {
  type: 'object',
  required: ['subject', 'participants'],
  properties: {
    subject: { type: 'string', minLength: 1, maxLength: 255 },
    participants: { type: 'array', items: { type: 'string', pattern: '^\\d+$' }, minItems: 1 },
    description: { type: 'string', maxLength: 1024 }
  }
},
UpdateGroupParticipantsRequest: {
  type: 'object',
  required: ['action', 'participants'],
  properties: {
    action: { type: 'string', enum: ['add', 'remove', 'promote', 'demote'] },
    participants: { type: 'array', items: { type: 'string', pattern: '^\\d+$' }, minItems: 1 }
  }
},
GroupMetadataResponse: {
  type: 'object',
  properties: {
    id: { type: 'string' },
    subject: { type: 'string' },
    description: { type: 'string' },
    participants: { type: 'array', items: { type: 'object' } },
    size: { type: 'integer' },
    creation: { type: 'integer' },
    owner: { type: 'string' }
  }
}
```

---

## 🔄 FLUXO DE DECISÃO: Provider vs Baileys Direto

### Lógica a Aplicar (igual aos endpoints de mensagens):
```typescript
const useProvider = whatsapp?.channel === "whatsapp" && 
                   (whatsapp?.provider === "whatsmeow" || 
                    whatsapp?.provider === "meta" || 
                    whatsapp?.provider === "metaapi" ||
                    whatsapp?.provider === "cloudapi");

if (useProvider) {
  const provider = WhatsAppServiceFactory.getProvider(whatsapp);
  
  // Verificar se método está disponível
  if (provider.createGroup) {
    try {
      const result = await provider.createGroup(whatsapp.id, subject, participants);
      // Processar resultado...
    } catch (error) {
      // Se for 501/404, pode fazer fallback para Baileys (se disponível)
      if (error.statusCode === 501 || error.statusCode === 404) {
        logger.warn('Provider não suporta, tentando Baileys...');
        // Fallback para Baileys...
      } else {
        throw error;
      }
    }
  } else {
    // Método não implementado no provider, usar Baileys se disponível
    logger.warn('Provider não implementa createGroup, usando Baileys');
    const wbot = getWbot(whatsapp.id);
    const result = await wbot.groupCreate(subject, participants);
  }
} else {
  // Usar Baileys diretamente
  const wbot = getWbot(whatsapp.id);
  const result = await wbot.groupCreate(subject, participants);
}
```

---

## ⚠️ ARMADILHAS E PONTOS DE ATENÇÃO

### 1. **SEMPRE Filtrar por `whatsappId` nas Queries**
```typescript
// ❌ ERRADO (pega grupos de qualquer instância):
const group = await Contact.findOne({
  where: { remoteJid: groupId, isGroup: true, companyId }
});

// ✅ CORRETO (pega apenas da instância do token):
const group = await Contact.findOne({
  where: { 
    remoteJid: groupId, 
    whatsappId: whatsapp.id,  // ⚠️ ESSENCIAL
    isGroup: true, 
    companyId 
  }
});
```

### 2. **SEMPRE Passar `whatsapp.id` ao Criar Contatos**
```typescript
// ❌ ERRADO:
await CreateOrUpdateContactService({
  name: subject,
  isGroup: true,
  companyId,
  // whatsappId: undefined ← ERRO!
});

// ✅ CORRETO:
await CreateOrUpdateContactService({
  name: subject,
  isGroup: true,
  companyId,
  whatsappId: whatsapp.id,  // ⚠️ ESSENCIAL
  remoteJid: groupJid
});
```

### 3. **Validar `allowGroup` ANTES de Qualquer Operação**
```typescript
// ✅ SEMPRE verificar:
if (!whatsapp.allowGroup) {
  throw new AppError("Groups not allowed for this WhatsApp instance", 403);
}
```

### 4. **Formatação de IDs (groupId e participants)**
- `groupId` pode vir como: `"120363404845642390"` ou `"120363404845642390@g.us"`
- `participants` podem vir como: `"5585999999999"` ou `"5585999999999@s.whatsapp.net"`
- **Sempre normalizar** antes de usar

### 5. **Timeout em Operações de Grupo**
- Algumas operações podem demorar (ex: criar grupo com muitos participantes)
- Implementar timeout (ex: 30s para criação, 15s para metadados)
- Usar `Promise.race([operation, timeoutPromise])`

### 6. **Tratamento de Erros Específicos do WhatsApp**
- `403`: Não autorizado (não é admin, grupo não existe, etc)
- `404`: Grupo não encontrado
- `408`: Timeout
- `429`: Rate limit
- Tratar cada um adequadamente e retornar códigos HTTP corretos

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

### Fase 1: Preparação (Interface e Estrutura)
- [ ] Adicionar métodos de grupos em `IWhatsAppProvider.ts`
- [ ] Criar interface `IGroupMetadata`
- [ ] Criar helpers `formatGroupId` e `formatParticipant`
- [ ] Criar arquivo `apiGroupRoutes.ts` (vazio, apenas estrutura)
- [ ] Criar arquivo `ApiGroupController.ts` (vazio, apenas estrutura)
- [ ] Registrar rotas em `routes/index.ts`

### Fase 2: Implementação Baileys (Provider)
- [ ] Implementar todos os métodos de grupos no `BaileysProvider.ts`
- [ ] Testar cada método isoladamente
- [ ] Garantir conversão correta de tipos (Baileys → IGroupMetadata)

### Fase 3: Implementação WhatsMeow (Go Service)
- [ ] Pesquisar métodos exatos do WhatsMeow library
- [ ] Implementar endpoints no Go service (`handlers.go`)
- [ ] Registrar rotas no `server.go`
- [ ] Compilar e testar Go service
- [ ] Implementar métodos correspondentes no `WhatsMeowProvider.ts`
- [ ] Testar integração Go ↔ TypeScript

### Fase 4: Controllers e Validações
- [ ] Implementar controller `createGroup` com todas as validações
- [ ] Implementar controller `listGroups` com filtro `whatsappId`
- [ ] Implementar controller `getGroupMetadata` com filtro `whatsappId`
- [ ] Implementar controller `updateGroupParticipants` com validações
- [ ] Implementar controllers restantes (subject, description, invite, leave, etc)
- [ ] Adicionar tratamento de erros padronizado em todos

### Fase 5: Documentação Swagger
- [ ] Adicionar JSDoc em todas as rotas (`apiGroupRoutes.ts`)
- [ ] Adicionar schemas no `swagger.ts`
- [ ] Adicionar exemplos cURL para cada endpoint
- [ ] Testar visualização no Swagger UI

### Fase 6: Testes e Validação
- [ ] Testar cada endpoint com token Baileys
- [ ] Testar cada endpoint com token WhatsMeow (quando disponível)
- [ ] Validar que grupos são criados com `whatsappId` correto
- [ ] Validar que listagem retorna apenas grupos da instância
- [ ] Validar que operações falham se `allowGroup = false`
- [ ] Testar erros (token inválido, grupo não existe, etc)

---

## 🎯 PRIORIZAÇÃO DE IMPLEMENTAÇÃO

### Alta Prioridade (MVP):
1. ✅ **Criar grupo** (`POST /api/groups`)
2. ✅ **Listar grupos** (`GET /api/groups`)
3. ✅ **Obter metadados** (`GET /api/groups/:groupId`)
4. ✅ **Obter membros** (`GET /api/groups/:groupId/members`)
5. ✅ **Adicionar/remover membros** (`PUT /api/groups/:groupId/members`)

### Média Prioridade:
6. ✅ **Atualizar nome** (`PUT /api/groups/:groupId/subject`)
7. ✅ **Atualizar descrição** (`PUT /api/groups/:groupId/description`)
8. ✅ **Sair do grupo** (`DELETE /api/groups/:groupId/leave`)

### Baixa Prioridade (Nice to Have):
9. ⚠️ **Códigos de convite** (GET/POST `/invite-code`, `/revoke-invite`)
10. ⚠️ **Buscar por código** (`GET /groups/find-by-invite/:code`)
11. ⚠️ **Atualizar foto** (`PUT /groups/:groupId/picture`)
12. ⚠️ **Configurações** (`PUT /groups/:groupId/settings`)
13. ⚠️ **Ephemeral** (`POST /groups/:groupId/ephemeral`)

---

## 🔍 PESQUISA NECESSÁRIA (WhatsMeow)

Antes de implementar métodos no Go service, verificar na documentação do WhatsMeow:
- Método para criar grupo: `client.NewGroup(ctx, ...)` ou similar?
- Método para adicionar participantes: `client.UpdateGroupParticipants(ctx, jid, participants, action)`?
- Método para atualizar nome: `client.UpdateGroupName(ctx, jid, name)`?
- Método para obter código de convite: `client.GetGroupInviteLink(ctx, jid)`?
- Método para listar grupos: `client.GetJoinedGroups(ctx)`?

**Referência**: `https://pkg.go.dev/go.mau.fi/whatsmeow`

---

## ✅ CONCLUSÃO

Este plano garante:
1. ✅ **Respeito ao token/whatsappId** (evita erros anteriores)
2. ✅ **Funcionamento com Baileys e WhatsMeow**
3. ✅ **Validações robustas e tratamento de erros**
4. ✅ **Documentação Swagger completa**
5. ✅ **Padrões consistentes com endpoints existentes**
6. ✅ **Escalabilidade** (fácil adicionar novos métodos)

**Próximo passo**: Revisar este plano e aprovar antes de começar a implementação.

