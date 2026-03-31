# Documento de Requisitos — Dashboard Financeiro

## Introdução

Este documento descreve os requisitos para a funcionalidade "Dashboard Financeiro", uma nova seção acessível via item "Doações" na barra lateral de navegação. A funcionalidade permite acompanhar a arrecadação, despesas e contribuições financeiras da campanha, inspirada na plataforma Político Connect. Inclui KPIs, meta de campanha, tabelas de receitas/despesas, importação de extrato OFX e exportação de relatórios em PDF.

## Glossário

- **Dashboard_Financeiro**: Página principal que exibe indicadores financeiros, meta de campanha, e tabelas de receitas e despesas.
- **KPI_Card**: Componente visual que exibe um indicador-chave de desempenho (ex: Arrecadação Total, Despesas Pagas, Saldo Líquido, Promessas).
- **Doação**: Registro de uma contribuição financeira recebida, contendo valor, status, data, método de pagamento, doador e observações.
- **Despesa**: Registro de um gasto da campanha, contendo valor, status, data, categoria, fornecedor e observações.
- **Meta_de_Campanha**: Valor-alvo de arrecadação definido para a campanha, com acompanhamento de progresso.
- **Extrato_OFX**: Arquivo no formato Open Financial Exchange utilizado para importar transações bancárias.
- **Sidebar**: Barra lateral de navegação do sistema HelpChat.
- **Filtro_de_Período**: Componente com campos Data Inicial e Data Final para filtrar registros por intervalo de datas.
- **Sistema**: O sistema HelpChat (backend + frontend-berry).
- **Usuário**: Pessoa autenticada que acessa o Dashboard Financeiro.
- **Fluxo_de_Caixa_PDF**: Relatório em formato PDF contendo o resumo financeiro da campanha.

## Requisitos

### Requisito 1: Navegação — Item "Doações" na Sidebar

**User Story:** Como Usuário, eu quero acessar o Dashboard Financeiro através de um item "Doações" na barra lateral, para que eu possa navegar facilmente até a seção financeira.

#### Critérios de Aceitação

1. THE Sidebar SHALL exibir um item de menu "Doações" com ícone apropriado no grupo de navegação principal.
2. WHEN o Usuário clicar no item "Doações", THE Sistema SHALL navegar para a rota `/helpchat/doacoes` e renderizar a página Dashboard_Financeiro.
3. WHILE o Usuário estiver na página Dashboard_Financeiro, THE Sidebar SHALL destacar visualmente o item "Doações" como ativo.

### Requisito 2: Cabeçalho da Página

**User Story:** Como Usuário, eu quero ver um cabeçalho claro na página do Dashboard Financeiro, para que eu saiba exatamente onde estou e o propósito da página.

#### Critérios de Aceitação

1. THE Dashboard_Financeiro SHALL exibir o título "Dashboard Financeiro" e o subtítulo "Acompanhe a arrecadação, despesas e contribuições financeiras da campanha" no topo da página.
2. THE Dashboard_Financeiro SHALL exibir os botões "Relatórios" e "Nova Doação" no cabeçalho, alinhados à direita.
3. THE Dashboard_Financeiro SHALL exibir o botão "Fluxo de Caixa PDF" no cabeçalho para exportação de relatório.

### Requisito 3: Filtro de Período

**User Story:** Como Usuário, eu quero filtrar os dados financeiros por intervalo de datas, para que eu possa analisar períodos específicos da campanha.

#### Critérios de Aceitação

1. THE Dashboard_Financeiro SHALL exibir o Filtro_de_Período com campos "Data Inicial" e "Data Final" no topo da página, abaixo do cabeçalho.
2. WHEN o Usuário selecionar um intervalo de datas e confirmar, THE Sistema SHALL atualizar os KPI_Cards, a Meta_de_Campanha e as tabelas de dados para refletir apenas os registros dentro do período selecionado.
3. WHEN a página for carregada pela primeira vez, THE Filtro_de_Período SHALL exibir o mês corrente como intervalo padrão.

### Requisito 4: Cards de KPI

**User Story:** Como Usuário, eu quero visualizar indicadores financeiros resumidos em cards, para que eu tenha uma visão rápida da situação financeira da campanha.

#### Critérios de Aceitação

1. THE Dashboard_Financeiro SHALL exibir quatro KPI_Cards: "Arrecadação Total" (cor verde), "Despesas Pagas" (cor vermelha), "Saldo Líquido" (cor azul) e "Promessas" (cor amarela/laranja).
2. THE KPI_Card "Arrecadação Total" SHALL exibir a soma de todas as Doações com status "confirmada" no período selecionado, formatada em moeda brasileira (R$).
3. THE KPI_Card "Despesas Pagas" SHALL exibir a soma de todas as Despesas com status "paga" no período selecionado, formatada em moeda brasileira (R$).
4. THE KPI_Card "Saldo Líquido" SHALL exibir o valor de Arrecadação Total menos Despesas Pagas, formatado em moeda brasileira (R$).
5. THE KPI_Card "Promessas" SHALL exibir a soma de todas as Doações com status "promessa" no período selecionado, formatada em moeda brasileira (R$).

### Requisito 5: Meta de Campanha

**User Story:** Como Usuário, eu quero visualizar o progresso da meta de arrecadação da campanha, para que eu saiba quanto falta para atingir o objetivo.

#### Critérios de Aceitação

1. THE Dashboard_Financeiro SHALL exibir a seção Meta_de_Campanha contendo: valor da meta, valor arrecadado, percentual de progresso e valor restante.
2. THE Meta_de_Campanha SHALL exibir uma barra de progresso visual representando o percentual arrecadado em relação à meta.
3. WHEN o valor arrecadado atingir ou ultrapassar a meta, THE Meta_de_Campanha SHALL exibir o percentual como 100% e indicar visualmente que a meta foi alcançada.
4. IF nenhuma Meta_de_Campanha estiver cadastrada, THEN THE Dashboard_Financeiro SHALL exibir uma mensagem orientando o Usuário a configurar a meta.

### Requisito 6: Navegação por Abas (Receitas, Despesas, Importar Extrato)

**User Story:** Como Usuário, eu quero alternar entre as visualizações de Receitas, Despesas e Importação de Extrato, para que eu possa gerenciar diferentes aspectos financeiros na mesma página.

#### Critérios de Aceitação

1. THE Dashboard_Financeiro SHALL exibir três abas de navegação: "Receitas (Doações)", "Despesas (Gastos)" e "Importar Extrato (OFX)".
2. WHEN o Usuário clicar em uma aba, THE Sistema SHALL exibir o conteúdo correspondente à aba selecionada sem recarregar a página.
3. WHEN a página for carregada, THE Sistema SHALL exibir a aba "Receitas (Doações)" como aba ativa padrão.

### Requisito 7: Tabela de Doações (Aba Receitas)

**User Story:** Como Usuário, eu quero visualizar e gerenciar as doações recebidas em uma tabela, para que eu possa acompanhar cada contribuição individualmente.

#### Critérios de Aceitação

1. THE tabela de Doações SHALL exibir as colunas: Valor, Status, Data, Método, Doador, Observações e Ações.
2. THE tabela de Doações SHALL exibir os registros paginados, com no máximo 10 registros por página.
3. THE tabela de Doações SHALL permitir busca textual por doador, observações ou valor através de uma barra de pesquisa.
4. WHEN o Usuário clicar no botão "Nova Doação", THE Sistema SHALL abrir um formulário para cadastro de uma nova Doação com os campos: valor, status, data, método de pagamento, doador e observações.
5. WHEN o Usuário submeter o formulário de nova Doação com dados válidos, THE Sistema SHALL salvar a Doação e atualizar a tabela e os KPI_Cards.
6. IF o Usuário submeter o formulário de nova Doação com dados inválidos, THEN THE Sistema SHALL exibir mensagens de validação nos campos correspondentes.
7. THE coluna "Ações" SHALL exibir opções para editar e excluir cada Doação.

### Requisito 8: Tabela de Despesas (Aba Despesas)

**User Story:** Como Usuário, eu quero visualizar e gerenciar as despesas da campanha em uma tabela, para que eu possa controlar os gastos.

#### Critérios de Aceitação

1. THE tabela de Despesas SHALL exibir as colunas: Valor, Status, Data, Categoria, Fornecedor, Observações e Ações.
2. THE tabela de Despesas SHALL exibir os registros paginados, com no máximo 10 registros por página.
3. THE tabela de Despesas SHALL permitir busca textual por fornecedor, categoria ou valor através de uma barra de pesquisa.
4. WHEN o Usuário clicar em "Nova Despesa", THE Sistema SHALL abrir um formulário para cadastro de uma nova Despesa com os campos: valor, status, data, categoria, fornecedor e observações.
5. WHEN o Usuário submeter o formulário de nova Despesa com dados válidos, THE Sistema SHALL salvar a Despesa e atualizar a tabela e os KPI_Cards.
6. IF o Usuário submeter o formulário de nova Despesa com dados inválidos, THEN THE Sistema SHALL exibir mensagens de validação nos campos correspondentes.
7. THE coluna "Ações" SHALL exibir opções para editar e excluir cada Despesa.

### Requisito 9: Importação de Extrato OFX

**User Story:** Como Usuário, eu quero importar extratos bancários no formato OFX, para que eu possa registrar transações financeiras automaticamente.

#### Critérios de Aceitação

1. THE aba "Importar Extrato (OFX)" SHALL exibir uma área de upload para arquivos no formato OFX.
2. WHEN o Usuário enviar um arquivo OFX válido, THE Sistema SHALL processar o arquivo e exibir uma lista de transações encontradas para revisão antes da importação.
3. WHEN o Usuário confirmar a importação das transações, THE Sistema SHALL criar registros de Doação ou Despesa conforme o tipo de cada transação (crédito ou débito).
4. IF o Usuário enviar um arquivo com formato diferente de OFX, THEN THE Sistema SHALL exibir uma mensagem de erro informando que apenas arquivos OFX são aceitos.
5. IF o arquivo OFX estiver corrompido ou vazio, THEN THE Sistema SHALL exibir uma mensagem de erro descritiva.

### Requisito 10: Exportação de Fluxo de Caixa em PDF

**User Story:** Como Usuário, eu quero exportar o fluxo de caixa em formato PDF, para que eu possa gerar relatórios impressos ou compartilháveis.

#### Critérios de Aceitação

1. WHEN o Usuário clicar no botão "Fluxo de Caixa PDF", THE Sistema SHALL gerar um arquivo PDF contendo o resumo financeiro (KPIs, meta de campanha, lista de doações e despesas) do período selecionado.
2. THE Fluxo_de_Caixa_PDF SHALL incluir cabeçalho com nome da campanha, período selecionado e data de geração do relatório.
3. WHEN o PDF for gerado com sucesso, THE Sistema SHALL iniciar o download do arquivo automaticamente.
4. IF ocorrer um erro durante a geração do PDF, THEN THE Sistema SHALL exibir uma mensagem de erro informando que a geração falhou e orientando o Usuário a tentar novamente.


### Requisito 11: Modelos de Dados (Backend)

**User Story:** Como desenvolvedor, eu quero modelos de dados bem definidos para Doação, Despesa e Meta de Campanha, para que os dados financeiros sejam armazenados de forma estruturada e consistente.

#### Critérios de Aceitação

1. THE Sistema SHALL armazenar cada Doação com os campos: id, companyId, valor (decimal), status (enum: "confirmada", "promessa", "cancelada"), data, método de pagamento, doador (texto), observações (texto opcional), createdAt e updatedAt.
2. THE Sistema SHALL armazenar cada Despesa com os campos: id, companyId, valor (decimal), status (enum: "paga", "pendente", "cancelada"), data, categoria (texto), fornecedor (texto), observações (texto opcional), createdAt e updatedAt.
3. THE Sistema SHALL armazenar cada Meta_de_Campanha com os campos: id, companyId, valor da meta (decimal), descrição (texto opcional), createdAt e updatedAt.
4. THE Sistema SHALL associar Doações, Despesas e Metas de Campanha à empresa (Company) do Usuário autenticado.

### Requisito 12: API REST (Backend)

**User Story:** Como desenvolvedor frontend, eu quero endpoints REST para gerenciar doações, despesas e meta de campanha, para que o Dashboard Financeiro possa consumir e manipular os dados.

#### Critérios de Aceitação

1. THE Sistema SHALL expor endpoints CRUD (criar, listar, atualizar, excluir) para o recurso Doação, acessíveis apenas por Usuários autenticados.
2. THE Sistema SHALL expor endpoints CRUD (criar, listar, atualizar, excluir) para o recurso Despesa, acessíveis apenas por Usuários autenticados.
3. THE Sistema SHALL expor endpoints para criar e atualizar a Meta_de_Campanha, acessíveis apenas por Usuários autenticados.
4. THE endpoint de listagem de Doações SHALL aceitar parâmetros de filtro por período (dataInicial, dataFinal) e busca textual (searchParam).
5. THE endpoint de listagem de Despesas SHALL aceitar parâmetros de filtro por período (dataInicial, dataFinal) e busca textual (searchParam).
6. THE Sistema SHALL expor um endpoint para retornar os KPIs financeiros (arrecadação total, despesas pagas, saldo líquido, promessas) filtrados por período.
7. THE Sistema SHALL expor um endpoint para upload e processamento de arquivo OFX, retornando a lista de transações extraídas.
8. THE Sistema SHALL expor um endpoint para geração do Fluxo_de_Caixa_PDF, retornando o arquivo PDF para download.
9. IF uma requisição for feita sem autenticação válida, THEN THE Sistema SHALL retornar status HTTP 401.
10. IF uma requisição tentar acessar dados de outra empresa, THEN THE Sistema SHALL retornar status HTTP 403.

### Requisito 13: Migrações de Banco de Dados

**User Story:** Como desenvolvedor, eu quero migrações Sequelize para criar as tabelas de Doação, Despesa e Meta de Campanha, para que o banco de dados seja atualizado de forma controlada.

#### Critérios de Aceitação

1. THE Sistema SHALL incluir uma migração Sequelize para criar a tabela "Donations" com todos os campos definidos no Requisito 11.
2. THE Sistema SHALL incluir uma migração Sequelize para criar a tabela "Expenses" com todos os campos definidos no Requisito 11.
3. THE Sistema SHALL incluir uma migração Sequelize para criar a tabela "CampaignGoals" com todos os campos definidos no Requisito 11.
4. WHEN as migrações forem executadas, THE Sistema SHALL criar as tabelas com índices em companyId para otimizar consultas por empresa.
