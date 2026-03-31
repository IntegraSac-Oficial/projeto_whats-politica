# Design — Melhorias nas Camadas do Mapa Interativo

## Visão Geral

Este documento descreve o design técnico para as 7 melhorias no mapa interativo do HelpChat CRM Político. As mudanças abrangem backend (novos modelos, migrations, endpoints) e frontend (novas camadas MapLibre, componentes React, integração com APIs externas).

### Decisões de Design

1. **Turf.js para buffers geográficos** — já utilizado no projeto (zonas cegas), reutilizamos `@turf/buffer` para o raio de influência com geometria real.
2. **MapLibre fill/line layers** — substituem marcadores DOM para o raio de influência, melhorando performance com muitos contatos.
3. **OSRM público** — API gratuita para roteamento, com fallback para linha reta em caso de erro.
4. **Campo `category` nullable na Tag** — permite migração gradual sem quebrar dados existentes, com fallback por nome.
5. **ElectoralZone separado de ZoneGoal** — modelos distintos pois zonas eleitorais são definidas pelo TRE, enquanto ZoneGoal são metas internas.

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (React + MUI Berry)"]
        MAP["MapaInterativoPage"]
        LP["LayersPanel"]
        RP["RoutesPanel"]
        MAP --> LP
        MAP --> RP
    end

    subgraph MapLayers["Camadas MapLibre"]
        INF["Raio de Influência<br/>(fill/line layer + Turf buffer)"]
        ZE["Zonas Eleitorais<br/>(fill/line/symbol layers)"]
        CE["Comparativo Eleitoral<br/>(circle layer)"]
        RT["Rotas<br/>(line layer + OSRM)"]
    end

    subgraph Backend["Backend (Node.js + Express + Sequelize)"]
        GKC["GeoKPIController"]
        EZM["ElectoralZone Model"]
        ERM["ElectoralResult Model"]
        TM["Tag Model (+ category)"]
    end

    subgraph External["APIs Externas"]
        OSRM["OSRM API<br/>router.project-osrm.org"]
    end

    subgraph DB["PostgreSQL"]
        EZT["ElectoralZones"]
        ERT["ElectoralResults"]
        TT["Tags (+ category)"]
    end

    MAP --> INF
    MAP --> ZE
    MAP --> CE
    MAP --> RT

    ZE -->|GET /electoral-zones| GKC
    CE -->|GET /electoral-results| GKC
    RT -->|GET route/v1/driving/| OSRM

    GKC --> EZM
    GKC --> ERM
    GKC --> TM

    EZM --> EZT
    ERM --> ERT
    TM --> TT

    ERM -.->|FK electoralZoneId| EZM
```

### Fluxo de Dados

1. **Raio de Influência**: Frontend filtra contatos Fidelizado/Conquistado → Turf.js `buffer(500m)` → GeoJSON FeatureCollection → MapLibre source/layers
2. **Zonas Eleitorais**: `GET /geo-kpis/electoral-zones` → GeoJSON polygons → MapLibre fill/line/symbol layers com cor por densidade
3. **Comparativo Eleitoral**: `GET /geo-kpis/electoral-results` → centroide de cada zona (Turf.js `centroid`) → MapLibre circle layer com raio proporcional
4. **Tags com categoria**: `GET /tags/list` retorna `category` → frontend usa `category` para filtrar, com fallback por `name`
5. **Rotas**: Usuário seleciona waypoints → `OSRM route API` → polyline decodificada → MapLibre line layer

## Componentes e Interfaces

### Backend — Novos Endpoints

#### Zonas Eleitorais (CRUD)

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/geo-kpis/electoral-zones` | Criar zona eleitoral |
| `GET` | `/geo-kpis/electoral-zones` | Listar zonas da empresa com contagem de contatos |
| `PUT` | `/geo-kpis/electoral-zones/:id` | Atualizar zona eleitoral |
| `DELETE` | `/geo-kpis/electoral-zones/:id` | Remover zona eleitoral |

#### Resultados Eleitorais

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/geo-kpis/electoral-results/import` | Importação em lote |
| `GET` | `/geo-kpis/electoral-results` | Listar resultados agrupados por zona (filtro `?year=`) |
| `DELETE` | `/geo-kpis/electoral-results/:id` | Remover resultado individual |

### Backend — Interfaces TypeScript

```typescript
// POST /geo-kpis/electoral-zones — Request Body
interface CreateElectoralZoneDTO {
  zoneName: string;           // obrigatório
  zoneNumber?: number;
  polygon: GeoJSON.Polygon;   // obrigatório, formato GeoJSON
  sectionCount?: number;
}

// GET /geo-kpis/electoral-zones — Response Item
interface ElectoralZoneResponse {
  id: number;
  companyId: number;
  zoneName: string;
  zoneNumber: number | null;
  polygon: GeoJSON.Polygon;
  sectionCount: number;
  contactCount: number;        // contagem de contatos com zonaEleitoral correspondente
  createdAt: string;
  updatedAt: string;
}

// POST /geo-kpis/electoral-results/import — Request Body
interface ImportElectoralResultsDTO {
  results: Array<{
    electoralZoneId: number;
    candidateName: string;
    partyName: string;
    votes: number;
    totalVotes: number;
    year: number;
  }>;
}

// POST /geo-kpis/electoral-results/import — Response
interface ImportResultResponse {
  imported: number;
  ignored: number;
  errors: string[];
}

// GET /geo-kpis/electoral-results — Response Item
interface ElectoralResultGrouped {
  zoneId: number;
  zoneName: string;
  polygon: GeoJSON.Polygon;
  year: number;
  candidates: Array<{
    id: number;
    candidateName: string;
    partyName: string;
    votes: number;
    totalVotes: number;
    percentage: number;        // votes / totalVotes * 100
  }>;
}
```

### Frontend — Componentes Modificados/Novos

| Componente | Tipo | Descrição |
|------------|------|-----------|
| `MapaInterativoPage` | Modificado | Adiciona lógica para camadas de influência (fill layer), zonas eleitorais, comparativo e rotas |
| `LayersPanel` | Modificado | Adiciona entrada "Rotas" no `LAYER_DEFINITIONS` |
| `RoutesPanel` | Novo | Painel flutuante que exibe waypoints selecionados, distância total (km) e tempo estimado (min) |
| `useMapRoutes` | Novo (hook) | Gerencia estado de waypoints, chamada OSRM, decodificação de polyline |
| `useMapLayers` | Novo (hook) | Encapsula lógica de criação/remoção de sources e layers do MapLibre |

### Frontend — Integração OSRM

```typescript
// Chamada à API OSRM
const coordinates = waypoints.map(w => `${w.lng},${w.lat}`).join(';');
const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;

// Response relevante
interface OSRMResponse {
  routes: Array<{
    geometry: GeoJSON.LineString;
    distance: number;  // metros
    duration: number;  // segundos
  }>;
}
```

## Modelos de Dados

### ElectoralZone (novo modelo)

```typescript
@Table({ tableName: "ElectoralZones" })
class ElectoralZone extends Model<ElectoralZone> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @AllowNull(false)
  @Column
  zoneName: string;

  @AllowNull(true)
  @Column
  zoneNumber: number;

  @AllowNull(false)
  @Column(DataType.JSONB)
  polygon: object;  // GeoJSON Polygon

  @AllowNull(true)
  @Default(0)
  @Column
  sectionCount: number;

  @HasMany(() => ElectoralResult)
  results: ElectoralResult[];

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### ElectoralResult (novo modelo)

```typescript
@Table({ tableName: "ElectoralResults" })
class ElectoralResult extends Model<ElectoralResult> {
  @PrimaryKey
  @AutoIncrement
  @Column
  id: number;

  @ForeignKey(() => Company)
  @AllowNull(false)
  @Column
  companyId: number;

  @BelongsTo(() => Company)
  company: Company;

  @ForeignKey(() => ElectoralZone)
  @AllowNull(false)
  @Column
  electoralZoneId: number;

  @BelongsTo(() => ElectoralZone)
  electoralZone: ElectoralZone;

  @AllowNull(false)
  @Column
  candidateName: string;

  @AllowNull(false)
  @Column
  partyName: string;

  @AllowNull(false)
  @Column
  votes: number;

  @AllowNull(false)
  @Column
  totalVotes: number;

  @AllowNull(false)
  @Column
  year: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### Tag (campo adicionado)

```typescript
// Adição ao modelo Tag existente:
@AllowNull(true)
@Default(null)
@Column
category: string;  // "atendimento", "evento", "proposicao", "urgente", etc.
```

### Migrations

| Migration | Tabela | Operação |
|-----------|--------|----------|
| `20260420000001-create-electoral-zones.ts` | `ElectoralZones` | CREATE TABLE |
| `20260420000002-create-electoral-results.ts` | `ElectoralResults` | CREATE TABLE com FK para ElectoralZones |
| `20260420000003-add-category-to-tags.ts` | `Tags` | ADD COLUMN `category` VARCHAR nullable |

### Diagrama ER

```mermaid
erDiagram
    Company ||--o{ ElectoralZone : has
    Company ||--o{ ElectoralResult : has
    Company ||--o{ Tag : has
    Company ||--o{ Contact : has
    ElectoralZone ||--o{ ElectoralResult : has

    ElectoralZone {
        int id PK
        int companyId FK
        string zoneName
        int zoneNumber
        jsonb polygon
        int sectionCount
        datetime createdAt
        datetime updatedAt
    }

    ElectoralResult {
        int id PK
        int companyId FK
        int electoralZoneId FK
        string candidateName
        string partyName
        int votes
        int totalVotes
        int year
        datetime createdAt
        datetime updatedAt
    }

    Tag {
        int id PK
        int companyId FK
        string name
        string color
        string category
        int kanban
    }

    Contact {
        int id PK
        int companyId FK
        string name
        decimal latitude
        decimal longitude
        string zonaEleitoral
        string secaoEleitoral
    }
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Geração de buffers de influência

*Para qualquer* conjunto de contatos com coordenadas válidas e estágios de pipeline variados, a função de geração de GeoJSON de influência deve produzir exatamente um polígono de buffer para cada contato nos estágios "Fidelizado" ou "Conquistado", e zero polígonos para contatos em outros estágios.

**Valida: Requisitos 1.1**

### Propriedade 2: Round-trip de criação de zona eleitoral

*Para qualquer* zona eleitoral com `zoneName` e `polygon` válidos (GeoJSON Polygon), criar via POST e buscar via GET deve retornar um registro com os mesmos valores de `zoneName`, `zoneNumber`, `polygon` e `sectionCount` fornecidos na criação.

**Valida: Requisitos 2.2, 2.3**

### Propriedade 3: Validação de campos obrigatórios de zona eleitoral

*Para qualquer* payload de criação de zona eleitoral que não contenha `zoneName` ou não contenha `polygon`, o endpoint POST deve retornar status 400 e a zona não deve ser persistida.

**Valida: Requisitos 2.4**

### Propriedade 4: Isolamento de empresa para zonas eleitorais

*Para qualquer* par de empresas A e B, as zonas eleitorais criadas pela empresa A não devem aparecer na listagem da empresa B, e uma tentativa de deletar uma zona da empresa A por um usuário da empresa B deve retornar status 404.

**Valida: Requisitos 2.5, 2.6**

### Propriedade 5: Dados de renderização de zonas eleitorais

*Para qualquer* zona eleitoral com polígono e contagem de contatos, a função de mapeamento de densidade para cor deve retornar verde para alta densidade, amarelo para média e vermelho para baixa, e o rótulo gerado deve conter o nome da zona e o número de contatos.

**Valida: Requisitos 3.2, 3.3**

### Propriedade 6: Round-trip de importação em lote de resultados eleitorais

*Para qualquer* array de resultados eleitorais com `electoralZoneId` válidos, a importação em lote seguida de consulta via GET deve retornar todos os registros importados com os mesmos valores de `candidateName`, `partyName`, `votes`, `totalVotes` e `year`.

**Valida: Requisitos 4.1, 4.2**

### Propriedade 7: Importação parcial com registros inválidos

*Para qualquer* array misto de resultados eleitorais onde alguns possuem `electoralZoneId` válido e outros inválido, a soma de `imported + ignored` no response deve ser igual ao tamanho total do array de entrada, e apenas os registros com `electoralZoneId` válido devem ser persistidos.

**Valida: Requisitos 4.3**

### Propriedade 8: Cálculo de percentual de votos

*Para qualquer* resultado eleitoral com `votes > 0` e `totalVotes > 0`, o percentual retornado pelo endpoint GET deve ser igual a `(votes / totalVotes) * 100`, com precisão de até 2 casas decimais.

**Valida: Requisitos 4.4**

### Propriedade 9: Filtro por ano de resultados eleitorais

*Para qualquer* conjunto de resultados eleitorais com anos variados, ao consultar com o parâmetro `?year=X`, todos os resultados retornados devem ter `year === X` e nenhum resultado de outro ano deve estar presente.

**Valida: Requisitos 4.5**

### Propriedade 10: Escala de raio proporcional ao total de votos

*Para qualquer* valor de `totalVotes`, a função de escala de raio deve retornar um valor entre 10px e 40px (inclusive), e para `totalVotes` maiores o raio deve ser maior ou igual ao raio de `totalVotes` menores (monotonicamente não-decrescente).

**Valida: Requisitos 5.2**

### Propriedade 11: Mapeamento de cor por percentual eleitoral

*Para qualquer* percentual de votos entre 0 e 100, a função de mapeamento de cor deve retornar: verde para ≥60%, azul para 40-59%, amarelo para 25-39% e vermelho para <25%.

**Valida: Requisitos 5.3**

### Propriedade 12: Round-trip de categoria de tag

*Para qualquer* tag criada com um valor de `category` (incluindo null), ao buscar a tag via listagem, o campo `category` retornado deve ser idêntico ao valor persistido.

**Valida: Requisitos 6.1, 6.3, 6.4**

### Propriedade 13: Filtro de contatos por categoria de tag com fallback

*Para qualquer* contato com tags, a função de filtro por tipo (atendimento/evento/proposição/urgente) deve: (a) usar `tag.category` quando presente e não-vazio, e (b) usar `tag.name.toLowerCase().includes(...)` quando `category` é null ou vazio. O resultado deve ser o mesmo independentemente de a lógica ser aplicada para camadas do mapa ou para cálculo de KPIs.

**Valida: Requisitos 6.5, 6.6, 6.7**

### Propriedade 14: Construção de URL OSRM a partir de waypoints

*Para qualquer* lista de 2 ou mais waypoints com coordenadas válidas (latitude entre -90 e 90, longitude entre -180 e 180), a URL construída para a API OSRM deve conter todas as coordenadas no formato `lng,lat` separadas por `;`, e a remoção de um waypoint da lista deve produzir uma URL com uma coordenada a menos.

**Valida: Requisitos 7.3, 7.7**

### Propriedade 15: Fallback de linha reta entre waypoints

*Para qualquer* lista de 2 ou mais waypoints, quando a API OSRM falha, a geometria de fallback gerada deve ser um GeoJSON LineString com exatamente o mesmo número de coordenadas que waypoints, na mesma ordem.

**Valida: Requisitos 7.5**

## Tratamento de Erros

| Cenário | Comportamento |
|---------|---------------|
| POST `/electoral-zones` sem `zoneName` ou `polygon` | Retorna 400 com mensagem descritiva |
| DELETE `/electoral-zones/:id` de outra empresa | Retorna 404 |
| POST `/electoral-results/import` com `electoralZoneId` inválido | Ignora registro, continua processando, retorna resumo |
| GET `/electoral-results` sem dados | Retorna array vazio |
| API OSRM indisponível ou erro de rede | Frontend exibe snackbar de erro + desenha linha reta como fallback |
| Contato sem coordenadas | Ignorado em todas as camadas geoespaciais |
| Tag sem `category` | Fallback para correspondência por `name` |
| Polygon GeoJSON malformado na zona eleitoral | Retorna 400 na criação; ignora na renderização |

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários (exemplos específicos) com testes baseados em propriedades (verificação universal):

- **Testes unitários**: Casos específicos, edge cases, condições de erro
- **Testes de propriedade**: Propriedades universais verificadas com inputs gerados aleatoriamente

### Biblioteca de Property-Based Testing

- **Backend**: [fast-check](https://github.com/dubzzz/fast-check) para TypeScript/Node.js
- **Frontend**: [fast-check](https://github.com/dubzzz/fast-check) com Vitest ou Jest

### Configuração

- Mínimo de **100 iterações** por teste de propriedade
- Cada teste de propriedade deve referenciar a propriedade do design com tag no formato:
  `Feature: map-layers-enhancement, Property {N}: {título}`

### Testes Unitários (exemplos e edge cases)

| Teste | Tipo | Cobertura |
|-------|------|-----------|
| Raio de influência com cores corretas | Exemplo | Req 1.4 |
| Raio padrão de 500m | Exemplo | Req 1.2 |
| Zona eleitoral sem polígono retorna 400 | Exemplo | Req 2.4 |
| Mensagem informativa quando não há zonas | Exemplo | Req 3.5 |
| Mensagem informativa quando não há resultados eleitorais | Exemplo | Req 5.6 |
| Opção "Rotas" aparece no painel de camadas | Exemplo | Req 7.1 |
| Conversão metros→km e segundos→minutos | Exemplo | Req 7.4 |
| DELETE de resultado eleitoral individual | Exemplo | Req 4.6 |

### Testes de Propriedade

| Propriedade | Teste | Iterações |
|-------------|-------|-----------|
| P1: Geração de buffers | Gerar contatos aleatórios com estágios variados, verificar contagem de features | 100 |
| P2: Round-trip zona eleitoral | Gerar zonas com dados aleatórios, criar e buscar | 100 |
| P3: Validação campos obrigatórios | Gerar payloads com campos faltantes aleatórios | 100 |
| P4: Isolamento de empresa | Gerar pares de empresas com zonas, verificar isolamento | 100 |
| P5: Dados de renderização | Gerar zonas com densidades variadas, verificar cor e rótulo | 100 |
| P6: Round-trip importação em lote | Gerar arrays de resultados válidos, importar e consultar | 100 |
| P7: Importação parcial | Gerar arrays mistos válidos/inválidos, verificar contagens | 100 |
| P8: Cálculo de percentual | Gerar votes e totalVotes aleatórios, verificar fórmula | 100 |
| P9: Filtro por ano | Gerar resultados com anos variados, filtrar e verificar | 100 |
| P10: Escala de raio | Gerar totalVotes aleatórios, verificar range e monotonia | 100 |
| P11: Cor por percentual | Gerar percentuais aleatórios 0-100, verificar mapeamento | 100 |
| P12: Round-trip categoria tag | Gerar tags com categorias variadas (incluindo null), criar e buscar | 100 |
| P13: Filtro com fallback | Gerar contatos com tags com/sem category, verificar filtro | 100 |
| P14: URL OSRM | Gerar listas de waypoints, verificar formato da URL | 100 |
| P15: Fallback linha reta | Gerar waypoints, verificar LineString gerado | 100 |
