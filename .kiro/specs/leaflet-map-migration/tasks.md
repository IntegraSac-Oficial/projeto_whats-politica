# Implementation Plan: Migração MapLibre → Leaflet

## Overview

Migração incremental do projeto `frontend-berry` de MapLibre GL JS para Leaflet. Cada tarefa remove código legado MapLibre e substitui pelo equivalente Leaflet, começando pelo arquivo principal do mapa, passando pelos componentes auxiliares, estilos, e finalizando com limpeza de dependências e validação de build.

## Tasks

- [x] 1. Limpar imports e código legado MapLibre do mapa principal (index.jsx)
  - [x] 1.1 Remover imports de `maplibregl` e `MapboxDraw` do arquivo `mapa-interativo/index.jsx`
    - Remover todas as linhas de import que referenciam `maplibre-gl`, `maplibregl`, `@mapbox/mapbox-gl-draw`
    - Remover o import do CSS de MapLibre (`maplibre-gl/dist/maplibre-gl.css`) se existir
    - _Requirements: 1.2, 6.11_

  - [x] 1.2 Remover bloco de inicialização `new maplibregl.Map(...)` e código MapLibre residual
    - Remover o bloco que cria `new maplibregl.Map(...)` (já existe `L.map()` funcional)
    - Remover blocos de marcadores que usam `new maplibregl.Marker(...)` e `new maplibregl.Popup(...)`
    - Remover blocos de heatmap que usam `map.addSource/addLayer` (já existe `L.heatLayer`)
    - Remover blocos de zonas cegas e metas por zona que usam `map.addSource/addLayer` (já existe `L.geoJSON`)
    - Remover a seção `DRAW AREA (MapboxDraw)` (já existe `startDrawing` com `L.Draw.Polygon`)
    - Remover referências CSS inline `.maplibregl-popup-content`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.11_

  - [x] 1.3 Remover estado `webglError` e componente `LeafletFallbackMap` se existirem
    - Remover declaração de estado `webglError` e qualquer lógica condicional associada
    - Remover componente `LeafletFallbackMap` e seu import
    - _Requirements: 6.12_

  - [x] 1.4 Remover todos os comentários referenciando MapLibre/Mapbox no index.jsx
    - Buscar e remover comentários que mencionem MapLibre, maplibregl, MapboxDraw, Mapbox
    - _Requirements: 6.11_


  - [ ]* 1.5 Write property test: Ausência total de referências MapLibre/Mapbox
    - **Property 1: Ausência total de referências MapLibre/Mapbox no código-fonte**
    - Escanear todos os arquivos `.js`, `.jsx`, `.scss` em `frontend-berry/src/` e verificar que nenhum contém `maplibre`, `mapbox`, `MapboxDraw` ou `maplibregl`
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 2.5, 3.4, 4.2, 5.3, 6.11**

- [x] 2. Checkpoint - Validar limpeza do mapa principal
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Migrar WalkingMapDialog para leaflet-draw
  - [x] 3.1 Atualizar WalkingMapDialog.jsx para usar leaflet-draw em vez de MapboxDraw
    - Remover referência a `drawRef` (MapboxDraw) das props
    - Substituir `draw.deleteAll()` e `draw.changeMode('draw_polygon')` por `new L.Draw.Polygon(map, options).enable()`
    - Substituir evento `map.on('draw.create')` por `map.on(L.Draw.Event.CREATED)`
    - Substituir captura de canvas `map.getCanvas().toDataURL()` por `leafletImage(map, callback)` ou `htmlToImage`
    - Atualizar props para receber `mapRef` em vez de `drawRef`
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.2 Limpar comentários MapLibre/Mapbox no useWalkingMapPDF.js
    - Remover comentário `// GeoJSON polygon from MapboxDraw`
    - Remover comentário `// Map image (captured from MapLibre canvas)`
    - _Requirements: 2.5_

  - [ ]* 3.3 Write property test: Filtragem de contatos dentro de polígono
    - **Property 2: Filtragem de contatos dentro de polígono**
    - Usar `fast-check` para gerar contatos aleatórios com coordenadas válidas e polígonos GeoJSON aleatórios
    - Verificar que todos os contatos retornados estão dentro do polígono via `booleanPointInPolygon`
    - Verificar que nenhum contato fora do polígono é retornado
    - Mínimo 100 iterações
    - **Validates: Requirement 2.2**

  - [ ]* 3.4 Write property test: Ordenação de contatos preserva completude
    - **Property 3: Ordenação preserva completude**
    - Usar `fast-check` para gerar listas aleatórias de contatos com campos `street`, `latitude`, `longitude`
    - Aplicar ordenação por `street` e por `proximity`
    - Verificar que a lista resultante tem o mesmo tamanho e os mesmos elementos
    - Mínimo 100 iterações
    - **Validates: Requirement 2.2**

- [x] 4. Migrar componentes auxiliares de mapa (views/forms/map/)
  - [x] 4.1 Migrar DraggableMarkerMap.jsx para react-leaflet
    - Substituir imports de `maplibre-react-components` por `react-leaflet` (`MapContainer`, `TileLayer`, `Marker`, `useMapEvents`)
    - Implementar marcador arrastável com `draggable={true}` e `eventHandlers={{ dragend }}`
    - _Requirements: 3.1, 3.4_

  - [x] 4.2 Migrar InteractionMap.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `ZoomControl`, `ScaleControl`)
    - Configurar controles de interação via map options (dragging, scrollWheelZoom, etc.)
    - _Requirements: 3.2, 3.4_

  - [x] 4.3 Migrar ClustersMap.jsx para react-leaflet com markercluster
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`)
    - Usar `react-leaflet-cluster` ou `leaflet.markercluster` para clustering
    - _Requirements: 3.3, 3.4_

  - [x] 4.4 Migrar MarkersPopups.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `Marker`, `Popup`)
    - _Requirements: 3.4_

  - [x] 4.5 Migrar ThemeVariants.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `Marker`, `ZoomControl`, `ScaleControl`)
    - Implementar troca de tile layer URL para mudar tema
    - _Requirements: 3.4_

  - [x] 4.6 Migrar RegionalMap.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `ZoomControl`, `ScaleControl`)
    - _Requirements: 3.4_

  - [x] 4.7 Migrar ViewportAnimation.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `ZoomControl`, `ScaleControl`, `useMap`)
    - Implementar `map.flyTo()` via `useMap()` hook
    - _Requirements: 3.4_

  - [x] 4.8 Migrar GeoJSONAnimation.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `CircleMarker`)
    - Implementar animação com CircleMarker atualizado via estado
    - _Requirements: 3.4_

  - [x] 4.9 Migrar HeatMap.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`)
    - Integrar `L.heatLayer` via `useMap()` hook
    - _Requirements: 3.4_

  - [x] 4.10 Migrar HighlightByFilter.jsx para react-leaflet
    - Substituir imports por `react-leaflet` (`MapContainer`, `TileLayer`, `GeoJSON`, `Popup`, `useMap`)
    - _Requirements: 3.4_


- [x] 5. Checkpoint - Validar migração dos componentes auxiliares
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Atualizar estilos (MapContainerStyled e style.scss)
  - [x] 6.1 Atualizar MapContainerStyled.jsx com seletores CSS Leaflet
    - Substituir seletores `.maplibregl-ctrl-logo` e `.maplibregl-ctrl-bottom-right` por `.leaflet-control-attribution` e `.leaflet-control-zoom`
    - Remover qualquer seletor com prefixo `maplibregl`
    - _Requirements: 4.1, 4.2_

  - [x] 6.2 Atualizar style.scss com classes CSS Leaflet
    - Substituir `.maplibregl-popup-content` por `.leaflet-popup-content-wrapper` com `border-radius: 12px` e `padding: 0`
    - Substituir `.maplibregl-popup-tip` por `.leaflet-popup-tip`
    - Atualizar regras de dark mode para usar classes Leaflet
    - Substituir comentário de seção "MAPLIBRE GL" por "LEAFLET"
    - _Requirements: 5.1, 5.2, 5.3_

  - [ ]* 6.3 Write unit tests para MapContainerStyled e style.scss
    - Verificar que MapContainerStyled contém seletores `.leaflet-` e não contém `.maplibregl-`
    - Verificar que style.scss contém `.leaflet-popup-content-wrapper` e `.leaflet-popup-tip`
    - Verificar que regras de dark mode existem para classes Leaflet
    - **Validates: Requirements 4.1, 4.2, 5.1, 5.2, 5.3**

- [x] 7. Atualizar dependências no package.json
  - [x] 7.1 Remover dependências MapLibre do package.json
    - Remover `maplibre-react-components` da seção `dependencies`
    - Remover `maplibre-gl` da seção `dependencies` se presente
    - Remover `@mapbox/mapbox-gl-draw` da seção `dependencies` se presente
    - _Requirements: 1.1_

  - [x] 7.2 Verificar e adicionar dependências Leaflet necessárias
    - Confirmar presença de `leaflet`, `react-leaflet`, `leaflet-draw`, `leaflet.heat` em `dependencies`
    - Adicionar `react-leaflet-cluster` ou `leaflet.markercluster` se necessário para ClustersMap
    - _Requirements: 7.3_

  - [x] 7.3 Remover import de CSS MapLibre do index.jsx raiz
    - Remover `import 'maplibre-gl/dist/maplibre-gl.css'` do arquivo `frontend-berry/src/index.jsx` se presente
    - _Requirements: 1.2_

  - [ ]* 7.4 Write property test: Dependências Leaflet presentes no package.json
    - **Property 4: Dependências Leaflet presentes no package.json**
    - Ler e parsear `package.json`
    - Verificar presença de `leaflet`, `react-leaflet`, `leaflet-draw`, `leaflet.heat` em `dependencies`
    - Verificar ausência de `maplibre-react-components`, `maplibre-gl` em `dependencies`
    - **Validates: Requirements 1.1, 7.3**

- [x] 8. Validação final de build e limpeza
  - [x] 8.1 Executar busca textual final por referências MapLibre/Mapbox
    - Buscar `maplibre`, `mapbox`, `MapboxDraw`, `maplibregl` em todo `frontend-berry/src/`
    - Corrigir qualquer ocorrência remanescente
    - _Requirements: 1.4, 6.11_

  - [x] 8.2 Verificar integridade do build com `vite build`
    - Executar build e verificar ausência de erros de imports ausentes
    - Verificar ausência de warnings sobre dependências MapLibre não encontradas
    - _Requirements: 7.1, 7.2_

- [x] 9. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- The main index.jsx already has working Leaflet code — the migration is primarily removing MapLibre residual code
- The 10 auxiliary components in `views/forms/map/` are migrated individually for isolation
