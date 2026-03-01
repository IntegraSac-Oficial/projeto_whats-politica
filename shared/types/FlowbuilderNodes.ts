import { IQueue } from "../models/interfaces/Queue";

export interface IConnections {
  source: string;
  sourceHandle: null | string;
  target: string;
  targetHandle: null | string;
  id: string;
}

// NODES
export interface IBaseNode {
  id: string;
  position: { x: number; y: number };
  type: string;
  style: { backgroundColor: string; color: string };
  width: number;
  height: number;
  selected: boolean;
  positionAbsolute: { x: number; y: number };
  dragging: boolean;
}

// START NODE
export interface IStartNode extends IBaseNode {
  type: "start";
  data: { 
    label: "Inicio do fluxo";
    scheduled?: boolean;
    scheduleType?: 'days' | 'weekdays';
    days?: number;
    daysOfWeek?: number[];
    scheduleAt?: string;
  };
}

// INTERVAL NODE
export interface IIntervalNode extends IBaseNode {
  type: "interval";
  data: { 
    label: string; 
    sec?: string; // Mantido para compatibilidade
    // Nova estrutura
    name?: string;
    intervalType?: 'fixed' | 'random' | 'business_hours' | 'variable';
    fixedTime?: number;
    timeUnit?: 'seconds' | 'minutes' | 'hours' | 'days';
    randomMin?: number;
    randomMax?: number;
    businessHoursStart?: string;
    businessHoursEnd?: string;
    variableName?: string;
    skipWeekends?: boolean;
    skipHolidays?: boolean;
    message?: string;
    showMessage?: boolean;
    // Contador de execuções
    enableMaxExecutions?: boolean;
    maxExecutions?: number;
    counterVariableName?: string;
    counterInitialValue?: number;
  };
}

// MESSAGE BUFFER NODE
export interface IMessageBufferNode extends IBaseNode {
  type: "messageBuffer";
  data: {
    label: string;
    name?: string;
    timeout: number; // em segundos
    separator: string; // separador entre mensagens
    outputVariable: string; // nome da variável de saída
    maxMessages?: number; // limite opcional de mensagens
  };
}

// RANDOMIZER NODE
interface IRandomizerNodeData {
  percentages?: number[];
  percent?: number;
}

export interface IRandomizerNode extends IBaseNode {
  type: "randomizer";
  data: IRandomizerNodeData;
}

// MENU NODE
export type TMenuIdentifierType = 'numbers' | 'letters' | 'emojis';

export interface IMenuOption {
  identifier: string; // Pode ser número, letra ou emoji
  value: string;
  // Mantemos 'number' para compatibilidade com dados existentes
  number?: number;
}

export interface IMenuNode extends IBaseNode {
  type: "menu";
  data: {
    message: string;
    arrayOption: Array<IMenuOption>;
    identifierType?: TMenuIdentifierType; // Tipo de identificador (padrão: 'numbers')
    customErrorMessage?: string;
    showOptionsOnError?: boolean;
  };
}

// DYNAMIC MENU NODE - Menu que se auto-popula baseado em variáveis
export interface IDynamicMenuNode extends IBaseNode {
  type: "dynamicMenu";
  data: {
    message: string;
    sourceVariable: string; // Variável que contém o array de dados (ex: "servicos_disponiveis")
    displayTemplate: string; // Template para exibir cada opção (ex: "{{nome}} - R$ {{preco}}")
    valueTemplate: string; // Template para o valor da opção (ex: "{{id}}")
    identifierType?: TMenuIdentifierType; // Tipo de identificador (padrão: 'numbers')
    customErrorMessage?: string;
    showOptionsOnError?: boolean;
    // Configurações avançadas
    filterCondition?: string; // Condição para filtrar itens (ex: "{{ativo}} == true")
    sortBy?: string; // Campo para ordenação (ex: "nome")
    sortOrder?: 'asc' | 'desc'; // Ordem de classificação
    maxOptions?: number; // Limite máximo de opções
    emptyMessage?: string; // Mensagem quando não há opções disponíveis
    // Configurações de variáveis de saída
    outputVariable?: string; // Variável customizada para receber o valor selecionado (padrão: "menuChoice")
    namespacePrefix?: string; // Prefixo opcional para evitar colisões de variáveis (ex: "menu1_")
    setters?: Record<string, string>; // Mapeamento de variáveis adicionais usando templates (ex: {"userId": "{{id}}", "userName": "{{name}}"})
    // Múltiplos templates de valor
    valueTemplates?: Array<{
      template: string;
      variable: string;
    }>; // Array de templates de valor com suas respectivas variáveis
  };
}

// SINGLE BLOCK NODE
interface ISingleBlockElementBase {
  type: string;
  value: string;
  number: string;
  original?: string;
  record?: boolean;
}

interface ISingleBlockMessageElement extends ISingleBlockElementBase {
  type: "message";
}

interface ISingleBlockIntervalElement extends ISingleBlockElementBase {
  type: "interval";
}

type TSingleBlockElements =
  | ISingleBlockMessageElement
  | ISingleBlockIntervalElement;

export interface ISingleBlockNode extends IBaseNode {
  type: "singleBlock";
  data: {
    seq: string[]; // Array com a sequência de elementos (message1, interval1, img1, etc)
    elements: TSingleBlockElements[];
  };
}

// TICKET NODE
interface ITicketNodeQueue extends IQueue {
  ativarRoteador: boolean;
  tempoRoteador: number;
}

export interface ITicketNode extends IBaseNode {
  type: "ticket";
  data: {
    queue: ITicketNodeQueue;
    user?: {
      email: string;
      id: number;
      name: string;
      queues: Array<ITicketNodeQueue>;
    };
    stopFlowAfterTransfer?: boolean; // Se true, o fluxo para após transferir o ticket
  };
}

// SQL NODE
export type TSqlNodeType = "PostgreSQL" | "MySQL" | "MariaDB";

export interface ISqlNode extends IBaseNode {
  type: "sql";
  data: {
    // Forma antiga do backend
    database?: string; // nome do banco (quando 'type' está presente)
    host?: string;
    password?: string;
    port?: string;
    query: string;
    setters: Record<string, string>;
    type?: TSqlNodeType; // tipo do banco; no frontend atual vem em 'database'
    user?: string;
    variablesTestValues?: Record<string, string>;
    // Forma nova do frontend
    name?: string;
    timeout?: number;
    dbConfig?: {
      host: string;
      port?: string;
      username?: string;
      password?: string;
      databaseName?: string;
      schema?: string;
      ssl?: boolean;
      connectionOptions?: string;
    };
  };
}

// HTTP NODE
export type THttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

interface IHttpKeyValue {
  key: string;
  value: string;
}

export interface IHttpNode extends IBaseNode {
  type: "http";
  data: {
    body: string;
    headers: IHttpKeyValue[];
    method: THttpMethod;
    queryParams: IHttpKeyValue[];
    setters: Record<string, string>;
    url: string;
    variablesTestValues: Record<string, string>;
  };
}

// MCP CLIENT NODE
export interface IMcpClientNode extends IBaseNode {
  type: "mcpClient";
  data: {
    endpoint: string;
    authType: "bearer" | "header" | "none";
    authToken?: string;
    authHeader?: string;
    authHeaderValue?: string;
    toolsMode: "all" | "selected" | "except";
    selectedTools?: string[];
    excludedTools?: string[];
    parameters: Record<string, string>;
    setters: Record<string, string>;
    variablesTestValues: Record<string, string>;
  };
}

// FLOW NODE (Call Flow / Sub-flow)
export interface IFlowNode extends IBaseNode {
  type: "flow";
  data: {
    flowId: number;
    flowName: string;
    variableMappings?: Array<{
      sourceVariable: string; // Variável do fluxo pai
      targetVariable: string; // Variável do sub-fluxo
      defaultValue?: string;
    }>;
    returnMappings?: Array<{
      sourceVariable: string; // Variável do sub-fluxo
      targetVariable: string; // Variável do fluxo pai
    }>;
    waitForCompletion?: boolean; // Padrão: true
    timeout?: number; // em segundos, padrão: 300
    onTimeout?: 'continue' | 'stop' | 'retry';
    onError?: 'continue' | 'stop' | 'retry';
    description?: string;
  };
}

// IF NODE
export type IIfNodeOperators =
  | "equals_to"
  | "not_equals_to"
  | "contains"
  | "greater_than"
  | "less_than"
  | "greater_than_or_equals"
  | "less_than_or_equals";

export interface IIfNodeSubCondition {
  operator: IIfNodeOperators;
  value: string;
  variable: string;
}

export interface IIfNodeCondition extends IIfNodeSubCondition {
  andConditions: IIfNodeSubCondition[];
  orConditions: IIfNodeSubCondition[];
}

export interface IIfNode extends IBaseNode {
  type: "if";
  data: {
    conditions: IIfNodeCondition[];
  };
}

// INPUT NODE
export interface IInputNode extends IBaseNode {
  type: "input";
  data: {
    userMessage: string;
    variableName: string;
  };
}

// SET VARIABLE NODE
export interface ISetVariableNode extends IBaseNode {
  type: "setVariable";
  data: {
    value: string;
    variableName: string;
  };
}

// TAG NODE
export interface ITagNode extends IBaseNode {
  type: "tag";
  data: {
    tagIds: number[];
    method: "add" | "remove";
  };
}

// SCHEDULE NODE
export interface IScheduleNode extends IBaseNode {
  type: "schedule";
  data: {
    daysOfWeek: number[];
    days?: number;
    scheduleAt?: string;
  };
}

export interface ILaneNode extends IBaseNode {
  type: "lane";
  data: {
    laneId: number | "default";
    method: "move";
  };
}

// CARTEIRA NODE
export interface ICarteiraNode extends IBaseNode {
  type: "carteira";
  data: {
    userIds: number[];
  };
}

// END NODE
export type TEndNodeAction = "close_ticket" | "stop_flow" | "stop_flow_and_close";

export interface IEndNodeData {
  action?: TEndNodeAction; // Default: "close_ticket" for backward compatibility
}

export interface IEndNode extends IBaseNode {
  type: "end";
  data: IEndNodeData;
}

// Adicionar interface para o novo node
export interface IActiveMessageNodeData {
  seq: string[];
  elements: TSingleBlockElements[];
  phoneNumbers: string[];
  groupName?: string;
  whatsappId?: number;
}

export interface IActiveMessageNode extends IBaseNode {
  type: "activeMessage";
  data: IActiveMessageNodeData;
}

export type TIAModel = 'openai' | 'anthropic' | 'gemini' | 'ollama' | 'custom' | 'groq';

// ========== CONFIGURAÇÃO DE TRANSCRIÇÃO DE ÁUDIO ==========
export interface IAudioTranscriptionConfig {
  enabled: boolean; // Habilita aceitação de áudio
  provider?: 'groq' | 'openai' | 'gemini'; // Provedor de transcrição
  apiKey?: string; // API key específica (opcional - usa da empresa se vazio)
  model?: string; // Modelo de transcrição
  fallbackBehavior?: 'ignore' | 'error' | 'placeholder'; // Comportamento quando áudio não pode ser transcrito
}

// ========== CONFIGURAÇÃO DE TEXT-TO-SPEECH (TTS) ==========
export type TTSSendMode = 'audio_and_text' | 'audio_only' | 'text_only';

export interface ITTSConfig {
  enabled: boolean; // Habilita conversão de texto em áudio
  provider: 'piper' | 'openai' | 'azure' | 'company_default' | 'disabled'; // Provedor de TTS
  voice?: string; // Voz específica (opcional)
  apiKey?: string; // API key específica (opcional - usa da empresa se vazio)
  azureRegion?: string; // Região do Azure (apenas para Azure)
  format?: 'mp3' | 'wav' | 'ogg'; // Formato do áudio de saída
  // Parâmetros de controle (Piper)
  speed?: number; // Velocidade da fala (0.75 a 1.5)
  expressiveness?: number; // Expressividade (0.0 a 1.0)
  sentenceSilence?: number; // Pausa entre frases (0 a 2 segundos)
  // Modo de envio
  sendMode?: TTSSendMode; // audio_and_text (default), audio_only, text_only
}

export interface IIAAgentNodeData {
  name?: string; // Nome do agente (opcional)
  model: TIAModel;
  provider?: TIAModel; // Berry frontend saves provider instead of model
  modelName: string;
  enableMemory: boolean;
  memoryType?: 'ticket' | 'contact'; // Tipo de memória: 'ticket' = por conversa, 'contact' = por cliente
  memoryTurnLimit?: number; // Número de turnos a manter
  memoryContextWindow?: number; // Tamanho do contexto em tokens
  systemPrompt: string;
  userPromptTemplate?: string;
  temperature: number;
  maxTokens: number;
  displayResponse?: boolean; // Se true, envia resposta como mensagem, se false apenas salva nas variáveis
  tools: Array<{
    name: string;
    enabled: boolean;
    config?: Record<string, any>;
  }>;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
  groqApiKey?: string;
  customEndpoint?: string;
  setters?: Record<string, string>;
  customHeaders?: Record<string, string>;
  apiKey?: string;
  
  // ========== NOVO: CONFIGURAÇÃO DE ENTRADA ==========
  inputConfig?: {
    source: 'user_message' | 'variable' | 'previous_node'; // Fonte do input
    variableName?: string; // Usado se source = 'variable'
  };
  
  // ========== NOVO: CONFIGURAÇÃO DE ÁUDIO ==========
  audioConfig?: IAudioTranscriptionConfig;
  
  // ========== NOVO: CONFIGURAÇÃO DE TTS (TEXT-TO-SPEECH) ==========
  ttsConfig?: ITTSConfig;
  
  // ========== NOVO: MODO AUTÔNOMO ==========
  autonomousConfig?: {
    // Ativação
    enabled: boolean;
    
    // Auto-avaliação
    selfEvaluationPrompt?: string; // Prompt para o agente decidir se pode responder
    
    // Limites
    maxInteractions?: number; // Máximo de loops antes de forçar fallback (padrão: 10)
    
    // Fallback
    enableFallback?: boolean; // Habilita saída de fallback
    generateSummary?: boolean; // Gera resumo ao sair
    summaryPrompt?: string; // Opcional: prompt customizado para resumo
    
    // Timeout
    timeout?: {
      enabled: boolean;
      duration: number; // Em segundos (padrão: 300)
      action: 'fallback' | 'end_flow' | 'transfer_agent';
    };
    
    // Variáveis (opcional)
    saveSummaryToVariable?: string; // Nome da variável para salvar resumo
  };
}

export interface IIAAgentNode extends IBaseNode {
  type: 'iaAgent';
  data: IIAAgentNodeData;
}

// CLASSIFIER NODE
export interface IClassifierNodeData {
  model: TIAModel;
  provider?: TIAModel; // Berry frontend saves provider instead of model
  modelName: string;
  systemPrompt: string;
  userPromptTemplate?: string;
  temperature: number;
  maxTokens: number;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
  groqApiKey?: string;
  customEndpoint?: string;
  customHeaders?: Record<string, string>;
  apiKey?: string;
  outputs: Array<{
    id: string;
    label: string;
    value: string;
  }>;
  variablesTestValues?: Record<string, string>;
  
  // ========== NOVO: CONFIGURAÇÃO DE ENTRADA ==========
  inputConfig?: {
    source: 'user_message' | 'variable' | 'previous_node'; // Fonte do input
    variableName?: string; // Usado se source = 'variable'
  };
  
  // ========== NOVO: CONFIGURAÇÃO DE ÁUDIO ==========
  audioConfig?: IAudioTranscriptionConfig;
}

export interface IClassifierNode extends IBaseNode {
  type: 'classifier';
  data: IClassifierNodeData;
}

// ASAAS NODE
export type TAsaasCategory = 'payments' | 'pix' | 'customers' | 'invoices' | 'subscriptions' | 'transfers' | 'refunds';

export type TAsaasEndpoint = 
  // Payments
  | 'createPayment'
  | 'getPayment'
  | 'listPayments'
  | 'updatePayment'
  | 'deletePayment'
  | 'restorePayment'
  | 'getPaymentStatus'
  | 'getBankSlipBarCode'
  | 'getPixQRCode'
  | 'confirmReceiveInCash'
  | 'undoReceivedInCash'
  // Pagamentos com Cartão de Crédito
  | 'createPaymentWithCreditCard'
  | 'payWithCreditCard'
  | 'captureAuthorizedPayment'
  | 'tokenizeCreditCard'
  // PIX
  | 'createPixKey'
  | 'listPixKeys'
  | 'getPixKey'
  | 'deletePixKey'
  | 'createStaticQrCode'
  | 'deleteStaticQrCode'
  // Transações PIX
  | 'payQRCode'
  | 'decodeQRCode'
  | 'getTransaction'
  | 'listTransactions'
  | 'cancelScheduledTransaction'
  // PIX Recorrente
  | 'listRecurrences'
  | 'getRecurrence'
  | 'cancelRecurrence'
  | 'listRecurrenceItems'
  | 'cancelRecurrenceItem'
  // Customers
  | 'createCustomer'
  | 'listCustomers'
  | 'getCustomer'
  | 'updateCustomer'
  | 'deleteCustomer'
  | 'restoreCustomer'
  // Invoices (Notas Fiscais)
  | 'scheduleInvoice'
  | 'listInvoices'
  | 'updateInvoice'
  | 'getInvoice'
  | 'issueInvoice'
  | 'cancelInvoice'
  // Subscriptions (Assinaturas)
  | 'createSubscription'
  | 'listSubscriptions'
  | 'createSubscriptionWithCreditCard'
  | 'getSubscription'
  | 'updateSubscription'
  | 'deleteSubscription'
  | 'updateCreditCardWithoutCharge'
  | 'listSubscriptionPayments'
  | 'generateSubscriptionBooklet'
  | 'createInvoiceConfiguration'
  | 'getInvoiceConfiguration'
  | 'deleteInvoiceConfiguration'
  | 'updateInvoiceConfiguration'
  | 'listSubscriptionInvoices'
  // Transfers (Transferências)
  | 'transferToBank'
  | 'listTransfers'
  | 'transferToAsaas'
  | 'getTransfer'
  | 'cancelTransfer'
  // Refunds (Estornos)
  | 'listPaymentRefunds'
  | 'refundBankSlip'
  | 'refundCreditCard'
  | 'refundPix';

export interface IAsaasNode extends IBaseNode {
  type: 'asaas';
  data: {
    apiKey: string;
    environment: 'sandbox' | 'production';
    category: TAsaasCategory;
    endpoint: TAsaasEndpoint;
    parameters: Record<string, any>;
    setters: Record<string, string>;
    variablesTestValues: Record<string, string>;
  };
}

// AGENDAMENTO NODE
export type TAgendamentoOperation = 
  | 'listar_agendamentos'
  | 'criar_agendamento'
  | 'verificar_disponibilidade'
  | 'listar_dias_disponiveis'
  | 'listar_servicos'
  | 'listar_profissionais'
  | 'cancelar_agendamento'
  | 'listar_clientes'
  | 'obter_cliente'
  | 'criar_cliente'
  | 'atualizar_cliente'
  | 'excluir_cliente'
  | 'gerar_link_pagamento'
  | 'verificar_status_pagamento';

export interface IAgendamentoNode extends IBaseNode {
  type: 'agendamento';
  data: {
    apiUrl: string;
    apiToken: string;
    operation: TAgendamentoOperation;
    endpoint: string;
    parameters: Record<string, any>;
    setters: Record<string, string>;
    variablesTestValues: Record<string, string>;
    configured: boolean;
  };
}

// GRUPO NODE
export type TGrupoOperation = 
  | 'criar_grupo'
  | 'listar_grupos'
  | 'obter_grupo'
  | 'obter_membros'
  | 'adicionar_membros'
  | 'remover_membros'
  | 'promover_admin'
  | 'rebaixar_admin'
  | 'atualizar_nome'
  | 'atualizar_descricao'
  | 'obter_codigo_convite'
  | 'revogar_codigo_convite'
  | 'sair_grupo'
  | 'buscar_por_convite';

export interface IGrupoNode extends IBaseNode {
  type: 'grupo';
  data: {
    apiUrl: string;
    apiToken: string;
    operation: TGrupoOperation;
    endpoint: string;
    parameters: Record<string, any>;
    setters: Record<string, string>;
    variablesTestValues: Record<string, string>;
    configured: boolean;
    label?: string;
  };
}

export type TNodes =
  | IStartNode
  | IMenuNode
  | IDynamicMenuNode
  | ISingleBlockNode
  | IActiveMessageNode
  | IRandomizerNode
  | IIntervalNode
  | IMessageBufferNode
  | ITicketNode
  | ISqlNode
  | IHttpNode
  | IMcpClientNode
  | IFlowNode
  | IIfNode
  | IInputNode
  | IEndNode
  | ISetVariableNode
  | ITagNode
  | ILaneNode
  | ICarteiraNode
  | IScheduleNode
  | IIAAgentNode
  | IClassifierNode
  | IAsaasNode
  | IAgendamentoNode
  | IGrupoNode;

export type TNodeTypes = Pick<TNodes, "type">;

