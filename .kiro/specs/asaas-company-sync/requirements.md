# Documento de Requisitos — Sincronização Asaas na Gestão de Empresas

## Introdução

Esta funcionalidade adiciona capacidades de sincronização com o gateway de pagamento Asaas à página de gestão de empresas (superadmin). O objetivo é permitir que o superadmin visualize o status de sincronização de cada empresa com o Asaas, crie clientes no Asaas, gere cobranças avulsas e crie assinaturas recorrentes diretamente pela interface de administração.

## Glossário

- **Sistema**: A aplicação helpchatsV2 (backend + frontend)
- **Página_de_Empresas**: Página de gestão de empresas acessível apenas pelo superadmin (`/companies`)
- **Superadmin**: Usuário com `super === true`, pertencente à empresa de ID 1
- **Empresa**: Entidade do modelo `Company`, representando um tenant no sistema multi-tenant
- **AsaasCustomerId**: Campo `asaasCustomerId` no modelo Company, que armazena o ID do cliente no Asaas
- **Indicador_de_Sincronização**: Componente visual (Chip) que mostra se a empresa está sincronizada com o Asaas
- **AsaasService**: Serviço backend que implementa a interface IPaymentGateway para comunicação com a API do Asaas
- **Dialog_de_Cobrança**: Modal/dialog para configurar e gerar uma cobrança avulsa no Asaas
- **Dialog_de_Assinatura**: Modal/dialog para configurar e criar uma assinatura recorrente no Asaas
- **BillingType**: Tipo de pagamento aceito pelo Asaas: "PIX", "BOLETO" ou "CREDIT_CARD"

## Requisitos

### Requisito 1: Indicador de Status de Sincronização com Asaas

**User Story:** Como superadmin, eu quero visualizar rapidamente quais empresas estão sincronizadas com o Asaas, para que eu possa identificar quais precisam ser cadastradas no gateway de pagamento.

#### Critérios de Aceitação

1. WHEN a Página_de_Empresas é carregada, THE Sistema SHALL exibir uma coluna "Asaas" na tabela de empresas contendo o Indicador_de_Sincronização para cada empresa.
2. WHILE a Empresa possuir o campo AsaasCustomerId preenchido, THE Indicador_de_Sincronização SHALL exibir um Chip verde com o texto "Sincronizado".
3. WHILE a Empresa possuir o campo AsaasCustomerId vazio ou nulo, THE Indicador_de_Sincronização SHALL exibir um Chip cinza com o texto "Não sincronizado".
4. THE Sistema SHALL retornar o campo `asaasCustomerId` na resposta da API de listagem de empresas para que o frontend possa renderizar o Indicador_de_Sincronização.

### Requisito 2: Criar Cliente no Asaas

**User Story:** Como superadmin, eu quero criar um cliente no Asaas a partir dos dados de uma empresa, para que eu possa gerar cobranças e assinaturas para essa empresa.

#### Critérios de Aceitação

1. WHEN o superadmin clicar no botão "Criar no Asaas" de uma Empresa que possui AsaasCustomerId vazio, THE Sistema SHALL enviar uma requisição ao endpoint de criação de cliente no Asaas utilizando o nome, email e documento (CPF/CNPJ) da Empresa.
2. WHEN o AsaasService retornar o `customerId` com sucesso, THE Sistema SHALL salvar o valor retornado no campo AsaasCustomerId da Empresa no banco de dados.
3. WHEN a criação do cliente no Asaas for concluída com sucesso, THE Sistema SHALL atualizar o Indicador_de_Sincronização da Empresa para "Sincronizado" sem necessidade de recarregar a página.
4. WHILE a Empresa possuir o campo AsaasCustomerId preenchido, THE Sistema SHALL desabilitar o botão "Criar no Asaas" e exibir o texto "Sincronizado ✓".
5. IF a Empresa não possuir email preenchido, THEN THE Sistema SHALL exibir uma mensagem de erro informando que o email é obrigatório para criar o cliente no Asaas.
6. IF a Empresa não possuir documento (CPF/CNPJ) preenchido, THEN THE Sistema SHALL exibir uma mensagem de erro informando que o CPF/CNPJ é obrigatório para criar o cliente no Asaas.
7. IF a API do Asaas retornar um erro, THEN THE Sistema SHALL exibir a mensagem de erro retornada pelo Asaas ao superadmin via notificação (toast/snackbar).

### Requisito 3: Gerar Cobrança Avulsa no Asaas

**User Story:** Como superadmin, eu quero gerar uma cobrança avulsa no Asaas para uma empresa, para que eu possa cobrar valores específicos de forma pontual.

#### Critérios de Aceitação

1. WHILE a Empresa possuir o campo AsaasCustomerId preenchido, THE Sistema SHALL habilitar o botão "Gerar Cobrança" na linha da empresa na tabela.
2. WHILE a Empresa não possuir o campo AsaasCustomerId preenchido, THE Sistema SHALL desabilitar o botão "Gerar Cobrança" com tooltip informando que a empresa precisa ser sincronizada com o Asaas primeiro.
3. WHEN o superadmin clicar no botão "Gerar Cobrança", THE Sistema SHALL abrir o Dialog_de_Cobrança com os campos: tipo de pagamento (BillingType), valor (R$), data de vencimento e descrição.
4. WHEN o superadmin confirmar a cobrança no Dialog_de_Cobrança, THE Sistema SHALL enviar uma requisição ao backend para criar o pagamento no Asaas utilizando o AsaasCustomerId da Empresa.
5. WHEN a cobrança for criada com sucesso, THE Sistema SHALL exibir uma mensagem de sucesso com o ID do pagamento e fechar o Dialog_de_Cobrança.
6. IF o campo valor for menor ou igual a zero, THEN THE Sistema SHALL exibir uma mensagem de erro de validação e impedir o envio.
7. IF a data de vencimento for anterior à data atual, THEN THE Sistema SHALL exibir uma mensagem de erro de validação e impedir o envio.
8. IF a API do Asaas retornar um erro ao criar a cobrança, THEN THE Sistema SHALL exibir a mensagem de erro retornada ao superadmin via notificação.

### Requisito 4: Criar Assinatura Recorrente no Asaas

**User Story:** Como superadmin, eu quero criar uma assinatura recorrente no Asaas para uma empresa, para que as cobranças sejam geradas automaticamente conforme o ciclo definido.

#### Critérios de Aceitação

1. WHILE a Empresa possuir o campo AsaasCustomerId preenchido, THE Sistema SHALL habilitar o botão "Criar Assinatura" na linha da empresa na tabela.
2. WHILE a Empresa não possuir o campo AsaasCustomerId preenchido, THE Sistema SHALL desabilitar o botão "Criar Assinatura" com tooltip informando que a empresa precisa ser sincronizada com o Asaas primeiro.
3. WHEN o superadmin clicar no botão "Criar Assinatura", THE Sistema SHALL abrir o Dialog_de_Assinatura com os campos: tipo de pagamento (BillingType), valor (R$), ciclo (Mensal, Semanal, Quinzenal, Trimestral, Semestral, Anual) e descrição.
4. WHEN o superadmin confirmar a assinatura no Dialog_de_Assinatura, THE Sistema SHALL enviar uma requisição ao endpoint `POST /asaas/subscriptions` para criar a assinatura no Asaas.
5. WHEN a assinatura for criada com sucesso, THE Sistema SHALL exibir uma mensagem de sucesso com o ID da assinatura e fechar o Dialog_de_Assinatura.
6. IF o campo valor for menor ou igual a zero, THEN THE Sistema SHALL exibir uma mensagem de erro de validação e impedir o envio.
7. IF a API do Asaas retornar um erro ao criar a assinatura, THEN THE Sistema SHALL exibir a mensagem de erro retornada ao superadmin via notificação.

### Requisito 5: Endpoint Backend para Sincronização de Empresa com Asaas

**User Story:** Como superadmin, eu quero um endpoint dedicado para criar clientes no Asaas a partir de uma empresa, para que o frontend possa acionar a sincronização de forma independente.

#### Critérios de Aceitação

1. THE Sistema SHALL expor um endpoint `POST /companies/:id/sync-asaas` acessível apenas por usuários com `super === true`.
2. WHEN o endpoint receber uma requisição válida, THE Sistema SHALL buscar a Empresa pelo ID, validar que possui email e documento, e chamar o `AsaasService.createCustomer()` com os dados da Empresa.
3. WHEN o AsaasService retornar o `customerId`, THE Sistema SHALL atualizar o campo AsaasCustomerId da Empresa e retornar a Empresa atualizada na resposta.
4. IF a Empresa já possuir AsaasCustomerId preenchido, THEN THE Sistema SHALL retornar status 400 com mensagem informando que a empresa já está sincronizada.
5. IF o usuário autenticado não possuir `super === true`, THEN THE Sistema SHALL retornar status 403 com mensagem de acesso negado.
6. IF a Empresa não for encontrada, THEN THE Sistema SHALL retornar status 404 com mensagem informando que a empresa não foi encontrada.

### Requisito 6: Endpoint Backend para Cobrança Avulsa por Empresa

**User Story:** Como superadmin, eu quero um endpoint para gerar cobranças avulsas no Asaas vinculadas a uma empresa específica, para que eu possa cobrar valores pontuais diretamente pela gestão de empresas.

#### Critérios de Aceitação

1. THE Sistema SHALL expor um endpoint `POST /companies/:id/asaas-payment` acessível apenas por usuários com `super === true`.
2. WHEN o endpoint receber uma requisição com `billingType`, `value`, `dueDate` e `description`, THE Sistema SHALL criar o pagamento no Asaas utilizando o AsaasCustomerId da Empresa.
3. WHEN o pagamento for criado com sucesso, THE Sistema SHALL retornar os dados do pagamento (paymentId, status, billingType, bankSlipUrl, invoiceUrl, pixQrCodeImage, pixCopyPaste).
4. IF a Empresa não possuir AsaasCustomerId preenchido, THEN THE Sistema SHALL retornar status 400 com mensagem informando que a empresa precisa ser sincronizada com o Asaas primeiro.
5. IF o `billingType` informado não for um dos valores válidos ("PIX", "BOLETO", "CREDIT_CARD"), THEN THE Sistema SHALL retornar status 400 com mensagem de tipo de pagamento inválido.
6. IF o `value` for menor ou igual a zero, THEN THE Sistema SHALL retornar status 400 com mensagem de valor inválido.
