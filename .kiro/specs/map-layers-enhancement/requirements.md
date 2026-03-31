# Documento de Requisitos — Melhorias nas Camadas do Mapa Interativo

## Introdução

Este documento especifica os requisitos para melhorias nas camadas do mapa interativo do HelpChat CRM Político. As melhorias abrangem cinco áreas: conversão do raio de influência para círculos geográficos reais, implementação completa de zonas eleitorais com polígonos, implementação do comparativo eleitoral com dados de votação, sistema de categorização de tags para filtragem de camadas, e implementação da camada de rotas entre contatos.

## Glossário

- **Mapa_Interativo**: Página principal do mapa (`mapa-interativo/index.jsx`) que renderiza contatos e camadas usando MapLibre GL.
- **MapLibre**: Biblioteca de renderização de mapas vetoriais usada no frontend.
- **Turf_js**: Biblioteca de análise geoespacial usada para cálculos de buffer, union e point-in-polygon.
- **Camada**: Layer visual no mapa que pode ser ativada/desativada pelo usuário.
- **Raio_de_Influencia**: Camada que exibe a área de influência geográfica ao redor de lideranças (contatos nos estágios Fidelizado/Conquistado).
- **Zona_Eleitoral**: Região geográfica definida por um polígono que agrupa seções eleitorais.
- **Comparativo_Eleitoral**: Camada que exibe resultados de votação por zona eleitoral com codificação visual por percentual.
- **Tag**: Etiqueta associada a contatos para classificação. Modelo existente no backend (`Tag.ts`).
- **Categoria_de_Tag**: Campo de classificação adicionado ao modelo Tag para agrupar tags por tipo (atendimento, evento, proposição, urgente, etc.).
- **Camada_de_Rotas**: Camada que exibe rotas de navegação entre contatos selecionados no mapa.
- **GeoKPI_Controller**: Controller backend que fornece dados geoespaciais para o mapa (`GeoKPIController.ts`).
- **ELECTORAL_LEVELS**: Constante já definida no frontend que mapeia faixas de percentual de votos a cores.
- **Contact**: Modelo de contato no backend, já possui campos `zonaEleitoral`, `secaoEleitoral`, `latitude` e `longitude`.
- **ZoneGoal**: Modelo existente para metas por zona com polígono e meta de contatos.

## Requisitos

### Requisito 1: Raio de Influência Geográfico

**User Story:** Como operador do CRM político, eu quero visualizar o raio de influência das lideranças como círculos geográficos reais no mapa, para que a área de cobertura reflita a escala real e se ajuste corretamente ao zoom.

#### Critérios de Aceitação

1. WHEN a Camada "Raio de Influência" é ativada, THE Mapa_Interativo SHALL renderizar um círculo geográfico ao redor de cada contato nos estágios Fidelizado ou Conquistado usando uma camada de preenchimento (fill layer) do MapLibre com geometria GeoJSON gerada por Turf_js buffer.
2. THE Mapa_Interativo SHALL usar um raio padrão de 500 metros para gerar os círculos de influência via `@turf/buffer`.
3. WHEN o usuário altera o nível de zoom do mapa, THE Mapa_Interativo SHALL escalar os círculos de influência proporcionalmente à projeção geográfica, mantendo o raio real em metros constante.
4. THE Mapa_Interativo SHALL renderizar os círculos de influência com preenchimento semitransparente verde (`rgba(76,175,80,0.15)`) e borda verde semitransparente (`rgba(76,175,80,0.5)`), consistente com o estilo visual atual.
5. WHEN a Camada "Raio de Influência" é desativada, THE Mapa_Interativo SHALL remover os círculos geográficos do mapa e liberar os recursos da source/layer do MapLibre.

### Requisito 2: Modelo e CRUD de Zonas Eleitorais

**User Story:** Como administrador do CRM político, eu quero cadastrar e gerenciar zonas eleitorais com polígonos geográficos, para que os contatos possam ser associados a zonas e visualizados no mapa.

#### Critérios de Aceitação

1. THE GeoKPI_Controller SHALL expor um endpoint CRUD (`POST /geo-kpis/electoral-zones`, `GET /geo-kpis/electoral-zones`, `PUT /geo-kpis/electoral-zones/:id`, `DELETE /geo-kpis/electoral-zones/:id`) para gerenciar zonas eleitorais.
2. THE backend SHALL armazenar cada Zona_Eleitoral com os campos: `id`, `companyId`, `zoneName` (string), `zoneNumber` (integer), `polygon` (JSONB no formato GeoJSON Polygon), `sectionCount` (integer) e timestamps.
3. WHEN um `POST /geo-kpis/electoral-zones` é recebido com dados válidos, THE GeoKPI_Controller SHALL criar a Zona_Eleitoral e retornar o registro criado com status 201.
4. WHEN um `POST /geo-kpis/electoral-zones` é recebido sem `zoneName` ou sem `polygon`, THE GeoKPI_Controller SHALL retornar status 400 com mensagem descritiva do campo ausente.
5. WHEN um `GET /geo-kpis/electoral-zones` é recebido, THE GeoKPI_Controller SHALL retornar todas as zonas eleitorais da empresa do usuário autenticado, incluindo a contagem de contatos associados a cada zona.
6. WHEN um `DELETE /geo-kpis/electoral-zones/:id` é recebido para uma zona que pertence a outra empresa, THE GeoKPI_Controller SHALL retornar status 404.

### Requisito 3: Renderização de Zonas Eleitorais no Mapa

**User Story:** Como operador do CRM político, eu quero visualizar as zonas eleitorais como polígonos coloridos no mapa com rótulos, para que eu possa identificar a distribuição geográfica dos eleitores.

#### Critérios de Aceitação

1. WHEN a Camada "Zonas Eleitorais" é ativada, THE Mapa_Interativo SHALL buscar as zonas eleitorais via `GET /geo-kpis/electoral-zones` e renderizar cada zona como um polígono preenchido no mapa usando uma source GeoJSON e layers fill/line/symbol do MapLibre.
2. THE Mapa_Interativo SHALL codificar a cor de preenchimento de cada polígono de Zona_Eleitoral com base na densidade de contatos associados: verde para alta densidade, amarelo para média e vermelho para baixa.
3. THE Mapa_Interativo SHALL exibir um rótulo centralizado em cada polígono de Zona_Eleitoral contendo o nome da zona e o número de contatos.
4. WHEN a Camada "Zonas Eleitorais" é desativada, THE Mapa_Interativo SHALL remover os polígonos, rótulos e sources do MapLibre associados às zonas eleitorais.
5. WHEN nenhuma Zona_Eleitoral está cadastrada, THE Mapa_Interativo SHALL exibir uma mensagem informativa ao usuário indicando que não há zonas eleitorais configuradas.

### Requisito 4: Modelo e Endpoint de Resultados Eleitorais

**User Story:** Como administrador do CRM político, eu quero importar e gerenciar resultados eleitorais por zona, para que o comparativo eleitoral possa ser visualizado no mapa.

#### Critérios de Aceitação

1. THE backend SHALL armazenar cada resultado eleitoral (ElectoralResult) com os campos: `id`, `companyId`, `electoralZoneId` (FK para ElectoralZone), `candidateName` (string), `partyName` (string), `votes` (integer), `totalVotes` (integer), `year` (integer) e timestamps.
2. THE GeoKPI_Controller SHALL expor um endpoint `POST /geo-kpis/electoral-results/import` que aceite um array de resultados eleitorais e os insira em lote (bulk create) para a empresa do usuário autenticado.
3. WHEN o endpoint de importação recebe um registro com `electoralZoneId` inexistente, THE GeoKPI_Controller SHALL ignorar o registro inválido e continuar processando os demais, retornando um resumo com contagem de importados e ignorados.
4. THE GeoKPI_Controller SHALL expor um endpoint `GET /geo-kpis/electoral-results` que retorne os resultados eleitorais agrupados por zona, incluindo o percentual de votos calculado (`votes / totalVotes * 100`) para cada candidato.
5. WHEN o endpoint `GET /geo-kpis/electoral-results` recebe o parâmetro `year`, THE GeoKPI_Controller SHALL filtrar os resultados pelo ano especificado.
6. THE GeoKPI_Controller SHALL expor um endpoint `DELETE /geo-kpis/electoral-results/:id` para remover um resultado eleitoral individual.

### Requisito 5: Renderização do Comparativo Eleitoral no Mapa

**User Story:** Como operador do CRM político, eu quero visualizar o comparativo eleitoral no mapa com marcadores proporcionais e codificação por cor, para que eu possa analisar o desempenho eleitoral por zona geográfica.

#### Critérios de Aceitação

1. WHEN a Camada "Comparativo Eleitoral" é ativada, THE Mapa_Interativo SHALL buscar os resultados eleitorais via `GET /geo-kpis/electoral-results` e renderizar marcadores proporcionais no centroide de cada Zona_Eleitoral.
2. THE Mapa_Interativo SHALL dimensionar cada marcador proporcionalmente ao total de votos da zona (`totalVotes`), usando uma escala de raio entre 10px e 40px.
3. THE Mapa_Interativo SHALL colorir cada marcador de acordo com o percentual de votos do candidato principal, usando os níveis definidos em ELECTORAL_LEVELS: verde para ≥60%, azul para 40-59%, amarelo para 25-39% e vermelho para <25%.
4. WHEN o usuário clica em um marcador de Comparativo_Eleitoral, THE Mapa_Interativo SHALL exibir um popup com o nome da zona, o ano da eleição, e uma lista de candidatos com nome, partido, votos e percentual.
5. WHEN a Camada "Comparativo Eleitoral" é desativada, THE Mapa_Interativo SHALL remover os marcadores e sources do MapLibre associados ao comparativo.
6. WHEN não existem resultados eleitorais cadastrados, THE Mapa_Interativo SHALL exibir uma mensagem informativa ao usuário indicando que não há dados de comparativo eleitoral.

### Requisito 6: Sistema de Categorização de Tags

**User Story:** Como administrador do CRM político, eu quero categorizar tags por tipo (atendimento, evento, proposição, urgente, etc.), para que as camadas do mapa filtrem contatos pela categoria da tag em vez de depender do nome.

#### Critérios de Aceitação

1. THE backend SHALL adicionar um campo `category` (string, nullable) ao modelo Tag, permitindo valores como "atendimento", "evento", "proposicao", "urgente" e outros valores customizados.
2. THE backend SHALL criar uma migration para adicionar a coluna `category` à tabela `Tags`.
3. WHEN o endpoint de listagem de tags (`GET /tags/list`) é chamado, THE backend SHALL incluir o campo `category` na resposta de cada tag.
4. WHEN o endpoint de criação/edição de tag é chamado com um valor de `category`, THE backend SHALL persistir o valor da categoria.
5. THE Mapa_Interativo SHALL usar o campo `category` da tag para filtrar contatos nas camadas Atendimentos, Eventos e Proposições, verificando se `tag.category === 'atendimento'`, `tag.category === 'evento'` ou `tag.category === 'proposicao'` respectivamente.
6. IF o campo `category` de uma tag é nulo ou vazio, THEN THE Mapa_Interativo SHALL aplicar fallback para a lógica atual de correspondência por nome (`tag.name.toLowerCase().includes(...)`), garantindo compatibilidade retroativa.
7. THE Mapa_Interativo SHALL usar a mesma lógica de fallback para o cálculo dos KPIs (contagem de atendimentos, eventos, proposições e urgentes) exibidos nos cards superiores.

### Requisito 7: Camada de Rotas entre Contatos

**User Story:** Como operador do CRM político, eu quero planejar rotas entre contatos selecionados no mapa, para que eu possa otimizar visitas de campo visualizando distância e tempo estimado.

#### Critérios de Aceitação

1. WHEN a Camada "Rotas" é adicionada ao LAYER_DEFINITIONS, THE Mapa_Interativo SHALL exibir a opção "Rotas" no painel de camadas com o ícone correspondente.
2. WHEN a Camada "Rotas" é ativada, THE Mapa_Interativo SHALL permitir que o usuário selecione dois ou mais contatos no mapa como waypoints da rota, exibindo marcadores numerados nos pontos selecionados.
3. WHEN dois ou mais waypoints são selecionados, THE Mapa_Interativo SHALL calcular a rota usando a API OSRM pública (`router.project-osrm.org/route/v1/driving/`) e renderizar a polyline resultante no mapa como uma linha azul com largura de 4px.
4. WHEN a rota é calculada, THE Mapa_Interativo SHALL exibir a distância total em quilômetros e o tempo estimado em minutos em um painel informativo sobre o mapa.
5. IF a API de roteamento retorna erro ou está indisponível, THEN THE Mapa_Interativo SHALL exibir uma mensagem de erro ao usuário e desenhar uma linha reta (fallback) entre os waypoints.
6. WHEN a Camada "Rotas" é desativada, THE Mapa_Interativo SHALL remover a polyline, os marcadores de waypoint e o painel informativo do mapa.
7. THE Mapa_Interativo SHALL permitir que o usuário remova waypoints individuais clicando em um botão de remoção no marcador numerado, recalculando a rota automaticamente.
