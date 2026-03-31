# Plano de Implementação: Funcionalidades Políticas Avançadas

## Visão Geral

Implementação incremental de 10 funcionalidades avançadas do CRM Político, começando pelas migrations e modelos de dados, passando pelos 10 novos endpoints no GeoKPIController, e finalizando com os componentes frontend (5 novas camadas, 4 novos componentes, 4 hooks, clusterização e geração de PDF). Cada bloco é validado por checkpoints intermediários.

## Tarefas

- [x] 1. Criar migrations e atualizar modelos de dados
  - [x] 1.1 Criar migration `backend/src/database/migrations/20260520000001-create-field-tracking-records.ts`
    - CREATE TABLE `FieldTrackingRecords` com campos: `id` (PK, auto-increment), `companyId` (FK → Companies, NOT NULL), `userId` (FK → Users, NOT NULL), `latitude` (DECIMAL(10,8), NOT NULL), `longitude` (DECIMAL(11,8), NOT NULL), `timestamp` (DATETIME, NOT NULL), `accuracy` (DECIMAL(8,2), nullable), `createdAt`, `updatedAt`
    - Método `down` deve DROP TABLE
    - _Requisitos: 4.7_

  - [x] 1.2 Criar migration `backend/src/database/migrations/20260520000002-add-sentiment-to-tickets.ts`
    - ADD COLUMN `sentiment` VARCHAR nullable à tabela `Tickets`
    - Método `down` deve REMOVE COLUMN
    - _Requisitos: 7.1, 7.2_

  - [x] 1.3 Criar modelo `backend/src/models/FieldTrackingRecord.ts`
    - Definir model Sequelize com campos: `id`, `companyId`, `userId`, `latitude`, `longitude`, `timestamp`, `accuracy`
    - Associações: `BelongsTo(Company)`, `BelongsTo(User)`
    - _Requisitos: 4.2, 4.7_

  - [x] 1.4 Adicionar campo `sentiment` ao modelo `backend/src/models/Ticket.ts`
    - `@AllowNull(true) @Default(null) @Column sentiment: string`
    - Valores aceitos: `'positive'`, `'neutral'`, `'critical'`, `null`
    - _Requisitos: 7.1_

- [x] 2. Implementar endpoints de dados socioeconômicos e déficit de infraestrutura
  - [x] 2.1 Implementar `GET /geo-kpis/socioeconomic-data` no GeoKPIController
    - Buscar dados da API IBGE (setores censitários) com cache local
    - Filtrar por `req.geoScope` (estado/cidade)
    - Retornar array de setores com `sectorCode`, `polygon`, `averageIncome`, `educationIndex`, `estimatedPopulation`, `idhScore`
    - Retornar 503 se API IBGE indisponível
    - _Requisitos: 1.2, 1.3, 1.7_

  - [x] 2.2 Implementar `GET /geo-kpis/infrastructure-deficit` no GeoKPIController
    - Contar Tickets com tags de infraestrutura agrupados por bairro
    - Cruzar com dados IBGE de saneamento/pavimentação
    - Calcular `infrastructureScore` (0-1) e `deficitLevel` (critical/moderate/adequate)
    - Retornar dados parciais com flag `externalDataAvailable: false` se IBGE indisponível
    - _Requisitos: 2.2, 2.3, 2.7_

  - [ ]* 2.3 Escrever teste de propriedade para mapeamento de cor por IDH
    - **Propriedade 1: Mapeamento de cor por faixa de IDH**
    - **Valida: Requisitos 1.4**

  - [ ]* 2.4 Escrever teste de propriedade para cálculo de nível de déficit
    - **Propriedade 2: Cálculo de nível de déficit e mapeamento de cor**
    - **Valida: Requisitos 2.3, 2.4**


- [x] 3. Implementar endpoint do simulador eleitoral
  - [x] 3.1 Implementar `GET /geo-kpis/electoral-simulation` no GeoKPIController
    - Aceitar parâmetros `targetVotes` e `seats` (obrigatórios, positivos)
    - Contar contatos por bairro dentro do `req.geoScope`
    - Calcular `quotient = targetVotes / seats`, `globalDeficit = targetVotes - totalContacts`
    - Calcular `proportionalTarget` e `deficit` por bairro
    - Retornar `top10Deficit` ordenado por maior déficit
    - Retornar 400 se parâmetros ausentes ou inválidos
    - _Requisitos: 3.2, 3.3, 3.6, 3.7_

  - [ ]* 3.2 Escrever teste de propriedade para distribuição proporcional
    - **Propriedade 3: Distribuição proporcional do simulador eleitoral**
    - **Valida: Requisitos 3.3, 3.6, 3.7**

  - [ ]* 3.3 Escrever teste de propriedade para cor por déficit percentual
    - **Propriedade 4: Mapeamento de cor por déficit percentual do simulador**
    - **Valida: Requisitos 3.4**

- [x] 4. Implementar endpoints de equipes de campo
  - [x] 4.1 Implementar `POST /geo-kpis/field-tracking` no GeoKPIController
    - Aceitar `latitude`, `longitude` (obrigatórios, ranges válidos) e `accuracy` (opcional)
    - Associar ao `req.user.id` e `req.user.companyId`
    - Criar FieldTrackingRecord com `timestamp = new Date()`
    - Retornar 400 se coordenadas ausentes ou fora do range
    - _Requisitos: 4.2, 4.7_

  - [x] 4.2 Implementar `GET /geo-kpis/field-tracking` no GeoKPIController
    - Aceitar parâmetros `startDate`, `endDate` (obrigatórios) e `userId` (opcional)
    - Filtrar por `req.geoScope` e período
    - Retornar registros agrupados por usuário com cores atribuídas
    - Retornar 400 se período ausente
    - _Requisitos: 4.3, 4.5, 4.8_

  - [ ]* 4.3 Escrever teste de propriedade para round-trip de registro de campo
    - **Propriedade 5: Round-trip de registro de campo**
    - **Valida: Requisitos 4.2, 4.7**

  - [ ]* 4.4 Escrever teste de propriedade para filtragem por período e usuário
    - **Propriedade 6: Filtragem de registros de campo por período e usuário**
    - **Valida: Requisitos 4.3, 4.5**

  - [ ]* 4.5 Escrever teste de propriedade para agrupamento de trilhas
    - **Propriedade 7: Agrupamento de trilhas por líder em ordem cronológica**
    - **Valida: Requisitos 4.4**

- [x] 5. Checkpoint — Garantir que migrations, modelos e endpoints 1-4 funcionam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 6. Implementar endpoints de timeline e comparação eleitoral
  - [x] 6.1 Implementar `GET /geo-kpis/contacts-timeline` no GeoKPIController
    - Agregar contatos por mês/ano dentro do `req.geoScope`
    - Calcular `cumulativeCount` (monotonicamente não-decrescente) e `newCount` por mês
    - Retornar coordenadas dos contatos por snapshot para renderização
    - Retornar array vazio com `totalMonths: 0` se não houver contatos
    - _Requisitos: 5.3, 5.4_

  - [x] 6.2 Implementar `GET /geo-kpis/electoral-comparison` no GeoKPIController
    - Aceitar parâmetros `year` e `candidateIds` (obrigatórios)
    - Consultar ElectoralResult agrupado por zona e candidato
    - Calcular `percentage`, `winnerId` por zona e `differenceFromReference`
    - Atribuir cores distintas por candidato
    - Retornar 400 se parâmetros ausentes; 200 com `zones: []` se sem dados
    - _Requisitos: 6.3, 6.4, 6.5, 6.7_

  - [ ]* 6.3 Escrever teste de propriedade para snapshots mensais cumulativos
    - **Propriedade 8: Snapshots mensais da timeline com contagens cumulativas monotônicas**
    - **Valida: Requisitos 5.2, 5.3, 5.4**

  - [ ]* 6.4 Escrever teste de propriedade para comparação eleitoral
    - **Propriedade 9: Comparação eleitoral — vencedor e cálculos de percentual/diferença**
    - **Valida: Requisitos 6.3, 6.4, 6.5**

- [x] 7. Implementar endpoints de sentimento e zonas esquecidas
  - [x] 7.1 Implementar `GET /geo-kpis/sentiment-by-region` no GeoKPIController
    - Agregar Tickets por sentimento e bairro (via Contact.neighborhood) dentro do `req.geoScope`
    - Tickets com `sentiment = null` contados como `neutral`
    - Calcular `predominant` (em empate: critical > neutral > positive)
    - Garantir `positive + neutral + critical === total`
    - _Requisitos: 7.4, 7.5, 7.7_

  - [x] 7.2 Implementar `GET /geo-kpis/forgotten-zones` no GeoKPIController
    - Aceitar parâmetro `days` (padrão 60)
    - Identificar bairros sem Tickets nem eventos nos últimos N dias dentro do `req.geoScope`
    - Bairros sem nenhuma atividade registrada sempre incluídos
    - Retornar `daysSinceLastActivity`, `lastEventDate`, `contactCount`
    - _Requisitos: 8.2, 8.3, 8.4_

  - [ ]* 7.3 Escrever teste de propriedade para sentimento predominante
    - **Propriedade 10: Determinação de sentimento predominante e invariante de soma**
    - **Valida: Requisitos 7.4, 7.5, 7.7**

  - [ ]* 7.4 Escrever teste de propriedade para zonas esquecidas
    - **Propriedade 11: Filtragem de zonas esquecidas por período de inatividade**
    - **Valida: Requisitos 8.2, 8.3, 8.4**

  - [ ]* 7.5 Escrever teste de propriedade para escopo geográfico socioeconômico
    - **Propriedade 16: Endpoint socioeconômico respeita escopo geográfico**
    - **Valida: Requisitos 1.3**


- [x] 8. Registrar rotas dos novos endpoints no backend
  - [x] 8.1 Adicionar todas as novas rotas em `backend/src/routes/geoKPIRoutes.ts`
    - `GET /geo-kpis/socioeconomic-data` com `isAuth` + `geoScope`
    - `GET /geo-kpis/infrastructure-deficit` com `isAuth` + `geoScope`
    - `GET /geo-kpis/electoral-simulation` com `isAuth` + `geoScope`
    - `POST /geo-kpis/field-tracking` com `isAuth` + `geoScope`
    - `GET /geo-kpis/field-tracking` com `isAuth` + `geoScope`
    - `GET /geo-kpis/contacts-timeline` com `isAuth` + `geoScope`
    - `GET /geo-kpis/electoral-comparison` com `isAuth` + `geoScope`
    - `GET /geo-kpis/sentiment-by-region` com `isAuth` + `geoScope`
    - `GET /geo-kpis/forgotten-zones` com `isAuth` + `geoScope`
    - _Requisitos: 1.3, 2.3, 3.6, 4.2, 4.3, 5.3, 6.5, 7.5, 8.3_

- [x] 9. Checkpoint — Garantir que todo o backend funciona
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 10. Implementar novas camadas no frontend (LAYER_DEFINITIONS + hooks)
  - [x] 10.1 Adicionar 5 novas entradas em `LAYER_DEFINITIONS` em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - `socioeconomico` (Dados Socioeconômicos), `deficitInfra` (Déficit de Infraestrutura), `equipeCampo` (Equipes de Campo), `sentimento` (Sentimento), `zonasEsquecidas` (Zonas Esquecidas)
    - Cada entrada com `id`, `label`, `icon` e `defaultOn: false`
    - _Requisitos: 1.1, 2.1, 4.1, 7.3, 8.1_

  - [x] 10.2 Criar hook `useFieldTracking` em `frontend-berry/src/views/helpchat/mapa-interativo/hooks/useFieldTracking.js`
    - Gerenciar estado de registros de campo (fetch via `GET /geo-kpis/field-tracking`)
    - Filtros de líder e período
    - Atribuir cores distintas por líder
    - Agrupar registros em trilhas (LineString GeoJSON) por usuário em ordem cronológica
    - _Requisitos: 4.3, 4.4, 4.5_

  - [x] 10.3 Criar hook `useContactsTimeline` em `frontend-berry/src/views/helpchat/mapa-interativo/hooks/useContactsTimeline.js`
    - Gerenciar snapshots mensais (fetch via `GET /geo-kpis/contacts-timeline`)
    - Controlar posição do slider e filtragem de contatos por mês
    - Posição inicial = mês atual
    - _Requisitos: 5.2, 5.3, 5.4, 5.7_

  - [x] 10.4 Criar hook `useElectoralComparison` em `frontend-berry/src/views/helpchat/mapa-interativo/hooks/useElectoralComparison.js`
    - Gerenciar seleção de ano e candidatos
    - Fetch via `GET /geo-kpis/electoral-comparison`
    - Preparar dados GeoJSON para renderização de polígonos coloridos por vencedor
    - _Requisitos: 6.2, 6.3, 6.4_

  - [x] 10.5 Criar hook `useWalkingMapPDF` em `frontend-berry/src/views/helpchat/mapa-interativo/hooks/useWalkingMapPDF.js`
    - Gerenciar seleção de área retangular via MapboxDraw
    - Filtrar contatos com `booleanPointInPolygon` (Turf.js)
    - Gerar PDF com jsPDF + jsPDF-autotable (cabeçalho, imagem do mapa, tabela de contatos)
    - Suportar ordenação por rua (alfabético) e por proximidade (nearest-neighbor com Turf.js distance)
    - _Requisitos: 10.2, 10.4, 10.5, 10.6, 10.7_

- [x] 11. Implementar componentes frontend de simulador e timeline
  - [x] 11.1 Criar componente `SimuladorEleitoral` em `frontend-berry/src/views/helpchat/mapa-interativo/components/SimuladorEleitoral.jsx`
    - Dialog MUI com inputs de meta de votos e cadeiras
    - Fetch via `GET /geo-kpis/electoral-simulation` com parâmetros do formulário
    - Exibir resumo: meta total, contatos atuais, déficit global, top 10 bairros
    - Recalcular em tempo real ao ajustar inputs
    - Renderizar fill layer no mapa com cores por déficit (vermelho >50%, amarelo 20-50%, verde ≤20%)
    - _Requisitos: 3.1, 3.2, 3.4, 3.5, 3.7_

  - [x] 11.2 Criar componente `TimelineSlider` em `frontend-berry/src/views/helpchat/mapa-interativo/components/TimelineSlider.jsx`
    - MUI Slider na parte inferior do mapa
    - Labels de mês/ano nos marks do slider
    - Contador de contatos acumulados ao lado
    - Ao mover, filtrar contatos exibidos no mapa por `createdAt <= mêsSelecionado`
    - Posição final = todos os contatos (comportamento padrão)
    - Integrar com hook `useContactsTimeline`
    - _Requisitos: 5.1, 5.2, 5.5, 5.6_


- [x] 12. Implementar componentes frontend de comparação eleitoral e equipes de campo
  - [x] 12.1 Criar componente `ComparacaoEleitoralPanel` em `frontend-berry/src/views/helpchat/mapa-interativo/components/ComparacaoEleitoralPanel.jsx`
    - Painel lateral com seletores de ano e candidatos (Autocomplete MUI)
    - Ativar modo de comparação no mapa: polígonos de zonas coloridos por vencedor
    - Exibir percentual e diferença em cada polígono
    - Popup ao clicar com tabela detalhada de votos por candidato
    - Mensagem informativa se sem dados para o ano selecionado
    - Integrar com hook `useElectoralComparison`
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7_

  - [x] 12.2 Criar componente `FieldTrackingPanel` em `frontend-berry/src/views/helpchat/mapa-interativo/components/FieldTrackingPanel.jsx`
    - Painel lateral com filtros de líder (select) e período (date pickers)
    - Renderizar trilhas como line layers coloridas por líder no MapLibre
    - Modo "Cobertura": heatmap de áreas visitadas vs não visitadas
    - Mensagem informativa se sem registros no período
    - Integrar com hook `useFieldTracking`
    - _Requisitos: 4.1, 4.4, 4.5, 4.6, 4.8_

- [x] 13. Implementar componente de mapa de caminhada e clusterização
  - [x] 13.1 Criar componente `WalkingMapDialog` em `frontend-berry/src/views/helpchat/mapa-interativo/components/WalkingMapDialog.jsx`
    - Botão "Gerar Mapa de Caminhada" no mapa
    - Ativar MapboxDraw para seleção de área retangular
    - Dialog de configuração: título, filtro por pipeline, ordenação (rua/proximidade)
    - Gerar PDF via hook `useWalkingMapPDF`
    - Capturar imagem do canvas MapLibre para incluir no PDF
    - Mensagem informativa se área sem contatos
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.7, 10.8_

  - [x] 13.2 Implementar clusterização dinâmica de contatos no MapaInterativoPage
    - Configurar source MapLibre com `cluster: true`, `clusterMaxZoom: 14`, `clusterRadius: 50`
    - Adicionar circle layer para clusters com tamanho proporcional a `point_count` (15-40px)
    - Adicionar symbol layer para contagem no cluster
    - Cor do cluster baseada no estágio predominante do pipeline (via `clusterProperties`)
    - Click no cluster → zoom para expandir
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

  - [ ]* 13.3 Escrever teste de propriedade para tamanho de cluster
    - **Propriedade 12: Tamanho de cluster proporcional à contagem de pontos**
    - **Valida: Requisitos 9.4**

  - [ ]* 13.4 Escrever teste de propriedade para cor de cluster por pipeline
    - **Propriedade 13: Cor de cluster por estágio predominante do pipeline**
    - **Valida: Requisitos 9.5**

  - [ ]* 13.5 Escrever teste de propriedade para filtragem geoespacial (mapa de caminhada)
    - **Propriedade 14: Filtragem geoespacial de contatos por polígono**
    - **Valida: Requisitos 10.5**

  - [ ]* 13.6 Escrever teste de propriedade para ordenação de contatos
    - **Propriedade 15: Ordenação de contatos no mapa de caminhada**
    - **Valida: Requisitos 10.6**

- [x] 14. Integrar camadas no MapaInterativoPage
  - [x] 14.1 Integrar camada socioeconômica no MapaInterativoPage
    - Fetch via `GET /geo-kpis/socioeconomic-data` quando camada ativada
    - Renderizar fill layer com escala de cores por IDH (verde ≥0.700, amarelo 0.500-0.699, vermelho <0.500)
    - Popup ao clicar com renda média, escolaridade e população
    - Remover sources/layers ao desativar
    - _Requisitos: 1.1, 1.2, 1.4, 1.5, 1.6_

  - [x] 14.2 Integrar camada de déficit de infraestrutura no MapaInterativoPage
    - Fetch via `GET /geo-kpis/infrastructure-deficit` quando camada ativada
    - Renderizar fill layer com cores por nível (vermelho=critical, laranja=moderate, verde=adequate)
    - Popup ao clicar com contagem de atendimentos, tipo de carência e score
    - Remover sources/layers ao desativar
    - _Requisitos: 2.1, 2.2, 2.4, 2.5, 2.6_

  - [x] 14.3 Integrar camada de sentimento no MapaInterativoPage
    - Fetch via `GET /geo-kpis/sentiment-by-region` quando camada ativada
    - Renderizar fill layer por bairro (verde=positive, amarelo=neutral, vermelho=critical)
    - Popup ao clicar com contagens de positivos, neutros e críticos
    - Remover sources/layers ao desativar
    - _Requisitos: 7.3, 7.4, 7.6_

  - [x] 14.4 Integrar camada de zonas esquecidas no MapaInterativoPage
    - Fetch via `GET /geo-kpis/forgotten-zones` quando camada ativada
    - Renderizar fill layer vermelho semitransparente nos bairros esquecidos
    - Seletor de período (60/75/90 dias) no painel lateral
    - Badge de notificação no ícone da camada com quantidade de zonas
    - Popup ao clicar com nome do bairro, última atividade e contagem de contatos
    - Mensagem informativa se sem zonas esquecidas
    - _Requisitos: 8.1, 8.2, 8.4, 8.5, 8.6, 8.7_

- [x] 15. Checkpoint final — Garantir que tudo funciona end-to-end
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude (fast-check, 100 iterações)
- Testes unitários validam exemplos específicos e edge cases
- Todos os novos endpoints usam middleware `isAuth` + `geoScope`
- Linguagem de implementação: JavaScript/TypeScript (conforme stack existente)
