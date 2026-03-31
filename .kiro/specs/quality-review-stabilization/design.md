# Design — Revisão de Qualidade e Estabilização

## Visão Geral

Este design aborda 9 requisitos organizados em três prioridades para estabilizar e enriquecer o IntegraSac/HelpChat. As mudanças vão desde correções críticas de produção (P1) — fallback de criação de contatos, saúde de páginas, persistência do pipeline — até polimento de UX (P2) — dashboard com dados reais, camadas de mapa com lógica real, filtros conectados à API — e funcionalidades de alto valor (P3) — relatório de produtividade, exportação geográfica de contatos e notificação de aniversário via WhatsApp.

A arquitetura existente é mantida: Express.js + TypeScript no backend com Sequelize/PostgreSQL, React + MUI (Berry) no frontend, MapLibre GL para mapas, e Baileys para integração WhatsApp. As mudanças são cirúrgicas, focando em corrigir fluxos quebrados e conectar componentes de UI a dados reais.

## Arquitetura

### Visão de Alto Nível

```mermaid
graph TB
    subgraph Frontend["Frontend (React + MUI Berry)"]
        Dashboard["Dashboard"]
        MapaInterativo["Mapa Interativo (MapLibre)"]
        Pipeline["Pipeline de Conquista"]
        ContactForm["Formulário de Contato"]
        RelatorioProd["Relatório Produtividade"]
    end

    subgraph Backend["Backend (Express.js + TypeScript)"]
        ContactCtrl["ContactController"]
        DashCtrl["DashboardController"]
        GeoKPICtrl["GeoKPIController"]
        OpportunityCtrl["OpportunityController"]
        ChamadoCtrl["ChamadoController"]
        ReportCtrl["ReportController (novo)"]
        BirthdayJob["BirthdayNotificationJob (novo)"]
        CheckNumber["CheckContactNumber"]
    end

    subgraph Infra["Infraestrutura"]
        PG["PostgreSQL"]
        Redis["DragonflyDB/Redis"]
        RabbitMQ["RabbitMQ"]
        Wbot["WhatsApp (Baileys)"]
    end

    ContactForm -->|POST /contacts| ContactCtrl
    ContactCtrl -->|try/catch| CheckNumber
    CheckNumber -->|fallback| ContactCtrl
    Dashboard -->|GET /dashboard| DashCtrl
    MapaInterativo -->|GET /geo-kpis/map-contacts| GeoKPICtrl
    Pipeline -->|PUT /opportunities/:id/stage| OpportunityCtrl
    RelatorioProd -->|GET /reports/productivity| ReportCtrl
    BirthdayJob -->|cron| Wbot

    ContactCtrl --> PG
    DashCtrl --> PG
    DashCtrl --> Redis
    GeoKPICtrl --> PG
    OpportunityCtrl --> PG
    ReportCtrl --> PG
    BirthdayJob --> PG
    BirthdayJob --> RabbitMQ
```

### Decisões Arquiteturais

1. **Fallback no ContactController, não no CheckNumber**: O `CheckContactNumber` continua lançando exceção quando não há wbot. O `ContactController.store` captura essa exceção específica e salva o contato com `isWhatsappValid: false`. Isso mantém o `CheckNumber` como serviço puro de validação.

2. **Campo `isWhatsappValid` já existe** no modelo `Contact` (usado em campanhas e listas de contatos). Não é necessário criar migration — apenas garantir que o `ContactController.store` o popule corretamente no fallback.

3. **Relatório de produtividade como novo endpoint**: Novo `ReportController` com endpoint `GET /reports/productivity` que consulta o modelo `Chamado` (filtrando por `channel = 'proposicao'`) agrupado por `userId`.

4. **Job de aniversário via RabbitMQ**: Um cron job (node-cron) publica mensagens na fila `birthday-notifications` do RabbitMQ. Um worker consome e envia via wbot. Isso desacopla a verificação do envio.

5. **Exportação geográfica no frontend**: O cálculo de ponto-em-polígono é feito no frontend com Turf.js, evitando enviar polígonos arbitrários ao backend. A exportação CSV é gerada client-side.

## Componentes e Interfaces

### Backend — Alterações

#### 1. ContactController.store (modificação)

```typescript
// backend/src/controllers/ContactController.ts
// Modificar o fluxo de store para capturar falha do CheckContactNumber

export const store = async (req: Request, res: Response): Promise<Response> => {
  // ... validação Yup existente ...

  let validNumber = newContact.number;
  let isWhatsappValid = false;

  try {
    validNumber = await CheckContactNumber(newContact.number, companyId);
    isWhatsappValid = true;
  } catch (err: any) {
    // Distinguir entre "sem wbot" e "número inválido no WhatsApp"
    const isWbotUnavailable = err.message?.includes("não foi possível verificar") 
      || err.message?.includes("ERR_WAPP_NOT_INITIALIZED");
    
    if (!isWbotUnavailable) {
      // Número realmente inválido no WhatsApp — manter comportamento atual
      throw err;
    }
    // Wbot indisponível — salvar com fallback
    isWhatsappValid = false;
  }

  const contact = await CreateContactService({
    ...newContact,
    number: validNumber,
    isWhatsappValid,
    companyId
  });
  // ... emit socket, webhook ...
};
```

#### 2. Endpoint de revalidação de número

```typescript
// PUT /contacts/:contactId/revalidate-whatsapp
export const revalidateWhatsapp = async (req: Request, res: Response) => {
  const { contactId } = req.params;
  const { companyId } = req.user;
  
  const contact = await Contact.findOne({ where: { id: contactId, companyId } });
  if (!contact) throw new AppError("Contact not found", 404);

  const validNumber = await CheckContactNumber(contact.number, companyId);
  await contact.update({ number: validNumber, isWhatsappValid: true });

  return res.json(contact);
};
```

#### 3. ReportController — Produtividade por Atendente

```typescript
// GET /reports/productivity?dateFrom=&dateTo=&period=
interface ProductivityRow {
  userId: number;
  userName: string;
  resolvedCount: number;
  inProgressCount: number;
  avgResolutionTimeMinutes: number;
}
```

Consulta o modelo `Chamado` com `channel = 'proposicao'` e `status = 'resolved'`, agrupado por `userId`, com join em `User` para nome.

#### 4. GeoKPIController — Exportação de contatos por área

```typescript
// POST /geo-kpis/export-area
// Body: { polygon: [lng, lat][], filters?: { tagIds, pipelineStageId } }
// Retorna CSV com contatos dentro do polígono (cálculo ST_Contains via PostGIS ou Turf no backend)
```

Alternativa escolhida: cálculo no frontend com Turf.js (sem dependência de PostGIS). O backend apenas fornece os contatos via `GET /geo-kpis/map-contacts` existente.

#### 5. BirthdayNotificationJob

```typescript
// backend/src/jobs/BirthdayNotificationJob.ts
// Executado via node-cron no horário configurável (Setting: birthdayNotificationTime)
// 1. Busca contatos com birthDate = hoje e isWhatsappValid = true
// 2. Para cada contato, publica mensagem na fila RabbitMQ "birthday-notifications"
// 3. Worker consome e envia via SendWhatsAppMessage
// 4. Registra no histórico do contato (tabela ContactHistory ou campo em Chamado)
```

### Frontend — Alterações

#### 1. ContactModal (formulário de criação)

- Detectar status do wbot via `GET /whatsapp/check` ou flag retornado na resposta de erro
- Exibir chip de aviso "Validação WhatsApp indisponível" quando wbot está offline
- Botão "Revalidar WhatsApp" na visualização do contato quando `isWhatsappValid === false`

#### 2. Dashboard (dados reais)

O dashboard já busca de `GET /dashboard` e `GET /dashboard/extended-metrics`. As alterações são:
- Garantir que `ExtendedDashboardMetrics` retorne contagem real de contatos, proposições e atendimentos
- Tratar `null`/`undefined` nos campos de `extendedMetrics` exibindo `0`
- Conectar filtro de período ao parâmetro `date_from`/`date_to` da API

#### 3. Mapa Interativo — Camadas reais

- **Zonas Cegas**: Usar Turf.js `buffer` nos pontos de contato e `difference` com a área total para calcular regiões sem cobertura
- **Metas por Zona**: Novo endpoint `GET /geo-kpis/zone-goals` que retorna metas configuradas por zona. Frontend renderiza polígonos coloridos por % de atingimento
- **Filtros conectados**: Passar `pipelineStageId` e `tagIds` como query params para `GET /geo-kpis/map-contacts`

#### 4. Pipeline — Persistência de drag-and-drop

- No `onDragEnd` do `@hello-pangea/dnd`, chamar `PUT /opportunities/:id/stage` com o novo `stageId`
- Implementar rollback otimista: atualizar UI imediatamente, reverter se a API falhar
- Tratar conflito de concorrência via `updatedAt` no response

#### 5. Relatório de Produtividade

- Nova página em `frontend-berry/src/views/helpchat/reports/productivity.jsx`
- Tabela com colunas: Atendente, Resolvidas, Em Andamento, Tempo Médio
- Filtro de período (dia/semana/mês/personalizado)
- Exportação CSV client-side
- Drill-down ao clicar no atendente

#### 6. Exportação por Área Desenhada

- Integrar `@mapbox/mapbox-gl-draw` (compatível com MapLibre) para desenho de polígono
- Usar `@turf/boolean-point-in-polygon` para filtrar contatos client-side
- Gerar CSV com `papaparse` ou construção manual de string CSV
- Opção de criar lista de contatos via `POST /contact-lists` existente

## Modelos de Dados

### Alterações no Modelo Contact

O campo `isWhatsappValid` já existe na tabela `Contacts` (tipo `boolean`). Nenhuma migration necessária.

### Novo: Setting para Aniversário

```typescript
// Usar a tabela Settings existente
// key: "birthdayNotificationEnabled" | value: "true"/"false"
// key: "birthdayNotificationTime"    | value: "08:00"
// key: "birthdayMessageTemplate"     | value: "Feliz aniversário, {{name}}! ..."
```

### Novo: Tabela ContactHistory (opcional)

```typescript
// Se não existir, registrar envio de aniversário como nota no campo observations
// ou criar tabela ContactHistories:
@Table({ tableName: "ContactHistories" })
class ContactHistory extends Model {
  id: number;
  contactId: number;    // FK → Contact
  companyId: number;    // FK → Company
  type: string;         // "birthday_message", "revalidation", etc.
  details: object;      // JSONB com metadados
  createdAt: Date;
}
```

### Novo: Tabela ZoneGoals (para Metas por Zona)

```typescript
@Table({ tableName: "ZoneGoals" })
class ZoneGoal extends Model {
  id: number;
  companyId: number;      // FK → Company
  zoneName: string;       // Nome da zona/bairro
  polygon: object;        // JSONB com GeoJSON do polígono da zona
  targetContacts: number; // Meta de contatos conquistados
  createdAt: Date;
  updatedAt: Date;
}
```

### Modelo Chamado (existente, sem alteração)

O modelo `Chamado` já possui `channel`, `status`, `userId`, `contactId`. Proposições são filtradas por `channel = 'proposicao'`. O relatório de produtividade consulta este modelo.

### Modelo Opportunity (existente, sem alteração)

O modelo `Opportunity` já possui `stageId`, `contactId`, `pipelineId`. O endpoint `PUT /opportunities/:id/stage` já existe em `OpportunityController.updateStage`. A persistência do pipeline precisa apenas garantir que o frontend chame este endpoint corretamente no `onDragEnd`.


## Propriedades de Corretude

*Uma propriedade é uma característica ou comportamento que deve ser verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma declaração formal sobre o que o sistema deve fazer. Propriedades servem como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Propriedade 1: Fallback salva contato com isWhatsappValid false

*Para qualquer* número de telefone válido e qualquer estado onde o CheckContactNumber falha por ausência de wbot, o contato resultante deve ter `isWhatsappValid === false` e o número normalizado salvo corretamente.

**Valida: Requisitos 1.1**

### Propriedade 2: Sucesso do CheckContactNumber marca isWhatsappValid true

*Para qualquer* número de telefone válido e qualquer estado onde o CheckContactNumber retorna sucesso, o contato resultante deve ter `isWhatsappValid === true` e o número validado pelo WhatsApp.

**Valida: Requisitos 1.2**

### Propriedade 3: Revalidação atualiza isWhatsappValid de false para true

*Para qualquer* contato com `isWhatsappValid === false`, quando o endpoint de revalidação é chamado com sucesso, o contato deve ter `isWhatsappValid === true` após a operação.

**Valida: Requisitos 1.3**

### Propriedade 4: Erros de rede/timeout são distinguidos de ausência de wbot

*Para qualquer* erro lançado pelo CheckContactNumber, se o erro é de rede/timeout (não ausência de wbot), a resposta da API deve conter uma mensagem de erro específica diferente do fallback, e o contato não deve ser salvo.

**Valida: Requisitos 1.5**

### Propriedade 5: Erro HTTP 500 renderiza mensagem amigável

*Para qualquer* resposta HTTP 500 recebida pelo frontend, o componente de erro deve renderizar uma mensagem amigável em vez de tela em branco ou stack trace.

**Valida: Requisitos 2.2**

### Propriedade 6: Falha de API secundária não quebra o Dashboard

*Para qualquer* subconjunto de APIs secundárias (agendamentos, aniversariantes, pipeline-stages) que falham, o Dashboard deve renderizar os demais componentes normalmente e exibir estado vazio nos componentes afetados.

**Valida: Requisitos 2.3**

### Propriedade 7: Log estruturado contém informações de diagnóstico

*Para qualquer* erro HTTP 500 gerado pelo backend, o log estruturado deve conter a rota, os parâmetros da requisição e o stack trace.

**Valida: Requisitos 2.4**

### Propriedade 8: Mover card entre estágios persiste stageId

*Para qualquer* oportunidade e qualquer par de estágios válidos (origem ≠ destino), após mover a oportunidade, o campo `stageId` no banco deve ser igual ao estágio de destino.

**Valida: Requisitos 3.1**

### Propriedade 9: Falha na API reverte card ao estágio original

*Para qualquer* falha na requisição `PUT /opportunities/:id/stage`, o estado da UI deve reverter a oportunidade ao estágio original (rollback otimista).

**Valida: Requisitos 3.2**

### Propriedade 10: Reordenação dentro do mesmo estágio persiste ordem

*Para qualquer* estágio com múltiplas oportunidades, após reordenar, a ordem de exibição persistida deve corresponder à nova posição.

**Valida: Requisitos 3.3**

### Propriedade 11: Métricas do Dashboard refletem dados reais

*Para qualquer* conjunto de contatos, tickets finalizados, proposições e oportunidades por estágio no banco de dados, a API `/dashboard` deve retornar contagens que correspondem exatamente às contagens reais no banco para o período solicitado.

**Valida: Requisitos 4.1, 4.2, 4.3, 4.4**

### Propriedade 12: Campos nulos em extendedMetrics exibem zero

*Para qualquer* resposta de `extendedMetrics` onde um campo é `null`, `undefined` ou string vazia, o Dashboard deve exibir `0` para esse campo.

**Valida: Requisitos 4.5**

### Propriedade 13: Filtro de período gera intervalo de datas correto

*Para qualquer* seleção de período (Hoje, Este Mês, Este Ano), os parâmetros `date_from` e `date_to` enviados à API devem corresponder ao início e fim do período selecionado.

**Valida: Requisitos 4.6**

### Propriedade 14: Zonas Cegas não contêm pontos de contato

*Para qualquer* conjunto de contatos com coordenadas e qualquer raio configurável, nenhum ponto de contato deve estar dentro de uma zona cega calculada.

**Valida: Requisitos 5.1, 5.3**

### Propriedade 15: Metas por Zona exibe razão correta

*Para qualquer* zona com meta definida e conjunto de contatos conquistados dentro dela, a exibição deve mostrar a razão `conquistados / meta` corretamente calculada.

**Valida: Requisitos 5.2**

### Propriedade 16: Filtros do mapa enviam parâmetros corretos à API

*Para qualquer* combinação de filtros de status (pipelineStageId) e categoria (tagIds) selecionados no Mapa Interativo, a requisição à GeoKPI API deve conter exatamente os parâmetros correspondentes aos filtros ativos.

**Valida: Requisitos 6.1, 6.2, 6.3**

### Propriedade 17: Relatório de produtividade ordenado por resolvidas no período

*Para qualquer* conjunto de atendentes e proposições resolvidas dentro de um período selecionado, o relatório deve retornar a lista ordenada decrescentemente por quantidade de proposições resolvidas, contendo apenas proposições dentro do intervalo de datas.

**Valida: Requisitos 7.1, 7.2**

### Propriedade 18: Campos do relatório de produtividade calculados corretamente

*Para qualquer* atendente no relatório, os campos nome, quantidade de resolvidas, quantidade em andamento e tempo médio de resolução devem ser calculados corretamente a partir dos dados do banco.

**Valida: Requisitos 7.3**

### Propriedade 19: Drill-down exibe proposições do atendente no período

*Para qualquer* atendente selecionado e período, o detalhamento deve listar exatamente as proposições resolvidas por aquele atendente dentro do período.

**Valida: Requisitos 7.4**

### Propriedade 20: Exportação CSV do relatório é round-trip

*Para qualquer* conjunto de dados do relatório de produtividade, gerar o CSV e parseá-lo de volta deve produzir os mesmos dados (nomes, contagens, tempos).

**Valida: Requisitos 7.5**

### Propriedade 21: Ponto-em-polígono calcula contatos corretamente

*Para qualquer* polígono convexo ou côncavo e conjunto de contatos com coordenadas, o cálculo deve retornar exatamente os contatos cujas coordenadas estão geometricamente dentro do polígono.

**Valida: Requisitos 8.2**

### Propriedade 22: CSV de exportação geográfica contém campos obrigatórios

*Para qualquer* lista de contatos exportada de uma área desenhada, o CSV gerado deve conter as colunas nome, número de telefone, email, bairro e tags, e cada linha deve corresponder a um contato da lista.

**Valida: Requisitos 8.3**

### Propriedade 23: Job de aniversário seleciona contatos corretos

*Para qualquer* conjunto de contatos com birthDates aleatórias e valores de isWhatsappValid aleatórios, o job de aniversário deve selecionar exatamente os contatos cuja birthDate corresponde ao dia atual E que possuem `isWhatsappValid === true`.

**Valida: Requisitos 9.1, 9.2**

### Propriedade 24: Template de aniversário renderiza variáveis corretamente

*Para qualquer* template com variáveis `{{name}}` e `{{politicianName}}` e qualquer contato, a mensagem renderizada deve conter o nome do contato e o nome do político substituídos corretamente, sem variáveis não resolvidas.

**Valida: Requisitos 9.3**

### Propriedade 25: Falha de envio marca contato para reenvio

*Para qualquer* falha no envio de mensagem de aniversário, o contato deve ser marcado para reenvio na próxima execução e a falha deve ser registrada em log.

**Valida: Requisitos 9.4**

### Propriedade 26: Envio bem-sucedido registra no histórico

*Para qualquer* envio bem-sucedido de mensagem de aniversário, deve existir um registro no histórico do contato contendo a data de envio e o status de entrega.

**Valida: Requisitos 9.5**

## Tratamento de Erros

### Backend

| Cenário | Tratamento | Código HTTP |
|---------|-----------|-------------|
| CheckContactNumber falha por wbot ausente | Salvar contato com `isWhatsappValid: false` | 200 (com flag `whatsappValidated: false`) |
| CheckContactNumber falha por rede/timeout | Retornar erro específico, não salvar contato | 503 |
| CheckContactNumber falha por número inválido | Retornar erro "número não cadastrado no WhatsApp" | 400 |
| API secundária do dashboard falha | Retornar dados parciais com campos nulos | 200 |
| PUT /opportunities/:id/stage com stageId inválido | Retornar erro de validação | 400 |
| PUT /opportunities/:id/stage com conflito de concorrência | Retornar 409 com `updatedAt` atual | 409 |
| GET /reports/productivity sem período | Usar período padrão (mês atual) | 200 |
| Job de aniversário falha ao enviar mensagem | Registrar em log, marcar para reenvio, continuar com próximo contato | N/A (job) |
| POST /geo-kpis/export-area com polígono inválido | Retornar erro de validação | 400 |

### Frontend

| Cenário | Tratamento |
|---------|-----------|
| Erro 500 em qualquer página | Exibir componente `ErrorBoundary` com mensagem amigável e botão "Tentar novamente" |
| Erro 500 em API secundária do dashboard | Renderizar componente com estado vazio ("Sem dados") |
| Falha no drag-and-drop do pipeline | Rollback otimista + snackbar de erro |
| Timeout na busca de contatos do mapa | Exibir snackbar "Falha ao carregar contatos" + manter dados anteriores |
| Wbot indisponível no formulário de contato | Chip de aviso + salvar com fallback |
| Área desenhada sem contatos | Mensagem informativa "Nenhum contato encontrado nesta região" |

## Estratégia de Testes

### Abordagem Dual

A estratégia combina testes unitários e testes baseados em propriedades (property-based testing) para cobertura abrangente:

- **Testes unitários**: Exemplos específicos, edge cases, integrações entre componentes
- **Testes de propriedade**: Propriedades universais verificadas com inputs gerados aleatoriamente

### Bibliotecas

- **Backend**: Jest + `fast-check` para property-based testing
- **Frontend**: Vitest + `@fast-check/vitest` (ou Jest + fast-check)

### Configuração de Testes de Propriedade

- Mínimo de **100 iterações** por teste de propriedade
- Cada teste deve referenciar a propriedade do design com tag no formato:
  **Feature: quality-review-stabilization, Property {número}: {título}**
- Cada propriedade de corretude deve ser implementada por um **único** teste de propriedade

### Testes Unitários (exemplos e edge cases)

| Área | Testes |
|------|--------|
| ContactController.store | Exemplo: criar contato com wbot ativo → isWhatsappValid=true. Edge case: número com caracteres especiais |
| Dashboard | Exemplo: verificar que todas as rotas retornam 200. Edge case: extendedMetrics com todos os campos null |
| Pipeline drag-and-drop | Exemplo: mover card do estágio 1 para 3. Edge case: mover para estágio inexistente |
| Mapa filtros | Exemplo: filtrar por tag específica. Edge case: remover todos os filtros |
| Relatório produtividade | Exemplo: atendente com 0 proposições. Edge case: período sem dados |
| Exportação geográfica | Exemplo: polígono com 3 contatos dentro. Edge case: polígono vazio |
| Job aniversário | Exemplo: contato com birthDate=hoje e isWhatsappValid=true. Edge case: funcionalidade desativada |
| Zonas Cegas | Exemplo: zona sem meta definida exibe indicador. Edge case: nenhum contato cadastrado |

### Testes de Propriedade (mapeamento)

| Propriedade | Teste |
|-------------|-------|
| P1: Fallback isWhatsappValid false | Gerar números aleatórios, simular falha wbot, verificar isWhatsappValid=false |
| P2: Sucesso isWhatsappValid true | Gerar números aleatórios, simular sucesso, verificar isWhatsappValid=true |
| P3: Revalidação atualiza flag | Gerar contatos com isWhatsappValid=false, revalidar, verificar true |
| P4: Distinção de erros | Gerar erros aleatórios (rede vs wbot), verificar resposta diferenciada |
| P8: Persistência de stageId | Gerar oportunidades e pares de estágios, mover, verificar banco |
| P11: Métricas do dashboard | Gerar datasets aleatórios, verificar contagens da API |
| P12: Campos nulos → zero | Gerar respostas com campos nulos aleatórios, verificar exibição |
| P14: Zonas cegas sem contatos | Gerar pontos e raio, calcular zonas cegas, verificar exclusão |
| P16: Filtros enviam params | Gerar combinações de filtros, verificar query params |
| P17: Ranking de produtividade | Gerar atendentes e proposições, verificar ordenação |
| P20: CSV round-trip | Gerar dados, exportar CSV, parsear, verificar equivalência |
| P21: Ponto-em-polígono | Gerar polígonos e pontos, verificar classificação correta |
| P23: Seleção de aniversariantes | Gerar contatos com datas e flags aleatórios, verificar seleção |
| P24: Template rendering | Gerar templates e contatos, verificar substituição de variáveis |
