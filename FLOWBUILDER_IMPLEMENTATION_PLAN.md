# Plano de Implementação do FlowBuilder

## Visão Geral

Este documento detalha o plano de implementação para completar o FlowBuilder, baseado na análise dos arquivos faltantes. A implementação será dividida em 4 fases priorizadas por criticidade.

---

## FASE 1: BASE FUNCIONAL (CRÍTICA) - 2 dias

### Objetivo
Criar a estrutura básica funcional do FlowBuilder para permitir visualização e criação de fluxos simples.

### 1.1 Arquivos de Configuração e Tipos
**Prioridade: 🔴 CRÍTICA**

#### `src/pages/FlowBuilderConfig/types.js`
```javascript
// Tipos básicos para o FlowBuilder
export const TModalAdd = {
  CREATE: "create",
  EDIT: "edit",
  NULL: null
};

export const TNodeTypes = {
  START: "start",
  END: "end",
  MENU: "menu",
  SINGLE_BLOCK: "singleBlock",
  // ... outros tipos
};
```

#### `src/pages/FlowBuilderConfig/actions.js`
```javascript
// Configurações de nodes disponíveis
export const actions = [
  {
    icon: <RocketLaunch />,
    name: 'Inicio',
    type: 'start',
    onDragStart: (event) => onDragStart(event, 'start'),
  },
  // ... outros nodes
];
```

### 1.2 Página Principal FlowBuilderConfig
**Arquivo: `src/pages/FlowBuilderConfig/index.js`**

**Funcionalidades essenciais:**
- Interface React Flow
- Gerenciamento de estado de nodes e edges
- Sistema de drag & drop básico
- Integração com modais existentes
- Controles básicos (zoom, pan)

**Dependências:**
- `react-flow-renderer`
- `@material-ui/core`
- Modais já implementados

### 1.3 Nodes Básicos (4 arquivos)
**Localização: `src/pages/FlowBuilderConfig/nodes/`**

#### `startNode.js` - Nó Inicial
```javascript
import React from 'react';
import { Handle, Position } from 'react-flow-renderer';

const StartNode = ({ data }) => {
  return (
    <div className="start-node">
      <div>🚀 {data.label}</div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

export default StartNode;
```

#### `endNode.js` - Nó Final
#### `menuNode.js` - Nó de Menu
#### `singleBlockNode.js` - Nó de Conteúdo

### 1.4 Gerenciador de Modais
**Arquivo: `src/components/FlowBuilderNodeModals/index.js`**

**Função:** Centralizar abertura/fechamento de todos os modais de configuração

---

## FASE 2: FUNCIONALIDADES CORE (ALTA) - 3 dias

### Objetivo
Implementar funcionalidades principais para um FlowBuilder completo e utilizável.

### 2.1 Nodes Funcionais (8 arquivos)
**Prioridade: 🟡 ALTA**

#### Nodes a implementar:
1. `httpNode.js` - Requisições HTTP
2. `ifNode.js` - Condições lógicas
3. `inputNode.js` - Entrada de dados
4. `laneNode.js` - Filas/Departamentos
5. `setVariableNode.js` - Variáveis
6. `tagNode.js` - Tags
7. `intervalNode.js` - Intervalos
8. `randomizerNode.js` - Randomizador

### 2.2 Panel de Adição de Nodes
**Arquivo: `src/components/FlowBuilderNodesAddPanel/index.js`**

**Funcionalidades:**
- Lista de nodes disponíveis
- Sistema de drag & drop
- Categorização de nodes
- Busca/filtro

### 2.3 Sistema de Variáveis
**Arquivos:**
- `src/components/FlowBuilderVariablesButton/index.js`
- `src/components/FlowBuilderVariableModal/index.js`
- `src/hooks/useFlowBuilderVariables.js`

### 2.4 Página FlowDefault
**Arquivo: `src/pages/FlowDefault/index.js`**

**Funcionalidades:**
- Listagem de fluxos
- Criação de novos fluxos
- Edição e exclusão
- Integração com API

---

## FASE 3: FUNCIONALIDADES AVANÇADAS (MÉDIA) - 2-3 dias

### Objetivo
Implementar nodes avançados e funcionalidades especializadas.

### 3.1 Nodes Avançados (8 arquivos)
**Prioridade: 🟠 MÉDIA**

1. `sqlNode.js` - Consultas SQL
2. `ticketNode.js` - Sistema de tickets
3. `callFlowNode.js` - Chamada de fluxos
4. `carteiraNode.js` - Carteira/Financeiro
5. `scheduleNode.js` - Agendamentos
6. `iaAgentNode.js` - Agente IA
7. `classifierNode.js` - Classificador IA
8. `mcpClientNode.js` - Cliente MCP

### 3.2 Modais Específicos (8 arquivos)
1. `FlowBuilderMenuModal/index.js`
2. `FlowBuilderIntervalModal/index.js`
3. `FlowBuilderRandomizerModal/index.js`
4. `FlowBuilderCallFlowModal/index.js`
5. `FlowBuilderAddIfNodeModal/index.js`
6. `FlowBuilderAddInputNodeModal/index.js`
7. `FlowBuilderSetVariableNodeModal/index.js`
8. `FlowBuilderAddTagModal/index.js`

### 3.3 Componentes Auxiliares
- `FlowBuildImportFlowModal/index.js` - Importação de fluxos
- `CustomAnimatedEdge/index.js` - Conexões animadas

---

## FASE 4: POLIMENTO E MÍDIA (BAIXA) - 1-2 dias

### Objetivo
Completar funcionalidades de mídia e melhorias visuais.

### 4.1 Nodes de Mídia (4 arquivos)
**Prioridade: 🔵 BAIXA**

1. `audioNode.js` - Nó de áudio
2. `videoNode.js` - Nó de vídeo
3. `imgNode.js` - Nó de imagem
4. `messageNode.js` - Nó de mensagem

### 4.2 Modais de Mídia (4 arquivos)
1. `FlowBuilderTicketModal/index.js`
2. `FlowBuilderAddSqlModal/index.js`
3. `FlowBuilderActiveMessageModal/index.js`
4. `FlowBuilderAddAsaasModal/index.js`

### 4.3 Melhorias Visuais
- Animações de conexões
- Temas e estilos
- Responsividade
- Acessibilidade

---

## CRONOGRAMA DETALHADO

### Semana 1
**Dias 1-2: FASE 1**
- [ ] Criar tipos e configurações
- [ ] Implementar FlowBuilderConfig básico
- [ ] Criar 4 nodes básicos
- [ ] Implementar FlowBuilderNodeModals

**Dias 3-5: FASE 2**
- [ ] Implementar 8 nodes funcionais
- [ ] Criar FlowBuilderNodesAddPanel
- [ ] Implementar sistema de variáveis
- [ ] Criar FlowDefault

### Semana 2
**Dias 6-8: FASE 3**
- [ ] Implementar 8 nodes avançados
- [ ] Criar 8 modais específicos
- [ ] Implementar componentes auxiliares

**Dias 9-10: FASE 4**
- [ ] Implementar nodes de mídia
- [ ] Criar modais restantes
- [ ] Polimento e testes

---

## ESTRUTURA DE ARQUIVOS FINAL

```
src/
├── pages/
│   ├── FlowBuilderConfig/
│   │   ├── index.js                 ✅ IMPLEMENTAR
│   │   ├── types.js                 ✅ IMPLEMENTAR
│   │   ├── actions.js               ✅ IMPLEMENTAR
│   │   └── nodes/
│   │       ├── startNode.js         ✅ IMPLEMENTAR
│   │       ├── endNode.js           ✅ IMPLEMENTAR
│   │       ├── menuNode.js          ✅ IMPLEMENTAR
│   │       ├── singleBlockNode.js   ✅ IMPLEMENTAR
│   │       ├── httpNode.js          ✅ IMPLEMENTAR
│   │       ├── ifNode.js            ✅ IMPLEMENTAR
│   │       ├── inputNode.js         ✅ IMPLEMENTAR
│   │       ├── laneNode.js          ✅ IMPLEMENTAR
│   │       ├── setVariableNode.js   ✅ IMPLEMENTAR
│   │       ├── tagNode.js           ✅ IMPLEMENTAR
│   │       ├── intervalNode.js      ✅ IMPLEMENTAR
│   │       ├── randomizerNode.js    ✅ IMPLEMENTAR
│   │       ├── sqlNode.js           ✅ IMPLEMENTAR
│   │       ├── ticketNode.js        ✅ IMPLEMENTAR
│   │       ├── callFlowNode.js      ✅ IMPLEMENTAR
│   │       ├── carteiraNode.js      ✅ IMPLEMENTAR
│   │       ├── scheduleNode.js      ✅ IMPLEMENTAR
│   │       ├── activeMessageNode.js ✅ IMPLEMENTAR
│   │       ├── iaAgentNode.js       ✅ IMPLEMENTAR
│   │       ├── classifierNode.js    ✅ IMPLEMENTAR
│   │       ├── mcpClientNode.js     ✅ IMPLEMENTAR
│   │       ├── asaasNode.js         ✅ IMPLEMENTAR
│   │       ├── audioNode.js         ✅ IMPLEMENTAR
│   │       ├── videoNode.js         ✅ IMPLEMENTAR
│   │       ├── imgNode.js           ✅ IMPLEMENTAR
│   │       ├── messageNode.js       ✅ IMPLEMENTAR
│   │       └── conditionNode.js     ✅ IMPLEMENTAR
│   └── FlowDefault/
│       └── index.js                 ✅ IMPLEMENTAR
└── components/
    ├── FlowBuilderNodeModals/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderNodesAddPanel/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderVariablesButton/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderVariableModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuildImportFlowModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── CustomAnimatedEdge/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderMenuModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderIntervalModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderRandomizerModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderCallFlowModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderAddIfNodeModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderAddInputNodeModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderSetVariableNodeModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderAddTagModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderTicketModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderAddSqlModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    ├── FlowBuilderActiveMessageModal/
    │   └── index.js                 ✅ IMPLEMENTAR
    └── FlowBuilderAddAsaasModal/
        └── index.js                 ✅ IMPLEMENTAR
```

---

## DEPENDÊNCIAS NECESSÁRIAS

### Bibliotecas Principais
```json
{
  "react-flow-renderer": "^10.x.x",
  "@material-ui/core": "^4.x.x",
  "@material-ui/icons": "^4.x.x",
  "@mui/material": "^5.x.x",
  "@mui/icons-material": "^5.x.x",
  "react-icons": "^4.x.x"
}
```

### Hooks Personalizados
- `useFlowBuilderVariables` - Gerenciamento de variáveis
- `useNodeStorage` - Armazenamento de nodes
- `useDrawerContext` - Contexto do drawer

---

## CRITÉRIOS DE SUCESSO

### Funcionalidades Mínimas (Fase 1)
- [ ] Visualizar interface do FlowBuilder
- [ ] Criar fluxo simples com nodes básicos
- [ ] Conectar nodes
- [ ] Salvar fluxo

### Funcionalidades Completas (Fase 2)
- [ ] Todos os tipos de nodes funcionais
- [ ] Sistema de variáveis
- [ ] Importação/exportação
- [ ] Gerenciamento completo de fluxos

### Funcionalidades Avançadas (Fase 3-4)
- [ ] Integração com IA
- [ ] Nodes de mídia
- [ ] Animações e efeitos
- [ ] Interface polida

---

## RISCOS E MITIGAÇÕES

### Riscos Técnicos
1. **Compatibilidade TypeScript → JavaScript**
   - *Mitigação:* Conversão cuidadosa mantendo funcionalidade

2. **Integração com React Flow**
   - *Mitigação:* Seguir documentação oficial e exemplos

3. **Performance com muitos nodes**
   - *Mitigação:* Implementar virtualização se necessário

### Riscos de Prazo
1. **Complexidade subestimada**
   - *Mitigação:* Implementação incremental por fases

2. **Dependências não identificadas**
   - *Mitigação:* Análise contínua durante implementação

---

## PRÓXIMOS PASSOS

1. **Aprovação do plano** pelo usuário
2. **Início da Fase 1** - Implementação da base funcional
3. **Testes incrementais** a cada fase
4. **Ajustes baseados em feedback**

Este plano garante uma implementação estruturada e incremental, permitindo ter um FlowBuilder funcional rapidamente e evoluindo para funcionalidades avançadas.