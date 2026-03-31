# Plano de Implementação: Revisão de Qualidade e Estabilização

## Visão Geral

Implementação incremental organizada por prioridade: P1 (correções críticas de produção), P2 (polimento de UX com dados reais) e P3 (funcionalidades de alto valor). Cada bloco de prioridade termina com um checkpoint de validação.

## Tarefas

### P1 — Correções Críticas de Produção

- [x] 1. Fallback para criação de contatos sem WhatsApp ativo
  - [x] 1.1 Modificar `ContactController.store` para capturar falha do `CheckContactNumber`
    - Envolver a chamada `CheckContactNumber` em try/catch
    - Distinguir erro de wbot indisponível (`ERR_WAPP_NOT_INITIALIZED`) de erro de rede/timeout
    - No fallback (wbot ausente), salvar contato com `isWhatsappValid: false` e número normalizado
    - Em erro de rede/timeout, retornar HTTP 503 com mensagem específica sem salvar o contato
    - Retornar flag `whatsappValidated: false` na resposta quando fallback é usado
    - _Requisitos: 1.1, 1.2, 1.5_

  - [x] 1.2 Criar endpoint `PUT /contacts/:contactId/revalidate-whatsapp` em `ContactController`
    - Implementar função `revalidateWhatsapp` que busca o contato, chama `CheckContactNumber` e atualiza `isWhatsappValid` para `true`
    - Registrar a rota em `contactRoutes.ts`
    - _Requisitos: 1.3_

  - [x] 1.3 Atualizar `ContactModal.jsx` para exibir status do WhatsApp e permitir revalidação
    - Exibir chip de aviso "Validação WhatsApp indisponível" quando a resposta de criação retorna `whatsappValidated: false`
    - Adicionar botão "Revalidar WhatsApp" na visualização do contato quando `isWhatsappValid === false`
    - Tratar erro de rede/timeout (503) exibindo mensagem específica e mantendo dados preenchidos no formulário
    - _Requisitos: 1.3, 1.4, 1.5_

  - [ ]* 1.4 Escrever teste de propriedade para fallback de criação de contato
    - **Propriedade 1: Fallback salva contato com isWhatsappValid false**
    - **Propriedade 2: Sucesso do CheckContactNumber marca isWhatsappValid true**
    - **Propriedade 4: Erros de rede/timeout são distinguidos de ausência de wbot**
    - **Valida: Requisitos 1.1, 1.2, 1.5**

  - [ ]* 1.5 Escrever teste de propriedade para revalidação de número
    - **Propriedade 3: Revalidação atualiza isWhatsappValid de false para true**
    - **Valida: Requisitos 1.3**

- [x] 2. Verificação de saúde das páginas (sem erros 500)
  - [x] 2.1 Implementar middleware de tratamento de erros estruturado no backend
    - Garantir que o error handler global registre em log estruturado: rota, parâmetros, stack trace
    - Garantir que erros 500 retornem JSON com mensagem amigável (sem stack trace no response)
    - _Requisitos: 2.1, 2.4_

  - [x] 2.2 Implementar `ErrorBoundary` global no frontend para capturar erros 500
    - Criar/atualizar componente `ErrorBoundary` que exibe mensagem amigável com botão "Tentar novamente"
    - Aplicar no layout principal para capturar erros de renderização
    - _Requisitos: 2.2_

  - [x] 2.3 Tornar o Dashboard resiliente a falhas de APIs secundárias
    - Envolver cada chamada de API secundária (agendamentos, aniversariantes, pipeline-stages) em try/catch individual
    - Renderizar estado vazio ("Sem dados") nos componentes cujas APIs falharam, sem quebrar os demais
    - _Requisitos: 2.3_

  - [ ]* 2.4 Escrever testes de propriedade para saúde de páginas
    - **Propriedade 5: Erro HTTP 500 renderiza mensagem amigável**
    - **Propriedade 6: Falha de API secundária não quebra o Dashboard**
    - **Propriedade 7: Log estruturado contém informações de diagnóstico**
    - **Valida: Requisitos 2.2, 2.3, 2.4**

- [x] 3. Persistência correta do Pipeline ao mover cards
  - [x] 3.1 Implementar chamada `PUT /opportunities/:id/stage` no `onDragEnd` do Pipeline
    - No handler `onDragEnd` do `@hello-pangea/dnd`, chamar a API com o novo `stageId`
    - Implementar rollback otimista: atualizar UI imediatamente, reverter se a API falhar
    - Exibir snackbar de erro e reverter card ao estágio original em caso de falha
    - _Requisitos: 3.1, 3.2_

  - [x] 3.2 Implementar reordenação dentro do mesmo estágio
    - Ao arrastar card dentro do mesmo estágio, atualizar a ordem de exibição via API
    - _Requisitos: 3.3_

  - [x] 3.3 Tratar conflito de concorrência no drag-and-drop
    - Tratar resposta HTTP 409 (conflito) notificando o operador via socket/snackbar
    - _Requisitos: 3.4_

  - [ ]* 3.4 Escrever testes de propriedade para persistência do Pipeline
    - **Propriedade 8: Mover card entre estágios persiste stageId**
    - **Propriedade 9: Falha na API reverte card ao estágio original**
    - **Propriedade 10: Reordenação dentro do mesmo estágio persiste ordem**
    - **Valida: Requisitos 3.1, 3.2, 3.3**

- [x] 4. Checkpoint P1 — Garantir que todos os testes passam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.


### P2 — Polimento de UX com Dados Reais

- [x] 5. Dashboard com dados reais das APIs de métricas
  - [x] 5.1 Conectar KPIs do Dashboard a dados reais da API `/dashboard`
    - Garantir que `GET /dashboard` e `GET /dashboard/extended-metrics` retornem contagem real de contatos, atendimentos finalizados e proposições
    - Tratar campos `null`/`undefined` em `extendedMetrics` exibindo `0` no frontend
    - _Requisitos: 4.1, 4.2, 4.3, 4.5_

  - [x] 5.2 Conectar gráfico de barras do Pipeline ao Dashboard
    - Buscar e exibir contagem real de contatos por estágio do Pipeline_de_Conquista no gráfico de barras
    - _Requisitos: 4.4_

  - [x] 5.3 Implementar filtro de período no Dashboard
    - Conectar seletor de período (Hoje, Este Mês, Este Ano) aos parâmetros `date_from`/`date_to` da API
    - Recarregar dados ao alterar o filtro
    - _Requisitos: 4.6_

  - [ ]* 5.4 Escrever testes de propriedade para o Dashboard
    - **Propriedade 11: Métricas do Dashboard refletem dados reais**
    - **Propriedade 12: Campos nulos em extendedMetrics exibem zero**
    - **Propriedade 13: Filtro de período gera intervalo de datas correto**
    - **Valida: Requisitos 4.1, 4.2, 4.3, 4.4, 4.5, 4.6**

- [x] 6. Camadas do Mapa com lógica real (Zonas Cegas e Metas por Zona)
  - [x] 6.1 Implementar cálculo de Zonas Cegas com Turf.js no Mapa Interativo
    - Usar `@turf/buffer` nos pontos de contato e `@turf/difference` com a área total para calcular regiões sem cobertura
    - Renderizar polígonos de zonas cegas como camada no MapLibre quando ativada
    - Recalcular ao ativar a camada (dados atualizados)
    - _Requisitos: 5.1, 5.3_

  - [x] 6.2 Implementar camada Metas por Zona
    - Criar modelo `ZoneGoal` no backend (migration + model Sequelize) com campos: `companyId`, `zoneName`, `polygon` (JSONB), `targetContacts`
    - Criar endpoint `GET /geo-kpis/zone-goals` no `GeoKPIController` que retorna metas por zona
    - Registrar rota em `geoKPIRoutes.ts`
    - No frontend, renderizar polígonos coloridos por % de atingimento (conquistados/meta)
    - Exibir indicador "meta não configurada" para zonas sem meta definida
    - _Requisitos: 5.2, 5.4_

  - [ ]* 6.3 Escrever testes de propriedade para camadas do Mapa
    - **Propriedade 14: Zonas Cegas não contêm pontos de contato**
    - **Propriedade 15: Metas por Zona exibe razão correta**
    - **Valida: Requisitos 5.1, 5.2, 5.3, 5.4**

- [x] 7. Filtros do Mapa conectados à API
  - [x] 7.1 Conectar filtros de status e categoria do Mapa Interativo à GeoKPI API
    - Passar `pipelineStageId` e `tagIds` como query params para `GET /geo-kpis/map-contacts`
    - Aplicar ambos os filtros simultaneamente quando combinados
    - Ao remover todos os filtros, exibir todos os contatos com coordenadas
    - Exibir indicador de carregamento durante a busca e atualizar marcadores ao receber resposta
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 7.2 Escrever teste de propriedade para filtros do Mapa
    - **Propriedade 16: Filtros do mapa enviam parâmetros corretos à API**
    - **Valida: Requisitos 6.1, 6.2, 6.3**

- [x] 8. Checkpoint P2 — Garantir que todos os testes passam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

### P3 — Funcionalidades de Alto Valor

- [x] 9. Relatório de produtividade por atendente
  - [x] 9.1 Criar `ReportController.ts` com endpoint `GET /reports/productivity`
    - Consultar modelo `Chamado` filtrando `channel = 'proposicao'`, agrupado por `userId`
    - Retornar para cada atendente: nome, quantidade de resolvidas, em andamento e tempo médio de resolução
    - Aceitar parâmetros `dateFrom`, `dateTo`, `period` (dia/semana/mês)
    - Usar período padrão (mês atual) quando não informado
    - _Requisitos: 7.1, 7.2, 7.3_

  - [x] 9.2 Criar endpoint `GET /reports/productivity/:userId` para drill-down
    - Retornar lista de proposições resolvidas pelo atendente no período selecionado
    - _Requisitos: 7.4_

  - [x] 9.3 Criar `reportRoutes.ts` e registrar no app
    - Registrar rotas `GET /reports/productivity` e `GET /reports/productivity/:userId`
    - _Requisitos: 7.1, 7.4_

  - [x] 9.4 Criar página `frontend-berry/src/views/helpchat/reports/productivity.jsx`
    - Tabela com colunas: Atendente, Resolvidas, Em Andamento, Tempo Médio
    - Filtro de período (dia/semana/mês/personalizado)
    - Drill-down ao clicar no atendente (exibir proposições resolvidas)
    - Exportação CSV client-side
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 9.5 Adicionar item "Relatório de Produtividade" no menu em `helpchat.js`
    - Adicionar entrada no grupo Administração apontando para `/helpchat/reports/productivity`
    - _Requisitos: 7.1_

  - [ ]* 9.6 Escrever testes de propriedade para relatório de produtividade
    - **Propriedade 17: Relatório ordenado por resolvidas no período**
    - **Propriedade 18: Campos do relatório calculados corretamente**
    - **Propriedade 19: Drill-down exibe proposições do atendente no período**
    - **Propriedade 20: Exportação CSV do relatório é round-trip**
    - **Valida: Requisitos 7.1, 7.2, 7.3, 7.4, 7.5**

- [x] 10. Exportação de contatos por área desenhada no Mapa
  - [x] 10.1 Integrar ferramenta de desenho de polígono no Mapa Interativo
    - Integrar `@mapbox/mapbox-gl-draw` (compatível com MapLibre) para desenho de polígono livre
    - Ao finalizar o desenho, usar `@turf/boolean-point-in-polygon` para filtrar contatos client-side
    - Exibir contagem de contatos encontrados na área
    - Exibir mensagem "Nenhum contato encontrado nesta região" quando a área está vazia
    - _Requisitos: 8.1, 8.2, 8.5_

  - [x] 10.2 Implementar exportação CSV e criação de lista de contatos
    - Gerar CSV com colunas: nome, número de telefone, email, bairro, tags
    - Oferecer opção de criar lista de contatos via `POST /contact-lists` existente para uso em campanhas segmentadas
    - _Requisitos: 8.3, 8.4_

  - [ ]* 10.3 Escrever testes de propriedade para exportação geográfica
    - **Propriedade 21: Ponto-em-polígono calcula contatos corretamente**
    - **Propriedade 22: CSV de exportação geográfica contém campos obrigatórios**
    - **Valida: Requisitos 8.2, 8.3**

- [x] 11. Notificação automática de aniversário via WhatsApp
  - [x] 11.1 Criar `BirthdayNotificationJob.ts` com cron job
    - Implementar job com `node-cron` executado no horário configurável (Setting: `birthdayNotificationTime`)
    - Buscar contatos com `birthDate` = hoje e `isWhatsappValid = true`
    - Verificar se a funcionalidade está ativada (Setting: `birthdayNotificationEnabled`)
    - Publicar mensagens na fila RabbitMQ `birthday-notifications` para cada contato
    - _Requisitos: 9.1, 9.2, 9.6_

  - [x] 11.2 Implementar worker de envio e template de mensagem
    - Consumir fila `birthday-notifications` e enviar via `SendWhatsAppMessage`
    - Renderizar template com variáveis `{{name}}` e `{{politicianName}}` a partir de Settings (`birthdayMessageTemplate`)
    - Registrar falha em log e marcar contato para reenvio na próxima execução
    - Registrar envio bem-sucedido no histórico do contato (campo `observations` ou tabela `ContactHistories`)
    - _Requisitos: 9.2, 9.3, 9.4, 9.5_

  - [x] 11.3 Criar Settings de configuração de aniversário
    - Adicionar seeds/migration para Settings: `birthdayNotificationEnabled`, `birthdayNotificationTime`, `birthdayMessageTemplate`
    - _Requisitos: 9.3, 9.6_

  - [ ]* 11.4 Escrever testes de propriedade para job de aniversário
    - **Propriedade 23: Job de aniversário seleciona contatos corretos**
    - **Propriedade 24: Template de aniversário renderiza variáveis corretamente**
    - **Propriedade 25: Falha de envio marca contato para reenvio**
    - **Propriedade 26: Envio bem-sucedido registra no histórico**
    - **Valida: Requisitos 9.1, 9.2, 9.3, 9.4, 9.5**

- [x] 12. Checkpoint Final — Garantir que todos os testes passam
  - Garantir que todos os testes passam, perguntar ao usuário se houver dúvidas.

## Notas

- Tarefas marcadas com `*` são opcionais e podem ser puladas para um MVP mais rápido
- Cada tarefa referencia requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental por prioridade
- Testes de propriedade validam propriedades universais de corretude
- Backend: TypeScript + Express.js + Sequelize | Frontend: React + MUI Berry + MapLibre
