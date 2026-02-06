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


---

## ✅ IMPLEMENTAÇÕES CONCLUÍDAS - SESSÃO ATUAL

### **24. Sistema de Tags Melhorado** ✅
- **Popover com Autocomplete** ao invés de Menu simples
- Campo de busca integrado para filtrar tags
- Foco automático no campo ao abrir
- Adiciona múltiplas tags sem fechar o popover
- Indicador visual de cor mantido (bolinha colorida)
- Mensagens contextuais:
  - "Carregando tags..." enquanto busca
  - "Todas as tags já foram adicionadas" quando não há mais opções
  - "Nenhuma tag encontrada" quando a busca não retorna resultados
- Layout mais limpo com largura fixa (320px)
- **Arquivo**: `TicketChat.jsx`

### **25. Funcionalidades do Menu de Ações** ✅

#### **a) Exportar PDF** ✅
- Gera PDF do histórico de mensagens do ticket
- Download automático com nome formatado: `ticket-{id}-{data}.pdf`
- Indicador de loading durante exportação
- Endpoint: `GET /tickets/:id/messages/export`
- **Implementação**: `handleExportPdf()` em `TicketChat.jsx`

#### **b) Ver Histórico** ✅
- Modal com timeline de ações do ticket
- Componente novo: `TicketHistoryModal.jsx`
- Timeline visual usando `@mui/lab/Timeline`
- Ícones e cores por tipo de ação:
  - 🔵 Create (primary) - Ticket criado
  - 🔵 Update (info) - Status alterado
  - 🟡 Transfer (warning) - Transferido
  - 🟢 Resolve (success) - Resolvido
  - 🟣 Reopen (secondary) - Reaberto
  - 🔵 Assign (info) - Atribuído
  - 🔵 Tag (primary) - Tag adicionada
- Formatação de data/hora com `date-fns`
- Endpoint: `GET /tickets/:id/logs`
- **Arquivos**: `TicketHistoryModal.jsx`, `TicketChat.jsx`

#### **c) Toggle Integração** ✅
- Habilita/desabilita integração do ticket
- Ícone muda de cor (verde quando ativo, cinza quando inativo)
- Label dinâmico: "Habilitar/Desabilitar integração"
- Endpoint: `PUT /tickets/:id` com `useIntegration: boolean`
- **Implementação**: `handleToggleIntegration()` em `TicketChat.jsx`

#### **d) Toggle Aceitar Áudio** ✅
- Habilita/desabilita recebimento de mensagens de áudio
- Ícone muda de cor (verde quando ativo, cinza quando inativo)
- Label dinâmico: "Habilitar/Desabilitar áudio"
- Endpoint: `PUT /tickets/:id` com `acceptAudioMessage: boolean`
- **Implementação**: `handleToggleAcceptAudio()` em `TicketChat.jsx`

---

## 📦 DEPENDÊNCIAS UTILIZADAS

### **Já Instaladas:**
- ✅ `@mui/lab@7.0.1-beta.19` - Timeline component
- ✅ `date-fns@4.1.0` - Formatação de datas
- ✅ `@tabler/icons-react` - Ícones modernos

---

## 🎯 PRÓXIMAS IMPLEMENTAÇÕES SUGERIDAS

### **Funcionalidades Adicionais:**

1. **Botão de Ajuda (HelpButton flutuante)**
   - Botão flutuante no canto inferior direito
   - Abre modal com documentação/FAQ
   - Atalhos de teclado

2. **Agendamento de Mensagens**
   - Modal para agendar envio de mensagem
   - Seletor de data/hora
   - Lista de mensagens agendadas

3. **Aceitar Ticket (para tickets pendentes)**
   - Botão destacado quando ticket está pendente
   - Atribui ticket ao usuário atual
   - Muda status para "open"

4. **Indicador de Digitação**
   - "Fulano está digitando..." no header
   - Socket.io event: `typing`
   - Timeout automático após 3s

5. **Citação/Reply de Mensagens**
   - Clicar com botão direito na mensagem
   - Mostra preview da mensagem citada
   - Envia com referência à mensagem original

6. **Busca de Mensagens no Chat**
   - Campo de busca no header do chat
   - Highlight nas mensagens encontradas
   - Navegação entre resultados

7. **Paginação de Mensagens (Infinite Scroll)**
   - Carregar mais mensagens ao scrollar para cima
   - Indicador de loading
   - Manter posição do scroll

8. **Atalhos de Teclado**
   - `Ctrl+K` - Buscar tickets
   - `Ctrl+N` - Novo ticket
   - `Ctrl+/` - Respostas rápidas
   - `Esc` - Fechar modais

---

## 📊 STATUS GERAL DA REFATORAÇÃO

### **Componentes Principais:**
- ✅ `index.jsx` - Página principal
- ✅ `TicketDrawer.jsx` - Lista de tickets
- ✅ `TicketChat.jsx` - Área de chat
- ✅ `TicketInfo.jsx` - Painel de informações
- ✅ `TicketListItem.jsx` - Item da lista
- ✅ `MessageBubble.jsx` - Bolha de mensagem
- ✅ `NewTicketModal.jsx` - Criar novo ticket
- ✅ `TransferTicketModal.jsx` - Transferir ticket
- ✅ `ResolveTicketModal.jsx` - Resolver ticket
- ✅ `TicketHistoryModal.jsx` - Histórico do ticket
- ✅ `TicketSortMenu.jsx` - Menu de ordenação
- ✅ `QuickRepliesPopover.jsx` - Respostas rápidas
- ✅ `ImageViewerModal.jsx` - Visualizador de imagens

### **Funcionalidades Implementadas:**
- ✅ Sistema de tabs (Abertos, Aguardando, Grupos, Resolvidos)
- ✅ Busca de tickets com filtro em mensagens
- ✅ Filtros inline (Canal, Filas, Atendentes, Conexões)
- ✅ Ordenação (7 opções)
- ✅ Toggle "Ver Todos"
- ✅ Sistema de tags com busca
- ✅ Envio de mensagens
- ✅ Upload de arquivos
- ✅ Emojis
- ✅ Respostas rápidas (/)
- ✅ Transferir ticket
- ✅ Resolver ticket
- ✅ Retornar à fila
- ✅ Exportar PDF
- ✅ Ver histórico
- ✅ Toggle integração
- ✅ Toggle aceitar áudio
- ✅ Visualizador de imagens
- ✅ Socket.io em tempo real
- ✅ Contadores de tickets
- ✅ Indicador de mensagens não lidas

### **Design e UX:**
- ✅ Padrão Berry mantido
- ✅ Ícones Tabler (18px)
- ✅ Espaçamentos uniformes
- ✅ Tooltips em todos os botões
- ✅ Loading states
- ✅ Empty states
- ✅ Responsivo
- ✅ Dark mode suportado

---

## 🎨 PADRÕES DE CÓDIGO ESTABELECIDOS

### **Imports:**
```javascript
// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid'; // NÃO Grid2

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconName } from '@tabler/icons-react';

// services
import api from 'services/api';
```

### **Botões:**
```javascript
<IconButton size="small">
  <IconName size={18} />
</IconButton>
```

### **API Calls:**
```javascript
const { data } = await api.get('/endpoint');
await api.post('/endpoint', payload);
await api.put('/endpoint/:id', payload);
```

### **Socket Events:**
```javascript
socket.on(`company-${user.companyId}-ticket`, handleTicketUpdate);
```

---

## 📝 NOTAS IMPORTANTES

1. **NÃO alterar TicketListItem** - Está completo e funcional
2. **Backend URL**: `http://localhost:8080` (SEM sufixo `/api`)
3. **Ícones**: Sempre usar Tabler Icons quando possível
4. **Espaçamentos**: Usar `spacing` e `gap` consistentes
5. **Código mínimo**: Evitar implementações verbosas
6. **Design profissional**: Layouts limpos e modernos
7. **UX moderna**: Popovers compactos ao invés de Drawers grandes

---

**Última atualização**: 2026-02-03
**Status**: ✅ Funcionalidades do menu de ações implementadas
