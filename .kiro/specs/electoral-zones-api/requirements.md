# Documento de Requisitos — Electoral Zones API

## Introdução

Este documento especifica os requisitos para a API de Zonas Eleitorais do Centro de Inteligência Territorial. A funcionalidade permite importar dados de locais de votação do TSE (Tribunal Superior Eleitoral), geocodificar endereços sem coordenadas, armazenar os pontos com geometria nativa PostGIS, e servir os dados via endpoints GeoJSON e MVT (Mapbox Vector Tiles) otimizados para renderização em mapa Leaflet.

O sistema já possui um modelo `ElectoralZone` com polígonos JSONB e um `GeocodingService` baseado em Nominatim. Esta feature cria uma nova tabela `VotingLocations` com geometria PostGIS nativa, um pipeline de importação TSE, e endpoints espaciais de alta performance.

## Glossário

- **TSE_Importer**: Serviço responsável por consumir dados abertos do TSE (portal CKAN ou CSV de "Locais de Votação") e persistir os registros na tabela VotingLocations
- **VotingLocation**: Registro de local de votação contendo zona eleitoral, seção, nome do local, endereço e coordenadas geográficas
- **Geocoder**: Serviço que converte endereços textuais em coordenadas geográficas (latitude/longitude) utilizando OpenStreetMap Nominatim ou Google Maps Geocoding API
- **GeoJSON_Endpoint**: Rota da API que retorna locais de votação no formato GeoJSON (RFC 7946) para consumo pelo componente de mapa Leaflet
- **MVT_Endpoint**: Rota da API que retorna Mapbox Vector Tiles gerados via PostGIS `ST_AsMVT` para renderização eficiente de grandes volumes de pontos
- **BoundingBox**: Retângulo geográfico definido por coordenadas mínimas e máximas (west, south, east, north) usado para filtrar dados espaciais visíveis no viewport do mapa
- **PostGIS**: Extensão espacial do PostgreSQL que adiciona tipos de dados geométricos e funções de consulta espacial
- **SRID_4326**: Sistema de referência de coordenadas WGS 84, padrão para GPS e dados geográficos web
- **MVT**: Mapbox Vector Tiles — formato binário de tiles vetoriais para renderização eficiente de grandes conjuntos de dados geográficos
- **FeatureCollection**: Objeto GeoJSON raiz que contém um array de Features, cada uma com geometria e propriedades

## Requisitos

### Requisito 1: Habilitar extensão PostGIS

**User Story:** Como desenvolvedor, eu quero que a extensão PostGIS esteja habilitada no banco de dados, para que consultas espaciais nativas e tipos GEOMETRY estejam disponíveis.

#### Critérios de Aceitação

1. THE Migration SHALL executar `CREATE EXTENSION IF NOT EXISTS postgis` no banco de dados PostgreSQL
2. IF a extensão PostGIS já estiver habilitada, THEN THE Migration SHALL completar sem erro

### Requisito 2: Criar tabela de Locais de Votação

**User Story:** Como desenvolvedor, eu quero uma tabela `VotingLocations` com geometria PostGIS nativa, para que os locais de votação do TSE sejam armazenados com suporte a consultas espaciais.

#### Critérios de Aceitação

1. THE Migration SHALL criar a tabela `VotingLocations` com as colunas: id (PK auto-increment), companyId (FK para Companies), zonaNumero (INTEGER), secao (VARCHAR), localNome (VARCHAR), endereco (VARCHAR), bairro (VARCHAR), municipio (VARCHAR), uf (CHAR 2), geom (GEOMETRY Point, SRID 4326), geocodingStatus (ENUM: pending, success, failed), sourceFile (VARCHAR), createdAt e updatedAt
2. THE Migration SHALL criar um índice espacial GIST na coluna geom
3. THE Migration SHALL criar um índice composto em (companyId, uf, municipio) para filtros frequentes
4. THE Migration SHALL criar um índice em (companyId, zonaNumero) para buscas por zona

### Requisito 3: Importar dados do TSE

**User Story:** Como operador do sistema, eu quero importar dados de locais de votação a partir de arquivos CSV do TSE, para que a base de dados contenha os locais de votação atualizados.

#### Critérios de Aceitação

1. WHEN um arquivo CSV do TSE no formato "Locais de Votação" for enviado, THE TSE_Importer SHALL parsear o arquivo e criar registros VotingLocation para cada linha válida
2. WHEN um registro importado possuir coordenadas de latitude e longitude válidas, THE TSE_Importer SHALL armazenar o ponto geométrico com SRID 4326 e definir geocodingStatus como "success"
3. WHEN um registro importado não possuir coordenadas, THE TSE_Importer SHALL criar o registro com geom NULL e geocodingStatus "pending"
4. IF uma linha do CSV contiver dados obrigatórios ausentes (zonaNumero, secao, localNome, municipio, uf), THEN THE TSE_Importer SHALL ignorar a linha e registrar o erro em log
5. WHEN a importação for concluída, THE TSE_Importer SHALL retornar um resumo contendo total de linhas processadas, total importado com sucesso, total ignorado por erro e total pendente de geocodificação
6. THE TSE_Importer SHALL associar todos os registros importados ao companyId do usuário autenticado
7. FOR ALL registros CSV válidos, parsear e serializar de volta para CSV SHALL produzir dados equivalentes ao original (propriedade round-trip)

### Requisito 4: Geocodificar locais de votação pendentes

**User Story:** Como operador do sistema, eu quero que locais de votação sem coordenadas sejam geocodificados automaticamente, para que todos os pontos possam ser exibidos no mapa.

#### Critérios de Aceitação

1. WHEN o processo de geocodificação for disparado, THE Geocoder SHALL buscar todos os VotingLocations com geocodingStatus "pending" para o companyId informado
2. WHEN um endereço for geocodificado com sucesso, THE Geocoder SHALL atualizar o campo geom com o ponto GEOMETRY (SRID 4326) e definir geocodingStatus como "success"
3. IF o Geocoder não conseguir resolver o endereço, THEN THE Geocoder SHALL definir geocodingStatus como "failed" e registrar o endereço em log
4. THE Geocoder SHALL respeitar o rate limit da API Nominatim de no máximo 1 requisição por segundo
5. WHILE o processo de geocodificação estiver em execução, THE Geocoder SHALL processar os registros em lotes de no máximo 50 registros por execução
6. THE Geocoder SHALL construir a query de geocodificação concatenando endereco, bairro, municipio, uf e "Brasil"

### Requisito 5: Endpoint GeoJSON de locais de votação

**User Story:** Como desenvolvedor frontend, eu quero um endpoint que retorne locais de votação no formato GeoJSON filtrados por bounding box, para que o componente Leaflet renderize a camada de zonas eleitorais.

#### Critérios de Aceitação

1. WHEN uma requisição GET for recebida em `/geo-kpis/voting-locations/geojson` com parâmetros bbox (west, south, east, north), THE GeoJSON_Endpoint SHALL retornar um FeatureCollection contendo os VotingLocations cujo geom esteja dentro do bounding box
2. THE GeoJSON_Endpoint SHALL utilizar a função PostGIS `ST_MakeEnvelope` com SRID 4326 para construir o filtro espacial
3. THE GeoJSON_Endpoint SHALL incluir nas propriedades de cada Feature: id, zonaNumero, secao, localNome, endereco, bairro, municipio e uf
4. THE GeoJSON_Endpoint SHALL filtrar os resultados pelo companyId do usuário autenticado
5. IF o parâmetro bbox não for fornecido ou for inválido, THEN THE GeoJSON_Endpoint SHALL retornar erro 400 com mensagem descritiva
6. WHERE o parâmetro uf for fornecido, THE GeoJSON_Endpoint SHALL filtrar os resultados adicionalmente pela UF informada
7. WHERE o parâmetro municipio for fornecido, THE GeoJSON_Endpoint SHALL filtrar os resultados adicionalmente pelo município informado
8. FOR ALL FeatureCollections retornadas, cada Feature SHALL conter type "Feature", geometry do tipo "Point" com coordenadas [longitude, latitude], e um objeto properties

### Requisito 6: Endpoint MVT para grandes volumes

**User Story:** Como desenvolvedor frontend, eu quero um endpoint MVT (Mapbox Vector Tiles), para que milhares de locais de votação sejam renderizados no mapa sem degradação de performance.

#### Critérios de Aceitação

1. WHEN uma requisição GET for recebida em `/geo-kpis/voting-locations/mvt/:z/:x/:y.pbf`, THE MVT_Endpoint SHALL retornar um tile vetorial binário gerado via PostGIS `ST_AsMVT`
2. THE MVT_Endpoint SHALL utilizar `ST_AsMVTGeom` para transformar as geometrias no sistema de coordenadas do tile
3. THE MVT_Endpoint SHALL utilizar `ST_TileEnvelope` para calcular o bounding box do tile a partir dos parâmetros z, x, y
4. THE MVT_Endpoint SHALL retornar o tile com Content-Type `application/x-protobuf`
5. THE MVT_Endpoint SHALL incluir as propriedades id, zonaNumero, secao, localNome e municipio em cada feature do tile
6. THE MVT_Endpoint SHALL filtrar os resultados pelo companyId do usuário autenticado
7. IF os parâmetros z, x ou y forem inválidos (não inteiros ou fora do range válido), THEN THE MVT_Endpoint SHALL retornar erro 400
8. WHEN o tile não contiver features, THE MVT_Endpoint SHALL retornar status 204 (No Content)

### Requisito 7: Rota de importação CSV via upload

**User Story:** Como operador do sistema, eu quero fazer upload de um arquivo CSV do TSE via API, para que a importação seja disparada de forma simples.

#### Critérios de Aceitação

1. WHEN uma requisição POST com multipart/form-data for recebida em `/geo-kpis/voting-locations/import`, THE API SHALL aceitar um arquivo CSV e delegar ao TSE_Importer
2. THE API SHALL validar que o arquivo enviado possui extensão .csv e tamanho máximo de 50MB
3. IF o arquivo não for um CSV válido, THEN THE API SHALL retornar erro 400 com mensagem descritiva
4. THE API SHALL exigir autenticação via middleware isAuth
5. WHEN a importação for concluída, THE API SHALL retornar status 200 com o resumo da importação (total processado, importado, ignorado, pendente de geocodificação)

### Requisito 8: Disparar geocodificação sob demanda

**User Story:** Como operador do sistema, eu quero disparar a geocodificação dos locais pendentes via API, para que os pontos sem coordenadas sejam resolvidos quando necessário.

#### Critérios de Aceitação

1. WHEN uma requisição POST for recebida em `/geo-kpis/voting-locations/geocode`, THE API SHALL iniciar o processo de geocodificação para os VotingLocations com geocodingStatus "pending" do companyId autenticado
2. THE API SHALL retornar status 202 (Accepted) imediatamente com o total de registros pendentes a serem processados
3. THE API SHALL executar a geocodificação de forma assíncrona após retornar a resposta
4. THE API SHALL exigir autenticação via middleware isAuth

### Requisito 9: Listagem e estatísticas de locais de votação

**User Story:** Como operador do sistema, eu quero consultar os locais de votação importados com filtros e estatísticas, para que eu possa acompanhar o status da base de dados.

#### Critérios de Aceitação

1. WHEN uma requisição GET for recebida em `/geo-kpis/voting-locations`, THE API SHALL retornar uma lista paginada de VotingLocations do companyId autenticado
2. WHERE o parâmetro uf for fornecido, THE API SHALL filtrar por UF
3. WHERE o parâmetro municipio for fornecido, THE API SHALL filtrar por município
4. WHERE o parâmetro zonaNumero for fornecido, THE API SHALL filtrar por número da zona
5. WHERE o parâmetro geocodingStatus for fornecido, THE API SHALL filtrar pelo status de geocodificação (pending, success, failed)
6. THE API SHALL retornar no response headers o total de registros (X-Total-Count) para suporte à paginação
7. WHEN uma requisição GET for recebida em `/geo-kpis/voting-locations/stats`, THE API SHALL retornar contagens agrupadas por geocodingStatus (total, pending, success, failed)

### Requisito 10: Validação de dados de entrada

**User Story:** Como desenvolvedor, eu quero que todos os dados de entrada sejam validados, para que dados inválidos não corrompam a base.

#### Critérios de Aceitação

1. THE API SHALL validar os parâmetros de bounding box: west e east entre -180 e 180, south e north entre -90 e 90, south menor que north, west menor que east
2. THE API SHALL validar que o parâmetro uf contenha exatamente 2 caracteres maiúsculos correspondentes a uma UF brasileira válida
3. THE API SHALL validar os parâmetros de tile MVT: z entre 0 e 22, x entre 0 e 2^z - 1, y entre 0 e 2^z - 1
4. IF qualquer validação falhar, THEN THE API SHALL retornar erro 400 com mensagem indicando o campo e a regra violada
