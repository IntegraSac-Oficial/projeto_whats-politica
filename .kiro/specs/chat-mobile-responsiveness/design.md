# Documento de Design — Responsividade Mobile da Tela de Chat

## Visão Geral

Este documento descreve o design técnico para melhorar a responsividade da tela de chat/tickets no frontend-berry. A solução principal é implementar um sistema de "view mode" que alterna entre lista e chat em telas mobile (< 900px), mantendo o layout side-by-side existente em desktop. Todas as alterações são exclusivamente no frontend-berry, sem mudanças no backend.

A abordagem é minimamente invasiva: os componentes existentes (`TicketDrawer`, `TicketChat`, `TicketInfo`) são mantidos, e a lógica de responsividade é adicionada no componente orquestrador (`HelpChatTickets`) e nos componentes filhos com ajustes de estilo condicionais.

## Arquitetura

### Diagrama de Estados — View Mode Mobile

```mermaid
stateDiagram-v2
    [*] --> ListaView: Mobile + nenhum ticket selecionado
    [*] --> SideBySide: Desktop (≥ md)
    
    ListaView --> ChatView: Selecionar ticket
    ChatView --> ListaView: Botão voltar / desselecionar
    ChatView --> BottomSheet: Abrir info contato
    BottomSheet --> ChatView: Fechar bottom sheet
    
    SideBySide --> SideBySide: Toggle drawer / selecionar ticket
```

### Fluxo de Navegação Mobile

```mermaid
sequenceDiagram
    participant U as Usuário (Mobile)
    participant L as Lista (TicketDrawer)
    participant C as Chat (TicketChat)
    participant I as Info (TicketInfo)

    Note over L: Tela inicial - Lista fullscreen
    U->>L: Toca em um ticket
    L->>C: mobileView = 'chat', selectedTicket = ticket
    Note over C: Chat fullscreen com botão voltar
    
    U->>C: Toca botão voltar (←)
    C->>L: mobileView = 'list', selectedTicket = null
    Note over L: Lista fullscreen novamente
    
    U->>L: Toca em outro ticket
    L->>C: mobileView = 'chat'
    U->>C: Toca botão info (i)
    C->>I: Abre SwipeableDrawer (bottom)
    Note over I: BottomSheet com info do contato
    U->>I: Desliza para baixo ou fecha
    I->>C: Fecha bottom sheet
```

## Componentes e Interfaces

### 1. HelpChatTickets (Orquestrador) — `index.jsx`

Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`

Alterações:
- Adicionar estado `mobileView` (`'list'` | `'chat'`) para controlar qual view está visível no mobile
- Quando `downMD` e nenhum ticket selecionado: `mobileView = 'list'`
- Quando `downMD` e ticket selecionado: `mobileView = 'chat'`
- Alterar o layout do `return` para renderizar condicionalmente baseado em `downMD` e `mobileView`
- Substituir `height: 'calc(100vh - 128px)'` por `height: 'calc(100dvh - 128px)'` com fallback

```jsx
// Novo estado
const [mobileView, setMobileView] = useState('list');

// Sincronizar mobileView com seleção de ticket
useEffect(() => {
  if (downMD) {
    setMobileView(selectedTicket ? 'chat' : 'list');
  }
}, [selectedTicket, downMD]);

// Handler de voltar no mobile
const handleMobileBack = useCallback(() => {
  setSelectedTicket(null);
  setMobileView('list');
  navigate('/helpchat/tickets');
}, [navigate]);

// No return — layout condicional:
// Mobile: renderiza TicketDrawer OU TicketChat (fullscreen)
// Desktop: renderiza ambos side-by-side (comportamento atual)
```

Layout mobile no return:
```jsx
{downMD ? (
  // Mobile: uma view por vez
  <>
    <Box sx={{ 
      display: mobileView === 'list' ? 'block' : 'none',
      width: '100%', 
      height: '100%' 
    }}>
      <TicketDrawer ... isMobile={true} />
    </Box>
    <Box sx={{ 
      display: mobileView === 'chat' ? 'flex' : 'none',
      width: '100%', 
      height: '100%',
      flexDirection: 'column'
    }}>
      {/* Chat area */}
    </Box>
  </>
) : (
  // Desktop: layout side-by-side atual
  <>
    <TicketDrawer ... />
    <Box sx={{ flex: 1, ... }}>
      {/* Chat area + TicketInfo */}
    </Box>
  </>
)}
```

### 2. TicketDrawer — Largura Responsiva

Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketDrawer.jsx`

Alterações:
- Aceitar nova prop `isMobile` (boolean)
- Quando `isMobile`: `width: '100%'` em vez de `width: drawerWidth` (320px)
- Toolbar: em telas < sm, agrupar ações secundárias em menu overflow
- Abas de status: em telas < sm, mostrar apenas ícone + badge (sem label)

```jsx
// Prop nova
isMobile = false

// Box wrapper
<Box sx={{ 
  width: isMobile ? '100%' : drawerWidth, 
  flexShrink: 0, 
  display: open ? 'block' : 'none',
  height: '100%'
}}>
```

Toolbar compacta (< sm):
```jsx
const downSM = useMediaQuery(theme.breakpoints.down('sm'));

// Ações primárias sempre visíveis: novo ticket, busca, filtros, atualizar
// Ações secundárias (ver todos, ordenar) em menu overflow quando downSM
{downSM ? (
  <IconButton onClick={handleOverflowMenu}>
    <IconDotsVertical />
  </IconButton>
) : (
  <>
    {/* Ver todos */}
    {/* Ordenar */}
  </>
)}
```

Abas de status responsivas:
```jsx
// Quando downSM, não renderizar o label text
{!downSM && (
  <Typography variant="caption" ...>
    {btn.label}
  </Typography>
)}
```

### 3. TicketChat — Botão Voltar no Mobile

Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketChat.jsx`

Alterações:
- Aceitar nova prop `isMobile` e `onMobileBack`
- No header, quando `isMobile`: renderizar `IconArrowLeft` em vez de `MenuRoundedIcon`
- O click do botão chama `onMobileBack` em vez de `onDrawerToggle`

```jsx
// No header
<IconButton onClick={isMobile ? onMobileBack : onDrawerToggle} size="large">
  {isMobile ? <IconArrowLeft /> : <MenuRoundedIcon />}
</IconButton>
```

### 4. TicketInfo — BottomSheet no Mobile

Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx` (orquestrador)

Alterações:
- No mobile, renderizar `TicketInfo` dentro de um `SwipeableDrawer` com `anchor="bottom"`
- No desktop, manter o painel lateral atual

```jsx
// No mobile
{downMD && showContactInfo && selectedTicket && (
  <SwipeableDrawer
    anchor="bottom"
    open={showContactInfo}
    onClose={handleToggleContactInfo}
    onOpen={() => {}}
    sx={{
      '& .MuiDrawer-paper': {
        maxHeight: '80vh',
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16
      }
    }}
  >
    <TicketInfo ticket={selectedTicket} onClose={handleToggleContactInfo} />
  </SwipeableDrawer>
)}

// No desktop (dentro do flex container)
{!downMD && showContactInfo && selectedTicket && (
  <Box sx={{ flex: 1, ... }}>
    <TicketInfo ... />
  </Box>
)}
```

### 5. Altura Dinâmica — dvh com Fallback

Aplicar no container principal:

```jsx
<Box sx={{ 
  display: 'flex', 
  overflow: 'hidden', 
  height: 'calc(100dvh - 128px)',
  // Fallback para browsers sem suporte a dvh
  '@supports not (height: 100dvh)': {
    height: 'calc(100vh - 128px)'
  },
  gap: downMD ? 0 : 1
}}>
```

## Resumo de Props Novas

| Componente | Prop Nova | Tipo | Descrição |
|---|---|---|---|
| TicketDrawer | `isMobile` | boolean | Ativa modo fullscreen (width: 100%) |
| TicketChat | `isMobile` | boolean | Ativa botão voltar no header |
| TicketChat | `onMobileBack` | function | Callback para voltar à lista no mobile |

## Breakpoints Utilizados

| Breakpoint | Valor MUI | Comportamento |
|---|---|---|
| `downMD` (< 900px) | `theme.breakpoints.down('md')` | Ativa view mode mobile (lista OU chat) |
| `downSM` (< 600px) | `theme.breakpoints.down('sm')` | Toolbar compacta, abas só com ícone |
| `≥ md` (≥ 900px) | — | Layout side-by-side desktop (atual) |

## Arquivos Modificados

1. `frontend-berry/src/views/helpchat/tickets/index.jsx` — Lógica de view mode, layout condicional, dvh, BottomSheet
2. `frontend-berry/src/views/helpchat/tickets/TicketDrawer.jsx` — Width responsiva, toolbar compacta, abas responsivas
3. `frontend-berry/src/views/helpchat/tickets/TicketChat.jsx` — Botão voltar no mobile

## Arquivos NÃO Modificados

- Backend (nenhuma alteração)
- Rotas do frontend
- TicketInfo (usado como está, apenas o container muda)
- MessagesList, ChatInputBar, MessageBubble (sem alterações)
