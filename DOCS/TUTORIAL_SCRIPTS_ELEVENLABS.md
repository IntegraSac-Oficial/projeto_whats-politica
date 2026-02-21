# HelpChats - Scripts de Narração para Tutorial em Vídeo

> Documento com textos prontos para conversão em áudio via ElevenLabs.
> Cada seção corresponde a um menu/função do sistema.
> Os textos são escritos em tom profissional, claro e didático.

---

## 0. INTRODUÇÃO GERAL

**Arquivo de áudio:** `00_introducao.mp3`

Olá! Bem-vindo ao tutorial completo do HelpChats, a sua plataforma de atendimento multicanal. Neste tutorial, vamos percorrer cada função do sistema, desde o login até as configurações avançadas. Ao final, você terá domínio total sobre todas as ferramentas disponíveis para gerenciar seus atendimentos, contatos, campanhas e muito mais. Vamos começar!

---

## 1. LOGIN E AUTENTICAÇÃO

**Arquivo de áudio:** `01_login.mp3`

Ao acessar o sistema, você será direcionado para a tela de login. Aqui, insira seu email e sua senha nos campos correspondentes. Caso queira permanecer conectado, marque a opção "Manter conectado". Se esqueceu sua senha, clique em "Esqueceu a senha?" para iniciar o processo de recuperação. Após preencher os dados, clique no botão "Entrar" para acessar o painel principal do sistema.

---

## 2. DASHBOARD

**Arquivo de áudio:** `02_dashboard.mp3`

O Dashboard é a primeira tela que você vê ao entrar no sistema. Ele apresenta uma visão geral completa dos seus atendimentos.

Na parte superior, você encontra filtros de período: Hoje, Ontem, Esta Semana e Este Mês. Também é possível filtrar por fila específica ou visualizar todas as filas. O botão de atualizar recarrega os dados em tempo real.

Logo abaixo, temos três cards principais: o Total de Tickets, que mostra a quantidade total de atendimentos no período selecionado; o Tempo Médio de Atendimento, que indica quanto tempo, em média, cada atendimento leva para ser concluído; e o Tempo Médio de Espera, que mostra quanto tempo os clientes aguardam antes de serem atendidos.

Na segunda fileira de cards, temos seis indicadores rápidos: Tempo da Primeira Resposta, que mostra a agilidade da equipe; Novos Contatos, com a quantidade de leads captados; Tickets Reabertos; Atendentes Online versus total de atendentes; NPS Score, que mede a satisfação dos clientes; e a Taxa de Resolução em percentual.

Mais abaixo, o gráfico de Atividade Diária mostra a evolução dos tickets ao longo dos dias, com a média de tickets por dia. Ao lado, o gráfico de Status dos Tickets exibe um donut com a distribuição entre Finalizados, Em Atendimento e Aguardando, junto com a taxa de resolução.

---

## 3. ATENDIMENTOS (TICKETS)

**Arquivo de áudio:** `03_atendimentos.mp3`

A tela de Atendimentos é o coração do sistema. Aqui você gerencia todas as conversas com seus clientes.

No lado esquerdo, temos o painel de lista de tickets, dividido em três abas: Abertos, que são os atendimentos em andamento; Aguardando, que são tickets pendentes de ação; e Grupos, para conversas em grupo.

Cada aba mostra um contador com a quantidade de tickets. Você pode buscar tickets, filtrar por filas, por atendentes, por tags, por conexões e por canal. Também é possível ordenar por data de atualização, data de criação, nome do contato ou mensagens não lidas.

O botão "Mostrar Todos" permite visualizar tickets de todos os atendentes, não apenas os seus.

Ao clicar em um ticket, a área central exibe a conversa completa. Aqui você pode enviar mensagens de texto, áudios, imagens, vídeos, documentos e até contatos. Também é possível usar respostas rápidas digitando barra seguida do atalho.

Na barra superior do chat, você encontra ações como: Transferir o ticket para outro atendente ou fila; Resolver o ticket, finalizando o atendimento; e Informações do Contato, que abre um painel lateral com os dados completos do cliente.

O painel de informações do contato mostra nome, número, email, tags associadas, campos personalizados e o histórico de atendimentos anteriores.

Para aceitar um ticket que está aguardando, basta clicar nele. Se o ticket não tiver fila definida, o sistema abrirá um modal para você escolher a fila antes de aceitar.

Para resolver um ticket aberto, o sistema pergunta se deseja enviar mensagem de despedida. Tickets que estão aguardando são fechados diretamente sem mensagem de despedida.

---

## 4. CONTATOS

**Arquivo de áudio:** `04_contatos.mp3`

A tela de Contatos permite gerenciar toda a sua base de clientes.

Na barra superior, você encontra o total de contatos e diversas ferramentas: o botão de Novo Contato para adicionar manualmente; a Pesquisa para buscar por nome, número ou email; o Filtro por Tags para segmentar seus contatos; e o menu de Importar e Exportar, que permite importar contatos do telefone, importar via Excel ou exportar para Excel.

Você pode alternar entre duas visualizações: Cards, que exibe os contatos em formato de cartão visual; e Lista, que mostra em formato de tabela, ideal para seleção em massa.

Na visualização em lista, é possível selecionar múltiplos contatos usando os checkboxes. Com contatos selecionados, aparecem ações em lote: Atribuir Tags a todos os selecionados e Adicionar à Lista de Contatos.

Ao clicar em um contato, um painel lateral exibe os detalhes completos: nome, número, email, foto de perfil, tags e campos personalizados. Deste painel, você pode editar o contato, iniciar uma conversa, bloquear ou excluir.

Para iniciar uma conversa com um contato, clique no botão correspondente. O sistema abrirá um modal para criar um novo ticket, onde você escolhe a conexão e a fila desejada.

---

## 5. CONEXÕES

**Arquivo de áudio:** `05_conexoes.mp3`

A tela de Conexões é onde você gerencia todos os canais de comunicação do sistema.

Na parte superior, filtros por canal permitem visualizar conexões de WhatsApp, Facebook, Instagram ou Website. Os botões "Reiniciar Todas" e "Nova Conexão" ficam à direita.

Quando há conexões cadastradas, dois gráficos são exibidos: o gráfico de Status mostra quantas conexões estão Conectadas, Desconectadas e Pendentes; e o gráfico de Distribuição por Canal mostra a quantidade de conexões por tipo.

Para adicionar uma nova conexão, clique no botão de mais e escolha o canal: WhatsApp, Facebook, Instagram ou Website. Preencha o nome da conexão e as configurações específicas do canal.

Para conexões WhatsApp, após criar, você precisará escanear o QR Code com seu celular. Clique no botão de QR Code no card da conexão para abrir o modal de leitura.

Cada card de conexão mostra o status atual, o canal, e oferece ações como: Editar configurações, Desconectar, Solicitar novo QR Code, Iniciar sessão e Excluir.

O sistema atualiza o status das conexões em tempo real via WebSocket, então você verá mudanças instantaneamente.

---

## 6. FILAS

**Arquivo de áudio:** `06_filas.mp3`

As Filas organizam o fluxo de atendimento, direcionando os tickets para os departamentos corretos.

A tela apresenta uma tabela com todas as filas cadastradas, mostrando ID, Nome, Cor, Ordem e Mensagem de saudação. Você pode buscar filas pelo nome e ordenar por qualquer coluna.

Para criar uma nova fila, clique em "Nova Fila". O modal de criação possui três abas:

Na aba Dados, defina o nome da fila, a ordem de exibição e escolha uma cor entre as opções predefinidas ou insira um código hexadecimal personalizado.

Na aba Mensagens, configure a Mensagem de Saudação, que é enviada automaticamente quando um cliente entra na fila, e a Mensagem Fora do Expediente, enviada quando o atendimento está fechado.

Na aba Opções, você pode ativar o Roteador Automático, que distribui tickets entre os atendentes da fila automaticamente, definindo o tempo de rotação em segundos. Também pode ativar o fechamento automático de tickets ao resolver.

Para editar ou excluir uma fila, use os botões de ação na coluna correspondente da tabela.

---

## 7. TAGS

**Arquivo de áudio:** `07_tags.mp3`

As Tags permitem categorizar e organizar seus contatos e atendimentos.

A tela exibe uma tabela com ID, Nome, quantidade de Contatos vinculados e um Preview visual da tag com sua cor. Você pode buscar tags pelo nome e ordenar por qualquer coluna.

Para criar uma nova tag, clique em "Nova Tag". Defina o nome e escolha uma cor entre as opções predefinidas ou insira um código hexadecimal personalizado. O preview mostra como a tag ficará visualmente.

Na coluna de Contatos, clique no botão para ver todos os contatos vinculados àquela tag. Um modal exibirá a lista com nome, foto e número de cada contato.

Tags podem ser atribuídas individualmente nos detalhes do contato ou em massa pela tela de Contatos.

---

## 8. RESPOSTAS RÁPIDAS

**Arquivo de áudio:** `08_respostas_rapidas.mp3`

As Respostas Rápidas são mensagens pré-definidas que agilizam o atendimento.

A tela apresenta uma tabela com o Atalho, a Mensagem, se possui Anexo e se está disponível para todos os atendentes, marcado como Geral.

Para criar uma nova resposta, clique em "Nova Resposta". Defina o atalho, que será usado com barra no chat, por exemplo, barra saudação. Escreva a mensagem completa e marque se deve estar disponível para todos os atendentes.

Durante um atendimento, basta digitar barra seguida do atalho no campo de mensagem para inserir a resposta rápida automaticamente. Isso economiza tempo e padroniza as respostas da equipe.

Cada resposta pode ter um anexo associado, como uma imagem ou documento, que será enviado junto com a mensagem.

---

## 9. FLOWBUILDER

**Arquivo de áudio:** `09_flowbuilder.mp3`

O FlowBuilder é a ferramenta de automação visual do sistema. Com ele, você cria fluxos de atendimento automatizados usando uma interface de arrastar e soltar.

A tela principal exibe o canvas do fluxo, onde os nós são conectados por linhas. No lado esquerdo, um painel lateral lista todos os tipos de nós disponíveis, organizados em categorias.

Na categoria Básicos, temos: Início, que é o ponto de partida do fluxo; Fim, que encerra o fluxo; Mensagem, para enviar textos, imagens, áudios ou vídeos; Menu, que apresenta opções para o cliente escolher; e Menu Dinâmico, com opções geradas dinamicamente.

Na categoria Lógica: Se/Senão, para criar condições baseadas em variáveis; Variável, para definir ou alterar valores de variáveis; e Randomizador, para distribuir o fluxo aleatoriamente entre saídas.

Na categoria Entrada: Entrada, para capturar dados do cliente e salvar em variáveis; Intervalo, para adicionar pausas no fluxo; e Buffer, para acumular mensagens antes de processar.

Na categoria Ações: Departamento, para transferir o atendimento para uma fila específica; Kanban, para mover o ticket para uma coluna do Kanban; Tag, para adicionar ou remover tags do contato; e Chamar Fluxo, para executar outro fluxo dentro do atual.

Na categoria Integrações: HTTP, para fazer requisições a APIs externas; Agendamento API, para integrar com sistemas de agendamento; e Grupos WhatsApp, para gerenciar grupos automaticamente.

Na categoria Avançado: Agente IA, que utiliza inteligência artificial para responder; Classificador, que categoriza mensagens usando IA; Agendamento, para verificar horários de funcionamento; e Carteira, para operações financeiras.

Para construir um fluxo, arraste os nós do painel para o canvas, configure cada um clicando nele, e conecte-os arrastando de uma saída para uma entrada. Use os controles de zoom para ajustar a visualização e o botão de salvar para gravar suas alterações.

---

## 10. CAMPANHAS

**Arquivo de áudio:** `10_campanhas.mp3`

O módulo de Campanhas permite enviar mensagens em massa para listas de contatos.

### 10.1 Lista de Campanhas

A tela principal mostra todas as campanhas cadastradas em uma tabela com Nome, Status, Lista de Contatos vinculada, conexão WhatsApp utilizada, Data de Agendamento e se possui Confirmação.

Os status possíveis são: Inativa, Programada, Em Andamento, Cancelada e Finalizada. Cada status é identificado por uma cor diferente.

Para criar uma nova campanha, clique em "Nova Campanha". Configure o nome, selecione a lista de contatos, escolha a conexão WhatsApp, defina a mensagem e, opcionalmente, agende o envio para uma data e hora específicas.

Você pode iniciar, pausar ou cancelar campanhas usando os botões de ação na tabela.

### 10.2 Listas de Contatos

Nesta seção, você gerencia as listas de contatos usadas nas campanhas. Crie listas, adicione contatos manualmente ou importe de outras fontes. Cada lista mostra a quantidade de contatos vinculados.

### 10.3 Configurações de Campanhas

Aqui você define parâmetros globais para o envio de campanhas: o Intervalo entre Mensagens em segundos; após quantas mensagens aplicar um Intervalo Maior; o valor desse Intervalo Maior; se campanhas podem ser enviadas aos Sábados e Domingos; e o Horário de Início e Fim dos envios.

---

## 11. AGENDAMENTOS

**Arquivo de áudio:** `11_agendamentos.mp3`

A tela de Agendamentos utiliza um calendário visual completo para gerenciar mensagens programadas.

Você pode visualizar o calendário em diferentes formatos: Mês, Semana, Dia ou Lista. Navegue entre os períodos usando as setas de navegação.

Para criar um novo agendamento, clique em uma data no calendário ou use o botão de adicionar. Defina o contato destinatário, a conexão WhatsApp, a data e hora do envio, e a mensagem a ser enviada.

Os agendamentos aparecem como eventos no calendário, com cores indicando o status: pendente, enviado ou com erro. Clique em um evento para ver os detalhes ou editá-lo.

---

## 12. KANBAN

**Arquivo de áudio:** `12_kanban.mp3`

O Kanban oferece uma visão visual dos seus atendimentos organizados em colunas, no estilo de quadro de tarefas.

Cada coluna representa uma etapa do atendimento. Os tickets aparecem como cards que podem ser arrastados entre as colunas para atualizar seu status.

Cada card mostra o nome do contato, a foto de perfil, o número de mensagens não lidas, o valor da oportunidade quando aplicável, e a data da última atualização.

Você pode filtrar os tickets por busca textual e por atendente. Clique em um card para abrir a conversa diretamente na tela de atendimentos.

O Kanban é ideal para equipes de vendas que precisam acompanhar o progresso de cada negociação visualmente.

---

## 13. VENDAS

**Arquivo de áudio:** `13_vendas.mp3`

O módulo de Vendas integra funcionalidades comerciais ao atendimento.

### 13.1 Catálogo

O Catálogo é onde você gerencia seus produtos e serviços. Cada produto possui nome, descrição, preço, imagem, categoria e status de disponibilidade.

Os produtos são exibidos em cards visuais com imagem, nome, preço e avaliação. Produtos podem ser marcados como Destaque ou Indisponível. Use a busca e os filtros de ordenação para encontrar produtos rapidamente.

Para adicionar um produto, clique em "Novo Produto" e preencha todas as informações. Você pode editar, excluir ou alterar a disponibilidade a qualquer momento.

### 13.2 Pedidos

A tela de Pedidos lista todas as vendas realizadas pelo sistema. A tabela mostra o número do pedido, cliente, quantidade de itens, valor total, status e data.

Os status de pedido incluem: Pendente, Confirmado, Preparando, Enviado, Entregue e Cancelado. Clique em um pedido para ver os detalhes completos e alterar o status.

### 13.3 Pipeline

O Pipeline é um Kanban específico para oportunidades de venda. As colunas representam as etapas do funil de vendas, e cada card mostra o nome da oportunidade, o contato, o valor e a data.

Arraste as oportunidades entre as colunas conforme avançam no processo de venda. Clique em uma oportunidade para ver detalhes e editar informações.

---

## 14. USUÁRIOS (ADMINISTRAÇÃO)

**Arquivo de áudio:** `14_usuarios.mp3`

A tela de Usuários é acessível apenas para administradores e permite gerenciar a equipe de atendimento.

A tabela exibe ID, Status online ou offline, Nome, Email, Perfil que pode ser admin ou user, Horário de trabalho e as Filas atribuídas.

Para criar um novo usuário, clique em "Novo Usuário". Defina nome, email, senha, perfil de acesso e selecione as filas que este usuário poderá atender. Também é possível definir o horário de trabalho.

Usuários com perfil admin têm acesso a todas as funcionalidades do sistema, incluindo configurações e gerenciamento de outros usuários. Usuários com perfil user têm acesso apenas às funcionalidades de atendimento.

---

## 15. INTEGRAÇÕES (ADMINISTRAÇÃO)

**Arquivo de áudio:** `15_integracoes.mp3`

A tela de Integrações permite conectar o HelpChats com sistemas externos.

Os tipos de integração disponíveis incluem: DialogFlow, para chatbots com inteligência artificial do Google; N8N, para automações com a plataforma N8N; Webhook, para enviar dados para URLs externas; OpenAI, para integração com modelos de linguagem; e TypeBot, para chatbots visuais.

Para adicionar uma integração, clique em "Nova Integração", selecione o tipo, defina um nome e configure os parâmetros específicos como chaves de API, URLs e tokens.

A tabela lista todas as integrações com nome, tipo, status e ações de editar ou excluir.

---

## 16. CONFIGURAÇÕES (ADMINISTRAÇÃO)

**Arquivo de áudio:** `16_configuracoes.mp3`

A tela de Configurações é dividida em abas para organizar as diversas opções do sistema.

Na aba de Configurações de Atendimento, você encontra: Avaliações, para habilitar ou desabilitar a avaliação pelo cliente ao finalizar o atendimento; Mensagem de Saudação ao aceitar ticket; Transferência entre atendentes; Configurações de chatbot; e opções de fechamento automático de tickets.

Também é possível configurar: o envio de mensagem de despedida; o tempo de inatividade para fechamento automático; a integração com IA para respostas automáticas; e configurações de Text-to-Speech para converter texto em áudio.

Cada configuração possui uma descrição clara do que faz. Após fazer alterações, clique em "Salvar" para aplicar as mudanças.

---

## 17. WHITELABEL (ADMINISTRAÇÃO)

**Arquivo de áudio:** `17_whitelabel.mp3`

O Whitelabel permite personalizar completamente a aparência do sistema com a identidade visual da sua empresa.

A tela é dividida em abas:

Na aba de Cores, escolha a cor primária do sistema entre as opções predefinidas ou insira um código hexadecimal personalizado. A cor será aplicada em todo o sistema.

Na aba de Imagens, faça upload do logotipo da sua empresa, do ícone do sistema e de imagens de fundo para a tela de login.

Na aba de Informações, configure o nome da empresa, links para redes sociais e textos personalizados que aparecem na interface.

Todas as alterações são aplicadas em tempo real para todos os usuários do sistema.

---

## 18. AJUDA

**Arquivo de áudio:** `18_ajuda.mp3`

A tela de Ajuda oferece uma central de conhecimento com artigos, tutoriais e perguntas frequentes.

Os artigos são exibidos em cards visuais com título, descrição e ícone indicando o tipo de conteúdo: texto, imagem ou vídeo. Use a barra de pesquisa para encontrar artigos específicos.

Clique em um artigo para abrir o conteúdo completo em um modal, com texto formatado, imagens e vídeos incorporados.

As perguntas frequentes são organizadas em formato de acordeão, onde você clica na pergunta para expandir e ver a resposta.

---

## 19. FUNCIONALIDADES DO CHAT (DETALHAMENTO)

**Arquivo de áudio:** `19_funcionalidades_chat.mp3`

Dentro de um atendimento, diversas funcionalidades estão disponíveis na área de chat.

Para enviar mensagens, digite no campo de texto e pressione Enter ou clique no botão de enviar. Para quebrar linha sem enviar, use Shift mais Enter.

O botão de anexo permite enviar: Imagens, com preview antes do envio; Vídeos; Documentos em diversos formatos; e Áudios gravados diretamente pelo sistema.

O botão de câmera abre a câmera do dispositivo para capturar e enviar fotos instantaneamente.

Para enviar um contato salvo, use a opção "Enviar Contato" que abre um modal de seleção.

Para enviar um link de vídeo, use a opção correspondente que formata o link adequadamente.

As Respostas Rápidas são acessadas digitando barra no campo de mensagem. Um popover aparece com as opções disponíveis para seleção.

O botão de Transferir abre um modal onde você escolhe a fila de destino e, opcionalmente, um atendente específico.

O botão de Resolver finaliza o atendimento, com opção de enviar mensagem de despedida.

O Histórico do Ticket mostra todas as ações realizadas, como transferências, mudanças de status e atribuições.

A opção de Exportar PDF gera um documento com todo o histórico da conversa.

Para criar um pedido durante o atendimento, use a opção "Criar Pedido" que abre o seletor de produtos do catálogo.

Para criar uma oportunidade de venda, use a opção "Criar Oportunidade" que vincula o contato ao pipeline de vendas.

---

## 20. ENCERRAMENTO

**Arquivo de áudio:** `20_encerramento.mp3`

Parabéns! Você concluiu o tutorial completo do HelpChats. Agora você conhece todas as funcionalidades do sistema: desde o Dashboard com métricas em tempo real, passando pelo gerenciamento de atendimentos, contatos, conexões multicanal, filas, tags, respostas rápidas, o poderoso FlowBuilder para automações, campanhas em massa, agendamentos, Kanban, módulo de vendas completo, e todas as configurações administrativas incluindo Whitelabel.

Se tiver dúvidas, consulte a seção de Ajuda dentro do sistema ou entre em contato com nosso suporte. Bom atendimento!
