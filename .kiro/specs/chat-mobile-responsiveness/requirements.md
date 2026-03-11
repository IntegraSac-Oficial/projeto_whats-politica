# Documento de Requisitos — Responsividade Mobile da Tela de Chat

## Introdução

Este documento descreve os requisitos para melhorar a responsividade da tela de chat/tickets no frontend-berry do helpchatsV2. Atualmente, a tela de tickets usa um layout side-by-side (drawer de lista + área de chat) que não se adapta adequadamente a telas pequenas (mobile). O drawer simplesmente desaparece com `display: none` sem oferecer navegação alternativa, deixando o usuário preso na tela de "Selecione um atendimento" sem forma de acessar a lista de tickets. A melhoria visa criar uma experiência mobile nativa, similar ao WhatsApp, com alternância fullscreen entre lista e chat.

## Glossário

- **Sistema**: A aplicação helpchatsV2 frontend-berry (React + MUI/Berry)
- **Tela de Tickets**: Página principal de atendimento (`/helpchat/tickets`) composta por TicketDrawer, TicketChat e TicketInfo
- **TicketDrawer**: Componente lateral que exibe a lista de tickets com filtros, busca e abas de status
- **TicketChat**: Componente que exibe a conversa do ticket selecionado (header, mensagens, input)
- **TicketInfo**: Painel lateral com informações do contato do ticket
- **Mobile**: Telas com largura inferior ao breakpoint `md` (< 900px) do MUI
- **View Mode**: Estado que controla qual "tela" está visível no mobile (lista ou chat)
- **downMD**: Media query `theme.breakpoints.down('md')` — true quando a tela é menor que 900px

## Requisitos

### Requisito 1: Sistema de Views Fullscreen no Mobile

**User Story:** Como atendente usando celular, quero que a lista de tickets e o chat ocupem a tela inteira alternadamente, para que eu consiga navegar sem elementos cortados ou sobrepostos.

#### Critérios de Aceitação

1. WHEN a largura da tela for inferior ao breakpoint `md` (< 900px), THE Sistema SHALL exibir apenas uma view por vez: lista de tickets OU chat, ocupando 100% da largura disponível
2. WHEN nenhum ticket estiver selecionado no mobile, THE Sistema SHALL exibir a lista de tickets (TicketDrawer) em fullscreen
3. WHEN o usuário selecionar um ticket no mobile, THE Sistema SHALL esconder a lista e exibir o TicketChat em fullscreen
4. WHEN a largura da tela for igual ou superior ao breakpoint `md` (≥ 900px), THE Sistema SHALL manter o layout side-by-side atual (drawer + chat lado a lado)
5. THE Sistema SHALL aplicar transição suave ao alternar entre as views no mobile

### Requisito 2: Navegação "Voltar" no Chat Mobile

**User Story:** Como atendente no celular, quero um botão de voltar no header do chat para retornar à lista de tickets, para que eu consiga navegar entre conversas facilmente.

#### Critérios de Aceitação

1. WHEN o TicketChat estiver visível no mobile, THE Sistema SHALL exibir um botão de voltar (ícone de seta) no lugar do botão de hambúrguer
2. WHEN o usuário clicar no botão de voltar no mobile, THE Sistema SHALL retornar à view de lista de tickets e desselecionar o ticket atual
3. WHEN a tela for desktop (≥ md), THE Sistema SHALL manter o botão de hambúrguer existente para toggle do drawer
4. THE botão de voltar SHALL ser posicionado no início do header do chat, antes do avatar do contato

### Requisito 3: TicketDrawer Fullscreen no Mobile

**User Story:** Como atendente no celular, quero que a lista de tickets ocupe toda a largura da tela, para que eu consiga ler os nomes dos contatos e informações dos tickets sem cortes.

#### Critérios de Aceitação

1. WHEN a largura da tela for inferior ao breakpoint `md`, THE TicketDrawer SHALL ocupar 100% da largura da tela em vez da largura fixa de 320px
2. WHEN a largura da tela for igual ou superior ao breakpoint `md`, THE TicketDrawer SHALL manter a largura fixa de 320px (comportamento atual)
3. THE TicketDrawer SHALL manter todas as funcionalidades existentes (abas, busca, filtros, ordenação) no modo fullscreen mobile

### Requisito 4: Toolbar Compacta no Mobile

**User Story:** Como atendente no celular, quero que os botões de ação da lista de tickets se adaptem à tela pequena, para que não fiquem apertados ou inacessíveis.

#### Critérios de Aceitação

1. WHEN a largura da tela for inferior ao breakpoint `md`, THE toolbar do TicketDrawer SHALL reorganizar os ícones de ação para caber na tela sem overflow horizontal
2. THE toolbar mobile SHALL manter acessíveis as ações essenciais: novo ticket, busca, filtros e atualizar
3. WHEN a largura da tela for inferior ao breakpoint `sm` (< 600px), THE ações secundárias (ver todos, ordenar) SHALL ser agrupadas em um menu overflow (ícone "mais opções")

### Requisito 5: TicketInfo como BottomSheet no Mobile

**User Story:** Como atendente no celular, quero acessar as informações do contato sem sair do chat, para que eu consiga consultar dados sem perder o contexto da conversa.

#### Critérios de Aceitação

1. WHEN o usuário clicar no botão de informações do contato no mobile, THE Sistema SHALL exibir o TicketInfo como um Drawer/Modal que sobe de baixo da tela (bottom sheet)
2. WHEN o TicketInfo estiver aberto como bottom sheet, THE Sistema SHALL permitir fechar deslizando para baixo ou clicando no botão de fechar
3. WHEN a tela for desktop (≥ md), THE Sistema SHALL manter o comportamento atual do TicketInfo como painel lateral
4. THE bottom sheet SHALL ocupar no máximo 80% da altura da tela

### Requisito 6: Altura Dinâmica para Viewport Mobile

**User Story:** Como atendente no celular, quero que a tela de chat se ajuste corretamente à área visível do navegador, para que a barra de endereço do browser não cause overflow ou espaço vazio.

#### Critérios de Aceitação

1. THE container principal da tela de tickets SHALL usar `100dvh` (dynamic viewport height) em vez de `100vh` para calcular a altura, com fallback para `100vh` em navegadores que não suportam `dvh`
2. WHEN o teclado virtual do celular estiver aberto, THE área de input do chat SHALL permanecer visível e acessível acima do teclado
3. THE Sistema SHALL evitar scroll horizontal em qualquer breakpoint

### Requisito 7: Abas de Status Responsivas

**User Story:** Como atendente no celular, quero que as abas de status (Abertos, Aguardando, Grupos, Resolvidos) se adaptem à tela pequena, para que eu consiga alternar entre elas facilmente.

#### Critérios de Aceitação

1. WHEN a largura da tela for inferior ao breakpoint `sm` (< 600px), THE abas de status SHALL exibir apenas o ícone com badge de contagem, sem o texto do label
2. WHEN a largura da tela for igual ou superior ao breakpoint `sm`, THE abas de status SHALL exibir ícone + texto (comportamento atual)
3. THE abas SHALL manter o mesmo tamanho de toque mínimo (44x44px) em todas as resoluções para acessibilidade
