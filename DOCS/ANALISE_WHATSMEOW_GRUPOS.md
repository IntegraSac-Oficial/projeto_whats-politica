# 📋 ANÁLISE: Implementação de Grupos no WhatsMeow

## 🎯 Objetivo
Analisar o que precisa ser feito para ativar os endpoints de grupos no **WhatsMeow**, já que atualmente só funcionam no **Baileys**.

---

## ✅ STATUS ATUAL

### 1. Backend (TypeScript/Node.js)

#### ✅ **BaileysProvider** - IMPLEMENTADO
Todos os métodos de grupo estão implementados:
- ✅ `getGroupMetadata` - Busca metadados do grupo
- ✅ `createGroup` - Cria novo grupo
- ✅ `updateGroupParticipants` - Adiciona/remove/promove/rebaixa membros
- ✅ `updateGroupSubject` - Atualiza nome do grupo
- ✅ `updateGroupDescription` - Atualiza descrição do grupo
- ✅ `listGroups` - Lista todos os grupos
- ✅ `leaveGroup` - Sai do grupo
- ✅ `getGroupInviteCode` - Obtém código de convite
- ✅ `revokeGroupInvite` - Revoga código de convite
- ✅ `getGroupInviteInfo` - Busca grupo por código de convite

#### ❌ **WhatsMeowProvider** - NÃO IMPLEMENTADO
**Nenhum método de grupo está implementado!**

O `WhatsMeowProvider.ts` não possui nenhuma implementação dos métodos de grupo da interface `IWhatsAppProvider`.

---

### 2. Go Service (whatsmeow-service)

#### ✅ **Endpoints Existentes**
- ✅ `GET /api/v1/sessions/:id/group-metadata?jid=...` - Busca metadados do grupo
  - Implementado em `handlers.go` → `getGroupMetadata()`
  - Usa `whatsmeowClient.GetGroupInfo(ctx, jid)`

#### ❌ **Endpoints Faltantes**
Todos os outros endpoints de grupo precisam ser implementados:
- ❌ `POST /api/v1/sessions/:id/create-group` - Criar grupo
- ❌ `POST /api/v1/sessions/:id/group-participants` - Gerenciar participantes (add/remove/promote/demote)
- ❌ `PUT /api/v1/sessions/:id/group-subject` - Atualizar nome do grupo
- ❌ `PUT /api/v1/sessions/:id/group-description` - Atualizar descrição do grupo
- ❌ `GET /api/v1/sessions/:id/list-groups` - Listar todos os grupos
- ❌ `POST /api/v1/sessions/:id/leave-group` - Sair do grupo
- ❌ `GET /api/v1/sessions/:id/group-invite-code?jid=...` - Obter código de convite
- ❌ `POST /api/v1/sessions/:id/group-revoke-invite?jid=...` - Revogar código de convite
- ❌ `GET /api/v1/sessions/:id/group-invite-info?code=...` - Buscar grupo por código de convite

---

## 📚 MÉTODOS WHATSMEOW (Go Library)

Baseado na documentação do WhatsMeow (`go.mau.fi/whatsmeow`), os métodos disponíveis são:

### Métodos Disponíveis na Biblioteca WhatsMeow:

1. **Criar Grupo**
   ```go
   client.NewGroup(ctx context.Context, name string, participants []types.JID) (*types.GroupInfo, error)
   ```

2. **Obter Informações do Grupo**
   ```go
   client.GetGroupInfo(ctx context.Context, group types.JID) (*types.GroupInfo, error)
   ```

3. **Atualizar Participantes**
   ```go
   client.UpdateGroupParticipants(ctx context.Context, group types.JID, participants []types.JID, action whatsmeow.ParticipantChange) (*events.GroupParticipantChange, error)
   ```
   - `action` pode ser: `whatsmeow.ParticipantChangeAdd`, `ParticipantChangeRemove`, `ParticipantChangePromote`, `ParticipantChangeDemote`

4. **Atualizar Nome do Grupo**
   ```go
   client.SetGroupName(ctx context.Context, group types.JID, name string) error
   ```

5. **Atualizar Descrição do Grupo**
   ```go
   client.SetGroupTopic(ctx context.Context, group types.JID, topic string) error
   ```

6. **Listar Grupos**
   ```go
   client.GetJoinedGroups(ctx context.Context) ([]*types.GroupInfo, error)
   ```

7. **Sair do Grupo**
   ```go
   client.LeaveGroup(ctx context.Context, group types.JID) error
   ```

8. **Obter Link de Convite**
   ```go
   client.GetGroupInviteLink(ctx context.Context, group types.JID, reset bool) (string, error)
   ```
   - Se `reset = true`, revoga o link atual e gera um novo
   - Se `reset = false`, retorna o link atual (se existir)

9. **Buscar Grupo por Código de Convite**
   ```go
   client.GetGroupInfoFromLink(ctx context.Context, inviteCode string) (*types.GroupInfo, error)
   ```

---

## 🔧 PLANO DE IMPLEMENTAÇÃO

### FASE 1: Implementar Endpoints no Go Service

#### 1.1. Criar Grupo
**Arquivo:** `whatsmeow-service/internal/api/handlers.go`

```go
type CreateGroupRequest struct {
    Subject      string   `json:"subject" binding:"required"`
    Participants []string `json:"participants" binding:"required"`
    Description  string   `json:"description,omitempty"`
}

func (s *Server) createGroup(c *gin.Context) {
    whatsappID, err := strconv.Atoi(c.Param("id"))
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
        return
    }

    var req CreateGroupRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    client := s.clientManager.GetClient(whatsappID)
    if client == nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
        return
    }

    whatsmeowClient := client.GetClient()
    if whatsmeowClient == nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
        return
    }

    // Converter participantes para types.JID
    participants := make([]types.JID, 0)
    for _, p := range req.Participants {
        jid, err := types.ParseJID(p)
        if err != nil {
            c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid participant JID: %s", p)})
            return
        }
        participants = append(participants, jid)
    }

    ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
    defer cancel()

    groupInfo, err := whatsmeowClient.NewGroup(ctx, req.Subject, participants)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    // Se houver descrição, atualizar
    if req.Description != "" {
        err = whatsmeowClient.SetGroupTopic(ctx, groupInfo.JID, req.Description)
        if err != nil {
            // Log mas não falhar, grupo já foi criado
            fmt.Printf("[WhatsMeow] ⚠️ Erro ao definir descrição do grupo: %v\n", err)
        }
    }

    // Converter para formato compatível
    participantsList := make([]map[string]interface{}, 0)
    if groupInfo.Participants != nil {
        for _, p := range groupInfo.Participants {
            participantsList = append(participantsList, map[string]interface{}{
                "id": p.JID.String(),
            })
        }
    }

    c.JSON(http.StatusOK, gin.H{
        "id":          groupInfo.JID.String(),
        "subject":     groupInfo.Name,
        "desc":        "", // Pode não estar disponível
        "participants": participantsList,
        "creation":    0,
        "owner":       "",
        "size":        len(participantsList),
    })
}
```

#### 1.2. Atualizar Participantes
```go
type UpdateGroupParticipantsRequest struct {
    GroupID      string   `json:"groupId" binding:"required"`
    Action       string   `json:"action" binding:"required,oneof=add remove promote demote"`
    Participants []string `json:"participants" binding:"required"`
}

func (s *Server) updateGroupParticipants(c *gin.Context) {
    // Implementar similar ao createGroup
    // Usar whatsmeowClient.UpdateGroupParticipants com action correta
}
```

#### 1.3. Atualizar Nome do Grupo
```go
type UpdateGroupSubjectRequest struct {
    GroupID string `json:"groupId" binding:"required"`
    Subject string `json:"subject" binding:"required"`
}

func (s *Server) updateGroupSubject(c *gin.Context) {
    // Usar whatsmeowClient.SetGroupName
}
```

#### 1.4. Atualizar Descrição do Grupo
```go
type UpdateGroupDescriptionRequest struct {
    GroupID     string `json:"groupId" binding:"required"`
    Description string `json:"description"`
}

func (s *Server) updateGroupDescription(c *gin.Context) {
    // Usar whatsmeowClient.SetGroupTopic
}
```

#### 1.5. Listar Grupos
```go
func (s *Server) listGroups(c *gin.Context) {
    // Usar whatsmeowClient.GetJoinedGroups
}
```

#### 1.6. Sair do Grupo
```go
func (s *Server) leaveGroup(c *gin.Context) {
    // Usar whatsmeowClient.LeaveGroup
}
```

#### 1.7. Obter Código de Convite
```go
func (s *Server) getGroupInviteCode(c *gin.Context) {
    jidStr := c.Query("jid")
    // Usar whatsmeowClient.GetGroupInviteLink(ctx, groupJID, false)
}
```

#### 1.8. Revogar Código de Convite
```go
func (s *Server) revokeGroupInvite(c *gin.Context) {
    jidStr := c.Query("jid")
    // Usar whatsmeowClient.GetGroupInviteLink(ctx, groupJID, true)
}
```

#### 1.9. Buscar Grupo por Código de Convite
```go
func (s *Server) getGroupInviteInfo(c *gin.Context) {
    inviteCode := c.Query("code")
    // Usar whatsmeowClient.GetGroupInfoFromLink(ctx, inviteCode)
}
```

#### 1.10. Registrar Rotas no `server.go`
```go
func (s *Server) setupRoutes() {
    // ... rotas existentes ...
    
    // Group routes
    groups := api.Group("/sessions/:id")
    {
        groups.POST("/create-group", s.createGroup)
        groups.POST("/group-participants", s.updateGroupParticipants)
        groups.PUT("/group-subject", s.updateGroupSubject)
        groups.PUT("/group-description", s.updateGroupDescription)
        groups.GET("/list-groups", s.listGroups)
        groups.POST("/leave-group", s.leaveGroup)
        groups.GET("/group-invite-code", s.getGroupInviteCode)
        groups.POST("/group-revoke-invite", s.revokeGroupInvite)
        groups.GET("/group-invite-info", s.getGroupInviteInfo)
    }
}
```

---

### FASE 2: Implementar Métodos no WhatsMeowProvider (TypeScript)

**Arquivo:** `backend/src/services/WhatsappService/providers/WhatsMeowProvider.ts`

#### 2.1. Template Base para Todos os Métodos

```typescript
async methodName(...params): Promise<ReturnType> {
  try {
    const url = `/api/v1/sessions/${whatsappId}/endpoint`;
    const response = await this.apiClient.post/get/put/delete(url, data);
    
    // Converter resposta para formato IGroupMetadata quando necessário
    return this.convertGroupMetadata(response.data);
  } catch (error: any) {
    logger.error({ error: error.response?.data || error.message, whatsappId }, '❌ Erro no método');
    throw new Error(error.response?.data?.error || error.message);
  }
}
```

#### 2.2. Métodos a Implementar

1. **getGroupMetadata** ✅ (Já existe chamada, mas não está como método do provider)
   ```typescript
   async getGroupMetadata(whatsappId: number, groupId: string): Promise<IGroupMetadata> {
     const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-metadata`, {
       params: { jid: groupId }
     });
     return this.convertGroupMetadata(response.data);
   }
   ```

2. **createGroup**
   ```typescript
   async createGroup(whatsappId: number, subject: string, participants: string[]): Promise<IGroupMetadata> {
     const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/create-group`, {
       subject,
       participants,
       description: "" // Opcional
     });
     return this.convertGroupMetadata(response.data);
   }
   ```

3. **updateGroupParticipants**
   ```typescript
   async updateGroupParticipants(
     whatsappId: number,
     groupId: string,
     participants: string[],
     action: 'add' | 'remove' | 'promote' | 'demote'
   ): Promise<any> {
     const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/group-participants`, {
       groupId,
       action,
       participants
     });
     return response.data;
   }
   ```

4. **updateGroupSubject**
   ```typescript
   async updateGroupSubject(whatsappId: number, groupId: string, subject: string): Promise<void> {
     await this.apiClient.put(`/api/v1/sessions/${whatsappId}/group-subject`, {
       groupId,
       subject
     });
   }
   ```

5. **updateGroupDescription**
   ```typescript
   async updateGroupDescription(whatsappId: number, groupId: string, description: string): Promise<void> {
     await this.apiClient.put(`/api/v1/sessions/${whatsappId}/group-description`, {
       groupId,
       description
     });
   }
   ```

6. **listGroups**
   ```typescript
   async listGroups(whatsappId: number): Promise<IGroupMetadata[]> {
     const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/list-groups`);
     return (response.data || []).map((group: any) => this.convertGroupMetadata(group));
   }
   ```

7. **leaveGroup**
   ```typescript
   async leaveGroup(whatsappId: number, groupId: string): Promise<void> {
     await this.apiClient.post(`/api/v1/sessions/${whatsappId}/leave-group`, {
       groupId
     });
   }
   ```

8. **getGroupInviteCode**
   ```typescript
   async getGroupInviteCode(whatsappId: number, groupId: string): Promise<string> {
     const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-invite-code`, {
       params: { jid: groupId }
     });
     // Extrair código do link (formato: https://chat.whatsapp.com/CODE)
     const link = response.data.link || response.data;
     return link.replace('https://chat.whatsapp.com/', '');
   }
   ```

9. **revokeGroupInvite**
   ```typescript
   async revokeGroupInvite(whatsappId: number, groupId: string): Promise<string> {
     const response = await this.apiClient.post(`/api/v1/sessions/${whatsappId}/group-revoke-invite`, {
       groupId
     }, {
       params: { jid: groupId }
     });
     const link = response.data.link || response.data;
     return link.replace('https://chat.whatsapp.com/', '');
   }
   ```

10. **getGroupInviteInfo**
    ```typescript
    async getGroupInviteInfo(whatsappId: number, inviteCode: string): Promise<IGroupMetadata> {
      const response = await this.apiClient.get(`/api/v1/sessions/${whatsappId}/group-invite-info`, {
        params: { code: inviteCode }
      });
      return this.convertGroupMetadata(response.data);
    }
    ```

#### 2.3. Método Helper para Conversão

```typescript
private convertGroupMetadata(data: any): IGroupMetadata {
  return {
    id: data.id || '',
    subject: data.subject || data.name || '',
    desc: data.desc || data.topic || '',
    participants: (data.participants || []).map((p: any) => ({
      id: p.id || p.jid || p,
      admin: p.admin // WhatsMeow pode não ter esse campo imediatamente
    })),
    creation: data.creation || 0,
    owner: data.owner || '',
    size: data.size || (data.participants || []).length
  };
}
```

---

## 📝 CHECKLIST DE IMPLEMENTAÇÃO

### Backend (Go Service)
- [ ] Implementar `createGroup` em `handlers.go`
- [ ] Implementar `updateGroupParticipants` em `handlers.go`
- [ ] Implementar `updateGroupSubject` em `handlers.go`
- [ ] Implementar `updateGroupDescription` em `handlers.go`
- [ ] Implementar `listGroups` em `handlers.go`
- [ ] Implementar `leaveGroup` em `handlers.go`
- [ ] Implementar `getGroupInviteCode` em `handlers.go`
- [ ] Implementar `revokeGroupInvite` em `handlers.go`
- [ ] Implementar `getGroupInviteInfo` em `handlers.go`
- [ ] Registrar todas as rotas em `server.go`
- [ ] Testar todos os endpoints no Go service

### Backend (TypeScript)
- [ ] Implementar `getGroupMetadata` no `WhatsMeowProvider.ts`
- [ ] Implementar `createGroup` no `WhatsMeowProvider.ts`
- [ ] Implementar `updateGroupParticipants` no `WhatsMeowProvider.ts`
- [ ] Implementar `updateGroupSubject` no `WhatsMeowProvider.ts`
- [ ] Implementar `updateGroupDescription` no `WhatsMeowProvider.ts`
- [ ] Implementar `listGroups` no `WhatsMeowProvider.ts`
- [ ] Implementar `leaveGroup` no `WhatsMeowProvider.ts`
- [ ] Implementar `getGroupInviteCode` no `WhatsMeowProvider.ts`
- [ ] Implementar `revokeGroupInvite` no `WhatsMeowProvider.ts`
- [ ] Implementar `getGroupInviteInfo` no `WhatsMeowProvider.ts`
- [ ] Criar método helper `convertGroupMetadata`
- [ ] Testar todos os métodos via API

---

## 🔍 PONTOS DE ATENÇÃO

1. **Formato de JID**: WhatsMeow usa `types.JID` no Go, enquanto Baileys usa strings. Garantir conversão correta.

2. **Campos que podem não existir**: 
   - `desc` / `topic` (descrição)
   - `creation` (data de criação)
   - `owner` (proprietário)
   - `admin` nos participantes
   
   Tratar valores padrão quando não disponíveis.

3. **Link de Convite**: WhatsMeow retorna link completo (`https://chat.whatsapp.com/CODE`), enquanto Baileys retorna apenas o código. Normalizar para código apenas.

4. **Erros**: Tratar erros específicos do WhatsMeow e converter para formato padronizado.

5. **Timeouts**: Todos os endpoints devem ter timeout adequado (30 segundos sugerido).

---

## 📚 REFERÊNCIAS

- Documentação WhatsMeow: `go.mau.fi/whatsmeow`
- Código existente: `whatsmeow-service/internal/api/handlers.go` (método `getGroupMetadata`)
- Interface: `backend/src/services/WhatsappService/interfaces/IWhatsAppProvider.ts`
- Implementação Baileys: `backend/src/services/WhatsappService/providers/BaileysProvider.ts`

---

## ⚠️ NOTAS IMPORTANTES

1. **Ordem de Implementação**: Implementar primeiro no Go service, depois no TypeScript provider.

2. **Testes**: Testar cada endpoint individualmente antes de prosseguir para o próximo.

3. **Compatibilidade**: Garantir que o formato de resposta seja compatível com o que o `BaileysProvider` retorna.

4. **Validação**: Implementar validação de entrada em ambos os lados (Go e TypeScript).

5. **Logs**: Adicionar logs adequados para debug e monitoramento.


