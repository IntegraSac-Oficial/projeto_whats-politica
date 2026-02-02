# 📋 REFATORAÇÃO PÁGINA DE TICKETS - PADRÃO BERRY

## ✅ ETAPA 1: BACKUP E CÓPIA - CONCLUÍDA

### **Ações Executadas:**

1. ✅ **Backup criado**: Pasta `tickets-old/` com todos os arquivos originais
2. ✅ **Arquivos do Berry copiados**: Página de chat original copiada para `tickets/`

### **Estrutura Atual:**

```
frontend-berry/src/views/helpchat/
├── tickets/                    ← BERRY ORIGINAL (a ser adaptado)
│   ├── index.jsx              ← Página principal do chat
│   ├── ChatDrawer.jsx         ← Drawer lateral com lista
│   ├── ChartHistory.jsx       ← Histórico de mensagens
│   ├── UserDetails.jsx        ← Painel de detalhes do usuário
│   ├── UserList.jsx           ← Lista de usuários/conversas
│   ├── UserAvatar.jsx         ← Avatar com status
│   └── AvatarStatus.jsx       ← Indicador de status online
│
└── tickets-old/                ← BACKUP COMPLETO
    ├── index.jsx
    ├── TicketDrawer.jsx
    ├── TicketChat.jsx
    ├── TicketInfo.jsx
    ├── MessageBubble.jsx
    ├── TicketListItem.jsx
    ├── QuickRepliesPopover.jsx
    ├── TransferTicketModal.jsx
    └── ResolveTicketModal.jsx
```

---

## 🎯 PRÓXIMA ETAPA: ADAPTAÇÕES PARA API REAL

### **Arquivos que precisam ser adaptados:**

#### **1. index.jsx** (Página Principal)
**Mudanças necessárias:**
- [ ] Importar `api` do HelpChat ao invés de `store/slices/chat`
- [ ] Importar `useAuth` para pegar usuário e socket
- [ ] Trocar `dispatch(getUser())` por `useAuth().user`
- [ ] Trocar `dispatch(getUserChats())` por `api.get('/messages/:ticketId')`
- [ ] Trocar `dispatch(insertChat())` por `api.post('/messages/:ticketId')`
- [ ] Adicionar socket.io para mensagens em tempo real
- [ ] Trocar `user` por `ticket` na seleção

#### **2. ChatDrawer.jsx → TicketDrawer.jsx**
**Mudanças necessárias:**
- [ ] Renomear arquivo para `TicketDrawer.jsx`
- [ ] Trocar `getUsers()` por `api.get('/tickets')`
- [ ] Adaptar `UserList` para `TicketList`
- [ ] Manter estrutura visual idêntica

#### **3. UserList.jsx → TicketList.jsx**
**Mudanças necessárias:**
- [ ] Renomear arquivo para `TicketList.jsx`
- [ ] Trocar `users` por `tickets`
- [ ] Adaptar campos:
  - `user.name` → `ticket.contact.name`
  - `user.avatar` → `ticket.contact.profilePicUrl`
  - `user.status` → `ticket.lastMessage`
  - `user.lastMessage` → `formatTime(ticket.updatedAt)`
  - `user.unReadChatCount` → `ticket.unreadMessages`

#### **4. ChartHistory.jsx → TicketHistory.jsx**
**Mudanças necessárias:**
- [ ] Renomear arquivo para `TicketHistory.jsx`
- [ ] Adaptar campos de mensagem:
  - `history.from` → `message.fromMe ? 'User1' : ticket.contact.name`
  - `history.text` → `message.body`
  - `history.time` → `format(message.createdAt, 'HH:mm')`
- [ ] Manter cores e layout idênticos

#### **5. UserDetails.jsx → TicketInfo.jsx**
**Mudanças necessárias:**
- [ ] Renomear arquivo para `TicketInfo.jsx`
- [ ] Trocar `user` por `ticket.contact`
- [ ] Adaptar campos de contato
- [ ] Manter estrutura visual idêntica

#### **6. UserAvatar.jsx**
**Mudanças necessárias:**
- [ ] Adaptar para receber `ticket.contact` ao invés de `user`
- [ ] Usar `ticket.contact.profilePicUrl` para avatar
- [ ] Manter lógica de status online (pode ser desabilitada por enquanto)

#### **7. AvatarStatus.jsx**
**Mudanças necessárias:**
- [ ] Manter como está (componente genérico)
- [ ] Pode ser usado para status do atendente

---

## 📝 MAPEAMENTO DE DADOS

### **Estrutura User (Berry) → Ticket (HelpChat)**

```javascript
// BERRY ORIGINAL
{
  id: 1,
  name: "Alene",
  avatar: "avatar-1.png",
  status: "Active now",
  lastMessage: "2h ago",
  unReadChatCount: 2,
  online_status: "available"
}

// HELPCHAT ADAPTADO
{
  id: 123,
  uuid: "abc-123",
  contact: {
    id: 456,
    name: "João Silva",
    number: "5511999999999",
    profilePicUrl: "https://...",
    email: "joao@email.com"
  },
  lastMessage: "Olá, preciso de ajuda",
  updatedAt: "2026-02-01T19:30:00",
  unreadMessages: 2,
  status: "open", // open, pending, closed
  queue: {
    id: 1,
    name: "Suporte",
    color: "#9c27b0"
  },
  user: {
    id: 10,
    name: "Atendente"
  }
}
```

### **Estrutura Chat (Berry) → Message (HelpChat)**

```javascript
// BERRY ORIGINAL
{
  from: "User1",
  to: "Alene",
  text: "Hello!",
  time: "10:30"
}

// HELPCHAT ADAPTADO
{
  id: 789,
  ticketId: 123,
  body: "Olá!",
  fromMe: true,
  mediaUrl: null,
  mediaType: null,
  createdAt: "2026-02-01T19:30:00",
  ack: 2, // 0=pending, 1=sent, 2=delivered, 3=read
  quotedMsg: null
}
```

---

## 🔄 PRÓXIMOS PASSOS (EM ORDEM)

1. **Adaptar index.jsx** - Conectar com API real
2. **Renomear e adaptar ChatDrawer → TicketDrawer**
3. **Renomear e adaptar UserList → TicketList**
4. **Renomear e adaptar ChartHistory → TicketHistory**
5. **Renomear e adaptar UserDetails → TicketInfo**
6. **Adaptar UserAvatar para tickets**
7. **Testar página básica funcionando**
8. **Implementar funcionalidades adicionais (uma por vez)**

---

## 📦 FUNCIONALIDADES DO BACKUP (tickets-old/)

Funcionalidades que estavam implementadas e precisam ser re-adicionadas:

### **Alta Prioridade:**
- Filtro por status (tabs: open, pending, closed, group)
- Contador de tickets por status
- Transferir ticket
- Resolver ticket
- Retornar à fila
- Upload de arquivos (imagem, documento)
- Mensagens com mídia
- Status de leitura (ack)

### **Média Prioridade:**
- Respostas rápidas (/)
- Tags de contato
- Editar contato
- Mensagens citadas
- Indicador de canal
- Indicador de grupo

### **Baixa Prioridade:**
- Emoji picker completo
- Informações extras
- Notas internas

---

## 📌 NOTAS IMPORTANTES

- ✅ Backup completo em `tickets-old/`
- ✅ Estrutura Berry original preservada
- ✅ Todas as funcionalidades antigas estão salvas
- ⚠️ Página atual NÃO está funcional (precisa adaptações)
- ⚠️ Não deletar `tickets-old/` até tudo estar funcionando

---

**Data de criação**: 01/02/2026
**Status**: Backup concluído, aguardando adaptações
