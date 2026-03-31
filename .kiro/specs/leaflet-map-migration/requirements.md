# Documento de Requisitos — Migração MapLibre → Leaflet

## Introdução

Migração completa da página Mapa Interativo e de todos os componentes auxiliares de mapa do projeto `frontend-berry` da biblioteca MapLibre GL JS para Leaflet. Após a migração, nenhum código, dependência ou referência ao MapLibre deve permanecer no repositório. O arquivo principal (`mapa-interativo/index.jsx`) já foi parcialmente migrado para Leaflet; os arquivos auxiliares e referências residuais ainda utilizam MapLibre.

## Glossário

- **Mapa_Interativo**: Página principal do mapa localizada em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
- **Leaflet**: Biblioteca JavaScript de mapas interativos open-source (leaflet, react-leaflet)
- **MapLibre**: Biblioteca de mapas WebGL que está sendo removida (maplibre-gl, maplibre-react-components)
- **Camada**: Layer group do Leaflet (`L.layerGroup`) que agrupa elementos visuais no mapa
- **WalkingMapDialog**: Componente de diálogo para gerar PDF de mapa de caminhada
- **MapContainerStyled**: Componente estilizado de container de mapa em `ui-component/third-party/map/`
- **Componentes_Auxiliares_Mapa**: Componentes em `views/forms/map/` (DraggableMarkerMap, InteractionMap, ClustersMap)
- **leaflet-draw**: Plugin do Leaflet para desenho de polígonos no mapa
- **leaflet.heat**: Plugin do Leaflet para camada de mapa de calor
- **Package_JSON**: Arquivo `frontend-berry/package.json` com as dependências do projeto
- **Style_SCSS**: Arquivo `frontend-berry/src/assets/scss/style.scss` com estilos globais

## Requisitos

### Requisito 1: Remoção completa das dependências MapLibre

**User Story:** Como desenvolvedor, eu quero remover todas as dependências do MapLibre do projeto, para que não haja código legado ou dependências desnecessárias.

#### Critérios de Aceitação

1. WHEN o Package_JSON for atualizado, THE Sistema SHALL não conter as dependências `maplibre-react-components`, `maplibre-gl` ou `@mapbox/mapbox-gl-draw` na seção `dependencies`
2. WHEN o arquivo `frontend-berry/src/index.jsx` for atualizado, THE Sistema SHALL não conter nenhuma instrução de import referenciando `maplibre-gl`
3. WHEN o Style_SCSS for atualizado, THE Sistema SHALL não conter nenhuma regra CSS com seletores `.maplibregl-*`
4. WHEN uma busca textual por `maplibre` ou `mapbox` for executada no diretório `frontend-berry/src/`, THE Sistema SHALL retornar zero resultados

### Requisito 2: Migração do WalkingMapDialog para Leaflet

**User Story:** Como usuário, eu quero continuar gerando mapas de caminhada em PDF, para que eu possa planejar visitas a contatos usando o mapa Leaflet.

#### Critérios de Aceitação

1. WHEN o usuário clicar em "Gerar Mapa de Caminhada", THE WalkingMapDialog SHALL iniciar o modo de desenho de polígono usando `leaflet-draw` (L.Draw.Polygon) em vez de MapboxDraw
2. WHEN o usuário completar o desenho do polígono, THE WalkingMapDialog SHALL capturar a geometria GeoJSON do polígono desenhado e filtrar os contatos dentro da área
3. WHEN o PDF for gerado, THE WalkingMapDialog SHALL capturar a imagem do canvas do mapa Leaflet usando `leafletImage` ou método equivalente do Leaflet
4. IF o canvas do mapa Leaflet não puder ser capturado, THEN THE WalkingMapDialog SHALL gerar o PDF sem a imagem do mapa
5. THE hook `useWalkingMapPDF` SHALL não conter nenhuma referência a MapboxDraw ou MapLibre nos comentários ou no código

### Requisito 3: Migração dos Componentes Auxiliares de Mapa

**User Story:** Como desenvolvedor, eu quero que os componentes de mapa em `views/forms/map/` usem Leaflet, para que todo o projeto utilize uma única biblioteca de mapas.

#### Critérios de Aceitação

1. THE DraggableMarkerMap SHALL renderizar um mapa Leaflet com um marcador arrastável usando `L.marker` com a opção `draggable: true` ou `react-leaflet` equivalente
2. THE InteractionMap SHALL renderizar um mapa Leaflet com controles de navegação, geolocalização, tela cheia e escala usando componentes do `react-leaflet`
3. THE ClustersMap SHALL renderizar um mapa Leaflet com pontos clusterizados usando `leaflet.markercluster` ou implementação manual equivalente
4. WHEN os Componentes_Auxiliares_Mapa forem atualizados, THE Sistema SHALL não importar nenhum módulo de `maplibre-react-components`

### Requisito 4: Atualização do MapContainerStyled

**User Story:** Como desenvolvedor, eu quero que o componente de container estilizado do mapa referencie classes CSS do Leaflet, para que os estilos sejam aplicados corretamente.

#### Critérios de Aceitação

1. THE MapContainerStyled SHALL substituir os seletores CSS `.maplibregl-ctrl-logo` e `.maplibregl-ctrl-bottom-right` por seletores equivalentes do Leaflet (`.leaflet-control-attribution`, `.leaflet-control-zoom`)
2. THE MapContainerStyled SHALL não conter nenhum seletor CSS com o prefixo `maplibregl`

### Requisito 5: Atualização dos estilos globais (style.scss)

**User Story:** Como desenvolvedor, eu quero que os estilos globais do projeto referenciem apenas classes CSS do Leaflet, para que popups e controles do mapa sejam estilizados corretamente.

#### Critérios de Aceitação

1. WHEN o Style_SCSS for atualizado, THE Sistema SHALL substituir as regras CSS de `.maplibregl-popup-content` e `.maplibregl-popup-tip` por regras equivalentes para `.leaflet-popup-content-wrapper` e `.leaflet-popup-tip`
2. WHEN o Style_SCSS for atualizado, THE Sistema SHALL manter os estilos de dark mode para popups do Leaflet equivalentes aos que existiam para MapLibre
3. THE Style_SCSS SHALL não conter nenhum comentário ou seção referenciando "MAPLIBRE GL"

### Requisito 6: Verificação da página Mapa Interativo (index.jsx)

**User Story:** Como desenvolvedor, eu quero garantir que o arquivo principal do mapa interativo esteja completamente migrado para Leaflet, para que todas as 15 camadas funcionem corretamente.

#### Critérios de Aceitação

1. THE Mapa_Interativo SHALL inicializar o mapa usando `L.map()` com tile layer do OpenStreetMap
2. THE Mapa_Interativo SHALL renderizar marcadores de contatos usando `L.marker` com `L.divIcon` customizado (SVG pin)
3. THE Mapa_Interativo SHALL renderizar popups usando `L.popup` com o HTML gerado por `buildPopupHtml`
4. THE Mapa_Interativo SHALL renderizar camadas GeoJSON (limites IBGE, zonas eleitorais) usando `L.geoJSON` com estilos de fill e line
5. THE Mapa_Interativo SHALL renderizar a camada de mapa de calor usando `L.heatLayer` do plugin `leaflet.heat`
6. THE Mapa_Interativo SHALL suportar desenho de polígonos usando `leaflet-draw` (L.Draw.Polygon)
7. THE Mapa_Interativo SHALL renderizar rotas usando `L.geoJSON` ou `L.polyline`
8. THE Mapa_Interativo SHALL suportar `map.flyTo()` para centralização automática
9. THE Mapa_Interativo SHALL renderizar círculos de raio de influência usando `L.geoJSON` com output do Turf.js buffer
10. THE Mapa_Interativo SHALL renderizar zonas cegas usando `L.geoJSON` com output do Turf.js difference
11. THE Mapa_Interativo SHALL não conter nenhum import, referência ou comentário sobre MapLibre, maplibregl ou MapboxDraw
12. THE Mapa_Interativo SHALL não conter estado `webglError` ou componente `LeafletFallbackMap`

### Requisito 7: Integridade do build

**User Story:** Como desenvolvedor, eu quero que o projeto compile sem erros após a migração, para que a aplicação continue funcionando em produção.

#### Critérios de Aceitação

1. WHEN o comando `vite build` for executado, THE Sistema SHALL compilar sem erros relacionados a imports de MapLibre ou módulos ausentes
2. WHEN o comando `vite build` for executado, THE Sistema SHALL não gerar warnings sobre dependências `maplibre-gl` ou `maplibre-react-components` não encontradas
3. THE Package_JSON SHALL conter as dependências `leaflet`, `react-leaflet`, `leaflet-draw` e `leaflet.heat` na seção `dependencies`
