# Documento de Requisitos — Área de Atuação Política

## Introdução

Este documento define os requisitos para o sistema de "Área de Atuação Política", que permite a cada empresa (político) do CRM definir seu cargo político e, a partir dele, configurar sua área geográfica de atuação. Todos os dados, KPIs, filtros e visualizações do mapa devem ser automaticamente contextualizados à área de atuação configurada, escalando desde o nível municipal (vereador/prefeito) até o nível estadual (senador).

## Glossário

- **Sistema**: O CRM político (backend + frontend) como um todo
- **Empresa**: Entidade do modelo `Company` que representa um político e sua equipe
- **Cargo_Político**: Papel do político — um dos valores: `vereador`, `prefeito`, `deputado_estadual`, `deputado_federal`, `senador`
- **Área_de_Atuação**: Configuração geográfica que define o escopo territorial do político, composta por estado, cidade(s) e/ou regiões de foco
- **Escopo_Geográfico**: Conjunto de regras que determinam quais dados (contatos, KPIs, mapa) são visíveis para a empresa, derivado da Área_de_Atuação
- **Cidades_de_Foco**: Lista opcional de cidades dentro do estado onde o deputado estadual ou federal concentra sua atuação
- **Mapa_Interativo**: Página de visualização geoespacial (`mapa-interativo`) que exibe contatos, camadas e KPIs no mapa
- **GeoKPI_Controller**: Controlador backend que fornece endpoints de dados geoespaciais e KPIs
- **CompaniesSettings**: Modelo de configurações por empresa onde são armazenadas preferências

## Requisitos

### Requisito 1: Definição do Cargo Político

**User Story:** Como administrador da empresa, eu quero definir o cargo político do meu político, para que o sistema saiba qual é o nível de atuação e configure automaticamente as opções geográficas disponíveis.

#### Critérios de Aceitação

1. THE Sistema SHALL permitir a seleção de exatamente um Cargo_Político dentre os valores: `vereador`, `prefeito`, `deputado_estadual`, `deputado_federal`, `senador`
2. WHEN o Cargo_Político é salvo, THE Sistema SHALL persistir o valor no modelo CompaniesSettings associado à Empresa
3. WHEN nenhum Cargo_Político está definido, THE Sistema SHALL exibir a tela de configuração de cargo como etapa obrigatória antes de acessar funcionalidades do mapa
4. WHEN o Cargo_Político é alterado, THE Sistema SHALL solicitar confirmação do usuário e redefinir a Área_de_Atuação previamente configurada

### Requisito 2: Configuração da Área de Atuação por Cargo

**User Story:** Como administrador da empresa, eu quero configurar a área geográfica de atuação de acordo com o cargo político, para que o sistema delimite corretamente o território de trabalho.

#### Critérios de Aceitação

1. WHEN o Cargo_Político é `vereador`, THE Sistema SHALL exigir a seleção de exatamente 1 estado e 1 cidade como Área_de_Atuação
2. WHEN o Cargo_Político é `prefeito`, THE Sistema SHALL exigir a seleção de exatamente 1 estado e 1 cidade como Área_de_Atuação
3. WHEN o Cargo_Político é `deputado_estadual`, THE Sistema SHALL exigir a seleção de exatamente 1 estado e permitir a seleção opcional de Cidades_de_Foco dentro desse estado
4. WHEN o Cargo_Político é `deputado_federal`, THE Sistema SHALL exigir a seleção de exatamente 1 estado e permitir a seleção opcional de Cidades_de_Foco dentro desse estado
5. WHEN o Cargo_Político é `senador`, THE Sistema SHALL exigir a seleção de exatamente 1 estado como Área_de_Atuação
6. WHEN a Área_de_Atuação é salva, THE Sistema SHALL persistir estado, cidade (quando aplicável) e Cidades_de_Foco (quando aplicável) no modelo CompaniesSettings

### Requisito 3: Validação de Regras de Área por Cargo

**User Story:** Como sistema, eu quero validar que a configuração de área de atuação respeita as regras do cargo político, para que dados inconsistentes não sejam persistidos.

#### Critérios de Aceitação

1. IF o Cargo_Político é `vereador` ou `prefeito` e a cidade não é informada, THEN THE Sistema SHALL rejeitar a configuração e exibir mensagem de erro indicando que a cidade é obrigatória
2. IF o Cargo_Político é `senador` e Cidades_de_Foco são informadas, THEN THE Sistema SHALL ignorar as Cidades_de_Foco e salvar apenas o estado
3. IF o estado informado não pertence à lista de UFs válidas do Brasil, THEN THE Sistema SHALL rejeitar a configuração e exibir mensagem de erro
4. IF uma Cidade_de_Foco informada não pertence ao estado selecionado, THEN THE Sistema SHALL rejeitar a Cidade_de_Foco inválida e exibir mensagem de erro

### Requisito 4: Filtragem Automática de Dados pelo Escopo Geográfico

**User Story:** Como político, eu quero que todos os dados do sistema sejam automaticamente filtrados pela minha área de atuação, para que eu veja apenas informações relevantes ao meu território.

#### Critérios de Aceitação

1. WHILE a Área_de_Atuação está configurada para nível municipal (vereador/prefeito), THE GeoKPI_Controller SHALL filtrar todos os endpoints retornando apenas contatos cuja cidade e estado correspondam à Área_de_Atuação da Empresa
2. WHILE a Área_de_Atuação está configurada para nível estadual (deputado_estadual/deputado_federal/senador), THE GeoKPI_Controller SHALL filtrar todos os endpoints retornando apenas contatos cujo estado corresponda à Área_de_Atuação da Empresa
3. WHEN Cidades_de_Foco estão configuradas e o usuário ativa o filtro de foco, THE GeoKPI_Controller SHALL restringir os resultados aos contatos cujas cidades estejam na lista de Cidades_de_Foco
4. WHEN o endpoint `/geo-kpis/filter-options` é chamado, THE GeoKPI_Controller SHALL retornar apenas opções de filtro (estados, cidades, bairros) dentro do Escopo_Geográfico da Empresa
5. WHEN o endpoint `/geo-kpis/by-neighborhood` é chamado, THE GeoKPI_Controller SHALL retornar apenas bairros dentro do Escopo_Geográfico da Empresa
6. WHEN o endpoint `/geo-kpis/map-contacts` é chamado, THE GeoKPI_Controller SHALL retornar apenas contatos com coordenadas dentro do Escopo_Geográfico da Empresa

### Requisito 5: Centralização Automática do Mapa

**User Story:** Como político, eu quero que o mapa interativo centralize automaticamente na minha área de atuação ao abrir, para que eu veja imediatamente meu território de trabalho.

#### Critérios de Aceitação

1. WHEN o Mapa_Interativo é carregado e a Área_de_Atuação está configurada para nível municipal, THE Sistema SHALL centralizar o mapa nas coordenadas da cidade configurada com zoom adequado ao nível municipal
2. WHEN o Mapa_Interativo é carregado e a Área_de_Atuação está configurada para nível estadual, THE Sistema SHALL centralizar o mapa nas coordenadas do estado configurado com zoom adequado ao nível estadual
3. WHEN a Área_de_Atuação não está configurada, THE Sistema SHALL exibir o mapa na visão padrão do Brasil (centro geográfico, zoom 5)

### Requisito 6: Exibição do Contorno da Área de Atuação no Mapa

**User Story:** Como político, eu quero ver o contorno da minha área de atuação no mapa, para que eu tenha referência visual clara dos limites do meu território.

#### Critérios de Aceitação

1. WHILE a Área_de_Atuação está configurada para nível municipal, THE Mapa_Interativo SHALL exibir o contorno (boundary) do município como uma camada de polígono sobre o mapa
2. WHILE a Área_de_Atuação está configurada para nível estadual, THE Mapa_Interativo SHALL exibir o contorno (boundary) do estado como uma camada de polígono sobre o mapa
3. WHEN Cidades_de_Foco estão configuradas, THE Mapa_Interativo SHALL exibir os contornos das Cidades_de_Foco com destaque visual diferenciado do contorno do estado

### Requisito 7: Contextualização de KPIs pela Área de Atuação

**User Story:** Como político, eu quero que os KPIs e métricas exibidos no dashboard e no mapa reflitam apenas dados da minha área de atuação, para que as análises sejam precisas e relevantes.

#### Critérios de Aceitação

1. WHILE a Área_de_Atuação está configurada, THE Sistema SHALL calcular todos os KPIs (total de contatos, contatos por bairro, metas por zona, resultados eleitorais) considerando apenas dados dentro do Escopo_Geográfico
2. WHEN o endpoint `/geo-kpis/zone-goals` é chamado, THE GeoKPI_Controller SHALL retornar apenas metas de zonas cujos polígonos estejam dentro do Escopo_Geográfico da Empresa
3. WHEN o endpoint `/geo-kpis/electoral-zones` é chamado, THE GeoKPI_Controller SHALL retornar apenas zonas eleitorais da Empresa (comportamento atual mantido, já filtrado por companyId)

### Requisito 8: Interface de Configuração da Área de Atuação

**User Story:** Como administrador da empresa, eu quero uma interface intuitiva para configurar o cargo político e a área de atuação, para que a configuração seja simples e guiada.

#### Critérios de Aceitação

1. THE Sistema SHALL exibir a configuração de Cargo_Político e Área_de_Atuação na página de configuração do mapa (`mapa-config`)
2. WHEN o Cargo_Político é selecionado, THE Sistema SHALL exibir dinamicamente apenas os campos de área de atuação aplicáveis ao cargo selecionado
3. WHEN o Cargo_Político é `vereador` ou `prefeito`, THE Sistema SHALL exibir seletores de estado e cidade, ambos obrigatórios
4. WHEN o Cargo_Político é `deputado_estadual` ou `deputado_federal`, THE Sistema SHALL exibir seletor de estado obrigatório e seletor múltiplo de Cidades_de_Foco opcional
5. WHEN o Cargo_Político é `senador`, THE Sistema SHALL exibir apenas o seletor de estado obrigatório
6. WHEN a configuração é salva com sucesso, THE Sistema SHALL exibir mensagem de confirmação e redirecionar para o Mapa_Interativo

### Requisito 9: Persistência e Recuperação da Configuração

**User Story:** Como sistema, eu quero persistir a configuração de área de atuação de forma estruturada, para que ela possa ser recuperada eficientemente em todas as consultas.

#### Critérios de Aceitação

1. THE Sistema SHALL armazenar a configuração de Área_de_Atuação como campos no modelo CompaniesSettings: `politicalRole` (string), `operationState` (string), `operationCity` (string, nullable), `focusCities` (JSONB, nullable)
2. WHEN a API de configuração da empresa é chamada, THE Sistema SHALL retornar os campos de Área_de_Atuação junto com as demais configurações
3. WHEN o backend inicializa uma requisição autenticada, THE Sistema SHALL disponibilizar o Escopo_Geográfico da Empresa no contexto da requisição para uso nos controllers

### Requisito 10: Migração de Dados Existentes

**User Story:** Como sistema, eu quero que empresas existentes sem configuração de área de atuação continuem funcionando normalmente, para que a migração seja não-destrutiva.

#### Critérios de Aceitação

1. WHEN uma Empresa não possui Cargo_Político configurado, THE Sistema SHALL exibir todos os dados sem filtro geográfico (comportamento atual preservado)
2. WHEN a migration de banco de dados é executada, THE Sistema SHALL adicionar os novos campos (`politicalRole`, `operationState`, `operationCity`, `focusCities`) com valores nulos como padrão
3. IF a migration falhar, THEN THE Sistema SHALL reverter todas as alterações de schema e registrar o erro no log
