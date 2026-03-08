# Documento de Requisitos — Período de Carência de Assinatura

## Introdução

Atualmente, quando a assinatura de um tenant expira (campo `dueDate` da Company), o sistema bloqueia imediatamente o acesso redirecionando o usuário para a página de assinatura. Isso causa uma experiência abrupta e não oferece ao usuário tempo ou meios claros para regularizar o pagamento.

Esta feature introduz um período de carência de 5 dias após o vencimento, durante o qual o usuário pode continuar usando o sistema com um aviso visível. Após os 5 dias, o bloqueio total é aplicado. Além disso, a página de assinatura será aprimorada com alertas claros e um botão de pagamento imediato.

## Glossário

- **Sistema**: A plataforma SaaS multi-tenant helpchatsV2 (frontend e backend)
- **AuthGuard**: Componente de guarda de rotas no frontend que verifica autenticação e validade da assinatura
- **Página_de_Assinatura**: Página localizada em `/helpchat/subscription` que exibe informações do plano e histórico de faturas
- **Banner_de_Carência**: Componente visual de alerta exibido no topo do layout principal durante o período de carência
- **PaymentModal**: Modal existente que permite pagamento via PIX, boleto ou cartão de crédito
- **Período_de_Carência**: Intervalo de 5 dias corridos após a data de vencimento (`dueDate`) da assinatura durante o qual o acesso ao sistema permanece liberado
- **Bloqueio_Total**: Estado em que o usuário é forçosamente redirecionado para a Página_de_Assinatura e não consegue acessar outras rotas
- **Superadmin**: Empresa com ID 1, isenta de qualquer verificação de assinatura
- **dueDate**: Campo da tabela Company que armazena a data de vencimento da assinatura do tenant

## Requisitos

### Requisito 1: Cálculo do Período de Carência

**User Story:** Como desenvolvedor do sistema, eu quero que a lógica de expiração considere um período de carência de 5 dias, para que os usuários não sejam bloqueados imediatamente após o vencimento.

#### Critérios de Aceitação

1. WHEN a data atual é posterior à dueDate da empresa E inferior ou igual a 5 dias corridos após a dueDate, THE Sistema SHALL considerar a assinatura no estado de carência (não expirada para fins de bloqueio)
2. WHEN a data atual é superior a 5 dias corridos após a dueDate da empresa, THE Sistema SHALL considerar a assinatura como totalmente expirada e aplicar o Bloqueio_Total
3. WHILE a empresa possui companyId igual a 1 (Superadmin), THE Sistema SHALL isentar a empresa de qualquer verificação de expiração ou carência
4. THE Sistema SHALL calcular o período de carência usando dias corridos (não úteis) a partir da dueDate

### Requisito 2: Comportamento do AuthGuard Durante a Carência

**User Story:** Como usuário com assinatura vencida recentemente, eu quero continuar acessando o sistema durante o período de carência, para que eu tenha tempo de regularizar meu pagamento sem perder acesso.

#### Critérios de Aceitação

1. WHILE a assinatura está no período de carência, THE AuthGuard SHALL permitir a navegação para todas as rotas do sistema normalmente
2. WHEN a assinatura ultrapassa o período de carência (mais de 5 dias após dueDate), THE AuthGuard SHALL redirecionar o usuário para a Página_de_Assinatura e bloquear acesso a todas as outras rotas (exceto /login e /logout)
3. WHEN o usuário faz login e a assinatura está no período de carência, THE Sistema SHALL redirecionar o usuário para a rota padrão (/helpchat/tickets) e não para a Página_de_Assinatura

### Requisito 3: Banner de Aviso Durante a Carência

**User Story:** Como usuário com assinatura no período de carência, eu quero ver um aviso claro no topo de todas as páginas, para que eu saiba que preciso regularizar meu pagamento.

#### Critérios de Aceitação

1. WHILE a assinatura está no período de carência, THE Banner_de_Carência SHALL ser exibido no topo do layout principal, acima do conteúdo da página
2. THE Banner_de_Carência SHALL exibir a mensagem contendo a data de vencimento no formato DD/MM/YYYY e a quantidade de dias restantes do período de carência
3. THE Banner_de_Carência SHALL utilizar estilo visual de alerta do tipo "warning" (cor amarela/laranja) para chamar atenção do usuário
4. THE Banner_de_Carência SHALL incluir um botão ou link "Regularizar agora" que direciona o usuário para a Página_de_Assinatura
5. WHILE a assinatura está ativa (antes da dueDate) ou a empresa é Superadmin, THE Banner_de_Carência SHALL permanecer oculto
6. WHILE a assinatura está em Bloqueio_Total, THE Banner_de_Carência SHALL permanecer oculto (pois o usuário já está na Página_de_Assinatura)

### Requisito 4: Alerta de Expiração na Página de Assinatura

**User Story:** Como usuário com assinatura vencida, eu quero ver uma mensagem clara e proeminente na página de assinatura informando sobre o vencimento, para que eu entenda a situação e saiba o que fazer.

#### Critérios de Aceitação

1. WHEN a assinatura está vencida (dueDate no passado), THE Página_de_Assinatura SHALL exibir um alerta proeminente no topo da página com a mensagem "Sua empresa está com a assinatura vencida desde DD/MM/YYYY. Regularize para continuar usando o sistema."
2. THE Página_de_Assinatura SHALL exibir o alerta de expiração com estilo visual do tipo "error" (cor vermelha) para indicar urgência
3. WHILE a assinatura está no período de carência, THE Página_de_Assinatura SHALL incluir no alerta a informação de quantos dias restam antes do Bloqueio_Total
4. WHILE a assinatura está em Bloqueio_Total, THE Página_de_Assinatura SHALL exibir no alerta a informação de que o acesso ao sistema está bloqueado até a regularização
5. WHILE a assinatura está ativa, THE Página_de_Assinatura SHALL ocultar o alerta de expiração

### Requisito 5: Botão de Pagamento Imediato

**User Story:** Como usuário com assinatura vencida, eu quero ter um botão visível para pagar imediatamente, para que eu possa regularizar minha situação sem depender de encontrar uma fatura pendente na tabela.

#### Critérios de Aceitação

1. WHEN a assinatura está vencida (dueDate no passado) E existem faturas com status "pending" ou "overdue", THE Página_de_Assinatura SHALL exibir um botão "Pagar agora" proeminente na seção do alerta de expiração
2. WHEN o usuário clica no botão "Pagar agora", THE Página_de_Assinatura SHALL abrir o PaymentModal com a fatura pendente ou vencida mais recente pré-selecionada
3. WHEN a assinatura está vencida E não existem faturas pendentes ou vencidas, THE Página_de_Assinatura SHALL exibir uma mensagem orientando o usuário a entrar em contato com o suporte para gerar uma nova fatura
4. IF o pagamento é concluído com sucesso via PaymentModal, THEN THE Sistema SHALL atualizar a dueDate da empresa e remover o estado de expiração

### Requisito 6: Consistência do Login com Período de Carência

**User Story:** Como usuário, eu quero que o comportamento de login respeite o período de carência, para que eu não seja redirecionado para a página de assinatura desnecessariamente.

#### Critérios de Aceitação

1. WHEN o usuário faz login e a dueDate está no passado mas dentro do período de carência (até 5 dias), THE Sistema SHALL considerar a assinatura como válida para fins de redirecionamento pós-login
2. WHEN o usuário faz login e a dueDate está no passado há mais de 5 dias, THE Sistema SHALL redirecionar o usuário para a Página_de_Assinatura
3. THE Sistema SHALL aplicar a mesma lógica de carência tanto no AuthGuard (frontend) quanto no contexto de autenticação (HelpChatAuthContext)
