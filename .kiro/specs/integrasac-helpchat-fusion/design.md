# Documento de Design — Fusão IntegraSac + HelpChats

## Visão Geral

Este design descreve a integração das funcionalidades CRM do IntegraSac no codebase do HelpChats. O objetivo é enriquecer o modelo de contatos com campos estruturados (3 abas), adicionar geocodificação automática, sincronização via webhook, consolidação de identidade, dashboard com mapa Leaflet, API de KPIs geográficos, embedding do chat via iframe e um módulo de Chamados (demandas políticas) separado dos tickets WhatsApp.

A arquitetura segue rigorosamente os padrões existentes do HelpChats:
- **Backend**: Node.js/TypeScript, Sequelize ORM com decorators (`@Table`, `@Column`, `@ForeignKey`), Express controllers, services em `backend/src/services/{ServiceName}/`, RabbitMQ, Socket.IO com namespaces por empresa
- **Frontend**: React, Material-UI v4 (`@material-ui/core: 4.12.3`), tema Berry com `makeStyles`, `createTheme`, `StandardModal`, dark/light mode
- **Banco**: PostgreSQL 15, migrations Sequelize com `up`/`down` e verificação `describeTable` antes de adicionar colunas

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (React + MUI v4 Berry)"]
        CM[ContactModal 3 Abas]
        DM[Dashboard Mapa Leaflet]
        CH[Página Chamados]
        EM[Embed Chat /embed/chat]
    end

    subgraph Backend["Backend (Node.js + Express + Sequelize)"]
        CC[ContactController]
        CS[ContactServices]
        GS[GeocodingService]
        WD[DispatchBaileysWebhookService]
        IC[IdentityConsolidationService]
        GK[GeoKPIController]
        CHC[ChamadoController]
        CHS[ChamadoServices]
        EMC[EmbedController]
    end

    subgraph Models["Modelos Sequelize"]
        CT[Contact + novos campos]
        CHM[Chamado]
        OP[Opportunity/Pipeline]
    end

    subgraph External["Serviços Externos"]
        VC[ViaCEP API]
        GEO[Geocoding API]
        IS[IntegraSac EventEmitter2]
    end

    CM --> CC
    CC --> CS
    CS --> GS
    GS --> VC
    GS --> GEO
    CS --> IC
    CS --> WD
    WD --> IS
    DM --> GK
    GK --> CT
    GK --> OP
    CH --> CHC
    CHC --> CHS
    CHS --> CHM
    EM --> EMC
    CT --> CHM
```

## Componentes e Interfaces

### 1. Modelo Contact Enriquecido (Backend)

Extensão do modelo `Contact` existente (`backend/src/models/Contact.ts`) com novos campos Sequelize. Os campos são adicionados diretamente ao modelo usando decorators, sem alterar campos existentes.

**Novos campos no Contact:**

```typescript
// Aba Essenciais
cpf: string;           // único por companyId, validação módulo 11
rg: string;
birthDate: Date;
gender: string;        // 'Feminino' | 'Masculino' | 'Prefiro não dizer' | 'Personalizado'

// Endereço
street: string;
addressNumber: string;
complement: string;
neighborhood: string;
city: string;
state: string;         // 2 caracteres (UF)
cep: string;           // 8 dígitos numéricos

// Geoespacial
latitude: number;      // DECIMAL(10, 8)
longitude: number;     // DECIMAL(11, 8)

// Eleitoral (manual)
zonaEleitoral: string;
secaoEleitoral: string;
tituloEleitor: string;

// Aba Profissional
profession: string;
workplace: string;
worksForPolitician: boolean;  // default false
functionRole: string;

// Perfil Político
politicalParty: string;
socialMedia: object;   // JSON
observations: string;  // TEXT
sourceOrigin: string;
```

**Interface do Service atualizada:**

```typescript
interface ContactData {
  // campos existentes...
  name?: string;
  number?: string;
  email?: string;
  extraInfo?: ExtraInfo[];
  disableBot?: boolean;
  remoteJid?: string;
  // novos campos
  cpf?: string;
  rg?: string;
  birthDate?: Date;
  gender?: string;
  street?: string;
  addressNumber?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  cep?: string;
  latitude?: number;
  longitude?: number;
  zonaEleitoral?: string;
  secaoEleitoral?: string;
  tituloEleitor?: string;
  profession?: string;
  workplace?: string;
  worksForPolitician?: boolean;
  functionRole?: string;
  politicalParty?: string;
  socialMedia?: object;
  observations?: string;
  sourceOrigin?: string;
}
```

### 2. Validação de CPF (Backend)

Utilitário puro em `backend/src/utils/cpfValidator.ts`:

```typescript
export function isValidCPF(cpf: string): boolean;
export function formatCPF(cpf: string): string;
export function stripCPF(cpf: string): string;
```

Algoritmo: módulo 11 com dois dígitos verificadores. Rejeita CPFs com todos os dígitos iguais (ex: 111.111.111-11).

### 3. Validação de CEP (Backend)

Utilitário em `backend/src/utils/cepValidator.ts`:

```typescript
export function isValidCEP(cep: string): boolean;  // exatamente 8 dígitos numéricos
export function stripCEP(cep: string): string;
```

### 4. GeocodingService (Backend)

Novo service em `backend/src/services/GeocodingService/GeocodingService.ts`.

```typescript
interface GeocodingResult {
  latitude: number;
  longitude: number;
  source: string;  // 'viacep+nominatim' | 'manual'
}

async function geocodeByCEP(cep: string): Promise<GeocodingResult | null>;
```

**Fluxo:**
1. Consulta ViaCEP para obter endereço textual (logradouro, bairro, localidade, uf)
2. Usa o endereço textual para consultar um serviço de geocodificação (Nominatim/OpenStreetMap) para obter lat/lng
3. Execução assíncrona (fire-and-forget após salvar o contato) — não bloqueia a resposta da API
4. Se falhar, registra log e mantém contato sem coordenadas
5. Não sobrescreve coordenadas preenchidas manualmente

### 5. IdentityConsolidationService (Backend)

Extensão do `CreateOrUpdateContactService` existente em `backend/src/services/ContactServices/`.

**Lógica:**
1. Matching primário por `number` + `companyId` (comportamento existente, mantido)
2. Matching secundário por `cpf` + `companyId` (novo)
3. Se match por telefone → merge (atualiza registro existente, comportamento atual)
4. Se match por CPF com telefone diferente → sinaliza conflito via Socket.IO (`company-{companyId}-contact-conflict`) para revisão manual
5. Log de cada operação de merge ou conflito

### 6. Webhook Dispatcher Estendido (Backend)

Extensão do `DispatchBaileysWebhookService` existente para incluir novos tipos de evento:

- `contact.created` — disparado quando um Contact é criado
- `contact.updated` — disparado quando um Contact é atualizado (inclui todos os campos novos)
- `ticket.statusChanged` — disparado quando o status de um Ticket muda

O payload segue o formato existente:
```json
{
  "event": "contact.created",
  "data": { /* Contact completo com campos novos */ },
  "timestamp": 1234567890,
  "companyId": 1,
  "whatsappId": 2
}
```

Headers existentes mantidos: `X-Webhook-Event`, `X-Webhook-Timestamp`, `X-Webhook-Signature` (HMAC-SHA256).

### 7. Dashboard Mapa Interativo (Frontend)

Novo componente lazy-loaded no Dashboard existente (`frontend/src/pages/Dashboard/index.js`).

**Componentes:**
- `frontend/src/components/Dashboard/ContactsMapSection.js` — seção principal com `LazySection`
- `frontend/src/components/Dashboard/ContactsMap.js` — mapa Leaflet com clustering (react-leaflet + leaflet.markercluster)
- `frontend/src/components/Dashboard/MapFilters.js` — filtros por bairro, tags, estágio pipeline
- `frontend/src/components/Dashboard/GeoKPICards.js` — cards de KPIs geográficos

**Integração no Dashboard:**
```javascript
// Adição ao visibleSections
const [visibleSections, setVisibleSections] = useState({
  // seções existentes...
  map: true,  // nova seção
});

// Nova LazySection no dashboardContent
{visibleSections.map && (
  <LazySection id="map-section" forceRender={false}>
    <ContactsMapSection />
  </LazySection>
)}
```

**Clustering:** Quando > 100 marcadores visíveis, agrupa usando `leaflet.markercluster`. Marcadores coloridos por estágio do pipeline.

**Atualização em tempo real:** Escuta evento `company-{companyId}-contact` via Socket.IO existente para atualizar marcadores sem reload.

**Tema Berry:** Tiles dark/light, popups e cards usando `theme.palette`, `theme.borderRadius`, `theme.palette.shadow`.

### 8. API de KPIs Geográficos (Backend)

Novo controller `backend/src/controllers/GeoKPIController.ts` e rotas em `backend/src/routes/geoKPIRoutes.ts`.

**Endpoints:**

```
GET /geo-kpis/by-neighborhood
  Query: ?neighborhood=&tagIds=[]&pipelineStageId=
  Response: [{ neighborhood, count }]

GET /geo-kpis/map-contacts
  Query: ?neighborhood=&tagIds=[]&pipelineStageId=&page=1&limit=500
  Response: { contacts: [{ id, name, latitude, longitude, neighborhood, tags, pipelineStage }], total, hasMore }
```

Autenticação JWT obrigatória. Resultados filtrados por `companyId` do usuário autenticado.

### 9. Embedding do Chat (Backend + Frontend)

**Backend:**
- Novo middleware `backend/src/middleware/embedAuth.ts` — valida JWT de query param, configura headers `X-Frame-Options: ALLOW-FROM` e `Content-Security-Policy: frame-ancestors` com origens de `ALLOWED_EMBED_ORIGINS` (variável de ambiente)
- Nova rota `/embed/chat` que serve o frontend em modo embed

**Frontend:**
- Nova rota `/embed/chat` no React Router que renderiza o componente de chat sem navbar/sidebar
- Listener `window.addEventListener('message', ...)` para receber `contactId` via `postMessage` do IntegraSac
- Ao receber `contactId`, abre a conversa correspondente

### 10. Modelo e Módulo Chamado (Backend + Frontend)

**Modelo Sequelize** (`backend/src/models/Chamado.ts`):

```typescript
@Table({ tableName: "Chamados" })
class Chamado extends Model<Chamado> {
  id: number;
  title: string;           // obrigatório
  description: string;     // TEXT
  category: string;
  priority: string;        // 'baixa' | 'média' | 'alta' | 'urgente'
  status: string;          // 'aberto' | 'em_andamento' | 'concluído' | 'cancelado'
  contactId: number;       // FK → Contact
  userId: number;          // FK → User (responsável)
  companyId: number;       // FK → Company
  createdAt: Date;
  updatedAt: Date;
}
```

**Backend:**
- Controller: `backend/src/controllers/ChamadoController.ts`
- Services: `backend/src/services/ChamadoServices/` (Create, List, Show, Update, Delete)
- Routes: `backend/src/routes/chamadoRoutes.ts`
  - `POST /chamados` — criar
  - `GET /chamados` — listar (filtros: status, priority, category, userId + paginação)
  - `GET /chamados/:id` — detalhe
  - `PUT /chamados/:id` — atualizar
  - `DELETE /chamados/:id` — remover

**Frontend:**
- Página: `frontend/src/pages/Chamados/index.js` — tabela com filtros, padrão `MainContainer`
- Modal: `frontend/src/components/ChamadoModal/index.js` — formulário com `StandardModal` + `Formik`
- Sidebar: novo item "Chamados" em `MainListItems.js` com ícone distinto (ex: `ClipboardList` do lucide-react)

**Socket.IO:** Emite `company-{companyId}-chamado` com `{ action: 'create' | 'update' | 'delete', chamado }` em cada operação CRUD.

### 11. Migrations

Duas migrations principais:

**Migration 1: Adicionar campos ao Contact**
- Arquivo: `backend/src/database/migrations/YYYYMMDD000001-add-integrasac-fields-to-contacts.ts`
- Padrão: `describeTable` + `addColumn` condicional (mesmo padrão da migration de webhook)
- Todos os campos com `allowNull: true, defaultValue: null` (exceto `worksForPolitician` com `defaultValue: false`)
- Índices: `cpf` + `companyId` (unique composto), `cep`, `neighborhood`, `latitude` + `longitude` (composto)
- Função `down` remove todas as colunas e índices

**Migration 2: Criar tabela Chamados**
- Arquivo: `backend/src/database/migrations/YYYYMMDD000002-create-chamados.ts`
- Cria tabela com todas as colunas, FKs e índices (`contactId`, `userId`, `companyId`, `status`)
- Função `down` faz `dropTable`

## Modelos de Dados

### Contact (extensão)

```mermaid
erDiagram
    Contact {
        int id PK
        string name
        string number UK
        string email
        string cpf "novo - único por companyId"
        string rg "novo"
        date birthDate "novo"
        string gender "novo"
        string street "novo"
        string addressNumber "novo"
        string complement "novo"
        string neighborhood "novo"
        string city "novo"
        string state "novo - 2 chars"
        string cep "novo - 8 dígitos"
        decimal latitude "novo - DECIMAL(10,8)"
        decimal longitude "novo - DECIMAL(11,8)"
        string zonaEleitoral "novo"
        string secaoEleitoral "novo"
        string tituloEleitor "novo"
        string profession "novo"
        string workplace "novo"
        boolean worksForPolitician "novo - default false"
        string functionRole "novo"
        string politicalParty "novo"
        json socialMedia "novo"
        text observations "novo"
        string sourceOrigin "novo"
        boolean isGroup
        string channel
        int companyId FK
        int whatsappId FK
    }

    Chamado {
        int id PK
        string title "obrigatório"
        text description
        string category
        string priority "baixa|média|alta|urgente"
        string status "aberto|em_andamento|concluído|cancelado"
        int contactId FK
        int userId FK
        int companyId FK
        datetime createdAt
        datetime updatedAt
    }

    Contact ||--o{ Chamado : "tem"
    Contact ||--o{ Ticket : "tem (WhatsApp)"
    Contact ||--o{ Opportunity : "tem"
    Contact ||--o{ ContactCustomField : "tem"
```

### Índices

| Tabela | Índice | Tipo | Colunas |
|--------|--------|------|---------|
| Contacts | idx_contacts_cpf_company | UNIQUE | cpf, companyId |
| Contacts | idx_contacts_cep | BTREE | cep |
| Contacts | idx_contacts_neighborhood | BTREE | neighborhood |
| Contacts | idx_contacts_geo | BTREE | latitude, longitude |
| Chamados | idx_chamados_contact | BTREE | contactId |
| Chamados | idx_chamados_user | BTREE | userId |
| Chamados | idx_chamados_company | BTREE | companyId |
| Chamados | idx_chamados_status | BTREE | status |



## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Round-trip dos campos estruturados do Contact

*Para qualquer* conjunto válido de dados de contato contendo todos os novos campos (cpf, rg, birthDate, gender, street, addressNumber, complement, neighborhood, city, state, cep, latitude, longitude, zonaEleitoral, secaoEleitoral, tituloEleitor, profession, workplace, worksForPolitician, functionRole, politicalParty, socialMedia, observations, sourceOrigin), criar o contato e depois lê-lo de volta deve retornar todos os valores idênticos aos fornecidos.

**Valida: Requisitos 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**

### Propriedade 2: Validação de CPF por módulo 11

*Para qualquer* string de 11 dígitos, a função `isValidCPF` deve retornar `true` se e somente se os dois dígitos verificadores estão corretos segundo o algoritmo módulo 11, e deve retornar `false` para strings com todos os dígitos iguais (ex: 11111111111).

**Valida: Requisito 1.7**

### Propriedade 3: Validação de CEP

*Para qualquer* string, a função `isValidCEP` deve retornar `true` se e somente se a string contém exatamente 8 dígitos numéricos (após remoção de formatação).

**Valida: Requisito 1.8**

### Propriedade 4: Formatação de CPF é round-trip

*Para qualquer* CPF válido de 11 dígitos, aplicar `formatCPF` (que produz XXX.XXX.XXX-XX) e depois `stripCPF` (que remove pontuação) deve retornar a string original de 11 dígitos.

**Valida: Requisito 2.4**

### Propriedade 5: worksForPolitician exige functionRole

*Para qualquer* dados de contato onde `worksForPolitician` é `true` e `functionRole` é vazio ou ausente, a validação deve rejeitar os dados. Para qualquer dados onde `worksForPolitician` é `false`, a validação deve aceitar independentemente de `functionRole`.

**Valida: Requisito 1.9**

### Propriedade 6: Geocodificação não sobrescreve coordenadas manuais

*Para qualquer* contato que já possui `latitude` e `longitude` preenchidos, atualizar o `cep` do contato não deve alterar os valores de `latitude` e `longitude` existentes.

**Valida: Requisito 3.4**

### Propriedade 7: Geocodificação é acionada quando CEP presente e coordenadas ausentes

*Para qualquer* contato criado ou atualizado com um `cep` válido e sem `latitude`/`longitude`, o serviço de geocodificação deve ser invocado. Quando o serviço retorna coordenadas válidas, o contato deve ser atualizado com essas coordenadas.

**Valida: Requisitos 3.1, 3.2**

### Propriedade 8: Webhook dispatch para eventos de contato e ticket

*Para qualquer* evento dos tipos `contact.created`, `contact.updated` ou `ticket.statusChanged`, quando existem integrações com `webhookActive=true` e o evento está na lista `webhookEvents`, o dispatcher deve enviar o payload com todos os campos estruturados do contato, incluindo os headers `X-Webhook-Event` (com o tipo do evento) e `X-Webhook-Timestamp`.

**Valida: Requisitos 4.1, 4.2, 4.3, 4.4, 4.6**

### Propriedade 9: Assinatura HMAC-SHA256 do webhook

*Para qualquer* payload JSON e qualquer secret, `signPayload(JSON.stringify(payload), secret)` deve produzir uma assinatura `sha256=<hex>` que pode ser verificada recalculando o HMAC com o mesmo secret e body. Além disso, alterar qualquer byte do payload ou do secret deve produzir uma assinatura diferente.

**Valida: Requisito 4.5**

### Propriedade 10: Deduplicação por telefone (merge)

*Para qualquer* número de telefone e companyId, se já existe um contato com esse número, criar um novo contato com o mesmo número deve atualizar o registro existente ao invés de criar um duplicado. O número total de contatos com esse número na company deve permanecer 1.

**Valida: Requisitos 5.1, 5.3**

### Propriedade 11: Conflito por CPF com telefone diferente

*Para qualquer* CPF e companyId, se já existe um contato com esse CPF e um número de telefone diferente é fornecido, o sistema deve sinalizar um conflito (emitir notificação) sem mesclar automaticamente os registros. Ambos os registros devem permanecer intactos.

**Valida: Requisito 5.4**

### Propriedade 12: Merge preserva histórico de tickets

*Para qualquer* operação de merge de contatos por telefone, todos os tickets associados ao registro original devem permanecer associados ao contato resultante. O número de tickets não deve diminuir.

**Valida: Requisito 5.6**

### Propriedade 13: API de KPIs — contagem por bairro

*Para qualquer* conjunto de contatos com bairros definidos em uma company, o endpoint de contagem por bairro deve retornar a soma correta para cada bairro, e a soma de todas as contagens deve ser igual ao total de contatos com bairro preenchido.

**Valida: Requisito 7.1**

### Propriedade 14: API de KPIs — filtros retornam apenas registros correspondentes

*Para qualquer* combinação de filtros (neighborhood, tagIds, pipelineStageId), todos os contatos retornados pela API devem satisfazer todos os filtros aplicados. Nenhum contato que não satisfaça os filtros deve ser retornado.

**Valida: Requisitos 7.3, 7.4**

### Propriedade 15: API de KPIs — isolamento por company

*Para qualquer* requisição autenticada, todos os contatos retornados devem pertencer exclusivamente à company do usuário autenticado. Nenhum contato de outra company deve ser incluído nos resultados.

**Valida: Requisito 7.5**

### Propriedade 16: Embed — autenticação JWT

*Para qualquer* token JWT válido e não expirado passado como query param na rota `/embed/chat`, a autenticação deve ser bem-sucedida. Para qualquer token inválido ou expirado, a rota deve retornar erro de autenticação.

**Valida: Requisito 8.2**

### Propriedade 17: Embed — headers de segurança

*Para qualquer* requisição à rota `/embed/chat`, os headers de resposta devem conter `Content-Security-Policy` com `frame-ancestors` listando apenas as origens configuradas em `ALLOWED_EMBED_ORIGINS`. Origens não configuradas não devem aparecer.

**Valida: Requisito 8.3**

### Propriedade 18: Chamado CRUD round-trip

*Para qualquer* dados válidos de Chamado (title, description, category, priority, status, contactId, userId), criar o chamado via POST e depois lê-lo via GET deve retornar todos os campos idênticos. Atualizar via PUT e ler novamente deve refletir as alterações.

**Valida: Requisitos 9.1, 9.2**

### Propriedade 19: Chamado — filtros retornam apenas registros correspondentes

*Para qualquer* combinação de filtros (status, priority, category, userId), todos os chamados retornados pela listagem devem satisfazer todos os filtros aplicados.

**Valida: Requisito 9.4**

### Propriedade 20: Migration reversível

*Para qualquer* estado do banco de dados, executar a migration "up" seguida de "down" deve retornar o schema da tabela Contacts ao estado original (sem as novas colunas) e remover a tabela Chamados. Dados existentes na tabela Contacts devem ser preservados intactos após up e após down.

**Valida: Requisitos 9.7, 10.1, 10.3, 10.4**

### Propriedade 21: Clustering de marcadores no mapa

*Para qualquer* conjunto de mais de 100 contatos com coordenadas visíveis no viewport do mapa, o componente deve agrupar marcadores próximos em clusters ao invés de renderizar todos individualmente.

**Valida: Requisito 6.7**

### Propriedade 22: Cor do marcador corresponde ao estágio do pipeline

*Para qualquer* contato com uma Opportunity vinculada a um PipelineStage, a cor do marcador no mapa deve corresponder à cor definida no PipelineStage (`stage.color`).

**Valida: Requisito 6.2**

### Propriedade 23: Filtros do mapa

*Para qualquer* combinação de filtros (bairro, tags, estágio do pipeline) aplicada no mapa, apenas contatos que satisfazem todos os filtros devem ser exibidos como marcadores.

**Valida: Requisito 6.3**

## Tratamento de Erros

### Geocodificação

- **Falha na API ViaCEP ou Nominatim**: Log do erro com `logger.warn`, contato salvo normalmente sem coordenadas. Não bloqueia a resposta da API.
- **CEP não encontrado**: Log informativo, contato mantido sem coordenadas.
- **Timeout**: Timeout de 5s para cada chamada externa. Após timeout, segue sem coordenadas.

### Validação de Dados

- **CPF inválido**: Retorna erro 400 com mensagem "CPF inválido" via `AppError`.
- **CEP com formato inválido**: Retorna erro 400 com mensagem "CEP deve conter exatamente 8 dígitos numéricos".
- **worksForPolitician=true sem functionRole**: Retorna erro 400 com mensagem "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo".

### Consolidação de Identidade

- **Conflito CPF com telefone diferente**: Emite evento Socket.IO `company-{companyId}-contact-conflict` com dados dos dois registros. Não bloqueia a criação do novo contato.
- **Erro no merge**: Log do erro, operação de criação prossegue normalmente.

### Webhook Dispatch

- **Falha no envio**: Retry com backoff (0s, 1s, 5s) conforme infraestrutura existente. Após 3 tentativas, registra falha no `webhookDispatchLog`.
- **Timeout**: 10s por tentativa (comportamento existente mantido).

### Embedding

- **JWT inválido/expirado**: Retorna página HTML com mensagem de erro "Token de autenticação inválido ou expirado" (status 401).
- **Origem não autorizada**: Headers `frame-ancestors` bloqueiam o iframe. Navegador exibe erro de política de segurança.

### Chamados

- **Chamado não encontrado**: Retorna 404 via `AppError("Chamado não encontrado")`.
- **Contato ou usuário inválido**: Retorna 400 com mensagem descritiva.
- **Permissão negada (company diferente)**: Retorna 403 via `AppError("Não é possível alterar registros de outra empresa")`.

### Migrations

- **Coluna já existe**: Verificação com `describeTable` antes de `addColumn` (padrão existente). Se coluna já existe, pula silenciosamente.
- **Falha no rollback**: Cada `removeColumn` em bloco try/catch individual para não interromper o rollback de outras colunas.

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários e testes baseados em propriedades (PBT) para cobertura abrangente:

- **Testes unitários**: Exemplos específicos, edge cases e condições de erro
- **Testes de propriedade**: Propriedades universais verificadas com inputs gerados aleatoriamente

### Biblioteca de PBT

Utilizar **fast-check** (`fc`) para JavaScript/TypeScript — biblioteca madura, bem mantida, compatível com Jest (já configurado no projeto via `backend/jest.config.js`).

### Configuração

- Mínimo **100 iterações** por teste de propriedade
- Cada teste de propriedade deve referenciar a propriedade do design com um comentário tag:
  ```
  // Feature: integrasac-helpchat-fusion, Property N: <título>
  ```

### Testes Unitários

| Área | Testes |
|------|--------|
| CPF Validator | CPFs válidos conhecidos, CPFs com todos dígitos iguais, strings não-numéricas, strings com tamanho errado |
| CEP Validator | CEPs válidos (8 dígitos), CEPs com letras, CEPs curtos/longos |
| GeocodingService | Mock de ViaCEP retornando endereço, mock de Nominatim retornando coordenadas, falha de API, timeout |
| ContactController | Criação com campos novos, atualização parcial, validação de campos obrigatórios condicionais |
| ChamadoController | CRUD completo, filtros, permissões por company |
| Webhook Dispatch | Novos tipos de evento, payload com campos novos |
| Identity Consolidation | Merge por telefone, conflito por CPF, preservação de tickets |
| Embed Auth | JWT válido, JWT expirado, JWT malformado, origem não autorizada |
| Migration | Up/down em banco vazio, up/down em banco com dados |

### Testes de Propriedade (PBT)

Cada propriedade de corretude listada acima deve ser implementada como **um único teste de propriedade** usando fast-check:

| Propriedade | Gerador | Verificação |
|-------------|---------|-------------|
| 1: Round-trip campos Contact | `fc.record({cpf: fc.string(), rg: fc.string(), ...})` | Criar → Ler → Comparar todos os campos |
| 2: Validação CPF | `fc.stringOf(fc.constantFrom('0','1',...,'9'), {minLength:11, maxLength:11})` | `isValidCPF(s)` ↔ algoritmo módulo 11 |
| 3: Validação CEP | `fc.string()` | `isValidCEP(s)` ↔ exatamente 8 dígitos numéricos |
| 4: Formatação CPF round-trip | `fc.stringOf(fc.constantFrom('0',...,'9'), {minLength:11, maxLength:11})` | `stripCPF(formatCPF(s)) === s` |
| 5: worksForPolitician | `fc.record({worksForPolitician: fc.boolean(), functionRole: fc.option(fc.string())})` | Validação rejeita ↔ `works=true && !role` |
| 9: HMAC-SHA256 | `fc.tuple(fc.json(), fc.string())` | Verificar assinatura, alterar payload → assinatura diferente |
| 10: Dedup telefone | `fc.tuple(fc.string(), fc.nat())` | Após 2 creates com mesmo número → count === 1 |
| 11: Conflito CPF | `fc.tuple(fc.string(), fc.string(), fc.string())` | CPF igual + telefone diferente → conflito sinalizado |
| 13: Contagem por bairro | `fc.array(fc.record({neighborhood: fc.string()}))` | Soma das contagens === total de contatos com bairro |
| 14: Filtros KPI | `fc.record({neighborhood: fc.option(fc.string()), ...})` | Todos os resultados satisfazem filtros |
| 15: Isolamento company | `fc.tuple(fc.nat(), fc.nat())` | Resultados contêm apenas companyId do usuário |
| 18: Chamado round-trip | `fc.record({title: fc.string(), ...})` | Criar → Ler → Comparar |
| 19: Filtros Chamado | `fc.record({status: fc.constantFrom('aberto',...), ...})` | Todos os resultados satisfazem filtros |
| 20: Migration reversível | Executar up → verificar colunas → down → verificar ausência |
