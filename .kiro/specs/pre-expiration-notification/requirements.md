# Documento de Requisitos — Notificação Pré-Expiração

## Introdução

O sistema atualmente notifica os clientes apenas após o vencimento da assinatura (durante o período de carência de 5 dias). Esta funcionalidade adiciona um sistema de notificação preventiva que alerta os clientes 3 dias antes do vencimento da assinatura, tanto via banner no frontend quanto via mensagem WhatsApp. O objetivo é reduzir inadimplência ao dar tempo para o cliente regularizar a situação antes do vencimento.

## Glossário

- **Sistema_Cron**: Job agendado no backend que executa diariamente via `node-cron` para verificar assinaturas próximas do vencimento
- **Banner_Pre_Expiracao**: Componente visual de alerta exibido na página de Assinatura do frontend quando a assinatura está a 3 dias ou menos do vencimento
- **Servico_WhatsApp**: Camada de serviço existente que envia mensagens WhatsApp utilizando o `GetDefaultWhatsApp` e o provider configurado (Baileys, WhatsMeow ou Meta API)
- **Company**: Modelo que representa uma empresa cliente no sistema, contendo o campo `dueDate` com a data de vencimento da assinatura
- **Superadmin**: Empresa com `companyId === 1`, que administra o sistema e deve ser excluída de notificações de assinatura
- **PRE_EXPIRATION_DAYS**: Constante que define o número de dias antes do vencimento para disparar a notificação (valor: 3)

## Requisitos

### Requisito 1: Cálculo do Estado de Pré-Expiração

**User Story:** Como desenvolvedor, quero que o sistema calcule corretamente o estado de pré-expiração da assinatura, para que banners e notificações sejam disparados no momento certo.

#### Critérios de Aceitação

1. WHEN a data atual está a 3 dias ou menos do `dueDate` da Company e a assinatura ainda está ativa, THE subscriptionUtils SHALL retornar o estado `pre_expiration` com o número de dias restantes até o vencimento
2. WHEN a data atual está a mais de 3 dias do `dueDate`, THE subscriptionUtils SHALL retornar o estado `active` sem indicação de pré-expiração
3. WHEN a Company possui `companyId` igual a 1 (Superadmin), THE subscriptionUtils SHALL retornar o estado `active` independentemente da proximidade do vencimento
4. WHEN a Company não possui `dueDate` definido, THE subscriptionUtils SHALL retornar o estado `active`
5. FOR ALL estados de assinatura válidos, calcular o estado e formatar a data e recalcular SHALL produzir um objeto equivalente (propriedade round-trip)

### Requisito 2: Banner de Pré-Expiração no Frontend

**User Story:** Como cliente, quero ver um aviso na página de Assinatura quando minha assinatura estiver próxima do vencimento, para que eu possa renovar a tempo.

#### Critérios de Aceitação

1. WHILE o estado da assinatura da Company é `pre_expiration`, THE Banner_Pre_Expiracao SHALL exibir um alerta de severidade "warning" (amarelo) na página de Assinatura com a mensagem informando quantos dias restam até o vencimento e a data de vencimento formatada em DD/MM/YYYY
2. WHILE o estado da assinatura da Company é `active` e a data atual está a mais de 3 dias do vencimento, THE Banner_Pre_Expiracao SHALL permanecer oculto
3. WHILE o estado da assinatura da Company é `grace` ou `blocked`, THE Banner_Pre_Expiracao SHALL permanecer oculto (o banner de carência existente assume a exibição)
4. WHEN o usuário clica no botão de ação do Banner_Pre_Expiracao, THE Banner_Pre_Expiracao SHALL navegar o usuário para a seção de pagamento da página de Assinatura
5. THE Banner_Pre_Expiracao SHALL exibir todo o conteúdo textual em português brasileiro

### Requisito 3: Job Cron de Notificação WhatsApp Pré-Expiração

**User Story:** Como administrador do sistema, quero que um job automático envie notificações WhatsApp para empresas cujas assinaturas vencem em 3 dias, para que os clientes sejam avisados proativamente.

#### Critérios de Aceitação

1. THE Sistema_Cron SHALL executar diariamente em horário configurável (padrão: 09:00) para verificar empresas com `dueDate` exatamente 3 dias à frente da data atual
2. WHEN o Sistema_Cron identifica uma Company com `dueDate` a exatamente 3 dias, THE Sistema_Cron SHALL enviar uma mensagem WhatsApp para o número do usuário administrador da Company utilizando o Servico_WhatsApp existente
3. WHEN a Company possui `companyId` igual a 1 (Superadmin), THE Sistema_Cron SHALL ignorar a Company e não enviar notificação
4. WHEN a Company não possui conexão WhatsApp ativa (status diferente de "CONNECTED"), THE Sistema_Cron SHALL registrar um log de aviso e prosseguir para a próxima Company sem interromper a execução
5. IF o envio da mensagem WhatsApp falhar para uma Company, THEN THE Sistema_Cron SHALL registrar o erro no log e continuar processando as demais empresas

### Requisito 4: Controle de Envio Único da Notificação

**User Story:** Como administrador do sistema, quero garantir que cada cliente receba apenas uma notificação de pré-expiração por ciclo de vencimento, para evitar spam e mensagens duplicadas.

#### Critérios de Aceitação

1. WHEN o Sistema_Cron envia uma notificação de pré-expiração para uma Company, THE Sistema_Cron SHALL registrar a data do último envio no campo `lastPreExpirationNotification` da Company
2. WHILE o campo `lastPreExpirationNotification` da Company contém uma data que corresponde ao ciclo de vencimento atual (mesmo `dueDate`), THE Sistema_Cron SHALL ignorar a Company e não reenviar a notificação
3. WHEN o `dueDate` da Company é atualizado para uma nova data (renovação), THE Sistema_Cron SHALL permitir o envio de uma nova notificação para o próximo ciclo de vencimento

### Requisito 5: Conteúdo da Mensagem WhatsApp

**User Story:** Como cliente, quero receber uma mensagem WhatsApp clara e informativa sobre o vencimento da minha assinatura, para que eu saiba exatamente quando preciso agir.

#### Critérios de Aceitação

1. THE Servico_WhatsApp SHALL enviar a mensagem de pré-expiração em português brasileiro
2. THE mensagem de pré-expiração SHALL conter o nome da empresa, a data de vencimento formatada em DD/MM/YYYY e a informação de que a assinatura vence em 3 dias
3. THE mensagem de pré-expiração SHALL conter uma orientação para o cliente acessar o sistema e regularizar a assinatura
4. THE mensagem de pré-expiração SHALL utilizar apenas texto simples, sem formatação rica ou mídia
