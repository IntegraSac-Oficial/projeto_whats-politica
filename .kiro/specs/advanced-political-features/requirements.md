# Documento de Requisitos — Funcionalidades Políticas Avançadas

## Introdução

Este documento especifica os requisitos para funcionalidades avançadas do HelpChat CRM Político. As melhorias abrangem cinco áreas: integração de dados socioeconômicos via API IBGE, ferramentas de planejamento de campanha/mandato (simulador de quociente eleitoral e gestão de equipes de campo), análise comparativa e histórica (timeline de evolução e comparação eleitoral), inteligência de engajamento (filtro de sentimento e alertas de zonas esquecidas), e recursos avançados de visualização (clusterização dinâmica e geração de mapas de caminhada em PDF).

## Glossário

- **Sistema**: O CRM político (backend + frontend) como um todo
- **Mapa_Interativo**: Página principal do mapa (`mapa-interativo/index.jsx`) que renderiza contatos e camadas usando MapLibre GL
- **MapLibre**: Biblioteca de renderização de mapas vetoriais usada no frontend
- **Turf_js**: Biblioteca de análise geoespacial usada para cálculos geográficos
- **API_IBGE**: API pública do IBGE (`servicodados.ibge.gov.br`) que fornece dados socioeconômicos e malhas geográficas
- **Setor_Censitário**: Menor unidade territorial de coleta do Censo do IBGE, usada para agregar dados socioeconômicos
- **IDH_Micro_Regional**: Indicador de Desenvolvimento Humano calculado por setor censitário, incluindo renda média e escolaridade
- **Déficit_Infraestrutura**: Indicador derivado do cruzamento entre demandas de atendimento e dados de carência de saneamento ou pavimentação por região
- **Quociente_Eleitoral**: Cálculo eleitoral que determina o número mínimo de votos para um partido eleger um representante, usado aqui como simulador de metas por bairro
- **Equipe_de_Campo**: Lideranças e agentes políticos que realizam visitas presenciais em campo, cujas posições são rastreadas
- **Registro_de_Campo**: Entrada de log contendo coordenadas GPS, timestamp e identificação do líder de campo
- **Timeline_de_Evolução**: Controle deslizante temporal que permite visualizar o crescimento da base de contatos mês a mês no mapa
- **Snapshot_Mensal**: Agregação de contatos por mês/ano usada para alimentar a Timeline_de_Evolução
- **Comparação_Eleitoral**: Modo de visualização que sobrepõe votos do político vs adversários por zona/seção eleitoral
- **Sentimento**: Classificação qualitativa de um atendimento (Ticket) como Positivo, Neutro ou Crítico
- **Zona_Esquecida**: Área geográfica (bairro ou região) sem eventos nem atendimentos registrados nos últimos 60 a 90 dias
- **Clusterização_Dinâmica**: Agrupamento visual de pontos próximos em círculos numerados que se expandem ao aumentar o zoom
- **Mapa_de_Caminhada**: Documento PDF gerado a partir de uma área selecionada no mapa, contendo lista de contatos com endereços para visitas presenciais
- **GeoKPI_Controller**: Controller backend que fornece endpoints de dados geoespaciais e KPIs
- **Contact**: Modelo de contato no backend, possui campos `latitude`, `longitude`, `zonaEleitoral`, `secaoEleitoral`, `city`, `state`, `neighborhood`
- **Ticket**: Modelo de atendimento no backend, associado a um Contact via `contactId`
- **ElectoralZone**: Modelo de zona eleitoral com polígono GeoJSON
- **ElectoralResult**: Modelo de resultado eleitoral por zona, candidato e ano
- **CompaniesSettings**: Modelo de configurações por empresa
- **Tag**: Modelo de etiqueta com campo `category` para classificação

## Requisitos

### Requisito 1: Camada de Dados Socioeconômicos (IDH por Setor Censitário)

**User Story:** Como político, eu quero visualizar dados de renda média e escolaridade por micro-região no mapa, para que eu possa identificar áreas com maior vulnerabilidade social e direcionar ações.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar uma camada "Dados Socioeconômicos" no painel de camadas do Mapa_Interativo
2. WHEN a camada "Dados Socioeconômicos" é ativada, THE Mapa_Interativo SHALL buscar dados agregados de IDH_Micro_Regional via endpoint backend e renderizar polígonos coloridos por faixa de renda/escolaridade sobre o mapa
3. THE backend SHALL expor um endpoint `GET /geo-kpis/socioeconomic-data` que retorne dados socioeconômicos agregados por setor censitário dentro do Escopo_Geográfico da empresa, incluindo renda média e índice de escolaridade
4. THE Mapa_Interativo SHALL codificar a cor de cada polígono de Setor_Censitário usando uma escala de cores: verde para IDH alto (≥0.700), amarelo para IDH médio (0.500–0.699) e vermelho para IDH baixo (<0.500)
5. WHEN o usuário clica em um polígono de Setor_Censitário, THE Mapa_Interativo SHALL exibir um popup com renda média, índice de escolaridade e população estimada da micro-região
6. WHEN a camada "Dados Socioeconômicos" é desativada, THE Mapa_Interativo SHALL remover os polígonos e sources do MapLibre associados aos dados socioeconômicos
7. IF a API_IBGE retorna erro ou está indisponível, THEN THE Sistema SHALL exibir mensagem informativa ao usuário e manter o mapa funcional sem a camada socioeconômica

### Requisito 2: Camada de Déficit de Infraestrutura

**User Story:** Como político, eu quero visualizar o cruzamento entre demandas de atendimento e dados de carência de infraestrutura por região, para que eu possa priorizar ações em áreas com maior necessidade real.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar uma camada "Déficit de Infraestrutura" no painel de camadas do Mapa_Interativo
2. WHEN a camada "Déficit de Infraestrutura" é ativada, THE Mapa_Interativo SHALL buscar dados de déficit via endpoint backend e renderizar polígonos coloridos por nível de carência sobre o mapa
3. THE backend SHALL expor um endpoint `GET /geo-kpis/infrastructure-deficit` que retorne dados de déficit de infraestrutura por bairro/região, calculados a partir do cruzamento entre contagem de atendimentos com tags de infraestrutura e dados externos de saneamento/pavimentação
4. THE Mapa_Interativo SHALL codificar a cor de cada polígono de déficit usando uma escala: vermelho para déficit crítico (alta demanda + baixa infraestrutura), laranja para déficit moderado e verde para situação adequada
5. WHEN o usuário clica em um polígono de déficit, THE Mapa_Interativo SHALL exibir um popup com contagem de atendimentos relacionados, tipo de carência identificada e indicador de infraestrutura da região
6. WHEN a camada "Déficit de Infraestrutura" é desativada, THE Mapa_Interativo SHALL remover os polígonos e sources do MapLibre associados ao déficit
7. IF dados externos de infraestrutura não estão disponíveis para uma região, THEN THE Sistema SHALL exibir apenas a contagem de atendimentos relacionados sem o indicador de cruzamento

### Requisito 3: Simulador de Quociente Eleitoral

**User Story:** Como político, eu quero simular metas de votos por bairro com base no quociente eleitoral, para que eu possa planejar onde intensificar o trabalho de campo para atingir a meta de eleição.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar uma ferramenta "Simulador Eleitoral" acessível a partir do Mapa_Interativo
2. WHEN o usuário abre o Simulador Eleitoral, THE Sistema SHALL exibir campos para entrada de meta total de votos e número de cadeiras disputadas
3. WHEN o usuário informa a meta de votos, THE Sistema SHALL calcular a distribuição proporcional de metas por bairro com base na quantidade atual de contatos em cada bairro
4. THE Mapa_Interativo SHALL destacar no mapa os bairros que necessitam de maior intensidade de contatos, usando codificação visual: vermelho para bairros com déficit acima de 50% da meta, amarelo para déficit entre 20% e 50%, e verde para bairros que atingiram ou superaram a meta
5. WHEN o usuário ajusta a meta de votos, THE Mapa_Interativo SHALL recalcular e atualizar a visualização dos bairros em tempo real
6. THE backend SHALL expor um endpoint `GET /geo-kpis/electoral-simulation` que aceite parâmetros `targetVotes` e `seats` e retorne a distribuição de metas por bairro com base nos contatos existentes dentro do Escopo_Geográfico da empresa
7. THE Sistema SHALL exibir um resumo com meta total, total de contatos atuais, déficit global e lista dos 10 bairros com maior déficit

### Requisito 4: Gestão de Equipes de Campo (Tracking)

**User Story:** Como coordenador de campanha, eu quero visualizar no mapa onde os líderes de campo estiveram, para que eu possa garantir que nenhuma rua fique sem cobertura.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar uma camada "Equipes de Campo" no painel de camadas do Mapa_Interativo
2. THE backend SHALL expor um endpoint `POST /geo-kpis/field-tracking` que aceite registros de posição contendo `userId`, `latitude`, `longitude` e `timestamp`
3. THE backend SHALL expor um endpoint `GET /geo-kpis/field-tracking` que retorne registros de posição filtrados por período (parâmetros `startDate` e `endDate`) e opcionalmente por `userId`, dentro do Escopo_Geográfico da empresa
4. WHEN a camada "Equipes de Campo" é ativada, THE Mapa_Interativo SHALL renderizar as trilhas de cada líder de campo como linhas coloridas (uma cor por líder) conectando os pontos de registro em ordem cronológica
5. THE Mapa_Interativo SHALL permitir filtrar os registros de campo por líder específico e por período de datas usando controles no painel lateral
6. WHEN o usuário seleciona o modo "Cobertura", THE Mapa_Interativo SHALL exibir um heatmap de cobertura baseado nos registros de campo, destacando áreas visitadas (verde) e áreas sem visitas (vermelho)
7. THE backend SHALL armazenar cada Registro_de_Campo com os campos: `id`, `companyId`, `userId`, `latitude` (decimal), `longitude` (decimal), `timestamp` (datetime) e `accuracy` (decimal, nullable)
8. IF nenhum registro de campo existe para o período selecionado, THEN THE Sistema SHALL exibir mensagem informativa indicando que não há dados de rastreamento para o período

### Requisito 5: Timeline de Evolução da Base de Contatos

**User Story:** Como político, eu quero visualizar a evolução da minha base de contatos mês a mês no mapa, para que eu possa analisar o crescimento territorial ao longo do tempo.

#### Critérios de Aceitação

1. THE Sistema SHALL exibir um controle deslizante temporal (slider) na parte inferior do Mapa_Interativo
2. WHEN o usuário arrasta o slider temporal, THE Mapa_Interativo SHALL exibir apenas os contatos criados até o mês/ano selecionado, atualizando a visualização em tempo real
3. THE backend SHALL expor um endpoint `GET /geo-kpis/contacts-timeline` que retorne snapshots mensais de contatos agrupados por mês/ano, incluindo contagem total e coordenadas dos contatos dentro do Escopo_Geográfico da empresa
4. THE Mapa_Interativo SHALL exibir no slider temporal os meses disponíveis com base nos dados retornados pelo backend, do mês mais antigo ao mês atual
5. WHEN o slider temporal está na posição final (mês atual), THE Mapa_Interativo SHALL exibir todos os contatos (comportamento padrão atual)
6. THE Mapa_Interativo SHALL exibir um contador de contatos acumulados ao lado do slider, atualizado conforme o mês selecionado
7. WHEN o Mapa_Interativo é carregado, THE Sistema SHALL posicionar o slider temporal no mês atual por padrão

### Requisito 6: Modo de Comparação Eleitoral Detalhado

**User Story:** Como político, eu quero comparar meus votos na última eleição com os dos principais adversários por zona e seção eleitoral, para que eu possa identificar áreas de força e fraqueza.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar um modo "Comparação Eleitoral" acessível a partir do Mapa_Interativo
2. WHEN o modo "Comparação Eleitoral" é ativado, THE Mapa_Interativo SHALL exibir seletores para escolher o ano da eleição e os candidatos a comparar
3. WHEN o usuário seleciona candidatos para comparação, THE Mapa_Interativo SHALL renderizar polígonos de zonas eleitorais coloridos de acordo com o candidato vencedor em cada zona, usando uma cor distinta por candidato
4. THE Mapa_Interativo SHALL exibir em cada polígono de zona eleitoral o percentual de votos do candidato selecionado como referência (o político) e a diferença em relação ao adversário principal
5. THE backend SHALL expor um endpoint `GET /geo-kpis/electoral-comparison` que aceite parâmetros `year` e `candidateIds` e retorne resultados eleitorais agrupados por zona com percentuais e diferenças entre candidatos
6. WHEN o usuário clica em uma zona eleitoral no modo de comparação, THE Mapa_Interativo SHALL exibir um popup com tabela detalhada de votos de todos os candidatos selecionados naquela zona
7. IF não existem resultados eleitorais para o ano selecionado, THEN THE Sistema SHALL exibir mensagem informativa indicando que não há dados disponíveis para o período

### Requisito 7: Filtro de Sentimento por Região

**User Story:** Como político, eu quero visualizar o sentimento dos atendimentos por região no mapa, para que eu possa identificar áreas com insatisfação e agir preventivamente.

#### Critérios de Aceitação

1. THE backend SHALL adicionar um campo `sentiment` (string, nullable) ao modelo Ticket, permitindo os valores: `positive`, `neutral`, `critical`
2. THE backend SHALL criar uma migration para adicionar a coluna `sentiment` à tabela `Tickets`
3. THE Sistema SHALL disponibilizar uma camada "Sentimento" no painel de camadas do Mapa_Interativo
4. WHEN a camada "Sentimento" é ativada, THE Mapa_Interativo SHALL colorir bairros/regiões de acordo com o sentimento predominante dos atendimentos: verde para predominância positiva, amarelo para predominância neutra e vermelho para predominância crítica
5. THE backend SHALL expor um endpoint `GET /geo-kpis/sentiment-by-region` que retorne a contagem de atendimentos por sentimento agrupados por bairro dentro do Escopo_Geográfico da empresa
6. WHEN o usuário clica em um bairro na camada de sentimento, THE Mapa_Interativo SHALL exibir um popup com a contagem de atendimentos positivos, neutros e críticos do bairro
7. IF um atendimento não possui valor de sentimento definido, THEN THE Sistema SHALL classificar o atendimento como `neutral` para fins de agregação na camada de sentimento

### Requisito 8: Alerta de Zonas Esquecidas

**User Story:** Como político, eu quero ser alertado automaticamente sobre áreas sem eventos nem atendimentos recentes, para que eu possa reativar o engajamento nessas regiões antes que se tornem zonas de risco.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar uma camada "Zonas Esquecidas" no painel de camadas do Mapa_Interativo
2. WHEN a camada "Zonas Esquecidas" é ativada, THE Mapa_Interativo SHALL destacar bairros/regiões sem eventos nem atendimentos nos últimos 60 dias com preenchimento vermelho semitransparente
3. THE backend SHALL expor um endpoint `GET /geo-kpis/forgotten-zones` que retorne a lista de bairros sem eventos nem atendimentos dentro de um período configurável (parâmetro `days`, padrão 60), dentro do Escopo_Geográfico da empresa
4. THE Mapa_Interativo SHALL permitir que o usuário ajuste o período de inatividade (60, 75 ou 90 dias) usando um seletor no painel lateral
5. WHEN o usuário clica em uma Zona_Esquecida, THE Mapa_Interativo SHALL exibir um popup com o nome do bairro, a data do último evento ou atendimento registrado e a contagem de contatos na região
6. THE Sistema SHALL exibir um badge de notificação no ícone da camada "Zonas Esquecidas" indicando a quantidade de zonas esquecidas detectadas
7. IF todos os bairros possuem eventos ou atendimentos recentes dentro do período configurado, THEN THE Sistema SHALL exibir mensagem informativa indicando que não há zonas esquecidas

### Requisito 9: Clusterização Dinâmica de Contatos

**User Story:** Como operador do CRM político, eu quero que contatos próximos sejam agrupados em clusters numerados quando há muitos pontos no mapa, para que a visualização permaneça legível e performática.

#### Critérios de Aceitação

1. WHEN a camada de Contatos está ativada e existem mais de 200 contatos visíveis na viewport, THE Mapa_Interativo SHALL agrupar contatos próximos em clusters numerados exibindo a contagem de contatos em cada cluster
2. WHEN o usuário aumenta o zoom do mapa, THE Mapa_Interativo SHALL expandir os clusters progressivamente, revelando contatos individuais ou sub-clusters menores
3. WHEN o usuário diminui o zoom do mapa, THE Mapa_Interativo SHALL reagrupar contatos em clusters maiores
4. THE Mapa_Interativo SHALL dimensionar visualmente cada cluster proporcionalmente à quantidade de contatos agrupados, usando círculos de tamanho variável
5. THE Mapa_Interativo SHALL codificar a cor de cada cluster com base no estágio predominante do pipeline dos contatos agrupados, usando as cores definidas em PIPELINE_STAGES
6. WHEN o usuário clica em um cluster, THE Mapa_Interativo SHALL aplicar zoom para expandir o cluster e revelar os contatos ou sub-clusters contidos
7. THE Mapa_Interativo SHALL utilizar a funcionalidade nativa de clustering do MapLibre GL (`clusterMaxZoom`, `clusterRadius`) para garantir performance com grandes volumes de dados

### Requisito 10: Geração de Mapas de Caminhada (PDF)

**User Story:** Como coordenador de campanha, eu quero gerar um PDF com o mapa de uma área específica e a lista de contatos com endereços, para que os líderes de campo possam realizar visitas presenciais com material impresso.

#### Critérios de Aceitação

1. THE Sistema SHALL disponibilizar um botão "Gerar Mapa de Caminhada" no Mapa_Interativo
2. WHEN o usuário clica no botão "Gerar Mapa de Caminhada", THE Sistema SHALL permitir que o usuário selecione uma área retangular no mapa usando a ferramenta de desenho existente (MapboxDraw)
3. WHEN a área é selecionada, THE Sistema SHALL exibir um diálogo de configuração com opções de título do mapa, filtro por estágio do pipeline e ordenação dos contatos (por rua ou por proximidade)
4. WHEN o usuário confirma a geração, THE Sistema SHALL gerar um documento PDF contendo: cabeçalho com título e data, imagem estática do mapa da área selecionada, e tabela de contatos com nome, endereço completo, telefone e estágio do pipeline
5. THE Sistema SHALL filtrar os contatos incluídos no PDF apenas àqueles cujas coordenadas estejam dentro da área retangular selecionada pelo usuário
6. THE Sistema SHALL ordenar os contatos no PDF de acordo com a opção selecionada pelo usuário: por nome de rua (alfabético) ou por proximidade geográfica (usando Turf_js para calcular distância entre pontos consecutivos)
7. THE Sistema SHALL gerar o PDF utilizando a biblioteca jsPDF com jsPDF-autotable para a tabela de contatos, já disponíveis no projeto
8. IF a área selecionada não contém contatos, THEN THE Sistema SHALL exibir mensagem informativa indicando que não há contatos na área selecionada e cancelar a geração do PDF
