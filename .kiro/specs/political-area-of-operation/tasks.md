# Plano de Implementação: Área de Atuação Política

## Visão Geral

Implementação incremental do sistema de área de atuação política, começando pela camada de dados (migration + modelo), passando pelo serviço de escopo geográfico, middleware, controller, rotas, e finalizando com as modificações no frontend (configuração + mapa interativo).

## Tarefas

- [x] 1. Criar migration e atualizar modelo CompaniesSettings
  - [x] 1.1 Criar migration `backend/src/database/migrations/20260510000001-add-political-area-fields-to-CompaniesSettings.ts`
    - Adicionar 4 campos: `politicalRole` (STRING, nullable), `operationState` (STRING, nullable), `operationCity` (STRING, nullable), `focusCities` (JSONB, nullable)
    - Todos com `allowNull: true` e `defaultValue: null`
    - Método `down` deve remover os 4 campos
    - _Requisitos: 9.1, 10.2, 10.3_

  - [x] 1.2 Adicionar os 4 novos campos ao modelo `backend/src/models/CompaniesSettings.ts`
    - `politicalRole: string`, `operationState: string`, `operationCity: string`, `focusCities: string[]` (com `DataType.JSONB`)
    - Usar decorators `@AllowNull(true)` e `@Column`
    - _Requisitos: 9.1, 1.2_

- [x] 2. Implementar GeoScopeService
  - [x] 2.1 Criar `backend/src/services/GeoScopeService/GeoScopeService.ts`
    - Definir interface `GeoScope` com campos: `configured`, `politicalRole`, `operationState`, `operationCity`, `focusCities`, `level`
    - Definir interface `AreaOfOperationInput` e `ValidationResult`
    - Implementar constantes `VALID_UFS`, `ROLE_LEVEL_MAP`, `VALID_ROLES`
    - Implementar `getGeoScope(companyId)`: carrega CompaniesSettings e retorna GeoScope
    - Implementar `validateAreaOfOperation(input)`: valida cargo, UF, cidade obrigatória para municipais, senador ignora focusCities
    - Implementar `applyGeoScopeToWhere(geoScope, where, focusOnly?)`: adiciona cláusulas WHERE de estado/cidade conforme nível; retorna where inalterado se não configurado
    - _Requisitos: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.1, 4.2, 10.1_

  - [ ]* 2.2 Escrever teste de propriedade para validação de cargo político
    - **Propriedade 1: Validação de cargo político aceita apenas valores válidos**
    - **Valida: Requisitos 1.1, 3.3**

  - [ ]* 2.3 Escrever teste de propriedade para cargos municipais exigem cidade
    - **Propriedade 2: Cargos municipais exigem cidade**
    - **Valida: Requisitos 2.1, 2.2, 3.1**

  - [ ]* 2.4 Escrever teste de propriedade para cargos estaduais e focusCities
    - **Propriedade 3: Cargos estaduais aceitam focusCities opcionalmente**
    - **Valida: Requisitos 2.3, 2.4, 2.5, 3.2**

  - [ ]* 2.5 Escrever teste de propriedade para senador ignora focusCities
    - **Propriedade 5: Senador ignora cidades de foco**
    - **Valida: Requisito 3.2**

  - [ ]* 2.6 Escrever teste de propriedade para filtro geográfico
    - **Propriedade 6: Filtro geográfico retorna apenas contatos dentro do escopo**
    - **Valida: Requisitos 4.1, 4.2, 4.5, 4.6**

  - [ ]* 2.7 Escrever teste de propriedade para filtro de cidades de foco
    - **Propriedade 7: Filtro de cidades de foco restringe corretamente**
    - **Valida: Requisito 4.3**

  - [ ]* 2.8 Escrever teste de propriedade para sem configuração = sem filtro
    - **Propriedade 9: Sem configuração, sem filtro geográfico**
    - **Valida: Requisito 10.1**

- [x] 3. Checkpoint — Garantir que todos os testes passam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 4. Implementar middleware e controller de área de atuação
  - [x] 4.1 Criar middleware `backend/src/middleware/geoScope.ts`
    - Importar `getGeoScope` do GeoScopeService
    - Carregar escopo geográfico via `req.user.companyId` e injetar em `req.geoScope`
    - Em caso de erro, logar e prosseguir sem filtro (fail-open)
    - Adicionar type augmentation para `Express.Request` com campo `geoScope`
    - _Requisitos: 9.3, 10.1_

  - [x] 4.2 Criar controller `backend/src/controllers/AreaOfOperationController.ts`
    - Implementar `show(req, res)`: GET que retorna configuração atual da empresa via CompaniesSettings
    - Implementar `update(req, res)`: PUT que valida via `validateAreaOfOperation` e persiste no CompaniesSettings
    - Retornar erros 400 com mensagens descritivas para validações falhas
    - _Requisitos: 1.2, 1.4, 2.6, 3.1, 3.2, 3.3, 3.4, 9.1, 9.2_

  - [ ]* 4.3 Escrever teste de propriedade para round-trip de persistência
    - **Propriedade 4: Round-trip de persistência da configuração**
    - **Valida: Requisitos 1.2, 2.6**

- [x] 5. Configurar rotas e integrar middleware geoScope
  - [x] 5.1 Adicionar rotas de área de atuação em `backend/src/routes/geoKPIRoutes.ts`
    - `GET /geo-kpis/area-of-operation` → `AreaOfOperationController.show`
    - `PUT /geo-kpis/area-of-operation` → `AreaOfOperationController.update`
    - Ambas com middleware `isAuth`
    - _Requisitos: 9.1, 9.2_

  - [x] 5.2 Adicionar middleware `geoScope` às rotas existentes do GeoKPIController
    - Aplicar `geoScope` após `isAuth` nas rotas: `by-neighborhood`, `map-contacts`, `filter-options`, `zone-goals`
    - _Requisitos: 4.1, 4.2, 4.4, 4.5, 4.6, 7.1_

- [x] 6. Modificar GeoKPIController para usar geoScope
  - [x] 6.1 Atualizar `byNeighborhood` em `backend/src/controllers/GeoKPIController.ts`
    - Usar `applyGeoScopeToWhere(req.geoScope, where)` para adicionar filtros de estado/cidade
    - _Requisitos: 4.5, 7.1_

  - [x] 6.2 Atualizar `mapContacts` em `backend/src/controllers/GeoKPIController.ts`
    - Usar `applyGeoScopeToWhere(req.geoScope, where)` para filtrar contatos pelo escopo
    - _Requisitos: 4.6, 7.1_

  - [x] 6.3 Atualizar `filterOptions` em `backend/src/controllers/GeoKPIController.ts`
    - Aplicar filtro geográfico nas queries de states, cities e neighborhoods
    - Se escopo estadual, retornar apenas o estado configurado; se municipal, retornar apenas a cidade
    - _Requisitos: 4.4_

  - [x] 6.4 Atualizar `zoneGoals` em `backend/src/controllers/GeoKPIController.ts`
    - Aplicar filtro geográfico na query de contatos conquistados
    - _Requisitos: 7.2_

  - [ ]* 6.5 Escrever teste de propriedade para filter-options no escopo
    - **Propriedade 8: Filter-options respeita o escopo geográfico**
    - **Valida: Requisito 4.4**

  - [ ]* 6.6 Escrever teste de propriedade para zone-goals no escopo
    - **Propriedade 12: Zone-goals filtra contatos conquistados pelo escopo**
    - **Valida: Requisito 7.2**

- [x] 7. Checkpoint — Garantir que todo o backend funciona
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

- [x] 8. Implementar UI de configuração no frontend (mapa-config)
  - [x] 8.1 Adicionar seção de Cargo Político e Área de Atuação em `frontend-berry/src/views/helpchat/mapa-config/index.jsx`
    - Adicionar seletor de Cargo Político (Select com 5 opções: vereador, prefeito, deputado_estadual, deputado_federal, senador)
    - Adicionar seletor de Estado (dropdown com array ESTADOS já existente)
    - Adicionar seletor de Cidade (dropdown, visível apenas para vereador/prefeito, carregado via API IBGE)
    - Adicionar seletor múltiplo de Cidades de Foco (Autocomplete, visível apenas para deputado_estadual/deputado_federal)
    - Exibir campos dinamicamente conforme cargo selecionado
    - _Requisitos: 1.1, 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 8.2 Implementar lógica de carregamento e salvamento da configuração
    - `GET /geo-kpis/area-of-operation` ao carregar a página para preencher estado atual
    - `PUT /geo-kpis/area-of-operation` ao salvar com validação frontend
    - Carregar municípios via API IBGE ao selecionar estado: `https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF}/municipios`
    - Dialog de confirmação ao alterar cargo político (reset da área)
    - Toast de sucesso/erro e redirecionamento para mapa-interativo após salvar
    - _Requisitos: 1.3, 1.4, 2.6, 8.6_

  - [ ]* 8.3 Escrever teste de propriedade para campos visíveis por cargo
    - **Propriedade 11: Campos visíveis correspondem ao cargo selecionado**
    - **Valida: Requisitos 8.2, 8.3, 8.4, 8.5**

- [x] 9. Implementar auto-centralização e boundaries no mapa interativo
  - [x] 9.1 Adicionar auto-centralização em `frontend-berry/src/views/helpchat/mapa-interativo/index.jsx`
    - Buscar configuração via `GET /geo-kpis/area-of-operation` ao carregar
    - Se nível municipal: centralizar na cidade com zoom ~12 (usar lookup table de coordenadas por UF + Nominatim/IBGE para cidades)
    - Se nível estadual: centralizar no estado com zoom ~7 (usar lookup table de coordenadas centrais por UF)
    - Se não configurado: manter DEFAULT_CENTER e DEFAULT_ZOOM atuais
    - _Requisitos: 5.1, 5.2, 5.3_

  - [x] 9.2 Adicionar camada de boundary (contorno) da área de atuação
    - Buscar GeoJSON de contorno via API IBGE (município ou estado conforme nível)
    - Adicionar como source + layer no MapLibre GL (polígono com fill semi-transparente + stroke)
    - Para cidades de foco: boundaries com cor diferenciada (ex: laranja vs azul do estado)
    - Cachear boundaries em sessionStorage para evitar requisições repetidas
    - _Requisitos: 6.1, 6.2, 6.3_

  - [ ]* 9.3 Escrever teste de propriedade para centralização do mapa
    - **Propriedade 10: Centralização do mapa corresponde ao nível do escopo**
    - **Valida: Requisitos 5.1, 5.2**

- [x] 10. Checkpoint final — Garantir que tudo funciona end-to-end
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental
- Testes de propriedade validam propriedades universais de corretude
- Testes unitários validam exemplos específicos e edge cases
