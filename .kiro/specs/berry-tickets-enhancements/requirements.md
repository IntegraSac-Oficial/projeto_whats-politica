# Documento de Requisitos

## Introdução

Este documento descreve os requisitos para implementar as funcionalidades pendentes do tema Berry (frontend-berry) do sistema HelpChat/OnTicket. O frontend-berry é um tema alternativo baseado em Material-UI Berry Theme com React + Vite, utilizado como interface de atendimento via WhatsApp.

As funcionalidades a implementar são: indicador de digitação em tempo real, sistema de citação/reply de mensagens, aceitar ticket com indicador visual de status pendente, e atalhos de teclado para navegação rápida.

## Glossário

- **TicketChat**: Componente orquestrador principal do chat (`TicketChat.jsx`), responsável por gerenciar mensagens, estado do ticket e comunicação com a API.
- **ChatInputBar**: Componente da barra de entrada de mensagens (`ChatInputBar.jsx`), responsável por envio de texto, áudio e arquivos.
- **MessageBubble**: Componente de bolha de mensagem individual (`MessageBubble.jsx`), responsável por renderizar cada mensagem no chat.
- **TicketDrawer**: Componente do painel lateral com lista de tickets (`TicketDrawer.jsx`), responsável por exibir e filtrar tickets.
- **Socket**: Instância do Socket.io client disponível via `useAuth().socket`, usada para comunicação em tempo real.
- **Ticket_Pendente**: Ticket com `status === 'pending'`, aguardando aceitação por um atendente.
- **Ticket_Aberto**: Ticket com `status === 'open'`, em atendimento ativo.
- **Reply_Preview**: Área de pré-visualização da mensagem citada exibida acima do campo de input.
- **Typing_Indicator**: Indicador visual de "está digitando..." exibido no header do TicketChat.
- **Atendente**: Usuário autenticado no sistema que realiza o atendimento.
- **Contato**: Cliente que está sendo atendido via WhatsApp.

---

## Requisitos

### Requisito 1: Indicador de Digitação do Contato

**User Story:** Como atendente, quero ver quando o contato está digitando, para que eu saiba que uma resposta está sendo preparada e possa aguardar antes de enviar outra mensagem.

#### Critérios de Aceitação

1. WHEN o Socket recebe o evento `typing` com `ticketId` correspondente ao ticket aberto, THE TicketChat SHALL exibir o Typing_Indicator no header com o texto `"[nome do contato] está digitando..."`.
2. WHEN o Typing_Indicator está visível e nenhum novo evento `typing` é recebido por 3 segundos, THE TicketChat SHALL ocultar automaticamente o Typing_Indicator.
3. WHEN o Socket recebe um novo evento `typing` enquanto o Typing_Indicator já está visível, THE TicketChat SHALL reiniciar o temporizador de 3 segundos sem piscar o indicador.
4. WHEN o ticket selecionado muda para um ticket diferente, THE TicketChat SHALL ocultar o Typing_Indicator imediatamente.
5. THE Typing_Indicator SHALL ser exibido abaixo do nome do contato no header, com animação de pontos pulsantes e fonte menor que o nome principal.

### Requisito 2: Emissão de Evento de Digitação pelo Atendente

**User Story:** Como atendente, quero que o sistema notifique o backend quando estou digitando, para que futuras integrações possam usar essa informação.

#### Critérios de Aceitação

1. WHEN o Atendente digita no campo de texto do ChatInputBar e o ticket está com `status === 'open'`, THE ChatInputBar SHALL emitir o evento `typing` via Socket com o `ticketId` do ticket atual.
2. WHEN o Atendente para de digitar por 3 segundos, THE ChatInputBar SHALL parar de emitir o evento `typing`.
3. THE ChatInputBar SHALL emitir o evento `typing` no máximo uma vez a cada 1 segundo (throttle), para evitar sobrecarga no servidor.
4. IF o Socket não estiver conectado, THEN THE ChatInputBar SHALL ignorar silenciosamente a emissão do evento sem exibir erro ao usuário.

### Requisito 3: Citação/Reply de Mensagens

**User Story:** Como atendente, quero citar uma mensagem específica ao responder, para que o contato entenda a qual mensagem estou me referindo.

#### Critérios de Aceitação

1. WHEN o Atendente clica no botão de reply em uma MessageBubble, THE TicketChat SHALL definir o estado `replyingMessage` com a mensagem selecionada.
2. WHEN o estado `replyingMessage` está definido, THE ChatInputBar SHALL exibir o Reply_Preview acima do campo de texto com o nome do remetente e o conteúdo resumido da mensagem citada.
3. WHEN a mensagem citada é do tipo imagem, THE Reply_Preview SHALL exibir uma miniatura da imagem (40x40px) ao lado do texto.
4. WHEN a mensagem citada é do tipo áudio ou ptt, THE Reply_Preview SHALL exibir um player de áudio compacto no Reply_Preview.
5. WHEN o Atendente clica no botão de fechar (X) no Reply_Preview, THE ChatInputBar SHALL limpar o estado `replyingMessage` e ocultar o Reply_Preview.
6. WHEN o Atendente pressiona `Esc` com o Reply_Preview visível, THE ChatInputBar SHALL limpar o estado `replyingMessage` e ocultar o Reply_Preview.
7. WHEN o Atendente envia uma mensagem com `replyingMessage` definido, THE ChatInputBar SHALL incluir a referência `quotedMsg` no payload enviado à API e limpar o estado `replyingMessage` após o envio.
8. THE MessageBubble SHALL exibir o botão de reply (ícone `IconArrowBackUp`) no menu de ações da mensagem, visível ao passar o mouse sobre a bolha.

### Requisito 4: Aceitar Ticket — Indicador Visual de Status Pendente

**User Story:** Como atendente, quero ver claramente quando um ticket está pendente e poder aceitá-lo com um clique, para que eu possa iniciar o atendimento rapidamente.

#### Critérios de Aceitação

1. WHEN o ticket selecionado tem `status === 'pending'`, THE TicketChat SHALL exibir um Chip de status "Aguardando" com cor de alerta (warning) no header, ao lado do nome do contato.
2. WHEN o ticket selecionado tem `status === 'pending'`, THE ChatInputBar SHALL substituir o campo de texto pelo botão "Aceitar Ticket" com ícone `IconCheck` e cor `success`.
3. WHEN o Atendente clica no botão "Aceitar Ticket", THE TicketChat SHALL chamar `onAcceptTicket(ticket)` que realiza `PUT /tickets/:id` com `{ status: 'open', userId: user.id }`.
4. WHEN a aceitação do ticket é concluída com sucesso, THE TicketChat SHALL atualizar o estado local do ticket para `status === 'open'` e exibir o campo de texto normal no ChatInputBar.
5. IF a chamada à API de aceitação falhar, THEN THE TicketChat SHALL manter o estado `pending` e exibir uma notificação de erro ao Atendente.

### Requisito 5: Atalhos de Teclado

**User Story:** Como atendente, quero usar atalhos de teclado para navegar rapidamente entre as funcionalidades, para que eu possa atender mais clientes em menos tempo.

#### Critérios de Aceitação

1. WHEN o Atendente pressiona `Ctrl+K` (ou `Cmd+K` no macOS) e o TicketDrawer está visível, THE TicketDrawer SHALL focar o campo de busca de tickets e selecionar todo o texto existente.
2. WHEN o Atendente pressiona `Ctrl+N` (ou `Cmd+N` no macOS), THE TicketDrawer SHALL abrir o modal `NewTicketModal`.
3. WHEN o Atendente pressiona `Ctrl+/` (ou `Cmd+/` no macOS) e um ticket está selecionado, THE ChatInputBar SHALL inserir `/` no campo de texto e abrir o popover de respostas rápidas.
4. WHEN o Atendente pressiona `Esc` e um modal está aberto (TransferTicketModal, ResolveTicketModal, HistoryModal, ExportPdfModal), THE TicketChat SHALL fechar o modal aberto.
5. WHEN o Atendente pressiona `Esc` e o Reply_Preview está visível, THE ChatInputBar SHALL limpar o `replyingMessage` e fechar o Reply_Preview.
6. WHEN o Atendente pressiona `Esc` e a busca de mensagens no chat está aberta, THE TicketChat SHALL fechar a busca de mensagens.
7. THE sistema SHALL registrar os listeners de atalhos de teclado apenas quando a página de tickets estiver ativa, e removê-los ao desmontar o componente.
8. WHILE o Atendente está digitando em qualquer campo de texto (input, textarea), THE sistema SHALL ignorar os atalhos `Ctrl+K`, `Ctrl+N` e `Ctrl+/` para evitar conflitos com a digitação normal.
