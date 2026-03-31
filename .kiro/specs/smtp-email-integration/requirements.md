# Documento de Requisitos — Integração SMTP de Email

## Introdução

Este documento especifica os requisitos para implementação de um sistema profissional de envio de emails via SMTP no HelpChat CRM político. A funcionalidade abrange três capacidades principais: configuração de servidor SMTP por empresa, notificações por email (aniversários, lembretes) e campanhas de email em massa. O sistema deve se integrar com a infraestrutura existente, reutilizando modelos como CompaniesSettings, Campaign e BirthdayNotificationJob, e refatorando o helper SendMail.ts para utilizar configurações SMTP armazenadas no banco de dados ao invés de variáveis de ambiente.

## Glossário

- **Sistema_Configuracao_SMTP**: Módulo responsável por armazenar, validar e recuperar as configurações de servidor SMTP por empresa no modelo CompaniesSettings.
- **Servico_Email**: Serviço refatorado de envio de emails (SendMail.ts) que utiliza configurações SMTP do banco de dados por empresa via nodemailer.
- **Painel_Configuracoes**: Interface frontend da página de configurações (settings/index.jsx) onde a aba "Email / SMTP" é exibida.
- **Job_Notificacao_Aniversario**: Job existente (BirthdayNotificationJob) que envia mensagens de aniversário, estendido para suportar envio por email.
- **Sistema_Campanha**: Sistema existente de campanhas (Campaign, CampaignShipping) estendido para suportar email como canal de envio.
- **Template_Email**: Template HTML com variáveis substituíveis (ex: {{name}}, {{politicianName}}) usado para compor o corpo dos emails.
- **ContactListItem**: Item de lista de contatos utilizado pelo sistema de campanhas para envio em massa.
- **CompaniesSettings**: Modelo Sequelize que armazena configurações por empresa, incluindo as novas colunas SMTP.
- **Rate_Limiter**: Mecanismo de controle de taxa de envio de emails para evitar bloqueio por provedores SMTP.

## Requisitos

### Requisito 1: Armazenamento de Configurações SMTP por Empresa

**User Story:** Como administrador de uma empresa, eu quero configurar as credenciais do servidor SMTP da minha empresa, para que os emails sejam enviados usando o servidor de email da minha organização.

#### Critérios de Aceitação

1. THE Sistema_Configuracao_SMTP SHALL armazenar as seguintes configurações no modelo CompaniesSettings: smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFromName, smtpFromEmail, smtpEnabled.
2. WHEN o administrador salvar configurações SMTP, THE Sistema_Configuracao_SMTP SHALL persistir os valores no banco de dados associados ao companyId da empresa.
3. THE Sistema_Configuracao_SMTP SHALL criptografar o campo smtpPass antes de armazená-lo no banco de dados, utilizando o CryptoService existente.
4. WHEN as configurações SMTP forem recuperadas para exibição, THE Sistema_Configuracao_SMTP SHALL descriptografar o campo smtpPass utilizando o DecryptSensitiveSettingsOnCompanySettingsService.
5. THE Sistema_Configuracao_SMTP SHALL incluir os novos campos SMTP na lista validColumns do UpdateCompanySettingsService.

### Requisito 2: Interface de Configuração SMTP no Frontend

**User Story:** Como administrador, eu quero uma aba "Email / SMTP" na página de configurações, para que eu possa inserir e gerenciar as credenciais SMTP de forma visual.

#### Critérios de Aceitação

1. THE Painel_Configuracoes SHALL exibir uma nova aba "Email / SMTP" na página de configurações com ícone de email.
2. THE Painel_Configuracoes SHALL apresentar campos de formulário para: Host SMTP, Porta, Usuário, Senha (campo mascarado), toggle TLS/SSL, Nome do Remetente e Email do Remetente.
3. WHEN o administrador preencher os campos e clicar em "Salvar", THE Painel_Configuracoes SHALL enviar cada configuração ao endpoint PUT /companySettings para persistência.
4. WHEN a página de configurações for carregada, THE Painel_Configuracoes SHALL preencher os campos SMTP com os valores salvos anteriormente para a empresa.
5. IF o campo Host SMTP estiver vazio ao salvar, THEN THE Painel_Configuracoes SHALL exibir uma mensagem de validação informando que o campo é obrigatório.

### Requisito 3: Teste de Conexão SMTP

**User Story:** Como administrador, eu quero testar a conexão SMTP antes de usá-la, para que eu tenha certeza de que as credenciais estão corretas.

#### Critérios de Aceitação

1. THE Painel_Configuracoes SHALL exibir um botão "Testar Conexão" na aba "Email / SMTP".
2. WHEN o administrador clicar em "Testar Conexão", THE Servico_Email SHALL enviar um email de teste para o endereço configurado em smtpFromEmail utilizando as configurações SMTP salvas da empresa.
3. WHEN o email de teste for enviado com sucesso, THE Painel_Configuracoes SHALL exibir uma mensagem de sucesso "Conexão SMTP testada com sucesso".
4. IF o envio do email de teste falhar, THEN THE Painel_Configuracoes SHALL exibir a mensagem de erro retornada pelo servidor SMTP.
5. WHILE o teste de conexão estiver em andamento, THE Painel_Configuracoes SHALL desabilitar o botão "Testar Conexão" e exibir um indicador de carregamento.

### Requisito 4: Refatoração do Serviço de Envio de Email

**User Story:** Como desenvolvedor, eu quero que o serviço de envio de email utilize configurações SMTP do banco de dados por empresa, para que cada empresa possa ter seu próprio servidor SMTP.

#### Critérios de Aceitação

1. THE Servico_Email SHALL aceitar um parâmetro companyId para identificar qual configuração SMTP utilizar.
2. WHEN um email for solicitado com companyId, THE Servico_Email SHALL buscar as configurações SMTP (smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFromName, smtpFromEmail) do modelo CompaniesSettings para a empresa correspondente.
3. THE Servico_Email SHALL criar um transporter nodemailer com as configurações SMTP recuperadas do banco de dados.
4. IF a empresa não possuir configurações SMTP cadastradas, THEN THE Servico_Email SHALL registrar um erro no logger e não enviar o email.
5. THE Servico_Email SHALL suportar envio de emails com corpo HTML.
6. THE Servico_Email SHALL descriptografar o campo smtpPass antes de utilizá-lo na configuração do transporter.

### Requisito 5: Notificações de Aniversário por Email

**User Story:** Como político/administrador, eu quero que o sistema envie emails de felicitação de aniversário automaticamente, para que eu mantenha relacionamento com meus contatos que possuem email cadastrado.

#### Critérios de Aceitação

1. WHEN o Job_Notificacao_Aniversario identificar contatos aniversariantes, THE Job_Notificacao_Aniversario SHALL enviar um email de aniversário para cada contato que possua o campo email preenchido e não vazio.
2. THE Job_Notificacao_Aniversario SHALL utilizar o Template_Email configurado para aniversários, substituindo as variáveis {{name}} e {{politicianName}} pelos valores correspondentes.
3. WHEN o envio do email de aniversário for bem-sucedido, THE Job_Notificacao_Aniversario SHALL registrar a ação nas observações do contato com data e tipo de notificação.
4. IF o envio do email de aniversário falhar, THEN THE Job_Notificacao_Aniversario SHALL registrar o erro no logger e continuar processando os demais contatos.
5. THE Job_Notificacao_Aniversario SHALL enviar o email de aniversário utilizando as configurações SMTP da empresa do contato via Servico_Email.

### Requisito 6: Toggle de Notificações por Email

**User Story:** Como administrador, eu quero ativar ou desativar o envio de notificações por email, para que eu tenha controle sobre quais canais de comunicação estão ativos.

#### Critérios de Aceitação

1. THE Painel_Configuracoes SHALL exibir um toggle "Ativar notificações por email" na aba "Email / SMTP".
2. WHEN o toggle de notificações por email estiver desativado, THE Job_Notificacao_Aniversario SHALL enviar apenas mensagens WhatsApp, sem enviar emails.
3. WHEN o toggle de notificações por email estiver ativado e a empresa possuir configurações SMTP válidas, THE Job_Notificacao_Aniversario SHALL enviar emails além das mensagens WhatsApp.
4. THE Sistema_Configuracao_SMTP SHALL armazenar o estado do toggle no campo smtpNotificationsEnabled do modelo CompaniesSettings.

### Requisito 7: Template de Email HTML Configurável

**User Story:** Como administrador, eu quero configurar o template HTML dos emails de notificação, para que eu possa personalizar a aparência e o conteúdo das mensagens.

#### Critérios de Aceitação

1. THE Painel_Configuracoes SHALL exibir um campo de texto multilinha para edição do template HTML de email de aniversário na aba "Email / SMTP".
2. THE Sistema_Configuracao_SMTP SHALL armazenar o template HTML no campo smtpBirthdayTemplate do modelo CompaniesSettings.
3. WHEN o template for renderizado, THE Servico_Email SHALL substituir as variáveis {{name}} e {{politicianName}} pelos valores correspondentes do contato e da empresa.
4. IF o template de email não estiver configurado, THEN THE Job_Notificacao_Aniversario SHALL ignorar o envio de email para a empresa e registrar um aviso no logger.

### Requisito 8: Campanha de Email como Canal de Envio

**User Story:** Como administrador, eu quero criar campanhas de email, para que eu possa enviar comunicações em massa por email além do WhatsApp.

#### Critérios de Aceitação

1. THE Sistema_Campanha SHALL suportar "email" como valor do campo channel no modelo Campaign, além do canal WhatsApp existente.
2. WHEN o administrador criar uma nova campanha, THE Painel_Configuracoes SHALL exibir a opção "Email" como tipo de canal selecionável.
3. WHEN uma campanha de email for criada, THE Sistema_Campanha SHALL exigir que a empresa possua configurações SMTP válidas e ativas.
4. THE Sistema_Campanha SHALL permitir que o corpo da campanha de email seja escrito em HTML com suporte a variáveis de template.

### Requisito 9: Processamento e Envio de Campanhas de Email

**User Story:** Como administrador, eu quero que as campanhas de email sejam processadas e enviadas automaticamente, para que os contatos da lista recebam os emails conforme programado.

#### Critérios de Aceitação

1. WHEN uma campanha de email for iniciada, THE Sistema_Campanha SHALL iterar sobre os itens da ContactList e enviar um email para cada ContactListItem que possua email preenchido.
2. WHEN um email de campanha for enviado com sucesso, THE Sistema_Campanha SHALL atualizar o registro CampaignShipping com deliveredAt preenchido e error como false.
3. IF o envio de um email de campanha falhar, THEN THE Sistema_Campanha SHALL atualizar o registro CampaignShipping com error como true e errorMessage com a descrição do erro.
4. WHEN todos os emails da campanha forem processados, THE Sistema_Campanha SHALL atualizar o status da campanha para "FINALIZADA" e preencher o campo completedAt.
5. THE Sistema_Campanha SHALL utilizar as configurações SMTP da empresa via Servico_Email para enviar os emails da campanha.

### Requisito 10: Rate Limiting para Campanhas de Email

**User Story:** Como administrador, eu quero que o sistema respeite limites de taxa de envio, para que meu servidor SMTP não seja bloqueado por envio excessivo.

#### Critérios de Aceitação

1. THE Rate_Limiter SHALL impor um intervalo mínimo configurável entre envios consecutivos de email em uma campanha.
2. THE Sistema_Configuracao_SMTP SHALL armazenar o campo smtpRateLimitDelay (em milissegundos) no modelo CompaniesSettings com valor padrão de 1000ms.
3. WHILE uma campanha de email estiver em andamento, THE Sistema_Campanha SHALL aguardar o intervalo definido em smtpRateLimitDelay entre cada envio de email.
4. THE Painel_Configuracoes SHALL exibir um campo para configuração do intervalo de rate limiting na aba "Email / SMTP".

### Requisito 11: Migração de Banco de Dados para Colunas SMTP

**User Story:** Como desenvolvedor, eu quero que as novas colunas SMTP sejam adicionadas ao banco de dados via migration Sequelize, para que a estrutura do banco seja versionada e reproduzível.

#### Critérios de Aceitação

1. THE Sistema_Configuracao_SMTP SHALL criar uma migration Sequelize que adicione as colunas smtpHost, smtpPort, smtpUser, smtpPass, smtpSecure, smtpFromName, smtpFromEmail, smtpEnabled, smtpNotificationsEnabled, smtpBirthdayTemplate, smtpRateLimitDelay à tabela CompaniesSettings.
2. THE migration SHALL definir valores padrão: smtpPort como "587", smtpSecure como "false", smtpEnabled como "false", smtpNotificationsEnabled como "false", smtpRateLimitDelay como "1000".
3. THE migration SHALL incluir método down que remova todas as colunas adicionadas para permitir rollback.

### Requisito 12: Adição de Canal Email ao Modelo Campaign

**User Story:** Como desenvolvedor, eu quero que o modelo Campaign suporte o canal email, para que campanhas possam ser criadas e processadas por email.

#### Critérios de Aceitação

1. THE Sistema_Campanha SHALL criar uma migration Sequelize que adicione a coluna channel à tabela Campaigns com valor padrão "whatsapp".
2. THE Sistema_Campanha SHALL adicionar a coluna emailSubject à tabela Campaigns para armazenar o assunto do email da campanha.
3. THE modelo Campaign SHALL incluir as propriedades channel e emailSubject com os tipos e valores padrão correspondentes.
