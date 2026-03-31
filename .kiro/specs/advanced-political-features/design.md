# Design — Funcionalidades Políticas Avançadas

## Visão Geral

Este documento descreve o design técnico para 10 funcionalidades avançadas do HelpChat CRM Político. As melhorias abrangem cinco áreas: integração de dados socioeconômicos (IBGE), ferramentas de planejamento de campanha (simulador eleitoral, equipes de campo), análise comparativa e histórica (timeline de evolução, comparação eleitoral detalhada), inteligência de engajamento (sentimento por região, zonas esquecidas) e recursos avançados de visualização (clusterização dinâmica, mapas de caminhada em PDF).

### Decisões de Design

1. **API IBGE para dados socioeconômicos** — API pública e oficial do governo brasileiro, já utilizada no projeto para boundaries e municípios. Os dados de setores censitários serão cacheados no backend para evitar chamadas repetidas.
2. **Cálculo de déficit no backend** — O cruzamento entre atendimentos (Tickets com tags de infraestrutura) e dados externos é feito no backend para manter a lógica centralizada e reutilizável.
3. **Simulador eleitoral como cálculo frontend + endpoint backend** — O backend fornece a distribuição de contatos por bairro; o frontend calcula metas proporcionais em tempo real conforme o usuário ajusta o slider.
4. **Novo modelo FieldTrackingRecord** — Registros de campo são independentes de contatos e tickets, justificando um modelo separado com coordenadas GPS e timestamp.
5. **Timeline via snapshots agregados** — O endpoint retorna contagens mensais pré-agregadas em vez de todos os contatos, otimizando performance para bases grandes.
6. **Comparação eleitoral reutiliza ElectoralResult** — Não cria modelo novo; o endpoint de comparação faz queries sobre ElectoralResult com agrupamento por zona e candidato.
7. **Campo `sentiment` no Ticket** — Adicionado diretamente ao modelo existente (nullable) para permitir migração gradual sem quebrar dados.
8. **Clusterização nativa do MapLibre** — Usa `cluster: true` no GeoJSON source do MapLibre GL, evitando bibliotecas externas e garantindo performance com milhares de pontos.
9. **jsPDF + jsPDF-autotable para PDF** — Já disponíveis no projeto, evitando novas dependências.
10. **Todos os novos endpoints respeitam geoScope middleware** — Mantém consistência com o padrão existente de filtragem geográfica.

## Arquitetura

```mermaid
graph TB
    subgraph Frontend["Frontend (React 19 + MUI Berry)"]
        MAP["MapaInterativoPage"]
        LP["LayersPanel (camadas)"]
        SIM["SimuladorEleitoral"]
        TL["TimelineSlider"]
        CMP["ComparacaoEleitoral"]
        WM["WalkingMapDialog"]
        MAP --> LP
        MAP --> SIM
        MAP --> TL
        MAP --> CMP
        MAP --> WM
    end

    subgraph MapLayers["Novas Camadas MapLibre"]
        SE["Socioeconômico<br/>(fill layer + IBGE)"]
        DI["Déficit Infraestrutura<br/>(fill layer)"]
        FT["Equipes de Campo<br/>(line + heatmap layer)"]
        ST["Sentimento<br/>(fill layer por bairro)"]
        ZE2["Zonas Esquecidas<br/>(fill layer vermelho)"]
        CL["Clusters Dinâmicos<br/>(circle + symbol layer)"]
    end

    subgraph Backend["Backend (Node.js + Express + Sequelize)"]
        GKC["GeoKPIController<br/>(endpoints existentes + novos)"]
        GSS["GeoScopeService + middleware"]
        FTM["FieldTrackingRecord Model"]
        TK["Ticket Model (+ sentiment)"]
    end

    subgraph External["APIs Externas"]
        IBGE["API IBGE<br/>Setores Censitários + Malhas"]
    end

    subgraph DB["PostgreSQL"]
        FTT["FieldTrackingRecords"]
        TKT["Tickets (+ sentiment)"]
        CT["Contacts"]
        EZ["ElectoralZones"]
        ER["ElectoralResults"]
    end

    MAP --> SE & DI & FT & ST & ZE2 & CL

    SE -->|GET /socioeconomic-data| GKC
    DI -->|GET /infrastructure-deficit| GKC
    FT -->|GET /field-tracking| GKC
    SIM -->|GET /electoral-simulation| GKC
    TL -->|GET /contacts-timeline| GKC
    CMP -->|GET /electoral-comparison| GKC
    ST -->|GET /sentiment-by-region| GKC
    ZE2 -->|GET /forgotten-zones| GKC

    GKC --> GSS
    GKC --> FTM & TK & CT & EZ & ER
    GKC -->|cache/proxy| IBGE

    FTM --> FTT
    TK --> TKT
```

### Fluxo de Dados por Funcionalidade

1. **Socioeconômico**: Backend busca dados IBGE (cache local) → agrega por setor censitário → retorna GeoJSON → MapLibre fill layer com escala de cores IDH
2. **Déficit Infraestrutura**: Backend cruza contagem de Tickets com tags de infraestrutura por bairro + dados IBGE de saneamento → retorna polígonos com score de déficit
3. **Simulador Eleitoral**: Backend retorna contatos por bairro → frontend calcula meta proporcional com base em `targetVotes` e `seats` → MapLibre fill layer com cores de déficit
4. **Equipes de Campo**: POST registra posição GPS → GET retorna registros por período → frontend renderiza linhas por líder (line layer) ou heatmap de cobertura
5. **Timeline**: Backend agrega contatos por mês/ano → frontend renderiza slider → ao mover, filtra contatos por `createdAt <= mêsSelecionado`
6. **Comparação Eleitoral**: Backend consulta ElectoralResult por ano + candidatos → agrupa por zona com percentuais e diferenças → MapLibre fill layer colorido por vencedor
7. **Sentimento**: Backend agrega Tickets por sentimento e bairro (via Contact.neighborhood) → MapLibre fill layer verde/amarelo/vermelho
8. **Zonas Esquecidas**: Backend identifica bairros sem Tickets nem eventos nos últimos N dias → retorna lista → MapLibre fill layer vermelho semitransparente
9. **Clusterização**: Frontend configura source MapLibre com `cluster: true` → MapLibre agrupa automaticamente → circle + symbol layers para clusters
10. **Mapa de Caminhada**: Frontend seleciona área com MapboxDraw → filtra contatos com `booleanPointInPolygon` (Turf.js) → gera PDF com jsPDF + autotable

## Componentes e Interfaces

### Backend — Novos Endpoints

Todos os endpoints abaixo são protegidos por `isAuth` e `geoScope` middleware.

#### Dados Socioeconômicos

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/socioeconomic-data` | Retorna dados socioeconômicos agregados por setor censitário |

#### Déficit de Infraestrutura

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/infrastructure-deficit` | Retorna déficit de infraestrutura por bairro/região |

#### Simulador Eleitoral

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/electoral-simulation` | Retorna distribuição de contatos por bairro para simulação (`?targetVotes=&seats=`) |

#### Equipes de Campo

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/geo-kpis/field-tracking` | Registra posição GPS de líder de campo |
| `GET` | `/geo-kpis/field-tracking` | Lista registros de campo (`?startDate=&endDate=&userId=`) |

#### Timeline de Evolução

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/contacts-timeline` | Retorna snapshots mensais de contatos |

#### Comparação Eleitoral Detalhada

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/electoral-comparison` | Retorna comparação entre candidatos por zona (`?year=&candidateIds=`) |

#### Sentimento por Região

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/sentiment-by-region` | Retorna contagem de sentimentos por bairro |

#### Zonas Esquecidas

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/geo-kpis/forgotten-zones` | Retorna bairros sem atividade recente (`?days=60`) |

### Backend — Interfaces TypeScript

```typescript
// === Dados Socioeconômicos ===

// GET /geo-kpis/socioeconomic-data — Response Item
interface SocioeconomicDataResponse {
  sectors: Array<{
    sectorCode: string;          // código do setor censitário IBGE
    polygon: GeoJSON.Polygon;    // geometria do setor
    averageIncome: number;       // renda média em R$
    educationIndex: number;      // índice de escolaridade (0-1)
    estimatedPopulation: number; // população estimada
    idhScore: number;            // IDH calculado (0-1)
  }>;
}

// === Déficit de Infraestrutura ===

// GET /geo-kpis/infrastructure-deficit — Response Item
interface InfrastructureDeficitResponse {
  regions: Array<{
    neighborhood: string;
    city: string;
    state: string;
    polygon: GeoJSON.Polygon | null;  // null se boundary não disponível
    ticketCount: number;              // atendimentos com tags de infraestrutura
    deficitType: string[];            // ex: ['saneamento', 'pavimentação']
    infrastructureScore: number;      // 0-1 (0 = crítico, 1 = adequado)
    deficitLevel: 'critical' | 'moderate' | 'adequate';
  }>;
}

// === Simulador Eleitoral ===

// GET /geo-kpis/electoral-simulation?targetVotes=X&seats=Y — Response
interface ElectoralSimulationResponse {
  targetVotes: number;
  seats: number;
  quotient: number;                   // targetVotes / seats
  totalContacts: number;
  globalDeficit: number;              // targetVotes - totalContacts
  neighborhoods: Array<{
    neighborhood: string;
    city: string;
    currentContacts: number;
    proportionalTarget: number;       // meta proporcional calculada
    deficit: number;                  // proportionalTarget - currentContacts
    deficitPercentage: number;        // (deficit / proportionalTarget) * 100
  }>;
  top10Deficit: Array<{               // 10 bairros com maior déficit
    neighborhood: string;
    deficit: number;
    deficitPercentage: number;
  }>;
}

// === Equipes de Campo ===

// POST /geo-kpis/field-tracking — Request Body
interface CreateFieldTrackingDTO {
  latitude: number;
  longitude: number;
  accuracy?: number;                  // precisão GPS em metros (nullable)
}

// GET /geo-kpis/field-tracking — Response Item
interface FieldTrackingResponse {
  records: Array<{
    id: number;
    userId: number;
    userName: string;
    latitude: number;
    longitude: number;
    accuracy: number | null;
    timestamp: string;                // ISO 8601
  }>;
  users: Array<{                      // lista de líderes com registros
    userId: number;
    userName: string;
    color: string;                    // cor atribuída para a trilha
    recordCount: number;
  }>;
}

// === Timeline de Evolução ===

// GET /geo-kpis/contacts-timeline — Response
interface ContactsTimelineResponse {
  snapshots: Array<{
    month: number;                    // 1-12
    year: number;
    cumulativeCount: number;          // contatos acumulados até este mês
    newCount: number;                 // contatos criados neste mês
    contacts: Array<{                 // coordenadas para renderização
      latitude: number;
      longitude: number;
    }>;
  }>;
  totalMonths: number;
  firstMonth: string;                 // "YYYY-MM"
  lastMonth: string;                  // "YYYY-MM"
}

// === Comparação Eleitoral Detalhada ===

// GET /geo-kpis/electoral-comparison?year=X&candidateIds=1,2,3 — Response
interface ElectoralComparisonResponse {
  year: number;
  candidates: Array<{
    id: number;
    candidateName: string;
    partyName: string;
    color: string;                    // cor atribuída para visualização
  }>;
  zones: Array<{
    zoneId: number;
    zoneName: string;
    polygon: GeoJSON.Polygon;
    winnerId: number;                 // candidateId do vencedor na zona
    results: Array<{
      candidateId: number;
      candidateName: string;
      votes: number;
      totalVotes: number;
      percentage: number;
      differenceFromReference: number; // diferença em % vs candidato referência
    }>;
  }>;
}

// === Sentimento por Região ===

// GET /geo-kpis/sentiment-by-region — Response
interface SentimentByRegionResponse {
  regions: Array<{
    neighborhood: string;
    city: string;
    state: string;
    positive: number;
    neutral: number;
    critical: number;
    total: number;
    predominant: 'positive' | 'neutral' | 'critical';
  }>;
}

// === Zonas Esquecidas ===

// GET /geo-kpis/forgotten-zones?days=60 — Response
interface ForgottenZonesResponse {
  zones: Array<{
    neighborhood: string;
    city: string;
    state: string;
    contactCount: number;             // contatos na região
    lastEventDate: string | null;     // data do último evento/atendimento
    daysSinceLastActivity: number;    // dias desde última atividade
  }>;
  totalForgotten: number;
  periodDays: number;
}
```

### Frontend — Componentes Novos e Modificados

| Componente | Tipo | Descrição |
|------------|------|-----------|
| `MapaInterativoPage` | Modificado | Adiciona 6 novas camadas (socioeconômico, déficit, campo, sentimento, zonas esquecidas, clusters) + timeline slider + comparação eleitoral + botão mapa de caminhada |
| `LAYER_DEFINITIONS` | Modificado | Adiciona entradas: `socioeconomico`, `deficitInfra`, `equipeCampo`, `sentimento`, `zonasEsquecidas` |
| `SimuladorEleitoral` | Novo | Dialog com inputs de meta de votos e cadeiras, exibe distribuição por bairro e resumo |
| `TimelineSlider` | Novo | Componente MUI Slider na parte inferior do mapa, com label de mês/ano e contador acumulado |
| `ComparacaoEleitoralPanel` | Novo | Painel lateral com seletores de ano e candidatos, ativa modo de comparação no mapa |
| `WalkingMapDialog` | Novo | Dialog de configuração para geração de PDF: título, filtro de pipeline, ordenação |
| `FieldTrackingPanel` | Novo | Painel lateral com filtros de líder e período para a camada de equipes de campo |
| `useFieldTracking` | Novo (hook) | Gerencia estado de registros de campo, chamadas ao backend, cores por líder |
| `useContactsTimeline` | Novo (hook) | Gerencia snapshots mensais, posição do slider, filtragem de contatos por mês |
| `useElectoralComparison` | Novo (hook) | Gerencia seleção de candidatos, ano, dados de comparação |
| `useWalkingMapPDF` | Novo (hook) | Gerencia seleção de área, filtragem de contatos, geração de PDF com jsPDF |

### Frontend — Clusterização MapLibre

```javascript
// Configuração do source com clustering nativo
map.addSource('contacts-clustered', {
  type: 'geojson',
  data: contactsGeoJSON,
  cluster: true,
  clusterMaxZoom: 14,
  clusterRadius: 50,
  clusterProperties: {
    // Agrega estágio predominante para cor do cluster
    pipeline_sum: ['+', ['case', ['==', ['get', 'pipeline'], 'Fidelizado'], 1, 0]]
  }
});

// Layer para clusters (círculos numerados)
map.addLayer({
  id: 'clusters',
  type: 'circle',
  source: 'contacts-clustered',
  filter: ['has', 'point_count'],
  paint: {
    'circle-color': ['step', ['get', 'point_count'],
      '#4caf50', 50, '#2196f3', 200, '#ff9800', 500, '#f44336'
    ],
    'circle-radius': ['step', ['get', 'point_count'],
      15, 50, 20, 200, 30, 500, 40
    ]
  }
});

// Layer para contagem no cluster
map.addLayer({
  id: 'cluster-count',
  type: 'symbol',
  source: 'contacts-clustered',
  filter: ['has', 'point_count'],
  layout: {
    'text-field': '{point_count_abbreviated}',
    'text-size': 12
  }
});
```

### Frontend — Geração de PDF (Mapa de Caminhada)

```javascript
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';

function generateWalkingMapPDF({ title, contacts, sortBy, mapImageDataURL }) {
  const doc = new jsPDF('p', 'mm', 'a4');

  // Cabeçalho
  doc.setFontSize(16);
  doc.text(title, 14, 20);
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);
  doc.text(`Total de contatos: ${contacts.length}`, 14, 34);

  // Imagem do mapa (captura do canvas MapLibre)
  if (mapImageDataURL) {
    doc.addImage(mapImageDataURL, 'PNG', 14, 40, 180, 100);
  }

  // Tabela de contatos
  doc.autoTable({
    startY: 148,
    head: [['#', 'Nome', 'Endereço', 'Telefone', 'Estágio']],
    body: contacts.map((c, i) => [
      i + 1,
      c.name,
      `${c.street || ''}, ${c.addressNumber || ''} - ${c.neighborhood || ''}, ${c.city || ''}`,
      c.number,
      c.pipelineStage || ''
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [33, 150, 243] }
  });

  return doc;
}
```

## Modelos de Dados

### FieldTrackingRecord (novo modelo)

```typescript
@Table({ tableName: "FieldTrackingRecords" })
class FieldTrackingRecord extends Model<FieldTrackingRecord> {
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

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column
  userId: number;

  @BelongsTo(() => User)
  user: User;

  @AllowNull(false)
  @Column(DataType.DECIMAL(10, 8))
  latitude: number;

  @AllowNull(false)
  @Column(DataType.DECIMAL(11, 8))
  longitude: number;

  @AllowNull(false)
  @Column
  timestamp: Date;

  @AllowNull(true)
  @Column(DataType.DECIMAL(8, 2))
  accuracy: number;

  @CreatedAt
  createdAt: Date;

  @UpdatedAt
  updatedAt: Date;
}
```

### Ticket (campo adicionado)

```typescript
// Adição ao modelo Ticket existente:
@AllowNull(true)
@Default(null)
@Column
sentiment: string;  // 'positive' | 'neutral' | 'critical' | null
```

### Migrations

| Migration | Tabela | Operação |
|-----------|--------|----------|
| `20260520000001-create-field-tracking-records.ts` | `FieldTrackingRecords` | CREATE TABLE com FKs para Companies e Users |
| `20260520000002-add-sentiment-to-tickets.ts` | `Tickets` | ADD COLUMN `sentiment` VARCHAR nullable |

### Diagrama ER (novos modelos e campos)

```mermaid
erDiagram
    Company ||--o{ FieldTrackingRecord : has
    Company ||--o{ Ticket : has
    Company ||--o{ Contact : has
    Company ||--o{ ElectoralZone : has
    Company ||--o{ ElectoralResult : has
    User ||--o{ FieldTrackingRecord : tracks
    Contact ||--o{ Ticket : has
    ElectoralZone ||--o{ ElectoralResult : has

    FieldTrackingRecord {
        int id PK
        int companyId FK
        int userId FK
        decimal latitude
        decimal longitude
        datetime timestamp
        decimal accuracy
        datetime createdAt
        datetime updatedAt
    }

    Ticket {
        int id PK
        int companyId FK
        int contactId FK
        string status
        string sentiment
        string lastMessage
        datetime createdAt
        datetime updatedAt
    }

    Contact {
        int id PK
        int companyId FK
        string name
        string number
        string neighborhood
        string city
        string state
        decimal latitude
        decimal longitude
        string zonaEleitoral
        string secaoEleitoral
        datetime createdAt
    }

    ElectoralZone {
        int id PK
        int companyId FK
        string zoneName
        int zoneNumber
        jsonb polygon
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
    }
```

## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Mapeamento de cor por faixa de IDH

*Para qualquer* valor de IDH entre 0 e 1, a função de mapeamento de cor socioeconômica deve retornar: verde para IDH ≥ 0.700, amarelo para IDH entre 0.500 e 0.699 (inclusive), e vermelho para IDH < 0.500.

**Valida: Requisitos 1.4**

### Propriedade 2: Cálculo de nível de déficit e mapeamento de cor

*Para qualquer* bairro com contagem de atendimentos de infraestrutura e score de infraestrutura (0-1), a função de cálculo de déficit deve retornar `critical` quando há alta demanda (muitos tickets) e baixo score, `moderate` para demanda média, e `adequate` para baixa demanda ou alto score. A função de cor correspondente deve retornar vermelho para `critical`, laranja para `moderate` e verde para `adequate`.

**Valida: Requisitos 2.3, 2.4**

### Propriedade 3: Distribuição proporcional do simulador eleitoral

*Para qualquer* conjunto de bairros com contagens de contatos positivas, e *para qualquer* `targetVotes > 0` e `seats > 0`, a soma das metas proporcionais de todos os bairros deve ser igual a `targetVotes`, o quociente deve ser `targetVotes / seats`, o `globalDeficit` deve ser `targetVotes - totalContacts`, e o `deficitPercentage` de cada bairro deve ser `(deficit / proportionalTarget) * 100`.

**Valida: Requisitos 3.3, 3.6, 3.7**

### Propriedade 4: Mapeamento de cor por déficit percentual do simulador

*Para qualquer* valor de `deficitPercentage` entre 0 e 100+, a função de cor do simulador deve retornar: vermelho para déficit > 50%, amarelo para déficit entre 20% e 50% (inclusive), e verde para déficit ≤ 20% (incluindo valores negativos, que indicam meta superada).

**Valida: Requisitos 3.4**

### Propriedade 5: Round-trip de registro de campo

*Para qualquer* registro de campo com `latitude` válida (-90 a 90), `longitude` válida (-180 a 180) e `timestamp` válido, criar via POST e buscar via GET deve retornar um registro com os mesmos valores de `latitude`, `longitude` e `timestamp`, associado ao `userId` correto.

**Valida: Requisitos 4.2, 4.7**

### Propriedade 6: Filtragem de registros de campo por período e usuário

*Para qualquer* conjunto de registros de campo com datas e userIds variados, ao filtrar por `startDate` e `endDate`, todos os registros retornados devem ter `timestamp` dentro do intervalo [startDate, endDate]. Ao filtrar adicionalmente por `userId`, todos os registros retornados devem pertencer ao usuário especificado.

**Valida: Requisitos 4.3, 4.5**

### Propriedade 7: Agrupamento de trilhas por líder em ordem cronológica

*Para qualquer* conjunto de registros de campo de múltiplos usuários, a função de agrupamento deve produzir uma trilha por usuário, e dentro de cada trilha os registros devem estar ordenados por `timestamp` crescente.

**Valida: Requisitos 4.4**

### Propriedade 8: Snapshots mensais da timeline com contagens cumulativas monotônicas

*Para qualquer* conjunto de contatos com datas de criação variadas, os snapshots mensais retornados devem ter `cumulativeCount` monotonicamente não-decrescente (cada mês ≥ mês anterior), `newCount` de cada mês deve ser igual à diferença entre `cumulativeCount` do mês atual e do mês anterior, e o `cumulativeCount` do último mês deve ser igual ao total de contatos. Adicionalmente, ao selecionar um mês específico, apenas contatos com `createdAt` até o final daquele mês devem ser incluídos.

**Valida: Requisitos 5.2, 5.3, 5.4**

### Propriedade 9: Comparação eleitoral — vencedor e cálculos de percentual/diferença

*Para qualquer* conjunto de resultados eleitorais por zona com votos e totalVotes positivos, o `winnerId` de cada zona deve ser o candidato com maior número de votos naquela zona, o `percentage` de cada candidato deve ser `(votes / totalVotes) * 100`, e o `differenceFromReference` deve ser `percentageReferência - percentageCandidato`.

**Valida: Requisitos 6.3, 6.4, 6.5**

### Propriedade 10: Determinação de sentimento predominante e invariante de soma

*Para qualquer* bairro com contagens de atendimentos positivos, neutros e críticos (incluindo zero), o `predominant` deve ser o sentimento com maior contagem (em caso de empate, prioridade: critical > neutral > positive), e `positive + neutral + critical` deve ser igual a `total`. Tickets com `sentiment = null` devem ser contados como `neutral`.

**Valida: Requisitos 7.4, 7.5, 7.7**

### Propriedade 11: Filtragem de zonas esquecidas por período de inatividade

*Para qualquer* conjunto de bairros com datas de última atividade variadas, e *para qualquer* valor de `days` (60, 75 ou 90), apenas bairros cuja última atividade (evento ou atendimento) ocorreu há mais de `days` dias devem ser retornados como zonas esquecidas. Bairros sem nenhuma atividade registrada devem sempre ser incluídos.

**Valida: Requisitos 8.2, 8.3, 8.4**

### Propriedade 12: Tamanho de cluster proporcional à contagem de pontos

*Para qualquer* valor de `point_count` positivo, a função de escala de raio do cluster deve retornar um valor entre 15px e 40px (inclusive), e para `point_count` maiores o raio deve ser maior ou igual ao raio de `point_count` menores (monotonicamente não-decrescente).

**Valida: Requisitos 9.4**

### Propriedade 13: Cor de cluster por estágio predominante do pipeline

*Para qualquer* conjunto de contatos com estágios de pipeline variados, a função que determina a cor do cluster deve retornar a cor correspondente ao estágio mais frequente entre os contatos agrupados (conforme PIPELINE_STAGES).

**Valida: Requisitos 9.5**

### Propriedade 14: Filtragem geoespacial de contatos por polígono (mapa de caminhada)

*Para qualquer* polígono retangular e *para qualquer* conjunto de contatos com coordenadas válidas, a função de filtragem deve retornar exatamente os contatos cujas coordenadas estão dentro do polígono (usando `booleanPointInPolygon` do Turf.js), e nenhum contato fora do polígono deve ser incluído.

**Valida: Requisitos 10.5**

### Propriedade 15: Ordenação de contatos no mapa de caminhada

*Para qualquer* lista de contatos com endereços, ao ordenar por rua (alfabético), a lista resultante deve estar em ordem lexicográfica crescente pelo campo `street`. Ao ordenar por proximidade, cada contato (exceto o primeiro) deve ser o mais próximo geograficamente do contato anterior entre os restantes não-ordenados.

**Valida: Requisitos 10.6**

### Propriedade 16: Endpoint socioeconômico respeita escopo geográfico

*Para qualquer* `GeoScope` configurado e *para qualquer* conjunto de setores censitários com estados e cidades variados, o endpoint `/geo-kpis/socioeconomic-data` deve retornar apenas setores dentro do escopo geográfico da empresa.

**Valida: Requisitos 1.3**

## Tratamento de Erros

| Cenário | Comportamento |
|---------|---------------|
| API IBGE indisponível (socioeconômico) | Backend retorna 503 com mensagem descritiva; frontend exibe toast e mantém mapa funcional |
| API IBGE indisponível (déficit/infraestrutura) | Backend retorna dados parciais (apenas contagem de tickets) com flag `externalDataAvailable: false` |
| GET `/electoral-simulation` sem `targetVotes` ou `seats` | Retorna 400 com mensagem: "Parâmetros targetVotes e seats são obrigatórios" |
| GET `/electoral-simulation` com `targetVotes <= 0` ou `seats <= 0` | Retorna 400 com mensagem: "Valores devem ser positivos" |
| POST `/field-tracking` sem latitude/longitude | Retorna 400 com mensagem: "Latitude e longitude são obrigatórios" |
| POST `/field-tracking` com coordenadas fora do range | Retorna 400 com mensagem: "Coordenadas inválidas" |
| GET `/field-tracking` sem `startDate`/`endDate` | Retorna 400 com mensagem: "Período é obrigatório" |
| GET `/contacts-timeline` sem contatos | Retorna array vazio de snapshots com `totalMonths: 0` |
| GET `/electoral-comparison` sem `year` ou `candidateIds` | Retorna 400 com mensagem: "Parâmetros year e candidateIds são obrigatórios" |
| GET `/electoral-comparison` com ano sem dados | Retorna 200 com `zones: []` |
| GET `/sentiment-by-region` sem tickets com sentimento | Retorna regiões com todos os contadores zerados |
| GET `/forgotten-zones` com `days` inválido | Usa valor padrão de 60 dias |
| Geração de PDF sem contatos na área selecionada | Frontend exibe dialog informativo e cancela geração |
| Captura de imagem do mapa falha (canvas) | PDF gerado sem imagem, apenas com tabela de contatos |
| Contato sem coordenadas | Ignorado em todas as camadas geoespaciais e na filtragem do mapa de caminhada |
| Ticket sem campo `sentiment` (null) | Contado como `neutral` na agregação de sentimento |
| Bairro sem polígono disponível (IBGE) | Renderizado como ponto central em vez de polígono preenchido |

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários (exemplos específicos, edge cases) com testes baseados em propriedades (verificação universal via inputs gerados aleatoriamente). Ambos são complementares e necessários para cobertura abrangente.

### Biblioteca de Property-Based Testing

- **Biblioteca**: `fast-check` (JavaScript/TypeScript)
- **Configuração**: Mínimo de **100 iterações** por teste de propriedade
- **Tag**: Cada teste deve incluir um comentário referenciando a propriedade do design
- **Formato**: `// Feature: advanced-political-features, Property {N}: {título}`
- **Cada propriedade de corretude DEVE ser implementada por um ÚNICO teste baseado em propriedades**

### Testes Unitários (exemplos e edge cases)

| Teste | Tipo | Cobertura |
|-------|------|-----------|
| Camada "Dados Socioeconômicos" presente em LAYER_DEFINITIONS | Exemplo | Req 1.1 |
| API IBGE indisponível retorna 503 | Exemplo | Req 1.7 |
| Camada "Déficit de Infraestrutura" presente em LAYER_DEFINITIONS | Exemplo | Req 2.1 |
| Dados externos indisponíveis → resposta parcial com flag | Exemplo | Req 2.7 |
| Simulador Eleitoral acessível no mapa | Exemplo | Req 3.1 |
| Camada "Equipes de Campo" presente em LAYER_DEFINITIONS | Exemplo | Req 4.1 |
| GET field-tracking sem registros → mensagem informativa | Exemplo | Req 4.8 |
| Slider temporal posição final = todos os contatos | Edge case | Req 5.5 |
| Modo "Comparação Eleitoral" acessível | Exemplo | Req 6.1 |
| Sem resultados para ano selecionado → mensagem informativa | Exemplo | Req 6.7 |
| Migration adiciona coluna sentiment ao Tickets | Exemplo | Req 7.2 |
| Camada "Sentimento" presente em LAYER_DEFINITIONS | Exemplo | Req 7.3 |
| Camada "Zonas Esquecidas" presente em LAYER_DEFINITIONS | Exemplo | Req 8.1 |
| Todos os bairros com atividade → mensagem informativa | Exemplo | Req 8.7 |
| Botão "Gerar Mapa de Caminhada" presente | Exemplo | Req 10.1 |
| Área sem contatos → mensagem e cancelamento | Exemplo | Req 10.8 |

### Testes de Propriedade

| Propriedade | Gerador | Verificação | Iterações |
|-------------|---------|-------------|-----------|
| P1: Cor por IDH | `fc.double({ min: 0, max: 1 })` para IDH | Cor correta por faixa | 100 |
| P2: Nível de déficit + cor | `fc.record({ ticketCount: fc.nat(), infraScore: fc.double({min:0,max:1}) })` | Nível e cor corretos | 100 |
| P3: Distribuição proporcional | `fc.record({ neighborhoods: fc.array(fc.record({name: fc.string(), contacts: fc.nat({max:1000})}), {minLength:1}), targetVotes: fc.nat({min:1}), seats: fc.nat({min:1}) })` | Soma = target, déficit correto | 100 |
| P4: Cor por déficit % | `fc.double({ min: -50, max: 200 })` para deficitPercentage | Cor correta por faixa | 100 |
| P5: Round-trip campo | `fc.record({ lat: fc.double({min:-90,max:90}), lng: fc.double({min:-180,max:180}), ts: fc.date() })` | Criar e ler = identidade | 100 |
| P6: Filtro período/usuário | Registros com datas e userIds aleatórios + range de filtro | Apenas registros no range retornados | 100 |
| P7: Trilhas cronológicas | Registros de múltiplos usuários com timestamps aleatórios | Uma trilha por usuário, ordenada por timestamp | 100 |
| P8: Snapshots cumulativos | Contatos com createdAt aleatórios | Cumulative monotônico, newCount = diff, filtro por mês correto | 100 |
| P9: Comparação eleitoral | Resultados com votes/totalVotes aleatórios por zona | Vencedor = mais votos, % correto, diferença correta | 100 |
| P10: Sentimento predominante | `fc.record({ positive: fc.nat(), neutral: fc.nat(), critical: fc.nat() })` | Predominante = maior contagem, soma = total | 100 |
| P11: Zonas esquecidas | Bairros com datas de atividade aleatórias + days param | Apenas bairros inativos > N dias retornados | 100 |
| P12: Tamanho cluster | `fc.nat({ min: 1, max: 10000 })` para point_count | Raio entre 15-40px, monotônico | 100 |
| P13: Cor cluster pipeline | `fc.array(fc.constantFrom(...PIPELINE_STAGES.map(s=>s.label)), {minLength:1})` | Cor = estágio mais frequente | 100 |
| P14: Point-in-polygon | Polígono retangular aleatório + pontos aleatórios | Apenas pontos dentro do polígono incluídos | 100 |
| P15: Ordenação contatos | `fc.array(fc.record({ street: fc.string(), lat: fc.double(), lng: fc.double() }), {minLength:2})` | Alfabético por street ou nearest-neighbor | 100 |
| P16: GeoScope socioeconômico | Setores com estados variados + geoScope | Apenas setores no escopo retornados | 100 |
