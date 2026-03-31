# Plano de Implementação: Melhorias nas Camadas do Mapa Interativo

## Visão Geral

Implementação incremental das 7 melhorias no mapa interativo: migrations e modelos backend, endpoints CRUD para zonas e resultados eleitorais, campo `category` na Tag, e camadas frontend (raio de influência, zonas eleitorais, comparativo eleitoral, rotas, filtro por categoria).

## Tarefas

- [x] 1. Migrations e Modelos Backend
  - [x] 1.1 Criar migration `20260420000001-create-electoral-zones.ts` em `backend/src/database/migrations/`
    - Tabela `ElectoralZones` com colunas: `id` (PK auto-increment), `companyId` (FK), `zoneName` (string NOT NULL), `zoneNumber` (integer nullable), `polygon` (JSONB NOT NULL), `sectionCount` (integer default 0), `createdAt`, `updatedAt`
    - _Requisitos: 2.2_

  - [x] 1.2 Criar migration `20260420000002-create-electoral-results.ts` em `backend/src/database/migrations/`
    - Tabela `ElectoralResults` com colunas: `id` (PK auto-increment), `companyId` (FK), `electoralZoneId` (FK para ElectoralZones), `candidateName` (string NOT NULL), `partyName` (string NOT NULL), `votes` (integer NOT NULL), `totalVotes` (integer NOT NULL), `year` (integer NOT NULL), `createdAt`, `updatedAt`
    - _Requisitos: 4.1_

  - [x] 1.3 Criar migration `20260420000003-add-category-to-tags.ts` em `backend/src/database/migrations/`
    - Adicionar coluna `category` (VARCHAR nullable) à tabela `Tags`
    - _Requisitos: 6.1, 6.2_

  - [x] 1.4 Criar modelo `backend/src/models/ElectoralZone.ts`
    - Sequelize-typescript model com campos conforme design: `id`, `companyId`, `zoneName`, `zoneNumber`, `polygon` (DataType.JSONB), `sectionCount`, `results` (HasMany ElectoralResult), timestamps
    - _Requisitos: 2.2_

  - [x] 1.5 Criar modelo `backend/src/models/ElectoralResult.ts`
    - Sequelize-typescript model com campos conforme design: `id`, `companyId`, `electoralZoneId` (FK), `candidateName`, `partyName`, `votes`, `totalVotes`, `year`, timestamps
    - _Requisitos: 4.1_

  - [x] 1.6 Adicionar campo `category` ao modelo `backend/src/models/Tag.ts`
    - Adicionar `@AllowNull(true) @Default(null) @Column category: string;`
    - _Requisitos: 6.1_

  - [x] 1.7 Registrar novos modelos em `backend/src/database/index.ts`
    - Importar e adicionar `ElectoralZone` e `ElectoralResult` ao array `models`
    - _Requisitos: 2.2, 4.1_

- [x] 2. Endpoints CRUD de Zonas Eleitorais
  - [x] 2.1 Implementar endpoints de zona eleitoral no `backend/src/controllers/GeoKPIController.ts`
    - `createElectoralZone`: POST com validação de `zoneName` e `polygon` obrigatórios (retorna 400 se ausentes), cria registro com `companyId` do usuário autenticado, retorna 201
    - `listElectoralZones`: GET retorna zonas da empresa com contagem de contatos associados (via campo `zonaEleitoral` do Contact)
    - `updateElectoralZone`: PUT atualiza zona verificando pertencimento à empresa (404 se não encontrada)
    - `deleteElectoralZone`: DELETE remove zona verificando pertencimento à empresa (404 se de outra empresa)
    - _Requisitos: 2.1, 2.3, 2.4, 2.5, 2.6_

  - [x] 2.2 Adicionar rotas de zona eleitoral em `backend/src/routes/geoKPIRoutes.ts`
    - POST `/geo-kpis/electoral-zones`, GET `/geo-kpis/electoral-zones`, PUT `/geo-kpis/electoral-zones/:id`, DELETE `/geo-kpis/electoral-zones/:id` — todos com middleware `isAuth`
    - _Requisitos: 2.1_

  - [ ]* 2.3 Escrever teste de propriedade para round-trip de zona eleitoral
    - **Propriedade 2: Round-trip de criação de zona eleitoral**
    - **Valida: Requisitos 2.2, 2.3**

  - [ ]* 2.4 Escrever teste de propriedade para validação de campos obrigatórios
    - **Propriedade 3: Validação de campos obrigatórios de zona eleitoral**
    - **Valida: Requisitos 2.4**

  - [ ]* 2.5 Escrever teste de propriedade para isolamento de empresa
    - **Propriedade 4: Isolamento de empresa para zonas eleitorais**
    - **Valida: Requisitos 2.5, 2.6**

- [ ] 3. Endpoints de Resultados Eleitorais
  - [x] 3.1 Implementar endpoints de resultados eleitorais no `backend/src/controllers/GeoKPIController.ts`
    - `importElectoralResults`: POST `/geo-kpis/electoral-results/import` — aceita array de resultados, valida `electoralZoneId` existente, ignora inválidos, retorna `{ imported, ignored, errors }`
    - `listElectoralResults`: GET `/geo-kpis/electoral-results` — retorna resultados agrupados por zona com `percentage = (votes / totalVotes) * 100`, suporta filtro `?year=`
    - `deleteElectoralResult`: DELETE `/geo-kpis/electoral-results/:id` — remove resultado individual verificando empresa
    - _Requisitos: 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 3.2 Adicionar rotas de resultados eleitorais em `backend/src/routes/geoKPIRoutes.ts`
    - POST `/geo-kpis/electoral-results/import`, GET `/geo-kpis/electoral-results`, DELETE `/geo-kpis/electoral-results/:id` — todos com `isAuth`
    - _Requisitos: 4.2, 4.4, 4.6_

  - [ ]* 3.3 Escrever teste de propriedade para round-trip de importação em lote
    - **Propriedade 6: Round-trip de importação em lote de resultados eleitorais**
    - **Valida: Requisitos 4.1, 4.2**

  - [ ]* 3.4 Escrever teste de propriedade para importação parcial
    - **Propriedade 7: Importação parcial com registros inválidos**
    - **Valida: Requisitos 4.3**

  - [ ]* 3.5 Escrever teste de propriedade para cálculo de percentual
    - **Propriedade 8: Cálculo de percentual de votos**
    - **Valida: Requisitos 4.4**

  - [ ]* 3.6 Escrever teste de propriedade para filtro por ano
    - **Propriedade 9: Filtro por ano de resultados eleitorais**
    - **Valida: Requisitos 4.5**

- [ ] 4. Backend: Filtros Avançados para o Mapa
  - [x] 4.1 Expandir endpoint `mapContacts` em `backend/src/controllers/GeoKPIController.ts` para aceitar novos filtros via query params
    - `name` (string) — filtro ILIKE por nome do contato
    - `gender` (string) — filtro exato por gênero (Masculino, Feminino, Outro)
    - `city` (string) — filtro exato por cidade
    - `state` (string) — filtro exato por estado (UF)
    - Os filtros existentes (`neighborhood`, `tagIds`, `pipelineStageId`) permanecem inalterados
    - Todos os filtros são opcionais e combinados com AND

  - [x] 4.2 Criar endpoint `GET /geo-kpis/filter-options` em `backend/src/controllers/GeoKPIController.ts`
    - Retorna valores distintos para popular os selects do filtro: `{ states: string[], cities: string[], neighborhoods: string[], genders: string[] }`
    - Filtrados por `companyId` do usuário autenticado
    - `cities` deve aceitar query param `?state=` para retornar apenas cidades do estado selecionado
    - `neighborhoods` deve aceitar query param `?city=` para retornar apenas bairros da cidade selecionada

  - [x] 4.3 Adicionar rota `GET /geo-kpis/filter-options` em `backend/src/routes/geoKPIRoutes.ts` com middleware `isAuth`

- [x] 5. Checkpoint — Verificar backend
  - Garantir que todas as migrations rodam sem erro, modelos estão registrados e endpoints respondem corretamente. Perguntar ao usuário se há dúvidas.

- [x] 6. Frontend: Painel de Filtros Detalhado (referência visual do usuário)
  - [x] 6.1 Substituir o painel de filtros simples em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx` por um painel completo "Filtrar contatos" com layout em grid responsivo contendo:
    - **Linha 1**: Nome (TextField texto livre, xs=12 sm=6), Sexo (Select: Masculino/Feminino/Outro, xs=6 sm=3), Liderança (Select com pipeline stages, xs=6 sm=3)
    - **Linha 2**: Comunidades (Select placeholder — usa tags com category="comunidade"), Níveis (Select placeholder — usa tags com category="nivel"), Tags do contato (Autocomplete multi-select com chips, xs=12 sm=4)
    - **Linha 3**: Estado (Select com UFs, xs=12 sm=4), Cidade (Select dependente do estado selecionado, xs=12 sm=4), Bairro (Select dependente da cidade selecionada, xs=12 sm=4)
    - **Botão "Buscar"** alinhado à direita que dispara a busca com todos os filtros
    - **Botão "Limpar Filtros"** para resetar todos os campos
    - Ao carregar, buscar opções de filtro via `GET /geo-kpis/filter-options`
    - Ao mudar Estado, recarregar cidades via `GET /geo-kpis/filter-options?state=XX`
    - Ao mudar Cidade, recarregar bairros via `GET /geo-kpis/filter-options?city=XX`
    - Estilo: fundo claro, header escuro "Filtrar contatos", campos com label acima, consistente com MUI Berry

- [x] 7. Frontend: Raio de Influência com Turf.js buffer e MapLibre layers
  - [x] 7.1 Refatorar camada "Raio de Influência" em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Substituir marcadores DOM (div 60px) por: Turf.js `buffer(point, 0.5, { units: 'kilometers' })` para cada contato Fidelizado/Conquistado → GeoJSON FeatureCollection → MapLibre source `influencia-source` + layer fill (`rgba(76,175,80,0.15)`) + layer line (`rgba(76,175,80,0.5)`)
    - Remover source/layers quando camada é desativada
    - O raio real em metros deve permanecer constante independente do zoom (comportamento nativo de fill layers geográficos)
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [ ]* 7.2 Escrever teste de propriedade para geração de buffers de influência
    - **Propriedade 1: Geração de buffers de influência**
    - **Valida: Requisitos 1.1**

- [x] 8. Frontend: Zonas Eleitorais
  - [x] 8.1 Implementar camada "Zonas Eleitorais" em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Novo `useEffect` que, quando `layers.zonasEleitorais` é true, busca `GET /geo-kpis/electoral-zones` e renderiza polígonos via MapLibre source GeoJSON + layers fill/line/symbol
    - Cor de preenchimento por densidade de contatos: verde (alta), amarelo (média), vermelho (baixa)
    - Rótulo centralizado com nome da zona e contagem de contatos
    - Limpar source/layers quando desativada
    - Exibir snackbar informativo quando não há zonas cadastradas
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 8.2 Escrever teste de propriedade para dados de renderização de zonas
    - **Propriedade 5: Dados de renderização de zonas eleitorais**
    - **Valida: Requisitos 3.2, 3.3**

- [x] 9. Frontend: Comparativo Eleitoral
  - [x] 9.1 Implementar camada "Comparativo Eleitoral" em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Novo `useEffect` que, quando `layers.comparativo` é true, busca `GET /geo-kpis/electoral-results` e renderiza marcadores circulares no centroide de cada zona (usar `@turf/centroid`)
    - Raio proporcional ao `totalVotes` (escala 10px–40px)
    - Cor por percentual do candidato principal usando ELECTORAL_LEVELS: verde ≥60%, azul 40-59%, amarelo 25-39%, vermelho <25%
    - Popup ao clicar com nome da zona, ano, lista de candidatos (nome, partido, votos, percentual)
    - Limpar source/layers quando desativada
    - Exibir snackbar informativo quando não há dados
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 9.2 Escrever teste de propriedade para escala de raio
    - **Propriedade 10: Escala de raio proporcional ao total de votos**
    - **Valida: Requisitos 5.2**

  - [ ]* 9.3 Escrever teste de propriedade para mapeamento de cor eleitoral
    - **Propriedade 11: Mapeamento de cor por percentual eleitoral**
    - **Valida: Requisitos 5.3**

- [x] 10. Frontend: Filtro por Categoria de Tag com Fallback
  - [x] 10.1 Atualizar lógica de KPIs e camadas para usar `category` em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Modificar o `useMemo` de `kpis` para verificar `tag.category === 'atendimento'` (e equivalentes) primeiro, com fallback para `tag.name.toLowerCase().includes(...)` quando `category` é null/vazio
    - Aplicar a mesma lógica de fallback nos filtros das camadas Atendimentos, Eventos e Proposições (seção de marcadores)
    - Garantir que o endpoint `GET /tags/list` já retorna `category` (campo adicionado ao modelo na tarefa 1.6)
    - _Requisitos: 6.3, 6.4, 6.5, 6.6, 6.7_

  - [ ]* 10.2 Escrever teste de propriedade para round-trip de categoria de tag
    - **Propriedade 12: Round-trip de categoria de tag**
    - **Valida: Requisitos 6.1, 6.3, 6.4**

  - [ ]* 10.3 Escrever teste de propriedade para filtro com fallback
    - **Propriedade 13: Filtro de contatos por categoria de tag com fallback**
    - **Valida: Requisitos 6.5, 6.6, 6.7**

- [x] 11. Checkpoint — Verificar camadas existentes
  - Garantir que raio de influência, zonas eleitorais, comparativo eleitoral e filtro por categoria funcionam corretamente. Perguntar ao usuário se há dúvidas.

- [ ] 12. Frontend: Camada de Rotas (OSRM)
  - [x] 12.1 Adicionar "Rotas" ao `LAYER_DEFINITIONS` em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Novo item `{ id: 'rotas', label: 'Rotas', icon: IconRoute, defaultOn: false }` (importar `IconRoute` do `@tabler/icons-react`)
    - _Requisitos: 7.1_

  - [x] 12.2 Implementar lógica de seleção de waypoints e cálculo de rota
    - Novo estado `routeWaypoints` (array de contatos selecionados) e `routeData` (geometria, distância, tempo)
    - Quando `layers.rotas` é true, clique em contato adiciona/remove waypoint com marcador numerado
    - Com 2+ waypoints: chamar `https://router.project-osrm.org/route/v1/driving/{coords}?overview=full&geometries=geojson`
    - Renderizar polyline via MapLibre source + line layer (azul, largura 4px)
    - Fallback: se OSRM falha, exibir snackbar de erro e desenhar LineString reta entre waypoints
    - _Requisitos: 7.2, 7.3, 7.5_

  - [x] 12.3 Criar componente `RoutesPanel` (inline ou extraído) para exibir informações da rota
    - Painel flutuante sobre o mapa com: lista de waypoints numerados, botão de remoção por waypoint, distância total (km), tempo estimado (min)
    - Recalcular rota automaticamente ao remover waypoint
    - Limpar tudo quando camada é desativada
    - _Requisitos: 7.4, 7.6, 7.7_

  - [ ]* 12.4 Escrever teste de propriedade para construção de URL OSRM
    - **Propriedade 14: Construção de URL OSRM a partir de waypoints**
    - **Valida: Requisitos 7.3, 7.7**

  - [ ]* 12.5 Escrever teste de propriedade para fallback de linha reta
    - **Propriedade 15: Fallback de linha reta entre waypoints**
    - **Valida: Requisitos 7.5**

- [x] 13. Checkpoint Final
  - Garantir que todas as camadas funcionam, endpoints respondem corretamente, migrations rodam sem erro. Perguntar ao usuário se há dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade usam `fast-check` conforme definido no design
- Testes unitários validam exemplos específicos e edge cases
