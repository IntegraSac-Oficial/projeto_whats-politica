# Design — Migração MapLibre → Leaflet

## Visão Geral

Este design descreve a migração completa do projeto `frontend-berry` da biblioteca MapLibre GL JS para Leaflet. O arquivo principal do mapa interativo (`mapa-interativo/index.jsx`) já possui uma versão parcialmente migrada para Leaflet (camadas de marcadores, heatmap, zonas cegas, rotas, etc. usando `L.marker`, `L.heatLayer`, `L.geoJSON`, `L.polyline`), porém o mesmo arquivo ainda contém imports e código legado de MapLibre (`maplibregl.Map`, `maplibregl.Marker`, `maplibregl.Popup`, `MapboxDraw`). Além disso, 10 componentes auxiliares em `views/forms/map/` usam `maplibre-react-components`, o `WalkingMapDialog` depende de `MapboxDraw`, e os estilos globais referenciam classes CSS `.maplibregl-*`.

A migração segue uma abordagem de substituição direta: cada componente MapLibre é substituído pelo equivalente Leaflet/react-leaflet, mantendo a mesma funcionalidade e UX.

### Decisões de Design

1. **Leaflet vanilla para `mapa-interativo/index.jsx`**: O mapa principal usa Leaflet diretamente (`L.map()`, `L.marker()`, etc.) em vez de `react-leaflet`, pois o código existente já segue esse padrão imperativo com refs e efeitos.
2. **react-leaflet para componentes auxiliares em `views/forms/map/`**: Os componentes de demonstração (DraggableMarkerMap, InteractionMap, ClustersMap, etc.) serão migrados para `react-leaflet` declarativo, que é o equivalente direto de `maplibre-react-components`.
3. **leaflet-draw para desenho de polígonos**: Substitui `@mapbox/mapbox-gl-draw` tanto no mapa principal quanto no `WalkingMapDialog`.
4. **leaflet.markercluster para clusters**: Substitui a funcionalidade de clustering nativa do MapLibre GL.
5. **Remoção completa**: Nenhum código, dependência, comentário ou referência a MapLibre/Mapbox permanecerá no projeto.

## Arquitetura

### Diagrama de Componentes

```mermaid
graph TD
    subgraph "Página Principal"
        A[mapa-interativo/index.jsx] -->|L.map| B[Leaflet Core]
        A -->|L.Draw.Polygon| C[leaflet-draw]
        A -->|L.heatLayer| D[leaflet.heat]
        A -->|L.geoJSON| E[Turf.js GeoJSON]
    end

    subgraph "WalkingMapDialog"
        F[WalkingMapDialog.jsx] -->|L.Draw.Polygon| C
        F -->|leafletImage| G[Canvas Capture]
        H[useWalkingMapPDF.js] -->|jsPDF| I[PDF Generation]
    end

    subgraph "Componentes Auxiliares (views/forms/map/)"
        J[DraggableMarkerMap] -->|react-leaflet| K[MapContainer + Marker]
        L[InteractionMap] -->|react-leaflet| M[MapContainer + Controls]
        N[ClustersMap] -->|react-leaflet| O[leaflet.markercluster]
        P[MarkersPopups] -->|react-leaflet| K
        Q[ThemeVariants] -->|react-leaflet| K
        R[RegionalMap] -->|react-leaflet| M
        S[ViewportAnimation] -->|react-leaflet| M
        T[GeoJSONAnimation] -->|react-leaflet| U[GeoJSON Layer]
        V[HeatMap] -->|react-leaflet| D
        W[HighlightByFilter] -->|react-leaflet| U
    end

    subgraph "Estilos"
        X[MapContainerStyled.jsx] -->|.leaflet-*| Y[Leaflet CSS Classes]
        Z[style.scss] -->|.leaflet-popup-*| Y
    end
```

### Mapeamento de APIs MapLibre → Leaflet

| MapLibre GL JS | Leaflet Equivalente |
|---|---|
| `maplibregl.Map` | `L.map()` |
| `maplibregl.Marker` | `L.marker()` com `L.divIcon()` |
| `maplibregl.Popup` | `L.popup()` |
| `maplibregl.NavigationControl` | `L.control.zoom()` (built-in) |
| `map.addSource()` + `map.addLayer()` (heatmap) | `L.heatLayer()` (leaflet.heat) |
| `map.addSource()` + `map.addLayer()` (geojson) | `L.geoJSON()` |
| `MapboxDraw` | `L.Draw.Polygon` (leaflet-draw) |
| `RMap` (maplibre-react-components) | `MapContainer` (react-leaflet) |
| `RMarker` | `Marker` (react-leaflet) |
| `RPopup` | `Popup` (react-leaflet) |
| `RNavigationControl` | `ZoomControl` (react-leaflet) |
| `RGeolocateControl` | Plugin customizado ou `L.control.locate` |
| `RFullscreenControl` | `leaflet-fullscreen` ou CSS fullscreen |
| `RScaleControl` | `ScaleControl` (react-leaflet) |
| `RSource` + `RLayer` (geojson) | `GeoJSON` (react-leaflet) |
| `RSource` + `RLayer` (cluster) | `leaflet.markercluster` |
| `.maplibregl-ctrl-logo` | `.leaflet-control-attribution` |
| `.maplibregl-popup-content` | `.leaflet-popup-content-wrapper` |
| `.maplibregl-popup-tip` | `.leaflet-popup-tip` |

## Componentes e Interfaces

### 1. mapa-interativo/index.jsx (Limpeza)

O arquivo já possui código Leaflet funcional para a maioria das camadas. A migração consiste em:

- **Remover** imports de `maplibregl` e `MapboxDraw`
- **Remover** o bloco de inicialização `new maplibregl.Map(...)` (já existe `L.map()` na versão Leaflet)
- **Remover** o bloco de marcadores que usa `new maplibregl.Marker(...)` e `new maplibregl.Popup(...)` (já existe versão Leaflet com `L.marker()`)
- **Remover** o bloco de heatmap que usa `map.addSource/addLayer` (já existe versão Leaflet com `L.heatLayer`)
- **Remover** o bloco de zonas cegas que usa `map.addSource/addLayer` (já existe versão Leaflet com `L.geoJSON`)
- **Remover** o bloco de metas por zona que usa `map.addSource/addLayer` (já existe versão Leaflet com `L.geoJSON`)
- **Remover** a seção `DRAW AREA (MapboxDraw)` e substituir por `leaflet-draw` (já existe `startDrawing` com `L.Draw.Polygon`)
- **Remover** referência CSS inline `.maplibregl-popup-content`
- **Remover** estado `webglError` e componente `LeafletFallbackMap` se existirem

### 2. WalkingMapDialog.jsx

Migração do sistema de desenho de polígono:

**Antes (MapboxDraw):**
- Recebe `drawRef` (referência ao MapboxDraw)
- Usa `draw.deleteAll()`, `draw.changeMode('draw_polygon')`
- Escuta evento `map.on('draw.create')`
- Captura canvas via `map.getCanvas().toDataURL()`

**Depois (leaflet-draw):**
- Recebe `mapRef` (referência ao mapa Leaflet)
- Usa `new L.Draw.Polygon(map, options).enable()`
- Escuta evento `map.on(L.Draw.Event.CREATED)`
- Captura canvas via `leafletImage(map, callback)` ou `htmlToImage`

Interface atualizada:
```jsx
// Props: { mapRef, contacts }  (remove drawRef)
export default function WalkingMapDialog({ mapRef, contacts })
```

### 3. useWalkingMapPDF.js (Limpeza de comentários)

- Remover comentário `// GeoJSON polygon from MapboxDraw`
- Remover comentário `// Map image (captured from MapLibre canvas)`
- Sem mudanças funcionais — o hook é agnóstico à biblioteca de mapas

### 4. Componentes Auxiliares (views/forms/map/)

Cada componente será migrado de `maplibre-react-components` para `react-leaflet`:

#### DraggableMarkerMap.jsx
```jsx
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
// Marker com draggable={true} e eventHandlers={{ dragend }}
```

#### InteractionMap.jsx
```jsx
import { MapContainer, TileLayer, ZoomControl, ScaleControl } from 'react-leaflet';
// Controles de interação via map options (dragging, scrollWheelZoom, etc.)
```

#### ClustersMap.jsx
```jsx
import { MapContainer, TileLayer } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
// Ou implementação manual com L.markerClusterGroup
```

#### MarkersPopups.jsx
```jsx
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
```

#### ThemeVariants.jsx
```jsx
import { MapContainer, TileLayer, Marker, ZoomControl, ScaleControl } from 'react-leaflet';
// Troca de tile layer URL para mudar tema
```

#### RegionalMap.jsx
```jsx
import { MapContainer, TileLayer, ZoomControl, ScaleControl } from 'react-leaflet';
```

#### ViewportAnimation.jsx
```jsx
import { MapContainer, TileLayer, ZoomControl, ScaleControl, useMap } from 'react-leaflet';
// map.flyTo() via useMap() hook
```

#### GeoJSONAnimation.jsx
```jsx
import { MapContainer, TileLayer, CircleMarker } from 'react-leaflet';
// Animação com CircleMarker atualizado via estado
```

#### HeatMap.jsx
```jsx
import { MapContainer, TileLayer } from 'react-leaflet';
// L.heatLayer via useMap() hook
```

#### HighlightByFilter.jsx
```jsx
import { MapContainer, TileLayer, GeoJSON, Popup, useMap } from 'react-leaflet';
```

### 5. MapContainerStyled.jsx

```jsx
const MapContainerStyled = styled(Box)({
  zIndex: 0,
  height: 576,
  overflow: 'hidden',
  position: 'relative',
  borderRadius: 4,
  '& .leaflet-control-attribution': {
    display: 'none'
  }
});
```

### 6. style.scss

Substituição de seletores CSS:

```scss
// ==============================|| LEAFLET ||============================== //

.leaflet-popup-content-wrapper {
  border-radius: 12px !important;
  padding: 0 !important;
}

.leaflet-popup-tip {
  margin-top: -1px !important;
}

html[data-color-scheme='dark'] {
  .leaflet-popup-tip {
    border-top-color: var(--palette-background-paper) !important;
  }
}

html[data-color-scheme='dark'] .leaflet-popup .leaflet-popup-tip {
  border-bottom-color: var(--palette-background-paper) !important;
}
```

### 7. package.json

**Remover:**
- `maplibre-react-components`
- `@mapbox/mapbox-gl-draw` (se presente como dependência transitiva)

**Manter (já existem):**
- `leaflet: ^1.9.4`
- `react-leaflet: ^5.0.0`
- `leaflet-draw: ^1.0.4`
- `leaflet.heat: ^0.2.0`

**Adicionar (se necessário):**
- `react-leaflet-cluster` (para ClustersMap) ou `leaflet.markercluster`

## Modelos de Dados

Não há mudanças nos modelos de dados. A migração é puramente de camada de apresentação. Os dados GeoJSON, coordenadas de contatos, e estruturas de zona permanecem idênticos.

As interfaces de dados relevantes permanecem:

```typescript
// Contato com coordenadas (já existente)
interface Contact {
  id: number;
  name: string;
  latitude: string | number;
  longitude: string | number;
  pipelineStage?: { name: string; color: string };
  tags?: Array<{ name: string; color?: string }>;
  number?: string;
  email?: string;
  street?: string;
  addressNumber?: string;
  neighborhood?: string;
  city?: string;
}

// GeoJSON Polygon (padrão, sem mudanças)
interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

// Zone Goal (já existente)
interface ZoneGoal {
  id: number;
  zoneName: string;
  targetContacts: number;
  conqueredContacts: number;
  ratio: number;
  polygon: GeoJSONPolygon | number[][];
}
```


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Ausência total de referências MapLibre/Mapbox no código-fonte

*Para qualquer* arquivo no diretório `frontend-berry/src/`, uma busca textual pelas strings `maplibre`, `mapbox`, `MapboxDraw` ou `maplibregl` deve retornar zero ocorrências.

**Valida: Requisitos 1.1, 1.2, 1.3, 1.4, 2.5, 3.4, 4.2, 5.3, 6.11**

### Propriedade 2: Filtragem de contatos dentro de polígono

*Para qualquer* conjunto de contatos com coordenadas válidas e *para qualquer* polígono GeoJSON válido, a função de filtragem deve retornar exatamente os contatos cujas coordenadas estão geometricamente dentro do polígono (usando `booleanPointInPolygon`), e nenhum contato fora do polígono deve ser incluído.

**Valida: Requisito 2.2**

### Propriedade 3: Ordenação de contatos preserva completude

*Para qualquer* lista de contatos filtrados e *para qualquer* modo de ordenação (`street` ou `proximity`), a lista ordenada deve conter exatamente os mesmos contatos que a lista original (mesmo tamanho, mesmos elementos), apenas em ordem diferente.

**Valida: Requisito 2.2 (preservação de dados durante ordenação)**

### Propriedade 4: Dependências Leaflet presentes no package.json

*Para qualquer* build válido do projeto, o `package.json` deve conter `leaflet`, `react-leaflet`, `leaflet-draw` e `leaflet.heat` na seção `dependencies`, e não deve conter `maplibre-react-components` ou `maplibre-gl`.

**Valida: Requisitos 1.1, 7.3**

## Tratamento de Erros

### Captura de Canvas do Mapa

Quando a captura do canvas do mapa Leaflet falhar (ex: CORS, canvas tainted), o sistema deve:
- Capturar a exceção silenciosamente
- Gerar o PDF sem a imagem do mapa (já implementado no `useWalkingMapPDF`)
- Não exibir erro ao usuário

### Falha no Cálculo de Zonas Cegas

Quando o cálculo de zonas cegas via Turf.js falhar (ex: dados inválidos, polígonos degenerados):
- Capturar a exceção e logar no console
- Não renderizar a camada de zonas cegas
- Não afetar outras camadas do mapa

### Falha no Carregamento de Tiles

Quando os tiles do OpenStreetMap não carregarem:
- O Leaflet exibe tiles cinza por padrão
- Não há necessidade de tratamento especial — o mapa continua funcional

### Componentes Auxiliares sem Dados

Quando os componentes auxiliares (ClustersMap, HeatMap) não receberem dados:
- Renderizar o mapa base vazio
- Não exibir erros ao usuário

### Falha no leaflet-draw

Quando o plugin leaflet-draw não inicializar corretamente:
- Exibir snackbar com mensagem "Ferramenta de desenho não disponível"
- Desabilitar o botão de desenho

## Estratégia de Testes

### Abordagem Dual

A migração será validada com dois tipos de testes complementares:

1. **Testes unitários**: Verificam exemplos específicos, casos de borda e condições de erro
2. **Testes de propriedade (PBT)**: Verificam propriedades universais com inputs gerados aleatoriamente

### Biblioteca de Testes de Propriedade

- **Framework**: Vitest (já configurado no projeto)
- **PBT Library**: `fast-check` — biblioteca de property-based testing para JavaScript/TypeScript
- **Configuração**: Mínimo de 100 iterações por teste de propriedade

### Testes de Propriedade

Cada propriedade de corretude será implementada como um único teste de propriedade:

1. **Feature: leaflet-map-migration, Property 1: Ausência total de referências MapLibre/Mapbox**
   - Escanear todos os arquivos `.js`, `.jsx`, `.scss` em `frontend-berry/src/`
   - Verificar que nenhum contém strings proibidas
   - Tipo: teste estático (não requer PBT, mas pode ser implementado como teste unitário abrangente)

2. **Feature: leaflet-map-migration, Property 2: Filtragem de contatos dentro de polígono**
   - Gerar contatos aleatórios com coordenadas válidas
   - Gerar polígonos GeoJSON aleatórios
   - Verificar que todos os contatos retornados estão dentro do polígono
   - Verificar que nenhum contato fora do polígono é retornado
   - Mínimo 100 iterações

3. **Feature: leaflet-map-migration, Property 3: Ordenação preserva completude**
   - Gerar listas aleatórias de contatos com campos `street`, `latitude`, `longitude`
   - Aplicar ordenação por `street` e por `proximity`
   - Verificar que a lista resultante tem o mesmo tamanho e os mesmos elementos
   - Mínimo 100 iterações

4. **Feature: leaflet-map-migration, Property 4: Dependências corretas no package.json**
   - Ler e parsear `package.json`
   - Verificar presença das dependências Leaflet obrigatórias
   - Verificar ausência das dependências MapLibre
   - Tipo: teste unitário (dados fixos)

### Testes Unitários

- **Build integrity**: Executar `vite build` e verificar ausência de erros (Requisito 7.1, 7.2)
- **MapContainerStyled**: Verificar que os seletores CSS contêm `.leaflet-` e não contêm `.maplibregl-` (Requisito 4.1)
- **style.scss**: Verificar presença de `.leaflet-popup-content-wrapper` e `.leaflet-popup-tip` (Requisito 5.1)
- **Dark mode styles**: Verificar que regras de dark mode existem para classes Leaflet (Requisito 5.2)
- **WalkingMapDialog**: Verificar que o componente não importa MapboxDraw (Requisito 2.1)
- **PDF sem imagem**: Verificar que `generatePDF(null)` gera PDF sem erro (Requisito 2.4)
- **Componentes auxiliares**: Verificar que cada componente renderiza sem erros com react-leaflet (Requisitos 3.1-3.3)
