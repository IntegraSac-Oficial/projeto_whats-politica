# Análise Detalhada do Sistema SaaS e Pagamentos Automáticos

## 📋 Índice
1. [Visão Geral do Sistema SaaS](#visão-geral-do-sistema-saas)
2. [Sistema de Superadmin](#sistema-de-superadmin)
3. [Sistema de Pagamento Automático - Gerencianet](#sistema-de-pagamento-automático---gerencianet)
4. [Fluxo Completo de Pagamento](#fluxo-completo-de-pagamento)
5. [Estrutura de Dados](#estrutura-de-dados)
6. [Configuração e Variáveis de Ambiente](#configuração-e-variáveis-de-ambiente)

---

## 1. Visão Geral do Sistema SaaS

### 1.1 Arquitetura Multi-tenant

O sistema é uma plataforma SaaS (Software as a Service) multi-tenant, onde:

- **Company (Empresa)**: Cada cliente é uma empresa independente com seus próprios:
  - Usuários (`User`)
  - Filas de atendimento (`Queue`)
  - Tickets (`Ticket`)
  - Contatos (`Contact`)
  - Conexões WhatsApp (`Whatsapp`)
  - Planos de assinatura (`Plan`)
  - Faturas (`Invoices`)

### 1.2 Modelo de Negócio

- **Planos (Plans)**: Cada empresa possui um plano que define:
  - Limite de usuários
  - Limite de conexões
  - Limite de filas
  - Funcionalidades habilitadas (WhatsApp, Facebook, Instagram, Campanhas, etc.)
  - Valor da assinatura (`amount`)
  - Período de recorrência (`recurrence`)
  - Dias de trial (`trialDays`)

- **Company**: Armazena informações da empresa cliente:
  - `dueDate`: Data de vencimento da assinatura
  - `planId`: ID do plano contratado
  - `status`: Status ativo/inativo
  - `paymentMethod`: Método de pagamento
  - `recurrence`: Tipo de recorrência

### 1.3 Controle de Acesso

O sistema possui três níveis de permissão:

1. **User (Usuário)**: Acesso básico
2. **Admin**: Acesso administrativo da empresa
3. **Super (Superadmin)**: Acesso total ao sistema

---

## 2. Sistema de Superadmin

### 2.1 Definição

O **Superadmin** é um usuário com privilégios especiais que permite:
- Gerenciar todas as empresas do sistema
- Acessar funcionalidades administrativas globais
- Visualizar e gerenciar conexões de todas as empresas
- Gerenciar anúncios e configurações globais
- Acesso cross-company (entre empresas)

### 2.2 Implementação Técnica

#### Modelo User
```typescript
@Column
super: boolean;  // Campo que identifica se é superadmin
```

#### Middleware de Proteção
```1:17:helpchatsV2-production/helpchatsV2-production/backend/src/middleware/isSuper.ts
import { Request, Response, NextFunction } from "express";
import AppError from "../errors/AppError";
import User from "../models/User";

const isSuper = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  const { super:isSuper } = await User.findByPk(req.user.id);
  if(!isSuper){
    throw new AppError(
      "Acesso não permitido",
      401
    );
  }

  return next();
}

export default isSuper;
```

#### Permissões no Frontend
O frontend possui regras específicas para superadmin:
- `all-connections:view`: Ver todas as conexões
- `companies:manage`: Gerenciar empresas
- `announcements:manage`: Gerenciar anúncios
- `cross-company:access`: Acesso entre empresas

### 2.3 Uso

O middleware `isSuper` é aplicado em rotas que requerem privilégios de superadmin, garantindo que apenas usuários com `super: true` possam acessar funcionalidades administrativas globais.

---

## 3. Sistema de Pagamento Automático - Gerencianet

### 3.1 Integração com Gerencianet

O sistema possui integração completa com a **Gerencianet** para processamento de pagamentos via **PIX**.

#### Configuração
```1:15:helpchatsV2-production/helpchatsV2-production/backend/src/config/Gn.ts
import path from "path";

const name = process.env.GERENCIANET_SANDBOX === "false" ? "producao" : "homologacao";

const cert = path.join(
  __dirname,
  `../../certs/${name}.p12`
);

export = {
  sandbox: process.env.GERENCIANET_SANDBOX === "true",
  client_id: process.env.GERENCIANET_CLIENT_ID as string,
  client_secret: process.env.GERENCIANET_CLIENT_SECRET as string,
  pix_cert: cert
};
```

#### Variáveis de Ambiente Necessárias
- `GERENCIANET_SANDBOX`: true/false (ambiente sandbox ou produção)
- `GERENCIANET_CLIENT_ID`: ID do cliente Gerencianet
- `GERENCIANET_CLIENT_SECRET`: Secret do cliente Gerencianet
- `GERENCIANET_CHAVEPIX`: Chave PIX para recebimento
- Certificado PIX (`.p12`) em `backend/certs/`

### 3.2 Funcionalidades Implementadas

#### 3.2.1 Criar Cobrança PIX (`createSubscription`)

```17:96:helpchatsV2-production/helpchatsV2-production/backend/src/controllers/SubscriptionController.ts
export const createSubscription = async (
  req: Request,
  res: Response
): Promise<Response> => {

  const gerencianet = new Gerencianet(options);
  const { companyId } = req.user;

  const schema = Yup.object().shape({
    price: Yup.string().required(),
    users: Yup.string().required(),
    plan: Yup.string().required()
  });

  if (!(await schema.isValid(req.body))) {
    throw new AppError("Validation fails", 400);
  }

  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  const updateCompany = await Company.findOne({ where: { id: companyId } });
  const plan = await Plan.findOne({ where: { id: updateCompany.planId } });

  const { invoiceId } = req.body;

  const _price: any = plan.amount
  // const price: any = _price.toLocaleString("us-US", { minimumFractionDigits: 2 }).replace(",", ".")
  const price: any = formatter.format(_price).replace('$', '')

  const devedor: any = { nome: updateCompany.name }

  const doc = updateCompany.document.replace(/\D/g, "");

  if (doc.length === 11) {
    devedor.cpf = doc
  } else {
    devedor.cnpj = doc
  }

  const body = {
    calendario: {
      expiracao: 3600
    },
    devedor: {
      ...devedor
    },
    valor: {
      original: price
    },
    chave: process.env.GERENCIANET_CHAVEPIX,
    solicitacaoPagador: `#Fatura:${invoiceId}`
  };

  try {
    const pix = await gerencianet.pixCreateImmediateCharge(null, body);

    const qrcode = await gerencianet.pixGenerateQRCode({ id: pix.loc.id });

    if (!updateCompany) {
      throw new AppError("Company not found", 404);
    }

    // await updateCompany.update({
    //   name: firstName,
    //   document: zipcode,
    //   planId: plan.planId,
    // });

    return res.json({
      ...pix,
      qrcode
    });
  } catch (error) {
    console.log('error_subscription', error);
    throw new AppError("Validation fails", 400);
  }
};
```

**Processo:**
1. Valida os dados recebidos
2. Busca a empresa e o plano associado
3. Formata o valor do plano
4. Identifica se o devedor é CPF ou CNPJ
5. Cria uma cobrança PIX imediata na Gerencianet
6. Gera o QR Code para pagamento
7. Retorna os dados da cobrança e QR Code

#### 3.2.2 Webhook de Pagamento (`webhook`)

```168:231:helpchatsV2-production/helpchatsV2-production/backend/src/controllers/SubscriptionController.ts
export const webhook = async (
  req: Request,
  res: Response
): Promise<Response> => {

  const { evento } = req.body;

  if (evento === "teste_webhook") {
    return res.json({ ok: true });
  }

  if (req.body.pix) {
    const gerencianet = new Gerencianet(options);

    req.body.pix.forEach(async (pix: any) => {

      const detalhe = await gerencianet.pixDetailCharge({ txid: pix.txid });

      if (detalhe.status === "CONCLUIDA") {
        const { solicitacaoPagador } = detalhe;

        const invoiceID = solicitacaoPagador.replace("#Fatura:", "");
        const invoices = await Invoices.findByPk(invoiceID);
        const companyId = invoices.companyId;
        const company = await Company.findByPk(companyId);

        const expiresAt = new Date(company.dueDate);
        expiresAt.setDate(expiresAt.getDate() + 30);
        const date = expiresAt.toISOString().split("T")[0];

        if (company) {

          await company.update({
            dueDate: date
          });

          const invoi = await invoices.update({
            id: invoiceID,
            status: 'paid'
          });

          await company.reload();

          const io = getIO();

          const companyUpdate = await Company.findOne({
            where: {
              id: companyId
            }
          });

          io.of(String(companyId))
  .emit(`company-${companyId}-payment`, {
            action: detalhe.status,
            company: companyUpdate
          });
        }

      }
    });
  }

  return res.json({ ok: true });
};
```

**Processo do Webhook:**
1. Recebe notificação da Gerencianet quando há pagamento PIX
2. Para cada PIX recebido, consulta os detalhes na Gerencianet
3. Verifica se o status é "CONCLUIDA"
4. Extrai o ID da fatura do campo `solicitacaoPagador`
5. Busca a fatura e a empresa associada
6. **Atualiza a data de vencimento** da empresa adicionando 30 dias
7. Marca a fatura como paga (`status: 'paid'`)
8. Emite evento via Socket.IO para atualizar o frontend em tempo real

#### 3.2.3 Configuração de Webhook (`createWebhook`)

```98:141:helpchatsV2-production/helpchatsV2-production/backend/src/controllers/SubscriptionController.ts
export const createWebhook = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const schema = Yup.object().shape({
    chave: Yup.string().required(),
    url: Yup.string().required()
  });

  if (!(await schema.isValid(req.body))) {
    throw new AppError("Validation fails", 400);
  }

  const { chave, url } = req.body;

  const body = {
    webhookUrl: url
  };

  const params = {
    chave
  };

  try {
    const gerencianet = new Gerencianet(options);

    const create = await gerencianet.pixConfigWebhook(params, body);

    // const params1 = {
    //   inicio: '2022-12-20T00:01:35Z',
    //   fim: '2022-12-31T23:59:00Z',
    // };
    // const pixListWebhook = await gerencianet.pixListWebhook(params1);

    // const params2 = {
    //   chave: 'c5c0f5a4-efe2-447f-8c73-55f8c0f07284',
    // };
    // const pixDetailWebhook = await gerencianet.pixDetailWebhook(params2);

    return res.json(create);
  } catch (error) {
    console.log(error);
  }
};
```

Permite configurar a URL do webhook na Gerencianet para receber notificações de pagamento.

### 3.3 Rotas de API

```1:16:helpchatsV2-production/helpchatsV2-production/backend/src/routes/subScriptionRoutes.ts
import express from "express";
import isAuth from "../middleware/isAuth";

import * as SubscriptionController from "../controllers/SubscriptionController";

const subscriptionRoutes = express.Router();

subscriptionRoutes.post("/subscription",isAuth,SubscriptionController.createSubscription);

subscriptionRoutes.post("/subscription/create/webhook",SubscriptionController.createWebhook);
subscriptionRoutes.delete("/subscription/create/webhook",isAuth,SubscriptionController.deleteWebhook);

// subscriptionRoutes.post("/subscription/return/:type?",SubscriptionController.webhook);
subscriptionRoutes.post("/subscription/return/c5c0f5a4-efe2-447f-8c73-55f8c0f07284/pix",SubscriptionController.webhook);

export default subscriptionRoutes;
```

**Endpoints:**
- `POST /subscription`: Criar cobrança PIX (requer autenticação)
- `POST /subscription/create/webhook`: Configurar webhook
- `DELETE /subscription/create/webhook`: Deletar webhook (requer autenticação)
- `POST /subscription/return/c5c0f5a4-efe2-447f-8c73-55f8c0f07284/pix`: Webhook de pagamento (público)

---

## 4. Fluxo Completo de Pagamento

### 4.1 Fluxo de Cobrança Manual

1. **Criação da Fatura (Invoice)**
   - Um superadmin ou sistema cria uma fatura via `CreateInvoiceService`
   - A fatura é associada a uma empresa (`companyId`)
   - Status inicial: `pending` ou similar

2. **Geração da Cobrança PIX**
   - Cliente acessa o sistema e solicita pagamento
   - Sistema chama `POST /subscription` com `invoiceId`
   - Sistema cria cobrança PIX na Gerencianet
   - Retorna QR Code para pagamento

3. **Pagamento**
   - Cliente paga via PIX usando o QR Code
   - Gerencianet processa o pagamento

4. **Confirmação Automática**
   - Gerencianet envia webhook para `POST /subscription/return/.../pix`
   - Sistema verifica status do pagamento
   - Se `CONCLUIDA`:
     - Atualiza `Company.dueDate` (+30 dias)
     - Atualiza `Invoice.status` para `'paid'`
     - Emite evento Socket.IO para atualizar frontend

### 4.2 Controle de Vencimento

O sistema verifica a data de vencimento (`dueDate`) da empresa:

```typescript
// Exemplo de verificação no login
if (company.dueDate && new Date(company.dueDate) <= currentDate) {
  // Empresa com assinatura vencida
}
```

### 4.3 Renovação Automática

**IMPORTANTE:** O sistema atual **NÃO possui cobrança automática recorrente**. 

O que existe:
- ✅ Webhook automático que renova a assinatura quando há pagamento
- ✅ Atualização automática de `dueDate` (+30 dias) após pagamento
- ❌ **NÃO há job/cron que cria faturas automaticamente**
- ❌ **NÃO há cobrança automática mensal**

**Para implementar cobrança automática, seria necessário:**
1. Criar um job/cron que rode diariamente
2. Verificar empresas com `dueDate` próximo ou vencido
3. Criar automaticamente uma nova `Invoice`
4. Gerar cobrança PIX automaticamente
5. Enviar notificação ao cliente

---

## 5. Estrutura de Dados

### 5.1 Modelo Company

```1:168:helpchatsV2-production/helpchatsV2-production/backend/src/models/Company.ts
import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  ForeignKey,
  BelongsTo,
  DataType,
  HasMany
} from "sequelize-typescript";
import Contact from "./Contact";
import Message from "./Message";

import Plan from "./Plan";
import Queue from "./Queue";
import Setting from "./Setting";
import Ticket from "./Ticket";
import TicketTraking from "./TicketTraking";
import User from "./User";
import UserRating from "./UserRating";
import Whatsapp from "./Whatsapp";
import CompaniesSettings from "./CompaniesSettings";
import Invoices from "./Invoices";

@Table
class Company extends Model<Company> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @Column
  name: string;

  @Column
  phone: string;

  @Column
  email: string;

  @Column({ defaultValue: "" })
  document: string;

  @Column({ defaultValue: "" })
  paymentMethod: string;

  @Column
  lastLogin: Date;

  @Column
  status: boolean;

  @Column
  dueDate: string;

  @Column
  recurrence: string;

  @Column({
    type: DataType.JSONB
  })
  schedules: [];

  @ForeignKey(() => Plan)
  @Column
  planId: number;

  @BelongsTo(() => Plan)
  plan: Plan;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  @Column
  folderSize: string;

  @Column
  numberFileFolder: string;

  @Column
  updatedAtFolder: string;

  @HasMany(() => User, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  users: User[];

  @HasMany(() => UserRating, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  userRatings: UserRating[];

  @HasMany(() => Queue, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  queues: Queue[];

  @HasMany(() => Whatsapp, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  whatsapps: Whatsapp[];

  @HasMany(() => Message, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  messages: Message[];

  @HasMany(() => Contact, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  contacts: Contact[];

  @HasMany(() => Setting, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  settings: Setting[];

  @HasMany (() => CompaniesSettings, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  companieSettings: CompaniesSettings;

  @HasMany(() => Ticket, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  tickets: Ticket[];

  @HasMany(() => TicketTraking, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  ticketTrankins: TicketTraking[];

  @HasMany(() => Invoices, {
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
    hooks: true
  })
  invoices: Invoices[];
}

export default Company;
```

**Campos Importantes:**
- `dueDate`: Data de vencimento da assinatura
- `planId`: ID do plano contratado
- `status`: Status ativo/inativo
- `paymentMethod`: Método de pagamento
- `recurrence`: Tipo de recorrência

### 5.2 Modelo Invoices

```1:80:helpchatsV2-production/helpchatsV2-production/backend/src/models/Invoices.ts
import {
    Table,
    Column,
    CreatedAt,
    UpdatedAt,
    Model,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    AllowNull,
    HasMany,
    Unique
} from "sequelize-typescript";
import Company from "./Company";

@Table({ tableName: "Invoices" })
class Invoices extends Model<Invoices> {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => Company)
    @Column
    companyId: number;

    @Column
    dueDate: string;

    @Column
    detail: string;

    @Column
    status: string;

    @Column
    value: number;

    @Column
    users: number;
  
    @Column
    connections: number;
  
    @Column
    queues: number;
  
    @Column
    useWhatsapp: boolean;   
  
    @Column
    useFacebook: boolean;   
  
    @Column
    useInstagram: boolean;   
  
    @Column
    useCampaigns: boolean;   
  
    @Column
    useSchedules: boolean;   
  
    @Column
    useInternalChat: boolean;   
    
    @Column
    useExternalApi: boolean;   

    @CreatedAt
    createdAt: Date;

    @UpdatedAt
    updatedAt: Date;

    @Column
    linkInvoice: string;
}

export default Invoices;
```

**Campos Importantes:**
- `companyId`: Empresa associada
- `dueDate`: Data de vencimento da fatura
- `status`: Status (pending, paid, cancelled, etc.)
- `value`: Valor da fatura
- `linkInvoice`: Link para visualizar a fatura

### 5.3 Modelo Plan

```1:92:helpchatsV2-production/helpchatsV2-production/backend/src/models/Plan.ts
import {
  Table,
  Column,
  CreatedAt,
  UpdatedAt,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Unique,
  Default
} from "sequelize-typescript";

@Table
class Plan extends Model<Plan> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @AllowNull(false)
  @Unique
  @Column
  name: string;

  @Column
  users: number;

  @Column
  connections: number;

  @Column
  queues: number;

  @Column
  amount: string;

  @Column
  diskQuota: number;

  @Column
  useWhatsapp: boolean;

  @Column
  useFacebook: boolean;

  @Column
  useInstagram: boolean;

  @Column
  useCampaigns: boolean;

  @Column
  useSchedules: boolean;

  @Column
  useInternalChat: boolean;

  @Column
  useExternalApi: boolean;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;

  @Column
  useKanban: boolean;

  @Column
  trial: boolean;

  @Column
  trialDays: number;

  @Column
  recurrence: string;

  @Column
  useOpenAi: boolean;

  @Column
  useIntegrations: boolean;

  @Default(true)
  @Column
  isPublic: boolean;
}

export default Plan;
```

**Campos Importantes:**
- `amount`: Valor do plano
- `recurrence`: Tipo de recorrência
- `trial`: Se é plano trial
- `trialDays`: Dias de trial

---

## 6. Configuração e Variáveis de Ambiente

### 6.1 Variáveis Necessárias para Gerencianet

```env
# Gerencianet Configuration
GERENCIANET_SANDBOX=true                    # true para sandbox, false para produção
GERENCIANET_CLIENT_ID=seu_client_id         # ID do cliente Gerencianet
GERENCIANET_CLIENT_SECRET=seu_client_secret # Secret do cliente Gerencianet
GERENCIANET_CHAVEPIX=sua_chave_pix          # Chave PIX para recebimento
```

### 6.2 Certificados

Os certificados PIX devem estar em:
- `backend/certs/homologacao.p12` (para sandbox)
- `backend/certs/producao.p12` (para produção)

### 6.3 Configuração do Webhook

O webhook deve ser configurado na Gerencianet apontando para:
```
POST https://seu-dominio.com/subscription/return/c5c0f5a4-efe2-447f-8c73-55f8c0f07284/pix
```

**Nota:** O UUID `c5c0f5a4-efe2-447f-8c73-55f8c0f07284` parece ser uma chave fixa no código. Recomenda-se tornar isso configurável.

---

## 7. Resumo e Conclusões

### ✅ O que está funcionando:

1. **Sistema SaaS Multi-tenant**: Totalmente funcional
2. **Sistema de Superadmin**: Implementado e funcional
3. **Integração Gerencianet**: Completa e funcional
4. **Criação de Cobranças PIX**: Funcional
5. **Webhook de Pagamento**: Funcional e automático
6. **Renovação de Assinatura**: Automática após pagamento (+30 dias)

### ⚠️ O que NÃO está implementado:

1. **Cobrança Automática Recorrente**: Não há job/cron que cria faturas automaticamente
2. **Notificações de Vencimento**: Não há sistema de notificação antes do vencimento
3. **Suspensão Automática**: Não há suspensão automática de empresas vencidas
4. **Múltiplos Métodos de Pagamento**: Apenas PIX via Gerencianet está implementado

### 🔧 Recomendações:

1. **Implementar Job de Cobrança Automática:**
   - Criar um cron job que rode diariamente
   - Verificar empresas com `dueDate` próximo (ex: 3 dias antes)
   - Criar automaticamente nova `Invoice`
   - Gerar cobrança PIX automaticamente
   - Enviar notificação por email/WhatsApp

2. **Melhorar Segurança do Webhook:**
   - Tornar a chave do webhook configurável
   - Implementar validação de assinatura do webhook da Gerencianet

3. **Sistema de Notificações:**
   - Notificar clientes antes do vencimento
   - Notificar sobre pagamentos recebidos
   - Notificar sobre vencimentos

4. **Dashboard de Pagamentos:**
   - Relatórios de recebimentos
   - Histórico de pagamentos
   - Previsão de recebimentos

---

## 8. Arquivos Principais

### Backend
- `backend/src/controllers/SubscriptionController.ts` - Controlador de assinaturas
- `backend/src/config/Gn.ts` - Configuração Gerencianet
- `backend/src/models/Company.ts` - Modelo de empresa
- `backend/src/models/Invoices.ts` - Modelo de faturas
- `backend/src/models/Plan.ts` - Modelo de planos
- `backend/src/models/User.ts` - Modelo de usuário
- `backend/src/middleware/isSuper.ts` - Middleware de superadmin
- `backend/src/routes/subScriptionRoutes.ts` - Rotas de assinatura
- `backend/src/services/InvoicesService/CreateInvoiceService.ts` - Serviço de criação de faturas

---

**Documento gerado em:** 2025-01-27
**Versão do Sistema:** helpchatsV2-production


