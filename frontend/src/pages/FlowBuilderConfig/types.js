// Tipos e constantes para o FlowBuilder

// Tipos de modal para adição/edição
export const TModalAdd = {
  CREATE: "create",
  EDIT: "edit",
  NULL: null
};

// Tipos de nodes disponíveis no FlowBuilder
export const TNodeTypes = {
  START: "start",
  END: "end", 
  MENU: "menu",
  DYNAMIC_MENU: "dynamicMenu",
  SINGLE_BLOCK: "singleBlock",
  ACTIVE_MESSAGE: "activeMessage",
  HTTP: "http",
  IA_AGENT: "iaAgent",
  CLASSIFIER: "classifier",
  LANE: "lane",
  IF: "if",
  INPUT: "input",
  INTERVAL: "interval",
  MESSAGE_BUFFER: "messageBuffer",
  SET_VARIABLE: "setVariable",
  RANDOMIZER: "randomizer",
  SQL: "sql",
  TICKET: "ticket",
  CALL_FLOW: "callFlow",
  CARTEIRA: "carteira",
  SCHEDULE: "schedule",
  MCP_CLIENT: "mcpClient",
  ASAAS: "asaas",
  CONDITION: "condition",
  TAG: "tag",
  AGENDAMENTO: "agendamento"
};

// Função para modal de adição
export const ModalAddFunction = {
  OPEN: "open",
  CLOSE: "close"
};

// Posições padrão para handles dos nodes
export const NodeHandlePositions = {
  TOP: "top",
  BOTTOM: "bottom",
  LEFT: "left",
  RIGHT: "right"
};

// Cores por categoria (recomendado - melhor UX)
export const CategoryColors = {
  BUBBLE: "#10B981",      // Verde - Balões (start, singleBlock, input, menu, dynamicMenu)
  ACTION: "#EF4444",      // Vermelho - Ações (ticket, tag, lane, end)
  LOGIC: "#F59E0B",       // Laranja - Lógica (if, randomizer, interval, setVariable)
  IA: "#EC4899",          // Rosa - Inteligência Artificial (messageBuffer, classifier, iaAgent)
  INTEGRATION: "#06B6D4", // Ciano - Integrações (sql, http, mcpClient, asaas, agendamento, callFlow)
  ADVANCED: "#6366F1",    // Índigo - Avançados (carteira, schedule)
  DEFAULT: "#757575"       // Cinza - Padrão
};

// Função helper para obter cor baseada na categoria do node
export const getNodeColorByCategory = (nodeType) => {
  // Balões
  if (['start', 'singleBlock', 'input', 'menu', 'dynamicMenu', 'grupo'].includes(nodeType)) {
    return CategoryColors.BUBBLE;
  }
  // Ações
  if (['ticket', 'tag', 'lane', 'end'].includes(nodeType)) {
    return CategoryColors.ACTION;
  }
  // Lógica
  if (['if', 'randomizer', 'interval', 'setVariable'].includes(nodeType)) {
    return CategoryColors.LOGIC;
  }
  // IA
  if (['messageBuffer', 'classifier', 'iaAgent'].includes(nodeType)) {
    return CategoryColors.IA;
  }
  // Integrações
  if (['sql', 'http', 'mcpClient', 'asaas', 'agendamento', 'callFlow'].includes(nodeType)) {
    return CategoryColors.INTEGRATION;
  }
  // Avançados
  if (['carteira', 'schedule'].includes(nodeType)) {
    return CategoryColors.ADVANCED;
  }
  return CategoryColors.DEFAULT;
};

// Cores padrão para diferentes tipos de nodes (mantido para compatibilidade)
export const NodeColors = {
  START: CategoryColors.BUBBLE,
  END: CategoryColors.ACTION, 
  MENU: CategoryColors.BUBBLE,
  DYNAMIC_MENU: CategoryColors.BUBBLE,
  SINGLE_BLOCK: CategoryColors.BUBBLE,
  HTTP: CategoryColors.INTEGRATION,
  IA_AGENT: CategoryColors.INTEGRATION,
  CLASSIFIER: CategoryColors.LOGIC,
  LANE: CategoryColors.ACTION,
  IF: CategoryColors.LOGIC,
  INPUT: CategoryColors.BUBBLE,
  DEFAULT: CategoryColors.DEFAULT
};

// Configurações padrão para nodes
export const DefaultNodeConfig = {
  width: 200,
  height: 80,
  borderRadius: 8,
  fontSize: 14,
  fontWeight: "500"
};

// Estados possíveis para conexões
export const EdgeStates = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SELECTED: "selected"
};

// Tipos de validação para nodes
export const ValidationTypes = {
  REQUIRED: "required",
  OPTIONAL: "optional",
  CONDITIONAL: "conditional"
};