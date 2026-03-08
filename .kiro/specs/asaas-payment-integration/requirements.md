# Documento de Requisitos — Integração Asaas como Gateway de Pagamento

## Introdução

Este documento descreve os requisitos para integrar o Asaas como gateway de pagamento no helpchatsV2, um sistema SaaS multi-tenant. O sistema atualmente utiliza o Gerencianet exclusivamente para cobranças PIX. A integração com o Asaas visa substituir ou coexistir com o Gerencianet, oferecendo suporte a múltiplos métodos de pagamento (PIX, boleto e cartão de crédito), gestão de assinaturas recorrentes, e configuração centralizada pelo painel do superadmin.

## Glossário

- **Sistema**: A aplicação helpchatsV2 (backend Node.js/Express + frontend React/Berry)
- **Superadmin**: Usuário com flag `super === true`, com acesso total a empresas, planos e faturas
- **Tenant**: Uma empresa (Company) cadastrada no sistema, representando um cliente do SaaS
- **Asaas_Gateway**: O serviço de pagamento Asaas acessado via API REST (https://docs.asaas.com)
- **Painel_Superadmin**: Interface administrativa acessível apenas por superadmins para gerenciar configurações globais do sistema
- **Fatura**: Registro de cobrança (model Invoices) associado a um Tenant
- **Plano**: Registro de plano de assinatura (model Plan) com limites de recursos e valor
- **Assinatura**: Registro de assinatura recorrente vinculando um Tenant a um Plano
- **Webhook_Asaas**: Endpoint HTTP que recebe notificações de eventos de pagamento do Asaas
- **CompaniesSettings**: Model de configurações por empresa, utilizado para armazenar preferências específicas do Tenant

## Requisitos

### Requisito 1: Configuração do Gateway Asaas pelo Superadmin

**User Story:** Como superadmin, quero configurar as credenciais e parâmetros do Asaas no painel administrativo, para que o sistema possa processar pagamentos sem necessidade de alterar variáveis de ambiente manualmente.

#### Critérios de Aceitação

1. THE Painel_Superadmin SHALL exibir uma seção de configuração do gateway de pagamento acessível apenas por superadmins
2. WHEN o superadmin informar a API Key do Asaas e o ambiente (sandbox ou produção), THE Sistema SHALL armazenar as credenciais de forma segura no banco de dados
3. WHEN o superadmin salvar as configurações do gateway, THE Sistema SHALL validar a conectividade com o Asaas_Gateway utilizando a API Key informada antes de persistir
4. IF a validação de conectividade com o Asaas_Gateway falhar, THEN THE Sistema SHALL exibir uma mensagem de erro descritiva e manter as configurações anteriores
5. THE Painel_Superadmin SHALL permitir selecionar o gateway ativo (Asaas ou Gerencianet) como configuração global do sistema
6. WHEN o superadmin selecionar os métodos de pagamento habilitados (PIX, boleto, cartão de crédito), THE Sistema SHALL armazenar a seleção e aplicar aos novos pagamentos

### Requisito 2: Criação de Clientes no Asaas

**User Story:** Como sistema, quero sincronizar os dados dos tenants com o Asaas, para que as cobranças sejam associadas a clientes válidos no gateway.

#### Critérios de Aceitação

1. WHEN um Tenant realizar o primeiro pagamento via Asaas_Gateway, THE Sistema SHALL criar um cliente no Asaas utilizando nome, email e documento (CPF/CNPJ) do Tenant
2. WHEN o Asaas_Gateway retornar o identificador do cliente criado, THE Sistema SHALL armazenar o `asaasCustomerId` no registro do Tenant
3. WHILE um Tenant possuir um `asaasCustomerId` válido, THE Sistema SHALL reutilizar o cliente existente no Asaas para novas cobranças
4. IF a criação do cliente no Asaas_Gateway falhar por dados inválidos, THEN THE Sistema SHALL retornar uma mensagem de erro indicando os campos que precisam ser corrigidos
5. WHEN os dados cadastrais do Tenant (nome, email, documento) forem atualizados no Sistema, THE Sistema SHALL atualizar os dados correspondentes no Asaas_Gateway

### Requisito 3: Geração de Cobranças via Asaas

**User Story:** Como tenant, quero pagar minha assinatura utilizando PIX, boleto ou cartão de crédito via Asaas, para que eu tenha flexibilidade na forma de pagamento.

#### Critérios de Aceitação

1. WHEN um Tenant solicitar o pagamento de uma Fatura, THE Sistema SHALL criar uma cobrança no Asaas_Gateway com o valor do Plano associado ao Tenant
2. WHEN o método de pagamento selecionado for PIX, THE Sistema SHALL gerar uma cobrança PIX no Asaas_Gateway e retornar o QR Code e o código copia-e-cola ao Tenant
3. WHEN o método de pagamento selecionado for boleto, THE Sistema SHALL gerar uma cobrança de boleto no Asaas_Gateway e retornar a URL do boleto e a linha digitável ao Tenant
4. WHEN o método de pagamento selecionado for cartão de crédito, THE Sistema SHALL gerar uma cobrança de cartão no Asaas_Gateway utilizando os dados de cartão informados pelo Tenant
5. THE Sistema SHALL armazenar o identificador da cobrança do Asaas (`asaasPaymentId`) na Fatura correspondente
6. IF a criação da cobrança no Asaas_Gateway falhar, THEN THE Sistema SHALL registrar o erro em log e retornar uma mensagem de falha ao Tenant


### Requisito 4: Recebimento de Webhooks do Asaas

**User Story:** Como sistema, quero receber notificações de pagamento do Asaas em tempo real, para que o status das faturas e assinaturas seja atualizado automaticamente.

#### Critérios de Aceitação

1. THE Sistema SHALL expor um endpoint HTTP POST dedicado para receber webhooks do Asaas_Gateway
2. WHEN o Asaas_Gateway enviar uma notificação de pagamento confirmado (`PAYMENT_CONFIRMED` ou `PAYMENT_RECEIVED`), THE Sistema SHALL atualizar o status da Fatura correspondente para "paid"
3. WHEN uma Fatura for marcada como "paid" via webhook, THE Sistema SHALL estender a `dueDate` do Tenant em 30 dias a partir da data de vencimento atual
4. WHEN o Asaas_Gateway enviar uma notificação de pagamento vencido (`PAYMENT_OVERDUE`), THE Sistema SHALL atualizar o status da Fatura correspondente para "overdue"
5. IF o webhook receber um evento com identificador de cobrança não encontrado no Sistema, THEN THE Sistema SHALL registrar o evento em log e retornar HTTP 200 sem processar
6. THE Sistema SHALL validar a autenticidade dos webhooks recebidos utilizando o token de webhook configurado pelo superadmin
7. WHEN o status de pagamento de um Tenant for atualizado via webhook, THE Sistema SHALL emitir um evento via WebSocket para notificar o frontend do Tenant em tempo real

### Requisito 5: Gestão de Assinaturas Recorrentes via Asaas

**User Story:** Como tenant, quero que minha assinatura seja cobrada automaticamente a cada ciclo, para que eu não precise gerar pagamentos manualmente todo mês.

#### Critérios de Aceitação

1. WHEN um Tenant ativar uma assinatura recorrente, THE Sistema SHALL criar uma assinatura no Asaas_Gateway com o valor e ciclo de recorrência do Plano
2. THE Sistema SHALL armazenar o identificador da assinatura do Asaas (`asaasSubscriptionId`) no registro de Subscriptions do Tenant
3. WHEN o Asaas_Gateway gerar uma nova cobrança automática para uma assinatura, THE Sistema SHALL criar uma nova Fatura no banco de dados com os dados da cobrança recebida via webhook
4. WHEN um Tenant alterar de Plano, THE Sistema SHALL atualizar o valor da assinatura no Asaas_Gateway para refletir o novo Plano
5. WHEN um Tenant cancelar a assinatura, THE Sistema SHALL cancelar a assinatura correspondente no Asaas_Gateway e atualizar o status local para inativo
6. IF o Asaas_Gateway falhar ao criar uma assinatura recorrente, THEN THE Sistema SHALL registrar o erro e informar o Tenant sobre a falha

### Requisito 6: Página de Assinatura do Tenant

**User Story:** Como tenant, quero visualizar e gerenciar minha assinatura em uma página dedicada, para que eu possa acompanhar pagamentos e atualizar meu plano.

#### Critérios de Aceitação

1. THE Sistema SHALL exibir na página de assinatura o plano atual, status da assinatura, próxima data de vencimento e histórico de faturas do Tenant
2. WHEN o Tenant acessar a página de assinatura, THE Sistema SHALL listar todas as Faturas do Tenant com status (paga, pendente, vencida) e link de pagamento
3. WHEN o Tenant selecionar uma Fatura pendente, THE Sistema SHALL exibir as opções de pagamento habilitadas (PIX, boleto, cartão) conforme configuração do superadmin
4. WHEN o Tenant selecionar PIX como método de pagamento, THE Sistema SHALL exibir o QR Code e o código copia-e-cola para pagamento
5. WHEN o Tenant selecionar boleto como método de pagamento, THE Sistema SHALL exibir a linha digitável e um botão para abrir o boleto em nova aba
6. WHEN a assinatura do Tenant estiver vencida, THE Sistema SHALL redirecionar o Tenant para a página de assinatura ao fazer login, bloqueando acesso às demais funcionalidades

### Requisito 7: Gestão de Pagamentos pelo Superadmin

**User Story:** Como superadmin, quero visualizar e gerenciar os pagamentos de todos os tenants, para que eu possa acompanhar a saúde financeira do SaaS.

#### Critérios de Aceitação

1. THE Painel_Superadmin SHALL exibir uma lista de todas as Faturas de todos os Tenants com filtros por status, empresa e período
2. WHEN o superadmin visualizar os detalhes de uma Fatura, THE Painel_Superadmin SHALL exibir o método de pagamento, identificador da cobrança no Asaas, valor, data de vencimento e status
3. WHEN o superadmin marcar manualmente uma Fatura como paga, THE Sistema SHALL atualizar o status da Fatura e estender a `dueDate` do Tenant correspondente
4. THE Painel_Superadmin SHALL exibir um resumo financeiro com total de faturas pagas, pendentes e vencidas no período selecionado

### Requisito 8: Tratamento de Erros e Resiliência

**User Story:** Como sistema, quero tratar falhas de comunicação com o Asaas de forma resiliente, para que problemas temporários não comprometam a experiência do usuário.

#### Critérios de Aceitação

1. IF a comunicação com o Asaas_Gateway falhar por timeout ou erro de rede, THEN THE Sistema SHALL registrar o erro em log com detalhes da requisição e retornar uma mensagem amigável ao usuário
2. IF o Asaas_Gateway retornar um erro de validação (HTTP 400), THEN THE Sistema SHALL mapear os campos com erro e retornar mensagens descritivas ao Tenant
3. IF o Asaas_Gateway retornar erro de autenticação (HTTP 401), THEN THE Sistema SHALL registrar um alerta e notificar o superadmin sobre a necessidade de verificar as credenciais
4. WHILE o gateway ativo estiver configurado como Asaas, THE Sistema SHALL utilizar exclusivamente o Asaas_Gateway para novas cobranças, sem afetar cobranças existentes no Gerencianet

### Requisito 9: Migração e Coexistência com Gerencianet

**User Story:** Como superadmin, quero que o sistema suporte a transição gradual do Gerencianet para o Asaas, para que cobranças existentes continuem funcionando durante a migração.

#### Critérios de Aceitação

1. THE Sistema SHALL manter o suporte ao Gerencianet para processar webhooks de cobranças PIX existentes, independentemente do gateway ativo selecionado
2. WHEN o superadmin alterar o gateway ativo de Gerencianet para Asaas, THE Sistema SHALL aplicar a mudança apenas para novas cobranças geradas a partir daquele momento
3. THE Sistema SHALL armazenar na Fatura o identificador do gateway utilizado (`paymentGateway`), permitindo rastrear qual gateway processou cada cobrança
4. WHEN o Sistema receber um webhook, THE Sistema SHALL identificar a origem (Asaas ou Gerencianet) pelo endpoint e processar com o handler correspondente
