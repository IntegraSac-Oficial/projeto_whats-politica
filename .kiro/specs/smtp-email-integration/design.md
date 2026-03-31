# Design Técnico — Integração SMTP de Email

## Visão Geral

Este documento descreve o design técnico para implementação do sistema de envio de emails via SMTP no HelpChat CRM político. A solução adiciona configuração SMTP por empresa (armazenada em `CompaniesSettings`), refatora o `SendMail.ts` para usar configurações do banco de dados, estende o `BirthdayNotificationJob` para enviar emails de aniversário, e adiciona email como canal de campanhas.

### Decisões de Design

1. **Reutilização do modelo `CompaniesSettings`**: Novas colunas SMTP são adicionadas ao modelo existente, seguindo o padrão key-value por coluna já estabelecido no projeto.
2. **Criptografia via `CryptoService`**: O campo `smtpPass` é criptografado/descriptografado usando o mesmo padrão de `aiTranscriberOpenAiApiKey` e demais API keys sensíveis.
3. **Nodemailer com transporter dinâmico**: O `SendMail` refatorado cria um transporter nodemailer por empresa, usando configurações do banco.
4. **Canal email no Campaign**: O modelo `Campaign` ganha colunas `channel` e `emailSubject`, permitindo campanhas de email reutilizando a infraestrutura existente de `CampaignShipping`.
5. **Rate limiting simples via delay**: O rate limiting de email usa um delay configurável (`smtpRateLimitDelay`) entre envios, implementado com `setTimeout`/`await` no loop de processamento.

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (React + MUI)"]
        SettingsPage["Settings Page"]
        SmtpTab["Aba Email / SMTP"]
        CampaignForm["Formulário de Campanha"]
    end

    subgraph Backend["Backend (Node.js + Express)"]
        CompanySettingsCtrl["CompanySettingsController"]
        SmtpTestCtrl["SmtpTestController"]
        SendMailService["SendMailService (refatorado)"]
        BirthdayJob["BirthdayNotificationJob"]
        CampaignQueue["Campaign Queue (queues.ts)"]
    end

    subgraph Database["PostgreSQL"]
        CompSettings["CompaniesSettings\n(+ colunas SMTP)"]
        CampaignTable["Campaigns\n(+ channel, emailSubject)"]
        CampaignShip["CampaignShipping"]
    end

    subgraph Services["Serviços Existentes"]
        CryptoSvc["CryptoService"]
        UpdateSettings["UpdateCompanySettingsService"]
        DecryptSettings["DecryptSensitiveSettings"]
        IsSensitive["IsSensitiveCompanySetting"]
    end

    SmtpTab -->|PUT /companySettings| CompanySettingsCtrl
    SmtpTab -->|POST /smtp/test| SmtpTestCtrl
    CampaignForm -->|POST /campaigns| CampaignQueue

    CompanySettingsCtrl --> UpdateSettings
    CompanySettingsCtrl --> CryptoSvc
    SmtpTestCtrl --> SendMailService
    BirthdayJob --> SendMailService
    CampaignQueue --> SendMailService

    SendMailService --> CompSettings
    SendMailService --> CryptoSvc
    UpdateSettings --> CompSettings
    DecryptSettings --> CryptoSvc

    CampaignQueue --> CampaignTable
    CampaignQueue --> CampaignShip
```

### Fluxo de Envio de Email (Campanha)

```mermaid
sequenceDiagram
    participant CQ as Campaign Queue
    participant SM as SendMailService
    participant CS as CompaniesSettings
    participant Crypto as CryptoService
    participant NM as Nodemailer
    participant SMTP as Servidor SMTP

    CQ->>CS: Buscar configurações SMTP (companyId)
    CS-->>CQ: smtpHost, smtpPort, smtpUser, smtpPass (encrypted), etc.
    CQ->>SM: sendEmail({ companyId, to, subject, html })
    SM->>CS: getSmtpConfig(companyId)
    SM->>Crypto: decrypt(smtpPass)
    Crypto-->>SM: senha descriptografada
    SM->>NM: createTransport({ host, port, auth })
    SM->>NM: sendMail({ from, to, subject, html })
    NM->>SMTP: Enviar email
    SMTP-->>NM: OK / Erro
    NM-->>SM: Resultado
    SM-->>CQ: Sucesso / Erro
    Note over CQ: Aguardar smtpRateLimitDelay antes do próximo envio
```

## Componentes e Interfaces

### Backend

#### 1. SendMailService (refatorado) — `backend/src/helpers/SendMail.ts`

```typescript
interface SendMailOptions {
  companyId: number;
  to: string;
  subject: string;
  html: string;
}

interface SmtpConfig {
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;       // descriptografado
  smtpSecure: string;     // "true" | "false"
  smtpFromName: string;
  smtpFromEmail: string;
}

// Função principal refatorada
export async function SendMail(options: SendMailOptions): Promise<void>;

// Função auxiliar para buscar e descriptografar config SMTP
export async function getSmtpConfig(companyId: number): Promise<SmtpConfig | null>;
```

#### 2. SmtpTestController — `backend/src/controllers/SmtpTestController.ts`

```typescript
// POST /smtp/test
// Body: { companyId } (extraído do req.user)
// Resposta: { success: true, message: "..." } ou { success: false, error: "..." }
export async function testSmtpConnection(req: Request, res: Response): Promise<Response>;
```

#### 3. Rota SMTP — `backend/src/routes/smtpRoutes.ts`

```typescript
// POST /smtp/test — protegido por isAuth
smtpRoutes.post("/smtp/test", isAuth, SmtpTestController.testSmtpConnection);
```

#### 4. BirthdayNotificationJob (estendido) — `backend/src/jobs/BirthdayNotificationJob.ts`

Extensão do job existente para, após enviar WhatsApp, verificar:
- `smtpNotificationsEnabled === "true"` para a empresa
- Contato possui campo `email` preenchido
- Template `smtpBirthdayTemplate` configurado

Se todas as condições forem atendidas, chama `SendMail` com o template renderizado.

#### 5. Campaign Email Processing — `backend/src/queues.ts`

Extensão do `handleProcessCampaign` e `handlePrepareContact`:
- Quando `campaign.channel === "email"`, ao invés de publicar no RabbitMQ para WhatsApp, chama `SendMail` diretamente.
- Aplica `smtpRateLimitDelay` entre envios.
- Atualiza `CampaignShipping` com `deliveredAt` ou `error`/`errorMessage`.

### Frontend

#### 6. SmtpSettingsTab — `frontend-berry/src/views/helpchat/settings/SmtpSettingsTab.jsx`

Novo componente de aba com:
- Campos: Host, Porta, Usuário, Senha (type=password), toggle TLS/SSL, Nome Remetente, Email Remetente
- Toggle "Ativar SMTP" (`smtpEnabled`)
- Toggle "Ativar notificações por email" (`smtpNotificationsEnabled`)
- Campo de rate limit delay (`smtpRateLimitDelay`)
- Textarea para template HTML de aniversário (`smtpBirthdayTemplate`)
- Botão "Testar Conexão" com loading state
- Validação: Host obrigatório ao salvar

#### 7. Extensão do formulário de Campanha

No formulário de criação de campanha, adicionar:
- Select de canal: "WhatsApp" (padrão) ou "Email"
- Campo "Assunto do Email" (`emailSubject`) — visível quando canal = email
- Validação: empresa deve ter SMTP configurado para criar campanha de email

### Integração com Serviços Existentes

#### UpdateCompanySettingsService
Adicionar à lista `validColumns`:
```
"smtpHost", "smtpPort", "smtpUser", "smtpPass", "smtpSecure",
"smtpFromName", "smtpFromEmail", "smtpEnabled", "smtpNotificationsEnabled",
"smtpBirthdayTemplate", "smtpRateLimitDelay"
```

#### IsSensitiveCompanySetting
Adicionar case para `"smtpPass"` retornando `true`.

#### DecryptSensitiveSettingsOnCompanySettingsService
Adicionar bloco de descriptografia para `smtpPass`:
```typescript
if (companiesSettings.smtpPass) {
  companiesSettings.smtpPass = encryptor.decrypt(companiesSettings.smtpPass);
}
```

## Modelos de Dados

### CompaniesSettings — Novas Colunas

| Coluna | Tipo | Default | Descrição |
|--------|------|---------|-----------|
| `smtpHost` | STRING | `null` | Host do servidor SMTP |
| `smtpPort` | STRING | `"587"` | Porta do servidor SMTP |
| `smtpUser` | STRING | `null` | Usuário de autenticação SMTP |
| `smtpPass` | STRING | `null` | Senha SMTP (criptografada via CryptoService) |
| `smtpSecure` | STRING | `"false"` | TLS/SSL habilitado ("true"/"false") |
| `smtpFromName` | STRING | `null` | Nome do remetente |
| `smtpFromEmail` | STRING | `null` | Email do remetente |
| `smtpEnabled` | STRING | `"false"` | SMTP ativo para a empresa |
| `smtpNotificationsEnabled` | STRING | `"false"` | Notificações por email ativas |
| `smtpBirthdayTemplate` | TEXT | `null` | Template HTML para email de aniversário |
| `smtpRateLimitDelay` | STRING | `"1000"` | Delay entre envios em ms |

### Campaign — Novas Colunas

| Coluna | Tipo | Default | Descrição |
|--------|------|---------|-----------|
| `channel` | STRING | `"whatsapp"` | Canal de envio: "whatsapp" ou "email" |
| `emailSubject` | STRING | `null` | Assunto do email (para campanhas de email) |

### Migration 1: SMTP Columns — `20260501000001-add-smtp-columns-to-CompaniesSettings.ts`

```typescript
module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn("CompaniesSettings", "smtpHost", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpPort", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "587"
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpUser", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpPass", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpSecure", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "false"
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpFromName", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpFromEmail", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpEnabled", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "false"
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpNotificationsEnabled", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "false"
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpBirthdayTemplate", {
        type: Sequelize.TEXT, allowNull: true, defaultValue: null
      }),
      queryInterface.addColumn("CompaniesSettings", "smtpRateLimitDelay", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "1000"
      }),
    ]);
  },
  down: (queryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("CompaniesSettings", "smtpHost"),
      queryInterface.removeColumn("CompaniesSettings", "smtpPort"),
      queryInterface.removeColumn("CompaniesSettings", "smtpUser"),
      queryInterface.removeColumn("CompaniesSettings", "smtpPass"),
      queryInterface.removeColumn("CompaniesSettings", "smtpSecure"),
      queryInterface.removeColumn("CompaniesSettings", "smtpFromName"),
      queryInterface.removeColumn("CompaniesSettings", "smtpFromEmail"),
      queryInterface.removeColumn("CompaniesSettings", "smtpEnabled"),
      queryInterface.removeColumn("CompaniesSettings", "smtpNotificationsEnabled"),
      queryInterface.removeColumn("CompaniesSettings", "smtpBirthdayTemplate"),
      queryInterface.removeColumn("CompaniesSettings", "smtpRateLimitDelay"),
    ]);
  }
};
```

### Migration 2: Campaign Columns — `20260501000002-add-email-channel-to-Campaigns.ts`

```typescript
module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn("Campaigns", "channel", {
        type: Sequelize.STRING, allowNull: true, defaultValue: "whatsapp"
      }),
      queryInterface.addColumn("Campaigns", "emailSubject", {
        type: Sequelize.STRING, allowNull: true, defaultValue: null
      }),
    ]);
  },
  down: (queryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Campaigns", "channel"),
      queryInterface.removeColumn("Campaigns", "emailSubject"),
    ]);
  }
};
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Round-trip de configurações SMTP

*Para qualquer* objeto de configuração SMTP válido (smtpHost, smtpPort, smtpUser, smtpSecure, smtpFromName, smtpFromEmail, smtpEnabled) e qualquer companyId, salvar as configurações via `UpdateCompanySettingsService` e depois recuperá-las via `FindCompanySettingsService` deve retornar os mesmos valores para cada campo.

**Valida: Requisitos 1.1, 1.2**

### Propriedade 2: Round-trip de criptografia de senha SMTP

*Para qualquer* string de senha não vazia, criptografar via `CryptoService.encrypt()` e depois descriptografar via `CryptoService.decrypt()` deve retornar a string original. Adicionalmente, o valor criptografado deve ser diferente do valor original em texto plano.

**Valida: Requisitos 1.3, 1.4, 4.6**

### Propriedade 3: Substituição de variáveis no template de email

*Para qualquer* string de template contendo `{{name}}` e/ou `{{politicianName}}`, e quaisquer valores de nome de contato e nome de político, o resultado da renderização via `renderTemplate()` não deve conter os placeholders `{{name}}` nem `{{politicianName}}`, e deve conter os valores fornecidos (quando não vazios).

**Valida: Requisitos 5.2, 7.3**

### Propriedade 4: Validação de Host SMTP obrigatório

*Para qualquer* string composta inteiramente de espaços em branco (incluindo string vazia), tentar salvar como `smtpHost` deve resultar em erro de validação no frontend, e o formulário não deve enviar a requisição ao backend.

**Valida: Requisito 2.5**

### Propriedade 5: Birthday job filtra contatos por presença de email

*Para qualquer* lista de contatos aniversariantes com campos de email variados (alguns preenchidos, alguns vazios, alguns null), o `BirthdayNotificationJob` deve tentar enviar email apenas para contatos cujo campo `email` é uma string não vazia, e não deve tentar enviar email para os demais.

**Valida: Requisito 5.1**

### Propriedade 6: Toggle de notificações controla envio de email

*Para qualquer* empresa, quando `smtpNotificationsEnabled` é `"false"`, o `BirthdayNotificationJob` não deve chamar `SendMail` para nenhum contato dessa empresa. Quando `smtpNotificationsEnabled` é `"true"` e a empresa possui configurações SMTP válidas, o job deve chamar `SendMail` para contatos elegíveis.

**Valida: Requisitos 6.2, 6.3**

### Propriedade 7: Campanha de email exige SMTP válido

*Para qualquer* tentativa de criar uma campanha com `channel = "email"`, se a empresa não possuir `smtpEnabled = "true"` e `smtpHost` preenchido, a criação deve ser rejeitada com erro de validação.

**Valida: Requisito 8.3**

### Propriedade 8: Campanha de email envia apenas para contatos com email

*Para qualquer* lista de contatos de campanha com campos de email variados, o processamento de campanha de email deve enviar email apenas para `ContactListItem` cujo campo `email` é uma string não vazia, e deve ignorar os demais.

**Valida: Requisito 9.1**

### Propriedade 9: Sucesso de envio atualiza CampaignShipping corretamente

*Para qualquer* envio de email de campanha bem-sucedido, o registro `CampaignShipping` correspondente deve ter `deliveredAt` preenchido com uma data válida e `error` como `false`.

**Valida: Requisito 9.2**

### Propriedade 10: Finalização de campanha após processamento completo

*Para qualquer* campanha de email onde todos os `CampaignShipping` foram processados (com `deliveredAt` preenchido ou `error = true`), o status da campanha deve ser atualizado para `"FINALIZADA"` e `completedAt` deve ser preenchido.

**Valida: Requisito 9.4**

### Propriedade 11: Rate limiting impõe intervalo mínimo entre envios

*Para qualquer* sequência de envios de email em uma campanha, o intervalo de tempo entre dois envios consecutivos deve ser maior ou igual ao valor configurado em `smtpRateLimitDelay` da empresa.

**Valida: Requisito 10.1**

## Tratamento de Erros

| Cenário | Comportamento | Código HTTP |
|---------|--------------|-------------|
| Empresa sem configuração SMTP ao enviar email | Log de erro, email não enviado, processamento continua | N/A (job interno) |
| Falha de conexão SMTP no teste | Retorna mensagem de erro do SMTP ao frontend | 400 |
| Template de aniversário não configurado | Log de aviso, email ignorado para a empresa | N/A (job interno) |
| Falha no envio de email individual (campanha) | `CampaignShipping.error = true`, `errorMessage` preenchido, próximo contato processado | N/A (job interno) |
| Falha no envio de email individual (aniversário) | Log de erro, nota nas observações do contato, próximo contato processado | N/A (job interno) |
| Coluna SMTP inválida no `UpdateCompanySettingsService` | `AppError("Coluna inválida: ...")` | 400 |
| `smtpHost` vazio ao salvar (frontend) | Validação no formulário, requisição não enviada | N/A (frontend) |
| Empresa sem SMTP ao criar campanha de email | Erro de validação na criação da campanha | 400 |
| Erro de descriptografia de `smtpPass` | `CryptoService.decrypt()` retorna string vazia, log de aviso | N/A (interno) |

## Estratégia de Testes

### Testes Unitários

Testes unitários focam em exemplos específicos, edge cases e condições de erro:

- **SendMailService**: Testar com mock de nodemailer que `getSmtpConfig` retorna config correta para um companyId específico; testar que empresa sem config não envia email.
- **Template rendering**: Testar `renderTemplate` com exemplos específicos de templates e variáveis.
- **IsSensitiveCompanySetting**: Testar que `"smtpPass"` retorna `true`.
- **ValidColumns**: Testar que todas as colunas SMTP estão na lista `validColumns`.
- **Campaign validation**: Testar que campanha de email sem SMTP válido é rejeitada.
- **Edge cases**: Template vazio, email vazio no contato, smtpPass vazio, smtpRateLimitDelay = 0.

### Testes de Propriedade (Property-Based Testing)

Biblioteca: **fast-check** (já compatível com o ecossistema Jest/TypeScript do projeto).

Configuração: mínimo de 100 iterações por teste de propriedade.

Cada teste de propriedade deve referenciar a propriedade do design com um comentário no formato:
`// Feature: smtp-email-integration, Property {N}: {título}`

Propriedades a implementar:

1. **Round-trip de configurações SMTP** (Propriedade 1): Gerar objetos SMTP aleatórios, salvar e ler de volta.
2. **Round-trip de criptografia** (Propriedade 2): Gerar strings aleatórias, encrypt/decrypt, verificar igualdade e que encrypted != original.
3. **Substituição de variáveis no template** (Propriedade 3): Gerar templates e nomes aleatórios, verificar que placeholders são substituídos.
4. **Validação de Host vazio** (Propriedade 4): Gerar strings de whitespace, verificar rejeição.
5. **Filtro de contatos por email** (Propriedade 5): Gerar listas de contatos com emails variados, verificar que apenas os com email recebem envio.
6. **Toggle de notificações** (Propriedade 6): Gerar estados de toggle e verificar comportamento do job.
7. **Validação SMTP para campanha** (Propriedade 7): Gerar estados de config SMTP e verificar aceitação/rejeição de campanha.
8. **Filtro de contatos em campanha** (Propriedade 8): Similar à Propriedade 5 mas no contexto de campanhas.
9. **Atualização de CampaignShipping** (Propriedade 9): Gerar resultados de envio e verificar estado do shipping.
10. **Finalização de campanha** (Propriedade 10): Gerar estados de shippings e verificar finalização.
11. **Rate limiting** (Propriedade 11): Gerar delays e verificar que o intervalo mínimo é respeitado.

### Abordagem Dual

- **Testes unitários** cobrem exemplos concretos, edge cases e integrações com mocks.
- **Testes de propriedade** cobrem propriedades universais com inputs gerados aleatoriamente.
- Ambos são complementares: testes unitários capturam bugs concretos, testes de propriedade verificam corretude geral.
