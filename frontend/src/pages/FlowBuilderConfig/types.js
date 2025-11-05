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

// Cores padrão para diferentes tipos de nodes
export const NodeColors = {
  START: "#4CAF50",
  END: "#F44336", 
  MENU: "#2196F3",
  DYNAMIC_MENU: "#00BCD4",
  SINGLE_BLOCK: "#FF9800",
  HTTP: "#9C27B0",
  IA_AGENT: "#E91E63",
  CLASSIFIER: "#3F51B5",
  LANE: "#009688",
  IF: "#795548",
  INPUT: "#607D8B",
  DEFAULT: "#757575"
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