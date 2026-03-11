# Plano de Implementação: Responsividade Mobile da Tela de Chat

## Visão Geral

Implementação incremental da responsividade mobile para a tela de chat/tickets no frontend-berry. O plano segue a ordem: lógica de view mode no orquestrador → drawer fullscreen → botão voltar no chat → toolbar compacta → abas responsivas → bottom sheet para info → altura dinâmica. Cada etapa é testável isoladamente.

## Tarefas

- [x] 1. Implementar sistema de View Mode no orquestrador (HelpChatTickets)
  - [x] 1.1 Adicionar estado `mobileView` e lógica de alternância
    - Adicionar estado `mobileView` (`'list'` | `'chat'`) em `index.jsx`
    - Adicionar `useEffect` que sincroniza `mobileView` com `selectedTicket` quando `downMD`
    - Criar handler `handleMobileBack` que limpa o ticket selecionado e volta para `'list'`
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`
    - _Requisitos: 1.1, 1.2, 1.3_

  - [x] 1.2 Implementar layout condicional mobile vs desktop
    - Quando `downMD`: renderizar TicketDrawer e TicketChat em Boxes separados, controlados por `mobileView` (`display: block/none`)
    - Quando `≥ md`: manter layout side-by-side atual (flex com gap)
    - Passar prop `isMobile={downMD}` para TicketDrawer e TicketChat
    - Passar prop `onMobileBack={handleMobileBack}` para TicketChat
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`
    - _Requisitos: 1.1, 1.4, 2.1_

- [x] 2. TicketDrawer fullscreen no mobile
  - [x] 2.1 Aceitar prop `isMobile` e ajustar largura
    - Adicionar prop `isMobile` (default: false) ao TicketDrawer
    - Alterar `width` do Box wrapper: `isMobile ? '100%' : drawerWidth`
    - Ajustar altura do SimpleBar para funcionar corretamente em fullscreen
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketDrawer.jsx`
    - _Requisitos: 3.1, 3.2, 3.3_

- [x] 3. Botão voltar no TicketChat mobile
  - [x] 3.1 Aceitar props `isMobile` e `onMobileBack`, renderizar botão condicional
    - Adicionar props `isMobile` (boolean) e `onMobileBack` (function) ao TicketChat
    - No header: quando `isMobile`, renderizar `IconArrowLeft` com `onClick={onMobileBack}`
    - Quando desktop, manter `MenuRoundedIcon` com `onClick={onDrawerToggle}`
    - Importar `IconArrowLeft` de `@tabler/icons-react`
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketChat.jsx`
    - _Requisitos: 2.1, 2.2, 2.3, 2.4_

- [x] 4. Toolbar compacta no mobile
  - [x] 4.1 Agrupar ações secundárias em menu overflow para telas < sm
    - Adicionar `downSM` media query no TicketDrawer
    - Quando `downSM`: mover "Ver todos" e "Ordenar" para um menu dropdown (IconButton com ícone de 3 pontos)
    - Manter sempre visíveis: novo ticket, busca, filtros, atualizar
    - Criar estado `overflowMenuAnchor` e Menu component para as ações agrupadas
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketDrawer.jsx`
    - _Requisitos: 4.1, 4.2, 4.3_

- [x] 5. Abas de status responsivas
  - [x] 5.1 Esconder label text em telas < sm, manter apenas ícone + badge
    - Usar `downSM` para condicionar a renderização do `Typography` com label
    - Garantir que os botões de aba mantenham tamanho mínimo de toque (44x44px) via `minHeight` e `minWidth`
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/TicketDrawer.jsx`
    - _Requisitos: 7.1, 7.2, 7.3_

- [x] 6. TicketInfo como BottomSheet no mobile
  - [x] 6.1 Renderizar TicketInfo em SwipeableDrawer no mobile
    - Importar `SwipeableDrawer` do MUI
    - Quando `downMD`: renderizar TicketInfo dentro de SwipeableDrawer com `anchor="bottom"`, `maxHeight: '80vh'`, bordas arredondadas no topo
    - Quando desktop: manter painel lateral atual
    - Mover a renderização condicional para o orquestrador (`index.jsx`)
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`
    - _Requisitos: 5.1, 5.2, 5.3, 5.4_

- [x] 7. Altura dinâmica com dvh
  - [x] 7.1 Substituir `100vh` por `100dvh` com fallback
    - Alterar o container principal em `index.jsx`: `height: 'calc(100dvh - 128px)'`
    - Adicionar fallback `@supports not (height: 100dvh)` com `calc(100vh - 128px)`
    - Remover `gap` no mobile (`gap: downMD ? 0 : 1`)
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`
    - _Requisitos: 6.1, 6.3_

- [x] 8. Transição suave entre views
  - [x] 8.1 Views controladas por display block/none para alternância instantânea sem flash
    - Arquivo: `frontend-berry/src/views/helpchat/tickets/index.jsx`
    - _Requisitos: 1.5_

- [x] 9. Checkpoint — Testar em diferentes resoluções
  - Verificar comportamento em 360px (celular), 768px (tablet), 1024px (desktop pequeno), 1440px (desktop)
  - Garantir que o layout desktop não foi afetado pelas mudanças
  - Verificar que todas as funcionalidades existentes continuam funcionando

## Notas

- Todas as alterações são exclusivamente no frontend-berry (3 arquivos)
- Nenhuma alteração no backend
- Nenhuma alteração em rotas
- O layout desktop existente deve permanecer inalterado
- Testar com DevTools em modo responsivo para validar breakpoints
