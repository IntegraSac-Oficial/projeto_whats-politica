/**
 * Tipos para contexto de execução do FlowBuilder
 * Usado para passar dados entre nodes sem depender de variáveis globais
 */

/**
 * Output de um node anterior
 */
export interface PreviousNodeOutput {
  nodeId: string;
  nodeType: string;
  output: any;
  timestamp: number;
}

/**
 * Histórico de execução de nodes
 */
export interface NodeExecutionHistoryItem {
  nodeId: string;
  nodeType: string;
  input: any;
  output: any;
  timestamp: number;
}

/**
 * Contexto de execução de um node
 */
export interface NodeExecutionContext {
  // Identificação única da execução
  executionId: string;
  ticketId: number;
  contactId: number;
  flowId: number;
  companyId: number;
  
  // Contexto do node anterior (INPUT automático)
  previousNodeOutput: PreviousNodeOutput | null;
  
  // Contexto atual do node
  currentNodeId: string;
  currentNodeType: string;
  
  // Output que será passado para o próximo node
  currentNodeOutput: any;
  
  // Variáveis globais (opcional, para uso externo)
  variables: Record<string, any>;
  
  // Histórico de execução (para debug e resumos)
  executionHistory: NodeExecutionHistoryItem[];
}

/**
 * Tipos de output do Agente IA
 */
export type IAAgentOutputType = 'response' | 'fallback' | 'end' | 'transfer';

/**
 * Output do Agente IA em modo autônomo
 */
export interface IAAgentAutonomousOutput {
  success: boolean;
  type: IAAgentOutputType;
  reason?: string; // Motivo (ex: 'timeout', 'max_interactions', 'self_evaluation')
  
  // Para type = 'response'
  response?: string;
  shouldContinue?: boolean; // Indica que deve aguardar próxima mensagem
  
  // Para type = 'fallback'
  summary?: ConversationSummary;
  userMessage?: string;
  
  // Para type = 'transfer'
  transferReason?: string;
  
  error?: string;
}

/**
 * Resumo de conversa gerado pelo agente
 */
export interface ConversationSummary {
  clientName: string;
  context: string; // Resumo do que foi discutido
  lastMessage: string; // Última mensagem do usuário
  detectedIntent: string; // Intenção detectada
  conversationLength: number; // Número de turnos
  keyTopics: string[]; // Tópicos principais mencionados
  timestamp: number;
}

/**
 * Input preparado para o Classificador
 */
export interface ClassifierNodeInput {
  message?: string; // Mensagem do usuário
  summary?: ConversationSummary; // Resumo de conversa anterior (se vem de fallback)
  context?: string; // Contexto adicional
  variables?: Record<string, any>; // Variáveis disponíveis
}

/**
 * Input preparado para o Agente IA
 */
export interface IAAgentNodeInput {
  message: string; // Mensagem do usuário
  conversationSummary?: ConversationSummary | null; // Resumo de conversa anterior (se vem de fallback)
  selectedCategory?: string; // Categoria selecionada pelo classificador
  variables: Record<string, any>; // Variáveis disponíveis
  previousNodeOutput?: string; // Output do node anterior (para inputConfig.source = 'previous_node')
}

/**
 * Contador de interações do agente autônomo
 */
export interface AutonomousAgentInteractionCounter {
  nodeId: string;
  conversationId: string;
  count: number;
  lastInteractionTime: number;
}
