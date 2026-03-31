# Design — Área de Atuação Política

## Visão Geral

Este design descreve a implementação do sistema de "Área de Atuação Política", que permite a cada empresa (político) do CRM configurar seu cargo político e área geográfica de atuação. A partir dessa configuração, todos os endpoints do `GeoKPIController`, visualizações do mapa interativo e KPIs são automaticamente filtrados pelo escopo geográfico definido.

A solução se divide em 4 camadas:

1. **Persistência**: Novos campos no modelo `CompaniesSettings` + migration Sequelize
2. **Backend — Serviço e Middleware**: `GeoScopeService` para carregar/validar a configuração e um middleware que injeta o escopo geográfico no `req`
3. **Backend — Controller**: Modificações no `GeoKPIController` para aplicar filtros geográficos automaticamente + novo endpoint de configuração
4. **Frontend**: Atualização das páginas `mapa-config` (formulário de cargo + área) e `mapa-interativo` (auto-centralização + contorno de boundary)

### Decisões de Design

- **Campos diretos no `CompaniesSettings`** em vez de tabela separada: a configuração é 1:1 com a empresa e os campos são poucos (4). Isso evita JOINs desnecessários e mantém consistência com o padrão existente do projeto.
- **Middleware de escopo geográfico** em vez de lógica duplicada em cada endpoint: centraliza a lógica de filtragem e garante que novos endpoints herdem o comportamento automaticamente.
- **API IBGE para boundaries** (contornos de municípios/estados): API pública, gratuita e oficial do governo brasileiro. Retorna GeoJSON pronto para uso com MapLibre GL.
- **Validação no backend e frontend**: validação dupla para UX responsiva e segurança.

## Arquitetura

```mermaid
flowchart TD
    subgraph Frontend
        MC[mapa-config page]
        MI[mapa-interativo page]
    end

    subgraph Backend
        MW[geoScope middleware]
        GC[GeoKPIController]
        GSS[GeoScopeService]
        AOS[AreaOfOperationController]
        CS[CompaniesSettings model]
        DB[(PostgreSQL)]
    end

    subgraph External
        IBGE[API IBGE - boundaries GeoJSON]
    end

    MC -->|PUT /api/area-of-operation| AOS
    MC -->|GET /api/area-of-operation| AOS
    AOS --> GSS
    GSS --> CS
    CS --> DB

    MI -->|GET /geo-kpis/*| MW
    MW --> GSS
    MW --> GC
    GC --> DB

    MI -->|fetch boundaries| IBGE
```

### Fluxo de Dados

1. O admin configura cargo + área na página `mapa-config` → `PUT /api/area-of-operation`
2. O `AreaOfOperationController` valida via `GeoScopeService` e persiste no `CompaniesSettings`
3. Em qualquer requisição aos endpoints `/geo-kpis/*`, o middleware `geoScope` carrega a configuração da empresa e injeta `req.geoScope` com as regras de filtragem
4. O `GeoKPIController` usa `req.geoScope` para adicionar cláusulas WHERE automáticas
5. O frontend `mapa-interativo` usa a configuração para auto-centralizar o mapa e buscar boundaries da API IBGE

## Componentes e Interfaces

### 1. Migration — `add-political-area-fields-to-CompaniesSettings`

Adiciona 4 campos à tabela `CompaniesSettings`:

```typescript
// Campos adicionados
politicalRole: DataTypes.STRING      // 'vereador' | 'prefeito' | 'deputado_estadual' | 'deputado_federal' | 'senador'
operationState: DataTypes.STRING     // UF (ex: 'SP', 'RJ')
operationCity: DataTypes.STRING      // Nome da cidade (nullable)
focusCities: DataTypes.JSONB         // Array de nomes de cidades (nullable)
```

Todos os campos são `allowNull: true` com default `null` para compatibilidade com empresas existentes (Requisito 10).

### 2. Modelo `CompaniesSettings` — Novos Campos

```typescript
// Adições ao modelo existente
@AllowNull(true)
@Column
politicalRole: string;

@AllowNull(true)
@Column
operationState: string;

@AllowNull(true)
@Column
operationCity: string;

@AllowNull(true)
@Column(DataType.JSONB)
focusCities: string[];
```

### 3. `GeoScopeService`

Serviço responsável por carregar, validar e interpretar a configuração de área de atuação.

```typescript
// backend/src/services/GeoScopeService/GeoScopeService.ts

interface GeoScope {
  configured: boolean;
  politicalRole: string | null;
  operationState: string | null;
  operationCity: string | null;
  focusCities: string[] | null;
  level: 'municipal' | 'state' | null;  // derivado do cargo
}

interface AreaOfOperationInput {
  politicalRole: string;
  operationState: string;
  operationCity?: string | null;
  focusCities?: string[] | null;
}

// Funções exportadas:
function getGeoScope(companyId: number): Promise<GeoScope>
function validateAreaOfOperation(input: AreaOfOperationInput): ValidationResult
function applyGeoScopeToWhere(geoScope: GeoScope, where: any, focusOnly?: boolean): any
```

**Regras de nível por cargo:**
| Cargo | Nível | Estado | Cidade | Cidades de Foco |
|-------|-------|--------|--------|-----------------|
| `vereador` | municipal | obrigatório | obrigatória | — |
| `prefeito` | municipal | obrigatório | obrigatória | — |
| `deputado_estadual` | state | obrigatório | — | opcional |
| `deputado_federal` | state | obrigatório | — | opcional |
| `senador` | state | obrigatório | — | ignorado |

**Validação (`validateAreaOfOperation`):**
- `politicalRole` deve ser um dos 5 valores válidos
- `operationState` deve ser uma UF válida do Brasil (array de 27 UFs)
- Se cargo é `vereador` ou `prefeito`, `operationCity` é obrigatória
- Se cargo é `senador`, `focusCities` é ignorado (setado como null)
- Cada cidade em `focusCities` deve pertencer ao estado selecionado (validação via API IBGE ou lista local)

**`applyGeoScopeToWhere`:**
- Se `geoScope.configured === false`, retorna o `where` sem alteração (Requisito 10.1)
- Se `level === 'municipal'`, adiciona `{ state: operationState, city: operationCity }`
- Se `level === 'state'`, adiciona `{ state: operationState }`
- Se `focusOnly === true` e `focusCities` existe, adiciona `{ city: { [Op.in]: focusCities } }`

### 4. Middleware `geoScope`

```typescript
// backend/src/middleware/geoScope.ts
import { getGeoScope } from "../services/GeoScopeService/GeoScopeService";

// Middleware que carrega o escopo geográfico e injeta em req.geoScope
// Deve ser aplicado APÓS isAuth (precisa de req.user.companyId)
async function geoScope(req, res, next) {
  req.geoScope = await getGeoScope(req.user.companyId);
  next();
}
```

### 5. `AreaOfOperationController`

Novo controller para CRUD da configuração de área de atuação.

```typescript
// backend/src/controllers/AreaOfOperationController.ts

// GET /api/area-of-operation — retorna configuração atual
export async function show(req, res): Promise<Response>

// PUT /api/area-of-operation — salva/atualiza configuração
// Body: { politicalRole, operationState, operationCity?, focusCities? }
export async function update(req, res): Promise<Response>
```

### 6. Modificações no `GeoKPIController`

Todos os endpoints existentes serão modificados para usar `req.geoScope`:

- `byNeighborhood`: adiciona filtro de estado/cidade ao `where`
- `mapContacts`: adiciona filtro de estado/cidade ao `where`
- `filterOptions`: restringe estados/cidades/bairros ao escopo
- `zoneGoals`: filtra contatos conquistados pelo escopo geográfico
- `listElectoralZones`: já filtrado por `companyId` (sem alteração necessária)
- `listElectoralResults`: já filtrado por `companyId` (sem alteração necessária)

O middleware `geoScope` será adicionado às rotas em `geoKPIRoutes.ts`.

### 7. Rotas

```typescript
// Novas rotas em geoKPIRoutes.ts ou arquivo separado
router.get("/api/area-of-operation", isAuth, AreaOfOperationController.show);
router.put("/api/area-of-operation", isAuth, AreaOfOperationController.update);

// Rotas existentes — adicionar middleware geoScope
geoKPIRoutes.get("/geo-kpis/by-neighborhood", isAuth, geoScope, GeoKPIController.byNeighborhood);
geoKPIRoutes.get("/geo-kpis/map-contacts", isAuth, geoScope, GeoKPIController.mapContacts);
geoKPIRoutes.get("/geo-kpis/filter-options", isAuth, geoScope, GeoKPIController.filterOptions);
geoKPIRoutes.get("/geo-kpis/zone-goals", isAuth, geoScope, GeoKPIController.zoneGoals);
```

### 8. Frontend — `mapa-config` (Configuração de Área)

Modificações na página existente `frontend-berry/src/views/helpchat/mapa-config/index.jsx`:

**Novo bloco de UI (antes das camadas):**
- Seletor de Cargo Político (radio group ou select com 5 opções)
- Seletor de Estado (dropdown com 27 UFs — já existe `ESTADOS` array)
- Seletor de Cidade (dropdown, visível apenas para vereador/prefeito — carregado via API IBGE por UF)
- Seletor múltiplo de Cidades de Foco (Autocomplete, visível apenas para deputado_estadual/deputado_federal)
- Botão Salvar com validação e confirmação ao alterar cargo

**Fluxo:**
1. Ao carregar a página, `GET /api/area-of-operation` para preencher o estado atual
2. Ao selecionar cargo, exibir campos dinâmicos conforme regras
3. Ao selecionar estado, carregar cidades via `https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF}/municipios`
4. Ao salvar, `PUT /api/area-of-operation` com validação frontend
5. Se cargo alterado, exibir dialog de confirmação (Requisito 1.4)
6. Após salvar com sucesso, redirecionar para `mapa-interativo`

### 9. Frontend — `mapa-interativo` (Auto-centralização + Boundaries)

Modificações na página existente `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`:

**Auto-centralização (Requisito 5):**
- Ao carregar, buscar configuração via `GET /api/area-of-operation`
- Se nível municipal: centralizar na cidade com zoom ~12
- Se nível estadual: centralizar no estado com zoom ~7
- Se não configurado: manter `DEFAULT_CENTER` e `DEFAULT_ZOOM` atuais (Brasil, zoom 5)

**Coordenadas de centralização:**
- Usar lookup table local com coordenadas centrais de cada UF
- Para cidades: usar API IBGE para obter coordenadas ou Nominatim

**Boundaries (Requisito 6):**
- Buscar GeoJSON de contorno via API IBGE:
  - Município: `https://servicodados.ibge.gov.br/api/v3/malhas/municipios/{codIBGE}?formato=application/vnd.geo+json`
  - Estado: `https://servicodados.ibge.gov.br/api/v3/malhas/estados/{UF}?formato=application/vnd.geo+json`
- Adicionar como source + layer no MapLibre GL (polígono com fill semi-transparente + stroke)
- Cidades de foco: boundaries com cor diferenciada (ex: laranja vs azul do estado)

### 10. Integração com API IBGE

**Endpoints utilizados:**
| Finalidade | URL | Formato |
|-----------|-----|---------|
| Listar municípios por UF | `GET /api/v1/localidades/estados/{UF}/municipios` | JSON |
| Malha do município | `GET /api/v3/malhas/municipios/{codIBGE}?formato=application/vnd.geo+json` | GeoJSON |
| Malha do estado | `GET /api/v3/malhas/estados/{UF}?formato=application/vnd.geo+json` | GeoJSON |

**Cache:** Os boundaries GeoJSON devem ser cacheados no frontend (sessionStorage ou state) para evitar requisições repetidas durante a sessão.

## Modelos de Dados

### CompaniesSettings — Campos Adicionados

```
CompaniesSettings
├── ... (campos existentes)
├── politicalRole: STRING (nullable)
│   └── enum: 'vereador' | 'prefeito' | 'deputado_estadual' | 'deputado_federal' | 'senador'
├── operationState: STRING (nullable)
│   └── UF válida: 'AC'..'TO' (27 valores)
├── operationCity: STRING (nullable)
│   └── Nome do município (ex: 'São Paulo')
└── focusCities: JSONB (nullable)
    └── Array de nomes de municípios (ex: ['Campinas', 'Santos'])
```

### GeoScope — Objeto de Contexto (runtime)

```typescript
interface GeoScope {
  configured: boolean;        // true se politicalRole está definido
  politicalRole: string | null;
  operationState: string | null;
  operationCity: string | null;
  focusCities: string[] | null;
  level: 'municipal' | 'state' | null;
}
```

### Extensão de `req` (Express)

```typescript
declare global {
  namespace Express {
    interface Request {
      geoScope?: GeoScope;
    }
  }
}
```

### Diagrama ER (campos relevantes)

```mermaid
erDiagram
    Company ||--|| CompaniesSettings : has
    Company ||--o{ Contact : has
    Company ||--o{ ElectoralZone : has
    Company ||--o{ ZoneGoal : has

    CompaniesSettings {
        int id PK
        int companyId FK
        string politicalRole
        string operationState
        string operationCity
        jsonb focusCities
    }

    Contact {
        int id PK
        int companyId FK
        string city
        string state
        string neighborhood
        decimal latitude
        decimal longitude
    }
```

### Mapeamento Cargo → Nível

```typescript
const ROLE_LEVEL_MAP: Record<string, 'municipal' | 'state'> = {
  vereador: 'municipal',
  prefeito: 'municipal',
  deputado_estadual: 'state',
  deputado_federal: 'state',
  senador: 'state'
};
```

### UFs Válidas

```typescript
const VALID_UFS = [
  'AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT',
  'PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'
];
```

## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Validação de cargo político aceita apenas valores válidos

*Para qualquer* string de entrada como `politicalRole`, a função `validateAreaOfOperation` deve aceitar apenas os 5 valores válidos (`vereador`, `prefeito`, `deputado_estadual`, `deputado_federal`, `senador`) e rejeitar qualquer outro valor.

**Valida: Requisitos 1.1, 3.3**

### Propriedade 2: Cargos municipais exigem cidade

*Para qualquer* entrada com `politicalRole` igual a `vereador` ou `prefeito`, a função `validateAreaOfOperation` deve rejeitar a configuração se `operationCity` estiver ausente ou vazia, e aceitar se `operationCity` for uma string não-vazia junto com um `operationState` válido.

**Valida: Requisitos 2.1, 2.2, 3.1**

### Propriedade 3: Cargos estaduais aceitam focusCities opcionalmente

*Para qualquer* entrada com `politicalRole` igual a `deputado_estadual` ou `deputado_federal`, a função `validateAreaOfOperation` deve aceitar a configuração com ou sem `focusCities`, desde que `operationState` seja uma UF válida. Para `senador`, `focusCities` deve ser ignorado (setado como null no resultado).

**Valida: Requisitos 2.3, 2.4, 2.5, 3.2**

### Propriedade 4: Round-trip de persistência da configuração

*Para qualquer* configuração válida de área de atuação (politicalRole + operationState + operationCity + focusCities), salvar via `PUT /api/area-of-operation` e depois ler via `GET /api/area-of-operation` deve retornar exatamente os mesmos valores salvos.

**Valida: Requisitos 1.2, 2.6**

### Propriedade 5: Senador ignora cidades de foco

*Para qualquer* array de `focusCities` fornecido junto com `politicalRole = senador`, após salvar a configuração, o valor persistido de `focusCities` deve ser `null`.

**Valida: Requisito 3.2**

### Propriedade 6: Filtro geográfico retorna apenas contatos dentro do escopo

*Para qualquer* conjunto de contatos com cidades e estados variados, e *para qualquer* `GeoScope` configurado, a função `applyGeoScopeToWhere` deve produzir um filtro que, quando aplicado, retorna apenas contatos cujo estado (e cidade, se nível municipal) correspondam à área de atuação configurada.

**Valida: Requisitos 4.1, 4.2, 4.5, 4.6**

### Propriedade 7: Filtro de cidades de foco restringe corretamente

*Para qualquer* conjunto de contatos e *para qualquer* lista de `focusCities`, quando o filtro de foco está ativo, `applyGeoScopeToWhere` com `focusOnly=true` deve retornar apenas contatos cujas cidades estejam na lista de `focusCities`.

**Valida: Requisito 4.3**

### Propriedade 8: Filter-options respeita o escopo geográfico

*Para qualquer* `GeoScope` configurado, o endpoint `/geo-kpis/filter-options` deve retornar apenas estados, cidades e bairros que existam dentro do escopo geográfico da empresa. Nenhum valor fora do escopo deve aparecer nas opções.

**Valida: Requisito 4.4**

### Propriedade 9: Sem configuração, sem filtro geográfico

*Para qualquer* empresa sem `politicalRole` configurado (null), a função `applyGeoScopeToWhere` deve retornar o objeto `where` sem nenhuma alteração, preservando o comportamento atual do sistema.

**Valida: Requisito 10.1**

### Propriedade 10: Centralização do mapa corresponde ao nível do escopo

*Para qualquer* `GeoScope` configurado, a função que computa centro e zoom do mapa deve retornar coordenadas da cidade com zoom municipal (~12) para nível `municipal`, e coordenadas do estado com zoom estadual (~7) para nível `state`.

**Valida: Requisitos 5.1, 5.2**

### Propriedade 11: Campos visíveis correspondem ao cargo selecionado

*Para qualquer* cargo político válido, a função que determina os campos visíveis no formulário deve retornar: estado + cidade obrigatórios para cargos municipais; estado obrigatório + focusCities opcional para deputados; apenas estado obrigatório para senador.

**Valida: Requisitos 8.2, 8.3, 8.4, 8.5**

### Propriedade 12: Zone-goals filtra contatos conquistados pelo escopo

*Para qualquer* `GeoScope` configurado e *para qualquer* conjunto de zone goals e contatos conquistados, o endpoint `/geo-kpis/zone-goals` deve contar apenas contatos conquistados que estejam dentro do escopo geográfico ao calcular o `conqueredContacts` de cada zona.

**Valida: Requisito 7.2**

## Tratamento de Erros

### Backend

| Cenário | Código HTTP | Resposta |
|---------|-------------|----------|
| `politicalRole` inválido | 400 | `{ error: "Cargo político inválido. Valores aceitos: vereador, prefeito, deputado_estadual, deputado_federal, senador" }` |
| `operationState` inválido (UF inexistente) | 400 | `{ error: "Estado inválido. Informe uma UF válida do Brasil" }` |
| Cargo municipal sem cidade | 400 | `{ error: "Cidade é obrigatória para o cargo selecionado" }` |
| Cidade de foco fora do estado | 400 | `{ error: "Cidade(s) de foco inválida(s): [nomes] não pertencem ao estado [UF]" }` |
| Empresa sem CompaniesSettings | 500 | `{ error: "Configurações da empresa não encontradas" }` |
| Falha na API IBGE (frontend) | — | Exibir toast de erro, usar cache se disponível, permitir retry |
| Middleware geoScope falha ao carregar | — | Log do erro, prosseguir sem filtro geográfico (fail-open para não bloquear o sistema) |

### Frontend

- Validação inline nos campos do formulário (mensagens de erro abaixo de cada campo)
- Dialog de confirmação ao alterar cargo político (com aviso de reset da área)
- Toast de sucesso/erro ao salvar configuração
- Loading state durante chamadas à API IBGE para carregar municípios
- Fallback para visão padrão do Brasil se boundaries não carregarem

### Migration

- A migration usa transação implícita do Sequelize CLI
- O método `down` remove os 4 campos adicionados, permitindo rollback seguro
- Campos com `allowNull: true` e `defaultValue: null` garantem que empresas existentes não são afetadas

## Estratégia de Testes

### Abordagem Dual: Testes Unitários + Testes Baseados em Propriedades

A estratégia combina testes unitários (exemplos específicos, edge cases) com testes baseados em propriedades (verificação universal via inputs gerados aleatoriamente). Ambos são complementares e necessários.

### Biblioteca de Property-Based Testing

- **Biblioteca**: `fast-check` (JavaScript/TypeScript)
- **Configuração**: Mínimo de 100 iterações por teste de propriedade
- **Tag**: Cada teste deve incluir um comentário referenciando a propriedade do design
- **Formato**: `// Feature: political-area-of-operation, Property {N}: {título}`

### Testes Unitários

Focam em exemplos concretos, edge cases e integrações:

1. **GeoScopeService — validateAreaOfOperation**
   - Exemplo: vereador + SP + São Paulo → aceito
   - Exemplo: vereador + SP + null → rejeitado
   - Exemplo: senador + SP + focusCities=['Campinas'] → aceito, focusCities=null
   - Edge case: string vazia como politicalRole → rejeitado
   - Edge case: UF com caixa errada ('sp' vs 'SP') → comportamento definido

2. **GeoScopeService — applyGeoScopeToWhere**
   - Exemplo: geoScope não configurado → where inalterado
   - Exemplo: geoScope municipal SP/São Paulo → where com state='SP', city='São Paulo'
   - Exemplo: geoScope estadual RJ → where com state='RJ'
   - Exemplo: focusOnly com focusCities → where com city IN (...)

3. **AreaOfOperationController**
   - Exemplo: PUT com dados válidos → 200 + dados persistidos
   - Exemplo: PUT com cargo inválido → 400
   - Exemplo: GET sem configuração → 200 + campos null

4. **GeoKPIController (com geoScope)**
   - Exemplo: map-contacts com escopo municipal → apenas contatos da cidade
   - Exemplo: filter-options com escopo estadual → apenas cidades do estado
   - Exemplo: by-neighborhood com escopo → apenas bairros do escopo

5. **Migration**
   - Exemplo: up adiciona 4 colunas com null default
   - Exemplo: down remove as 4 colunas

### Testes Baseados em Propriedades (fast-check)

Cada propriedade de corretude é implementada por um ÚNICO teste baseado em propriedades:

| Propriedade | Gerador | Verificação |
|-------------|---------|-------------|
| P1: Validação de cargo | `fc.string()` para roles aleatórios | Apenas 5 valores aceitos |
| P2: Municipal exige cidade | `fc.record({role: fc.constantFrom('vereador','prefeito'), state: validUF, city: fc.option(fc.string())})` | Rejeitado se city ausente |
| P3: Estadual + focusCities | `fc.record({role: fc.constantFrom('deputado_estadual','deputado_federal','senador'), state: validUF, focusCities: fc.option(fc.array(fc.string()))})` | Aceito com/sem focusCities; senador → focusCities=null |
| P4: Round-trip persistência | Configurações válidas geradas aleatoriamente | save → load = identidade |
| P5: Senador ignora foco | `fc.array(fc.string())` para focusCities | Após save, focusCities=null |
| P6: Filtro geográfico | Contatos com city/state aleatórios + geoScope | Apenas contatos no escopo retornados |
| P7: Filtro focusCities | Contatos + lista de focusCities | Apenas contatos nas cidades de foco |
| P8: Filter-options no escopo | Contatos variados + geoScope | Opções retornadas dentro do escopo |
| P9: Sem config = sem filtro | Contatos + geoScope.configured=false | Where inalterado |
| P10: Centralização do mapa | GeoScope com nível variado | Centro/zoom correspondem ao nível |
| P11: Campos visíveis por cargo | Cargo aleatório válido | Campos visíveis corretos |
| P12: Zone-goals no escopo | Contatos conquistados + geoScope | Contagem apenas dentro do escopo |
