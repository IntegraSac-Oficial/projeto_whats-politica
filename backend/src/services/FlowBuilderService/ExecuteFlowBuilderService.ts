import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";
import SendWebsiteMessage from "../WebsiteServices/sendWebsiteMessage";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import moment from "moment";
import CreateLogTicketService from "../TicketServices/CreateLogTicketService";
import FindOrCreateATicketTrakingService from "../TicketServices/FindOrCreateATicketTrakingService";
import UpdateTicketService from "../TicketServices/UpdateTicketService";
import { msgsd, hour as hourFunc, date as dateFunc, control } from "../../helpers/Mustache";
import ShowTicketService from "../TicketServices/ShowTicketService";
import {
  TNodes,
  IStartNode,
  IMenuNode,
  IDynamicMenuNode,
  ISingleBlockNode,
  IEndNode,
  IIfNode,
  IInputNode,
  ISetVariableNode,
  IIntervalNode,
  IMessageBufferNode,
  IConnections,
  ISqlNode,
  IHttpNode,
  IIAAgentNode,
  IClassifierNode,
  ITagNode,
  ILaneNode,
  ITicketNode,
  IRandomizerNode,
  IFlowNode,
  IAgendamentoNode,
  IGrupoNode,
  ICarteiraNode
} from "@shared/types/FlowbuilderNodes";
import { SqlNodeExecutor } from "./NodeExecutors/SqlNodeExecutor";
import { HttpNodeExecutor } from "./NodeExecutors/HttpNodeExecutor";
import { IAAgentNodeExecutor } from "./NodeExecutors/IAAgentNodeExecutor";
import { ClassifierNodeExecutor } from "./NodeExecutors/ClassifierNodeExecutor";
import { AgendamentoNodeExecutor } from "./NodeExecutors/AgendamentoNodeExecutor";
import { GrupoNodeExecutor } from "./NodeExecutors/GrupoNodeExecutor";
import { CarteiraNodeExecutor } from "./NodeExecutors/CarteiraNodeExecutor";
import { MessageBufferNodeExecutor } from "./NodeExecutors/MessageBufferNodeExecutor";
import { MessageBufferScheduler } from "./MessageBufferScheduler";
import { TTSServiceFactory, TTSConfig, TTSProviderType } from "../TTSService";
import Company from "../../models/Company";

interface ExecuteRequest {
  flowId: number | string;
  ticketId: number;
  contactId: number;
  message?: string;
  companyId: number;
  variables?: Record<string, any>;
  callStackDepth?: number; // Optional: depth in call stack for sub-flows
}

interface FlowContext {
  ticket: Ticket;
  contact: Contact;
  variables: Record<string, any>;
  currentNodeId: string | null;
  userInput?: string;
  flowId: number;
  companyId: number;
}

interface FlowCallStack {
  flowId: number;
  nodeId: string;
  depth: number;
  startTime: number;
}

// Test session storage (in-memory)
interface TestSession {
  flowId: number;
  companyId: number;
  context: FlowContext;
  nodes: TNodes[];
  connections: IConnections[];
  flowBuilder: FlowBuilder;
  pausedState: {
    currentNodeId: string;
    variableName: string;
    waitingForInput: boolean;
  } | null;
  messages: Array<{ type: string; content: string; timestamp: number; audioBase64?: string }>;
  nodesExecuted: string[];
  actions: Array<{ 
    type: string; 
    nodeId: string; 
    nodeType: string;
    description: string; 
    details?: Record<string, any>;
    timestamp: number 
  }>;
  executionStartTime: number;
  nodesExecutedCount: number;
  lastActivity: number; // Timestamp da última atividade
  createdAt: number; // Timestamp de criação
}

const testSessions = new Map<string, TestSession>();

// Configurações de limpeza de sessões
const SESSION_TTL = 3600000; // 1 hora em milissegundos
const SESSION_CLEANUP_INTERVAL = 300000; // Limpar a cada 5 minutos
const SESSION_MAX_IDLE = 1800000; // 30 minutos de inatividade

/**
 * Limpa sessões de teste expiradas
 */
function cleanupExpiredSessions(): void {
  const now = Date.now();
  const sessionsToDelete: string[] = [];
  
  testSessions.forEach((session, sessionId) => {
    const age = now - session.createdAt;
    const idle = now - session.lastActivity;
    
    // Remove sessões muito antigas ou muito inativas
    if (age > SESSION_TTL || idle > SESSION_MAX_IDLE) {
      sessionsToDelete.push(sessionId);
    }
  });
  
  sessionsToDelete.forEach(sessionId => {
    testSessions.delete(sessionId);
    logger.info(`[TEST] Cleaned up expired session: ${sessionId}`);
  });
  
  if (sessionsToDelete.length > 0) {
    logger.info(`[TEST] Cleaned up ${sessionsToDelete.length} expired test sessions`);
  }
}

// Iniciar limpeza periódica de sessões
let cleanupInterval: NodeJS.Timeout | null = null;

function startSessionCleanup(): void {
  if (cleanupInterval) {
    return; // Já está rodando
  }
  
  cleanupInterval = setInterval(() => {
    cleanupExpiredSessions();
  }, SESSION_CLEANUP_INTERVAL);
  
  logger.info(`[TEST] Started periodic session cleanup (interval: ${SESSION_CLEANUP_INTERVAL}ms)`);
}

// Iniciar limpeza na primeira importação
startSessionCleanup();

/**
 * Deep clone utility function
 */
/**
 * Normaliza tipos de nodes para garantir compatibilidade
 * Converte "callFlow" para "flow" (padrão TypeScript)
 */
function normalizeNodeTypes(nodes: any[]): any[] {
  // Log raw nodes para debug - usando console.log para garantir que aparece
  console.log(`\n🔵🔵🔵 [NORMALIZE] Raw nodes (${nodes.length}):`, JSON.stringify(nodes.map(n => ({ id: n.id, type: n.type, nodeType: n.data?.nodeType, label: n.data?.label }))));
  logger.info(`[NORMALIZE] Raw nodes (${nodes.length}): ${JSON.stringify(nodes.map(n => ({ id: n.id, type: n.type, nodeType: n.data?.nodeType, label: n.data?.label })))}`);
  
  return nodes.map((node: any) => {
    // Se o node foi salvo com type "custom" pelo frontend-berry,
    // restaurar o tipo real a partir de data.nodeType
    if (node.type === "custom" && node.data?.nodeType) {
      logger.info(`[NORMALIZE] Restaurando tipo real do node ${node.id}: "custom" -> "${node.data.nodeType}"`);
      node = {
        ...node,
        type: node.data.nodeType
      };
    }
    
    // Fallback: se type ainda é "custom" e não tem data.nodeType,
    // tentar inferir o tipo pelo ID do node (ex: "start-1" -> "start")
    if (node.type === "custom" && !node.data?.nodeType) {
      const idPrefix = (node.id || "").split("-")[0].toLowerCase();
      const knownTypes = ["start", "singleBlock", "menu", "dynamicMenu", "if", "input", "setVariable", 
        "interval", "end", "sql", "http", "agendamento", "grupo", "carteira", "iaAgent", "classifier", 
        "messageBuffer", "tag", "lane", "ticket", "randomizer", "flow", "callFlow"];
      const inferredType = knownTypes.find(t => t.toLowerCase() === idPrefix);
      if (inferredType) {
        logger.info(`[NORMALIZE] Inferindo tipo do node ${node.id} pelo ID: "custom" -> "${inferredType}"`);
        node = { ...node, type: inferredType };
      } else {
        // Tentar inferir pelo label
        const label = (node.data?.label || "").toLowerCase();
        if (label.includes("início") || label.includes("inicio") || label === "start") {
          logger.info(`[NORMALIZE] Inferindo tipo do node ${node.id} pelo label "${node.data?.label}": "custom" -> "start"`);
          node = { ...node, type: "start" };
        } else if (label.includes("fim") || label === "end") {
          logger.info(`[NORMALIZE] Inferindo tipo do node ${node.id} pelo label "${node.data?.label}": "custom" -> "end"`);
          node = { ...node, type: "end" };
        } else {
          logger.warn(`[NORMALIZE] Node ${node.id} tem type "custom" sem nodeType e não foi possível inferir o tipo. Label: "${node.data?.label}"`);
        }
      }
    }
    
    // Normalizar tipos incompatíveis do frontend-berry
    if (node.type === "message") {
      logger.info(`[NORMALIZE] Normalizando node ${node.id}: "message" -> "singleBlock"`);
      node = { ...node, type: "singleBlock" };
    }
    if (node.type === "wallet") {
      logger.info(`[NORMALIZE] Normalizando node ${node.id}: "wallet" -> "carteira"`);
      node = { ...node, type: "carteira" };
    }
    if (node.type === "callFlow") {
      logger.info(`[CALL FLOW] Normalizando node ${node.id}: "callFlow" -> "flow"`);
      return {
        ...node,
        type: "flow"
      };
    }
    return node;
  });
}

function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime()) as any;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item)) as any;
  }
  
  if (typeof obj === "object") {
    const cloned = {} as T;
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }
  
  return obj;
}

class ExecuteFlowBuilderService {
  private flowBuilder: FlowBuilder | null = null;
  private nodes: TNodes[] = [];
  private connections: IConnections[] = [];
  private context: FlowContext;
  
  // Execution control
  private readonly EXECUTION_TIMEOUT = 300000; // 5 minutes
  private readonly MAX_NODES_EXECUTED = 100;
  private executionStartTime: number = 0;
  private nodesExecutedCount: number = 0;
  private isResumedMenuExecution: boolean = false;
  private isResumedInputExecution: boolean = false;
  private isResumedMessageBufferExecution: boolean = false;
  
  // Call stack for sub-flow tracking (prevent infinite loops)
  private callStack: FlowCallStack[] = [];
  private readonly MAX_CALL_DEPTH = 10;
  
  // Test mode
  private isTestMode: boolean = false;
  private testMessages: Array<{ type: string; content: string; timestamp: number; audioBase64?: string }> = [];
  private testNodesExecuted: string[] = [];
  private testActions: Array<{ 
    type: string; 
    nodeId: string; 
    nodeType: string;
    description: string; 
    details?: Record<string, any>;
    timestamp: number 
  }> = [];
  private testPausedState: {
    currentNodeId: string;
    variableName: string;
    waitingForInput: boolean;
  } | null = null;
  
  // TTS config for current node (used in test mode)
  private currentNodeTTSConfig: {
    enabled: boolean;
    provider?: string;
    voice?: string;
    apiKey?: string;
    azureRegion?: string;
    format?: string;
    speed?: number;
    expressiveness?: number;
    sentenceSilence?: number;
  } | null = null;

  constructor() {
    this.context = {} as FlowContext;
  }

  /**
   * Main execution method
   */
  async execute({
    flowId,
    ticketId,
    contactId,
    message,
    companyId,
    variables,
    callStackDepth = 0
  }: ExecuteRequest): Promise<void> {
    try {
      // Load flow
      await this.loadFlow(flowId, companyId);
      
      // Load ticket and contact (incluindo channel para detectar canal website)
      const ticket = await Ticket.findByPk(ticketId, {
        attributes: ['id', 'status', 'channel', 'contactId', 'companyId', 'whatsappId', 'queueId', 'userId', 'flowStopped', 'lastMessage', 'unreadMessages']
      });
      const contact = await Contact.findByPk(contactId);

      if (!ticket || !contact) {
        throw new AppError("Ticket or Contact not found", 404);
      }

      // Verificar se o fluxo foi permanentemente parado para este ticket
      if (ticket.flowStopped) {
        logger.info(`[EXECUTE] Flow execution blocked: flow is permanently stopped for ticket ${ticket.id}`);
        return; // Retornar silenciosamente sem executar o fluxo
      }

      // Initialize context (load full ticket with relations for system variables)
      await this.initializeContext(ticket, contact, message, +flowId, companyId, variables);
      
      // Initialize execution tracking
      this.executionStartTime = Date.now();
      this.nodesExecutedCount = 0;
      
      // Initialize call stack if not already set (for sub-flows)
      if (this.callStack.length === 0 && callStackDepth > 0) {
        this.callStack = [{
          flowId: +flowId,
          nodeId: 'start',
          depth: callStackDepth,
          startTime: Date.now()
        }];
      }

      logger.info(`Starting flow execution: flowId=${flowId}, ticketId=${ticketId}`);

      // Emit flow start event
      this.emitFlowEvent("flow:started", {
        flowId: +flowId,
        flowName: this.flowBuilder?.name,
        ticketId,
        contactId
      });

      // Get start node
      const startNode = this.getStartNode();
      if (!startNode) {
        console.log(`\n🔴🔴🔴 START NODE NOT FOUND! Flow ${flowId} has ${this.nodes.length} nodes.`);
        console.log(`🔴🔴🔴 All nodes:`, JSON.stringify(this.nodes.map(n => ({ id: n.id, type: n.type, nodeType: (n as any).data?.nodeType, label: (n as any).data?.label }))));
        logger.error(`🔴🔴🔴 START NODE NOT FOUND! Flow ${flowId} has ${this.nodes.length} nodes. All nodes: ${JSON.stringify(this.nodes.map(n => ({ id: n.id, type: n.type, nodeType: (n as any).data?.nodeType, label: (n as any).data?.label })))}`);
        throw new AppError("Start node not found in flow", 400);
      }
      console.log(`\n🟢🟢🟢 Start node found: id=${startNode.id}, type=${startNode.type}`);
      logger.info(`🟢 Start node found: id=${startNode.id}, type=${startNode.type}`);

      // Verificar se há um loop autônomo ativo
      const autonomousLoopActive = this.context.variables._autonomousLoopActive === true;
      const autonomousLoopNodeId = this.context.variables._autonomousLoopNodeId;
      
      if (autonomousLoopActive && autonomousLoopNodeId) {
        logger.info(`[AUTONOMOUS LOOP] 🔄 Loop autônomo ativo detectado - retomando do node ${autonomousLoopNodeId}`);
        
        // Encontrar o node do loop
        const loopNode = this.nodes.find(n => n.id === autonomousLoopNodeId);
        
        if (loopNode && loopNode.type === 'iaAgent') {
          logger.info(`[AUTONOMOUS LOOP] ✅ Retomando execução do agente autônomo`);
          
          // Executar o node do loop (que processará a nova mensagem)
          await this.executeNode(loopNode);
          
          // Emit flow completed event
          this.emitFlowEvent("flow:completed", {
            flowId: +flowId,
            ticketId,
            contactId
          });
          
          logger.info(`Flow execution completed (autonomous loop): flowId=${flowId}, ticketId=${ticketId}`);
          return;
        } else {
          logger.warn(`[AUTONOMOUS LOOP] ⚠️ Node do loop não encontrado ou não é iaAgent - iniciando do start`);
          // Limpar flags de loop
          delete this.context.variables._autonomousLoopActive;
          delete this.context.variables._autonomousLoopNodeId;
        }
      }

      // Execute flow normalmente (do start node)
      await this.executeNode(startNode);

      // Emit flow completed event
      this.emitFlowEvent("flow:completed", {
        flowId: +flowId,
        ticketId,
        contactId
      });

      logger.info(`Flow execution completed: flowId=${flowId}, ticketId=${ticketId}`);

    } catch (error) {
      logger.error(`Error executing flow ${flowId}: ${error}`);
      
      // Emit flow error event
      this.emitFlowEvent("flow:error", {
        flowId: +flowId,
        ticketId,
        contactId,
        error: error.message || String(error)
      });
      
      throw error;
    }
  }

  /**
   * Load flow from database
   */
  private async loadFlow(flowId: number | string, companyId: number): Promise<void> {
    this.flowBuilder = await FlowBuilder.findOne({
      where: {
        id: flowId,
        companyId,
        active: true
      }
    });

    if (!this.flowBuilder) {
      throw new AppError("Flow not found or inactive", 404);
    }

    const flow = this.flowBuilder.flow as any;
    const rawNodes = flow?.nodes || [];
    
    console.log(`\n🔵🔵🔵 [loadFlow] Flow ${flowId} loaded from DB. flow object keys:`, Object.keys(flow || {}));
    console.log(`🔵🔵🔵 [loadFlow] rawNodes count: ${rawNodes.length}`);
    if (rawNodes.length === 0) {
      console.log(`🔴🔴🔴 [loadFlow] FLOW ${flowId} HAS ZERO NODES! flow value:`, JSON.stringify(flow));
    }
    
    // Normalizar tipos de nodes para garantir compatibilidade
    this.nodes = normalizeNodeTypes(rawNodes);
    this.connections = flow?.connections || [];
    
    // Debug: Log todos os tipos de nodes após normalização
    logger.info(`Flow ${flowId} loaded with ${this.nodes.length} nodes. Types after normalization: ${JSON.stringify(this.nodes.map(n => ({ id: n.id, type: n.type })))}`);
    
    // Debug: Log callFlow/flow nodes
    const callFlowNodes = this.nodes.filter(n => n.type === 'flow');
    if (callFlowNodes.length > 0) {
      logger.info(`[CALL FLOW DEBUG] Found ${callFlowNodes.length} flow/callFlow nodes in flow ${flowId}:`);
      callFlowNodes.forEach(node => {
        logger.info(`[CALL FLOW DEBUG] Node ${node.id}:`, JSON.stringify({
          type: node.type,
          id: node.id,
          data: node.data
        }, null, 2));
      });
    }
  }

  /**
   * Initialize execution context
   */
  private async initializeContext(
    ticket: Ticket,
    contact: Contact,
    message: string | undefined,
    flowId: number,
    companyId: number,
    externalVariables?: Record<string, any>
  ): Promise<void> {
    logger.info(`🔧 [CONTEXT DEBUG] Initializing context for flowId: ${flowId}, companyId: ${companyId}`);
    
    const flowVariables = (this.flowBuilder?.variables as Record<string, any>) || {};
    logger.info(`🔧 [CONTEXT DEBUG] Flow variables from FlowBuilder: ${JSON.stringify(flowVariables)}`);
    logger.info(`🔧 [CONTEXT DEBUG] External variables: ${JSON.stringify(externalVariables || {})}`);
    
    // Merge flow variables with external variables (external takes precedence)
    const variables = {
      ...flowVariables,
      ...(externalVariables || {})
    };
    
    logger.info(`🔧 [CONTEXT DEBUG] Merged variables (before system variables): ${JSON.stringify(variables)}`);
    
    // ========== NOVO: BUSCAR ÚLTIMA MENSAGEM PARA DETECTAR ÁUDIO ==========
    let lastMessage: any = null;
    try {
      const Message = (await import("../../models/Message")).default;
      lastMessage = await Message.findOne({
        where: { ticketId: ticket.id },
        order: [['createdAt', 'DESC']],
        limit: 1
      });
      
      if (lastMessage) {
        logger.info(`🔧 [CONTEXT DEBUG] Última mensagem encontrada: id=${lastMessage.id}, mediaType=${lastMessage.mediaType}`);
      }
    } catch (error: any) {
      logger.warn(`Failed to load last message: ${error.message}`);
    }
    
    // Load full ticket with relations for system variables (queue, whatsapp, company)
    let fullTicket: Ticket;
    try {
      fullTicket = await ShowTicketService(ticket.id, companyId);
    } catch (error) {
      logger.warn(`Failed to load full ticket, using basic ticket: ${error}`);
      fullTicket = ticket as any; // Fallback to basic ticket
    }
    
    // Get system variable values using helper functions from Mustache.ts
    const greeting = msgsd(); // Returns "Bom dia", "Boa tarde", "Boa noite", or "Boa madrugada"
    const hourValue = hourFunc(); // Returns "HH:MM:SS"
    const dateValue = dateFunc(); // Returns "DD-MM-YYYY"
    const protocolValue = control() + (fullTicket.id?.toString() || ""); // Protocol format
    
    // Get queue name (fallback to empty string if not found)
    const queueName = (fullTicket as any)?.queue?.name || "";
    
    // Get connection/whatsapp name (fallback to empty string if not found)
    const connectionName = (fullTicket as any)?.whatsapp?.name || "";
    
    // Get company name (fallback to empty string if not found)
    const companyName = (fullTicket as any)?.company?.name || "";
    
    // Get user name if available
    const userName = (fullTicket as any)?.user?.name || "";
    
    // Format dataHora: "DD-MM-YYYY às HH:MM:SS"
    const dataHoraValue = `${dateValue} às ${hourValue}`;
    
    // Get weekday name (pt-BR)
    const weekDayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const weekDayValue = weekDayNames[new Date().getDay()] || '';
    
    // Add system variables
    this.context = {
      ticket: fullTicket,
      contact,
      flowId,
      companyId,
      currentNodeId: null,
      userInput: message,
      variables: {
        ...variables,
        // System variables - using same format as Mustache.ts and ShowSystemVariablesService
        message: message || "", // Add message to variables for template replacement
        firstName: contact.name?.split(" ")[0] || "",
        name: contact.name || "",
        number: contact.number || "",
        ticketId: fullTicket.id,
        ticket_id: fullTicket.id, // Alias for ticketId (some systems use this)
        user: fullTicket.userId || "",
        userName: userName, // User name (atendente)
        ms: greeting, // Saudação: "Bom dia", "Boa tarde", "Boa noite", "Boa madrugada"
        hour: hourValue, // Format: "HH:MM:SS"
        date: dateValue, // Format: "DD-MM-YYYY"
        dataHora: dataHoraValue, // Format: "DD-MM-YYYY às HH:MM:SS"
        weekDay: weekDayValue, // Day name: "Segunda", "Terça", etc.
        queue: queueName, // Queue name (not ID)
        connection: connectionName, // Connection/WhatsApp name (not ID)
        protocol: protocolValue, // Protocol format
        nameCompany: companyName, // Company name
        name_company: companyName, // Alias for nameCompany (some systems use underscore)
        // ========== NOVO: INFORMAÇÕES DE ÁUDIO ==========
        _messageId: lastMessage?.id, // ID da última mensagem (para transcrição)
        _originalMediaType: lastMessage?.mediaType, // Tipo de mídia (audio, text, image, etc)
        _companyId: companyId, // Company ID (para transcrição de áudio)
        _ticketId: ticket.id // Ticket ID (para envio de áudio TTS)
      }
    };
    
    logger.info(`✅ [CONTEXT DEBUG] Final context variables: ${JSON.stringify(this.context.variables)}`);
  }

  /**
   * Validate flow integrity before execution
   */
  private validateFlowIntegrity(): void {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if flow has nodes
    if (!this.nodes || this.nodes.length === 0) {
      errors.push("Flow não possui nodes");
    }

    // Check if flow has a start node (usar mesma lógica de fallback do getStartNode)
    const startNode = this.getStartNode();
    if (!startNode) {
      errors.push("Flow não possui um node de início (start)");
    }

    // Check for orphaned nodes (nodes without connections)
    const nodeIds = new Set(this.nodes.map(n => n.id));
    
    // Check for broken connections (target node doesn't exist)
    // Limpar conexões órfãs automaticamente em vez de bloquear
    const validConnections: IConnections[] = [];
    this.connections.forEach(conn => {
      const hasTarget = nodeIds.has(conn.target);
      const hasSource = nodeIds.has(conn.source);
      
      if (!hasTarget) {
        logger.warn(`[FLOW VALIDATION] Removendo conexão órfã: aponta para node inexistente ${conn.target}`);
        warnings.push(`Conexão removida: apontava para node inexistente ${conn.target}`);
      } else if (!hasSource) {
        logger.warn(`[FLOW VALIDATION] Removendo conexão órfã: parte de node inexistente ${conn.source}`);
        warnings.push(`Conexão removida: partia de node inexistente ${conn.source}`);
      } else {
        // Conexão válida, manter
        validConnections.push(conn);
      }
    });
    
    // Atualizar conexões para remover as órfãs
    if (validConnections.length !== this.connections.length) {
      logger.info(`[FLOW VALIDATION] Limpando ${this.connections.length - validConnections.length} conexões órfãs`);
      this.connections = validConnections;
    }
    
    // Recalcular connectedNodeIds após limpeza
    const connectedNodeIds = new Set<string>();
    this.connections.forEach(conn => {
      connectedNodeIds.add(conn.source);
      connectedNodeIds.add(conn.target);
    });

    // Start node should be connected
    if (startNode && !connectedNodeIds.has(startNode.id)) {
      warnings.push("Node de início não possui conexões");
    }

    // Check for duplicate node IDs
    const nodeIdCounts = new Map<string, number>();
    this.nodes.forEach(node => {
      nodeIdCounts.set(node.id, (nodeIdCounts.get(node.id) || 0) + 1);
    });
    nodeIdCounts.forEach((count, nodeId) => {
      if (count > 1) {
        errors.push(`Node ID duplicado encontrado: ${nodeId}`);
      }
    });

    // Log warnings
    if (warnings.length > 0) {
      warnings.forEach(warning => {
        logger.warn(`[FLOW VALIDATION] ${warning}`);
      });
    }

    // Throw error if critical issues found
    if (errors.length > 0) {
      const errorMessage = `Erros de integridade no flow:\n${errors.join('\n')}`;
      logger.error(`[FLOW VALIDATION] ${errorMessage}`);
      throw new AppError(errorMessage, 400);
    }

    logger.info(`[FLOW VALIDATION] Flow validado com sucesso. ${warnings.length} avisos encontrados.`);
  }

  /**
   * Get start node from flow
   */
  private getStartNode(): TNodes | null {
    // Busca primária: type === "start"
    let startNode: any = this.nodes.find(node => node.type === "start");
    if (startNode) return startNode;
    
    // Fallback 1: buscar por data.nodeType === "start" (caso normalização falhou)
    startNode = this.nodes.find(node => (node as any).data?.nodeType === "start");
    if (startNode) {
      logger.warn(`[getStartNode] Start node encontrado via data.nodeType fallback (id: ${startNode.id}, type: ${startNode.type})`);
      return { ...startNode, type: "start" } as any;
    }
    
    // Fallback 2: buscar por ID que começa com "start"
    startNode = this.nodes.find(node => (node.id || "").toLowerCase().startsWith("start"));
    if (startNode) {
      logger.warn(`[getStartNode] Start node encontrado via ID fallback (id: ${startNode.id}, type: ${startNode.type})`);
      return { ...startNode, type: "start" } as any;
    }
    
    // Fallback 3: buscar por label que indica início
    startNode = this.nodes.find(node => {
      const label = ((node as any).data?.label || "").toLowerCase();
      return label.includes("início") || label.includes("inicio") || label === "start";
    });
    if (startNode) {
      logger.warn(`[getStartNode] Start node encontrado via label fallback (id: ${startNode.id}, label: ${(startNode as any).data?.label})`);
      return { ...startNode, type: "start" } as any;
    }
    
    logger.error(`[getStartNode] Nenhum start node encontrado. Nodes disponíveis: ${JSON.stringify(this.nodes.map(n => ({ id: n.id, type: n.type, nodeType: (n as any).data?.nodeType, label: (n as any).data?.label })))}`);
    return null;
  }

  /**
   * Get next node by connection
   */
  private getNextNode(currentNodeId: string, handle?: string): TNodes | null {
    logger.info(`[DEBUG] getNextNode called with currentNodeId: ${currentNodeId}, handle: ${handle}`);
    
    // Log all connections for this node
    let nodeConnections = this.connections.filter(conn => conn.source === currentNodeId);
    
    // Sort connections by sourceHandle to ensure consistent ordering
    // This fixes the issue where the first execution might get the wrong connection
    nodeConnections = nodeConnections.sort((a, b) => {
      const handleA = a.sourceHandle || '';
      const handleB = b.sourceHandle || '';
      return handleA.localeCompare(handleB);
    });
    
    logger.info(`[DEBUG] Available connections from node ${currentNodeId} (sorted):`, nodeConnections);
    
    // Log all connections with their sourceHandles for debugging
    nodeConnections.forEach((conn, index) => {
      logger.info(`[DEBUG] Connection ${index}: sourceHandle=${conn.sourceHandle}, targetHandle=${conn.targetHandle}, target=${conn.target}`);
    });
    
    // If handle is specified, find the connection with matching sourceHandle
    let connection;
    if (handle) {
      logger.info(`[DEBUG] Looking for connection with sourceHandle: "${handle}" (type: ${typeof handle})`);
      
      // Log detailed comparison for each connection
      nodeConnections.forEach((conn, index) => {
        const match = conn.sourceHandle === handle;
        logger.info(`[DEBUG] Connection ${index}: sourceHandle="${conn.sourceHandle}" (type: ${typeof conn.sourceHandle}), matches="${match}"`);
      });
      
      connection = nodeConnections.find(
        conn => conn.sourceHandle === handle
      );
      
      if (!connection) {
        logger.info(`[DEBUG] ❌ No connection found with exact sourceHandle: "${handle}"`);
        logger.info(`[DEBUG] ❌ Available sourceHandles: [${nodeConnections.map(c => `"${c.sourceHandle}"`).join(', ')}]`);
        
        // Try to find any connection that might match with string conversion
        const stringHandle = String(handle);
        const alternativeConnection = nodeConnections.find(conn => String(conn.sourceHandle) === stringHandle);
        if (alternativeConnection) {
          logger.info(`[DEBUG] 🔄 Found alternative match with string conversion: ${alternativeConnection.sourceHandle}`);
          connection = alternativeConnection;
        }
      } else {
        logger.info(`[DEBUG] ✅ Found matching connection: sourceHandle="${connection.sourceHandle}", target="${connection.target}"`);
      }
    } else {
      // If no handle specified, just take the first connection (now sorted)
      connection = nodeConnections[0];
      logger.info(`[DEBUG] No handle specified, using first connection: ${connection?.sourceHandle}`);
    }

    if (!connection) {
      logger.info(`[DEBUG] No connection found for currentNodeId: ${currentNodeId}, handle: ${handle}`);
      return null;
    }

    logger.info(`[DEBUG] Found connection target: ${connection.target}`);
    const nextNode = this.nodes.find(node => node.id === connection.target) || null;
    
    if (!nextNode) {
      logger.info(`[DEBUG] ❌ Node ${connection.target} NOT FOUND in nodes list`);
      logger.info(`[DEBUG] Available node IDs: ${this.nodes.map(n => n.id).join(', ')}`);
    } else {
      logger.info(`[DEBUG] ✅ Next node found: ${nextNode.id} (type: ${nextNode.type})`);
    }
    
    return nextNode;
  }

  /**
   * Execute a specific node
   */
  private async executeNode(node: TNodes): Promise<void> {
    logger.info(`Executing node ${node.id} of type ${node.type}`);
    
    // Track node execution in test mode
    if (this.isTestMode) {
      this.testNodesExecuted.push(node.id);
    }
    
    // Check execution limits
    const elapsedTime = Date.now() - this.executionStartTime;
    if (elapsedTime > this.EXECUTION_TIMEOUT) {
      throw new AppError(
        `Flow execution timeout exceeded (${elapsedTime}ms > ${this.EXECUTION_TIMEOUT}ms)`,
        408
      );
    }
    
    this.nodesExecutedCount++;
    if (this.nodesExecutedCount > this.MAX_NODES_EXECUTED) {
      throw new AppError(
        `Max nodes executed exceeded (${this.nodesExecutedCount} > ${this.MAX_NODES_EXECUTED})`,
        429
      );
    }

    this.context.currentNodeId = node.id;

    // Emit node execution event
    this.emitFlowEvent("node:executing", {
      nodeId: node.id,
      nodeType: node.type,
      ticketId: this.context.ticket.id
    });

    try {
      // Normalizar "callFlow" para "flow" antes do switch (compatibilidade com frontend)
      const nodeType = (node as any).type === "callFlow" ? "flow" : node.type;
      if ((node as any).type === "callFlow") {
        logger.info(`[CALL FLOW] Normalizando tipo de node ${(node as any).id} de "callFlow" para "flow"`);
        (node as any).type = "flow";
      }

      switch (nodeType) {
        case "start":
          await this.executeStartNode(node as IStartNode);
          break;
        case "singleBlock":
          await this.executeSingleBlockNode(node as ISingleBlockNode);
          break;
        case "menu":
          await this.executeMenuNode(node as IMenuNode);
          break;
        case "dynamicMenu":
          await this.executeDynamicMenuNode(node as IDynamicMenuNode);
          break;
        case "if":
          await this.executeIfNode(node as IIfNode);
          break;
        case "input":
          await this.executeInputNode(node as IInputNode);
          break;
        case "setVariable":
          await this.executeSetVariableNode(node as ISetVariableNode);
          break;
        case "interval":
          await this.executeIntervalNode(node as IIntervalNode);
          break;
        case "sql":
          await this.executeSqlNode(node as ISqlNode);
          break;
        case "http":
          await this.executeHttpNode(node as IHttpNode);
          break;
        case "agendamento":
          await this.executeAgendamentoNode(node as IAgendamentoNode);
          break;
        case "grupo":
          await this.executeGrupoNode(node as IGrupoNode);
          break;
        case "carteira":
          await this.executeCarteiraNode(node as ICarteiraNode);
          break;
        case "iaAgent":
          await this.executeIAAgentNode(node as IIAAgentNode);
          break;
        case "classifier":
          await this.executeClassifierNode(node as IClassifierNode);
          break;
        case "messageBuffer":
          await this.executeMessageBufferNode(node as IMessageBufferNode);
          break;
        case "tag":
          await this.executeTagNode(node as ITagNode);
          break;
        case "lane":
          await this.executeLaneNode(node as ILaneNode);
          break;
        case "ticket":
          await this.executeTicketNode(node as ITicketNode);
          break;
        case "randomizer":
          await this.executeRandomizerNode(node as IRandomizerNode);
          break;
        case "flow":
          await this.executeCallFlowNode(node as IFlowNode);
          break;
        case "end":
          await this.executeEndNode(node as IEndNode);
          break;
        default:
          logger.warn(`Node type ${nodeType} not implemented yet`);
          // Don't continue automatically for unimplemented node types
          // This prevents fallback to first connection
          logger.error(`Cannot continue execution: Node type ${nodeType} is not implemented`);
          throw new AppError(`Node type ${nodeType} is not implemented`, 501);
      }
    } catch (error: any) {
      logger.error(`Error executing node ${node.id}: ${error?.message || String(error)}`);
      logger.error(`Error stack: ${error?.stack || 'No stack trace'}`);
      logger.error(`Error details:`, JSON.stringify(error, Object.getOwnPropertyNames(error)));
      
      // Categorize errors for better handling in test mode
      if (this.isTestMode) {
        // In test mode, add error action for visibility
        this.testActions.push({
          type: "error",
          nodeId: node.id,
          nodeType: node.type,
          description: `❌ Erro ao executar node ${node.type}: ${error.message || String(error)}`,
          details: { 
            error: error.message || String(error),
            nodeType: node.type,
            nodeId: node.id,
            stack: error.stack
          },
          timestamp: Date.now()
        });
      }
      
      // Don't continue to next node on error - this was causing the fallback to first connection
      throw error;
    }
  }

  /**
   * Continue to next node
   */
  private async continueToNextNode(currentNodeId: string, handle?: string): Promise<void> {
    logger.info(`[continueToNextNode] Called for node ${currentNodeId}, handle=${handle || 'default'}`);
    const nextNode = this.getNextNode(currentNodeId, handle);
    
    if (nextNode) {
      logger.info(`[continueToNextNode] Found next node: ${nextNode.id} (type: ${nextNode.type}), executing...`);
      await this.executeNode(nextNode);
      logger.info(`[continueToNextNode] Next node ${nextNode.id} execution completed`);
    } else {
      logger.info(`Flow execution completed. No more nodes after ${currentNodeId}`);
    }
  }

  /**
   * Execute START node
   */
  private async executeStartNode(node: IStartNode): Promise<void> {
    logger.info("Flow started");
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute SINGLE BLOCK node (send message)
   */
  private async executeSingleBlockNode(node: ISingleBlockNode): Promise<void> {
    logger.info(`Executing singleBlock node: ${node.id}`);
    logger.info(`Node data:`, JSON.stringify(node.data, null, 2));
    
    // Suporte para dois formatos:
    // 1. Frontend antigo: { seq: ["message1", ...], elements: { message1: { type, content }, ... } }
    // 2. Frontend-berry: { elements: [{ id, type, order, content }, ...] }
    
    let elementsToProcess: Array<{ type: string; content?: string; value?: string; seconds?: string; [key: string]: any }> = [];
    
    if (node.data.seq && node.data.seq.length > 0 && !Array.isArray(node.data.elements)) {
      // Formato antigo: seq + elements como objeto
      const seq = node.data.seq;
      for (let i = 0; i < seq.length; i++) {
        const elementId = seq[i];
        const element = (node.data.elements as any)[elementId];
        if (element) {
          elementsToProcess.push(element);
        } else {
          logger.warn(`Element ${elementId} not found in elements`);
        }
      }
    } else if (Array.isArray(node.data.elements)) {
      // Formato frontend-berry: elements como array
      elementsToProcess = [...(node.data.elements as any[])].sort((a, b) => (a.order || 0) - (b.order || 0));
      // Mapear tipos: frontend-berry usa "text" em vez de "message"
      elementsToProcess = elementsToProcess.map(el => ({
        ...el,
        type: el.type === 'text' ? 'message' : el.type
      }));
    } else {
      logger.warn(`singleBlock node ${node.id} has no valid elements`);
      await this.continueToNextNode(node.id);
      return;
    }
    
    logger.info(`Processing ${elementsToProcess.length} elements`);
    
    // Execute elements in sequence
    for (let i = 0; i < elementsToProcess.length; i++) {
      const element = elementsToProcess[i];
      logger.info(`Processing element index ${i}:`, JSON.stringify(element, null, 2));

      // Check if previous element was an interval that activated presence update
      // If so, stop presence update before processing this element
      if (i > 0) {
        const previousElement = elementsToProcess[i - 1];
        if (previousElement?.type === "interval" && this.context.ticket.channel === "whatsapp") {
          await this.stopPresenceUpdate();
        }
      }

      if (element.type === "message") {
        // Use 'content' field instead of 'value'
        const message = this.replaceVariables(element.content || element.value || "");
        logger.info(`Sending message: ${message}`);
        await this.sendMessage(message);
      } else if (element.type === "interval") {
        const seconds = parseInt(element.seconds || element.duration || element.value || "0", 10);
        logger.info(`Waiting ${seconds} seconds`);
        
        // Detect next element to determine appropriate presence update
        const nextElement = elementsToProcess[i + 1] || null;
        
        if (this.isTestMode && seconds > 0) {
          // Em modo de teste, adicionar ação informativa sobre o delay no singleBlock
          this.testActions.push({
            type: "interval",
            nodeId: node.id,
            nodeType: "singleBlock",
            description: `⏱️ Intervalo no bloco: ${seconds} segundos (acelerado em modo de teste)`,
            details: { 
              originalSeconds: seconds,
              accelerated: true,
              nextElementType: nextElement?.type || null
            },
            timestamp: Date.now()
          });
        }
        
        // Wait for the interval delay first
        await this.delay(seconds * 1000);
        
        // After interval, show presence update if next element requires it (only for WhatsApp)
        // Don't stop presence update here - it will be stopped before processing the next element
        if (nextElement && this.context.ticket.channel === "whatsapp") {
          // Send appropriate presence update (composing for text, recording for audio)
          await this.sendPresenceUpdateForNextElement(nextElement.type);
          
          // Wait a bit to simulate typing/recording (longer delay for first message visibility)
          await this.delay(3000);
        }
      } else if (element.type === "img" || element.type === "image" || element.type === "audio" || element.type === "video" || element.type === "file") {
        logger.info(`Sending media: ${element.type}`);
        
        // Normalizar campos do frontend-berry para o formato esperado pelo sendMediaMessage
        // Frontend-berry usa: mediaUrl (base64), mediaName, mediaType
        // Backend espera: original/value/fileUrl, fileName
        const normalizedElement = {
          ...element,
          original: element.original || element.mediaUrl || element.value || element.fileUrl,
          value: element.value || element.mediaName || element.fileName || "media",
          fileName: element.fileName || element.mediaName || element.value || "media",
          number: element.number || element.id || "unknown"
        };
        
        // Verificar canal para decidir como enviar mídia
        if (this.context.ticket.channel === "website") {
          await this.sendWebsiteMediaMessage(normalizedElement);
        } else {
          await this.sendMediaMessage(normalizedElement);
        }
      }
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute MENU node
   */
  private async executeMenuNode(node: IMenuNode): Promise<void> {
    logger.info(`[DEBUG MENU] Executing menu node ${node.id}, userInput: ${this.context.userInput}`);
    logger.info(`[DEBUG MENU] Menu options:`, node.data.arrayOption);
    
    // Check if this is a resumed execution (user responding to menu)
    // We need to check if we're resuming from a paused state specifically for this menu node
    const isResumedExecution = this.isResumedMenuExecution;
    
    logger.info(`[DEBUG MENU] isResumedExecution: ${isResumedExecution}`);
    
    // If this is a resumed execution and we have user input, process the menu selection
    if (isResumedExecution && this.context.userInput) {
      const userChoice = this.context.userInput.trim();
      logger.info(`[DEBUG MENU] Processing menu choice: ${userChoice}`);
      
      // Find the selected option - suporte para identificadores variáveis
      // Normalize user choice for comparison
      const normalizedUserChoice = this.normalizeIdentifier(userChoice);
      logger.info(`[DEBUG MENU] Processing menu choice: "${userChoice}" (normalized: "${normalizedUserChoice}")`);
      logger.info(`[DEBUG MENU] Available options:`, node.data.arrayOption?.map((opt, idx) => ({
        index: idx,
        identifier: opt.identifier,
        number: opt.number,
        value: opt.value,
        normalizedIdentifier: opt.identifier ? this.normalizeIdentifier(opt.identifier) : null
      })));
      
      const selectedOption = node.data.arrayOption?.find((option, index) => {
        // Primeiro verifica o number diretamente (mais confiável)
        if (option.number !== undefined) {
          const numberMatch = option.number.toString() === normalizedUserChoice || option.number.toString() === userChoice.trim();
          if (numberMatch) {
            logger.info(`[DEBUG MENU] ✅ Match found by number: Option ${index} (number=${option.number})`);
            return true;
          }
        }
        
        // Depois tenta com o identifier (pode ser emoji)
        if (option.identifier) {
          const normalizedIdentifier = this.normalizeIdentifier(option.identifier);
          const directMatch = option.identifier === userChoice || option.identifier.toLowerCase() === userChoice.toLowerCase();
          const normalizedMatch = normalizedIdentifier === normalizedUserChoice;
          
          if (directMatch || normalizedMatch) {
            logger.info(`[DEBUG MENU] ✅ Match found by identifier: Option ${index} (identifier="${option.identifier}", normalized="${normalizedIdentifier}")`);
            return true;
          }
        }
        
        return false;
      });
      
      logger.info(`[DEBUG MENU] Selected option found:`, selectedOption);
      
      if (selectedOption) {
        const displayIdentifier = selectedOption.identifier || selectedOption.number?.toString() || 'unknown';
        logger.info(`[DEBUG MENU] ✅ Selected option: ${displayIdentifier} - "${selectedOption.value}"`);
        logger.info(`[DEBUG MENU] 📊 Selected identifier type: ${typeof displayIdentifier}, value: ${displayIdentifier}`);
        logger.info(`[DEBUG MENU] 📊 User choice type: ${typeof userChoice}, value: ${userChoice}`);
        
        // Valid option selected - continue to the corresponding output
        // IMPORTANTE: O handle deve sempre usar o number normalizado, não o identifier (que pode ser emoji)
        // O handle na conexão é sempre baseado no number (ex: a1, a2, a3)
        let handleValue: string;
        if (selectedOption.number !== undefined) {
          // Usa o number diretamente (mais confiável)
          handleValue = selectedOption.number.toString();
        } else if (selectedOption.identifier) {
          // Se não tem number, normaliza o identifier (remove emojis)
          handleValue = this.normalizeIdentifier(selectedOption.identifier);
        } else {
          handleValue = '1'; // Fallback
        }
        
        const handle = `a${handleValue}`;
        logger.info(`[DEBUG MENU] 🎯 Generated handle: "${handle}" (from number=${selectedOption.number}, identifier="${selectedOption.identifier}")`);
        
        // Log all available options for comparison
        logger.info(`[DEBUG MENU] 📋 All available options:`);
        node.data.arrayOption?.forEach((opt, index) => {
          const optIdentifier = opt.identifier || opt.number?.toString() || 'unknown';
          const optHandleValue = opt.number?.toString() || (opt.identifier ? this.normalizeIdentifier(opt.identifier) : '?');
          const optHandle = `a${optHandleValue}`;
          logger.info(`[DEBUG MENU]   Option ${index}: identifier="${opt.identifier}", number=${opt.number}, text="${opt.value}", handle="${optHandle}"`);
        });
        
        // Reset the flag
        this.isResumedMenuExecution = false;
        
        await this.continueToNextNode(node.id, handle);
        return;
      } else {
        // Invalid option - show error message if configured
        let messageToSend = "";
        
        if (node.data.customErrorMessage) {
          messageToSend = this.replaceVariables(node.data.customErrorMessage);
        } else {
          messageToSend = "*Opção inválida!* Escolha uma das opções abaixo:";
        }
        
        // Check if we should show options on error (default is true, like sistema base)
        const shouldShowOptions = node.data.showOptionsOnError !== false;
        
        if (shouldShowOptions) {
          // Add the menu options to the error message - suporte para identificadores variáveis
          messageToSend = `${messageToSend}\n\n${node.data.arrayOption?.map(option => {
            const identifier = option.identifier || option.number?.toString() || '?';
            return `${identifier} - ${option.value}`;
          }).join('\n')}`;
        }
        
        await this.sendMessage(messageToSend);
        
        // Pause execution again to wait for valid input
        await this.pauseExecution(node.id, "menuChoice");
        logger.info("Invalid menu option. Error message sent. Waiting for valid user response...");
        return;
      }
    } else {
      // First time executing this menu node - send menu and pause
      logger.info(`[DEBUG MENU] First time executing menu node - sending menu`);
      
      let menuText = this.replaceVariables(node.data.message || "");
      
      // Add options - suporte para identificadores variáveis
      node.data.arrayOption?.forEach((option) => {
        const identifier = option.identifier || option.number?.toString() || '?';
        menuText += `\n${identifier} - ${option.value}`;
      });

      await this.sendMessage(menuText);
      
      // Save state and pause execution to wait for user response
      await this.pauseExecution(node.id, "menuChoice");
      
      logger.info("Menu sent. Waiting for user response...");
    }
  }

  /**
   * Execute DYNAMIC MENU node - Menu que se auto-popula baseado em variáveis
   */
  private async executeDynamicMenuNode(node: IDynamicMenuNode): Promise<void> {
    const { 
      message, 
      sourceVariable, 
      displayTemplate, 
      valueTemplate, 
      identifierType = 'numbers',
      customErrorMessage,
      showOptionsOnError = false,
      filterCondition,
      sortBy,
      sortOrder = 'asc',
      maxOptions,
      emptyMessage = "Nenhuma opção disponível no momento.",
      outputVariable,
      namespacePrefix,
      setters
    } = node.data;

    logger.info(`Executing dynamic menu node ${node.id} with source variable: ${sourceVariable}`);

    // Check if this is a resumed execution (user provided input)
    if (this.isResumedMenuExecution && this.context.userInput) {
      logger.info(`Processing user input for dynamic menu: ${this.context.userInput}`);
      
      // Get the current dynamic menu options from variables
      const sourceData = this.context.variables[sourceVariable];
      if (!sourceData || !Array.isArray(sourceData)) {
        logger.error(`Source variable ${sourceVariable} is not available or not an array`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `❌ Menu Dinâmico: Variável ${sourceVariable} não encontrada ou não é um array`,
            details: {
              sourceVariable,
              availableVariables: Object.keys(this.context.variables),
              error: "Source variable not found or not an array"
            },
            timestamp: Date.now()
          });
        }
        
        await this.sendMessage(emptyMessage);
        {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'error';
          if (!availableHandles.includes('error')) {
            handleToUse = availableHandles.find(h => h && h !== 'valid') || (outgoing[0]?.sourceHandle || undefined);
          }
          logger.info(`[DYNAMIC MENU] Using handle for error: ${handleToUse}`);
          await this.continueToNextNode(node.id, handleToUse);
        }
        return;
      }

      // Process and filter data
      let processedData = this.processDynamicMenuData(sourceData, filterCondition, sortBy, sortOrder, maxOptions);
      
      if (processedData.length === 0) {
        if (this.isTestMode) {
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `⚠️ Menu Dinâmico: Nenhum dado disponível após processamento`,
            details: {
              sourceVariable,
              originalDataCount: sourceData?.length || 0,
              processedDataCount: 0,
              error: "No data after processing"
            },
            timestamp: Date.now()
          });
        }
        
        await this.sendMessage(emptyMessage);
        {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'error';
          if (!availableHandles.includes('error')) {
            handleToUse = availableHandles.find(h => h && h !== 'valid') || (outgoing[0]?.sourceHandle || undefined);
          }
          logger.info(`[DYNAMIC MENU] Using handle for error: ${handleToUse}`);
          await this.continueToNextNode(node.id, handleToUse);
        }
        return;
      }

      // Generate options for validation
      const dynamicOptions = this.generateDynamicMenuOptions(processedData, displayTemplate, valueTemplate, identifierType);
      
      // Find matching option
      const userChoice = this.context.userInput.trim();
      const lowerChoice = userChoice.toLowerCase();
      const selectedOption = dynamicOptions.find(opt => {
        const idMatch = opt.identifier === userChoice || opt.identifier.toLowerCase() === lowerChoice;
        const displayMatch = opt.display?.toLowerCase?.() === lowerChoice;
        return idMatch || displayMatch;
      });

      if (selectedOption) {
        // Valid choice - save the selected value and continue
        // Store in custom output variable if provided; otherwise fallback to menuChoice
        const trimmedOutputVariable = (outputVariable || '').trim();
        this.context.variables.selectedOption = selectedOption;

        // Process multiple value templates if available
        const { valueTemplates } = node.data;
        if (valueTemplates && Array.isArray(valueTemplates) && valueTemplates.length > 0) {
          // Process each value template
          valueTemplates.forEach((template, index) => {
            if (template.template && template.variable) {
              const processedValue = this.replaceVariablesInObject(template.template, selectedOption.originalItem);
              const finalVariableName = namespacePrefix ? `${namespacePrefix}.${template.variable}` : template.variable;
              this.context.variables[finalVariableName] = processedValue;
              logger.info(`Set value template ${index + 1} variable ${finalVariableName} = ${processedValue}`);
            }
          });
          
          // For template 1, also set menuChoice if no specific variable is provided (backward compatibility)
          if (valueTemplates[0] && valueTemplates[0].template && !valueTemplates[0].variable) {
            const processedValue = this.replaceVariablesInObject(valueTemplates[0].template, selectedOption.originalItem);
            this.context.variables.menuChoice = processedValue;
            logger.info(`Set default variable menuChoice = ${processedValue} (from template 1)`);
          }
        } else {
          // Fallback to original logic for backward compatibility
          if (trimmedOutputVariable) {
            const finalVariableName = namespacePrefix ? `${namespacePrefix}.${trimmedOutputVariable}` : trimmedOutputVariable;
            this.context.variables[finalVariableName] = selectedOption.value;
            logger.info(`Set output variable ${finalVariableName} = ${selectedOption.value}`);
          } else {
            this.context.variables.menuChoice = selectedOption.value;
            logger.info(`Set default variable menuChoice = ${selectedOption.value}`);
          }
        }
        
        // Process setters to map additional variables from selected item
        if (setters && typeof setters === 'object' && Object.keys(setters).length > 0) {
          this.processDynamicMenuSetters(setters, selectedOption.originalItem, namespacePrefix);
        }
        
        logger.info(`Valid dynamic menu choice: ${userChoice} -> ${selectedOption.value}`);
        
        // Capture variables before saving to detect changes
        const variablesBefore = this.isTestMode ? { ...this.context.variables } : {};
        
        // Save variables and continue to next node
        await this.saveVariablesToFlowBuilder();
        
        // Detect which variables were set
        const variablesSet: Record<string, any> = {};
        if (this.isTestMode) {
          Object.keys(this.context.variables).forEach(varName => {
            if (this.context.variables[varName] !== variablesBefore[varName]) {
              variablesSet[varName] = this.context.variables[varName];
            }
          });
        }
        
        if (this.isTestMode) {
          const settersInfo = Object.keys(variablesSet).length > 0
            ? `\n📝 Variáveis definidas: ${Object.entries(variablesSet).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')}`
            : '';
          
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `✅ Menu Dinâmico: Opção selecionada "${selectedOption.display}" (${selectedOption.identifier})${settersInfo}`,
            details: {
              sourceVariable,
              userChoice,
              selectedIdentifier: selectedOption.identifier,
              selectedDisplay: selectedOption.display,
              selectedValue: selectedOption.value,
              totalOptions: dynamicOptions.length,
              variablesSet: Object.keys(variablesSet).length > 0 ? variablesSet : undefined
            },
            timestamp: Date.now()
          });
        }
        // Compatibilidade de handles: tenta 'valid', senão usa identificadores antigos
        {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'valid';
          if (!availableHandles.includes('valid')) {
            const ident = selectedOption.identifier;
            if (availableHandles.includes(ident)) {
              handleToUse = ident;
            } else if (availableHandles.includes(`a${ident}`)) {
              handleToUse = `a${ident}`;
            } else if (outgoing.length === 1) {
              handleToUse = outgoing[0].sourceHandle || undefined;
            } else {
              handleToUse = availableHandles[0] || undefined;
            }
          }
          logger.info(`[DYNAMIC MENU] Using handle for valid choice: ${handleToUse}`);
          // Reset resume flag before advancing to next node
          this.isResumedMenuExecution = false;
          await this.continueToNextNode(node.id, handleToUse);
        }
      } else {
        // Invalid choice - show error and re-send menu
        logger.info(`Invalid dynamic menu choice: ${userChoice}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `❌ Menu Dinâmico: Opção inválida "${userChoice}". Opções disponíveis: ${dynamicOptions.map(opt => opt.identifier).join(', ')}`,
            details: {
              sourceVariable,
              userChoice,
              availableOptions: dynamicOptions.map(opt => ({
                identifier: opt.identifier,
                display: opt.display
              })),
              totalOptions: dynamicOptions.length,
              error: "Invalid choice"
            },
            timestamp: Date.now()
          });
        }
        
        let errorMessage = customErrorMessage || "Opção inválida. Por favor, escolha uma das opções disponíveis.";
        
        if (showOptionsOnError) {
          const optionsText = dynamicOptions.map(opt => `${opt.identifier} - ${opt.display}`).join('\n');
          errorMessage += `\n\n${optionsText}`;
        }
        
        await this.sendMessage(errorMessage);
        
        // Se configurado para mostrar opções novamente, reenvia o menu e pausa
        // Caso contrário, segue pelo handle de erro
        if (showOptionsOnError) {
          // Re-execute the dynamic menu node to show error and re-send menu
          // Keep the flag set so executeDynamicMenuNode knows this is a resumed execution
          await this.executeNode(node);
        } else {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'error';
          if (!availableHandles.includes('error')) {
            handleToUse = availableHandles.find(h => h && h !== 'valid') || (outgoing[0]?.sourceHandle || undefined);
          }
          logger.info(`[DYNAMIC MENU] Using handle for error: ${handleToUse}`);
          // Reset resume flag before advancing to next node
          this.isResumedMenuExecution = false;
          await this.continueToNextNode(node.id, handleToUse);
        }
        return;
      }
    } else {
      // First execution - generate and send the dynamic menu
      logger.info(`First execution of dynamic menu node ${node.id}`);
      
      // Get source data from variables
      const sourceData = this.context.variables[sourceVariable];
      
      if (!sourceData || !Array.isArray(sourceData)) {
        logger.error(`Source variable ${sourceVariable} is not available or not an array. Available variables: ${Object.keys(this.context.variables).join(', ')}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `❌ Menu Dinâmico: Variável ${sourceVariable} não encontrada ou não é um array`,
            details: {
              sourceVariable,
              availableVariables: Object.keys(this.context.variables),
              error: "Source variable not found or not an array"
            },
            timestamp: Date.now()
          });
        }
        
        await this.sendMessage(emptyMessage);
        {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'error';
          if (!availableHandles.includes('error')) {
            handleToUse = availableHandles.find(h => h && h !== 'valid') || (outgoing[0]?.sourceHandle || undefined);
          }
          logger.info(`[DYNAMIC MENU] Using handle for error: ${handleToUse}`);
          // Reset resume flag before advancing to next node
          this.isResumedMenuExecution = false;
          await this.continueToNextNode(node.id, handleToUse);
        }
        return;
      }

      // Process and filter data
      let processedData = this.processDynamicMenuData(sourceData, filterCondition, sortBy, sortOrder, maxOptions);
      
      if (processedData.length === 0) {
        logger.info(`No data available after processing for dynamic menu ${node.id}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "dynamicMenu",
            nodeId: node.id,
            nodeType: "dynamicMenu",
            description: `⚠️ Menu Dinâmico: Nenhum dado disponível após processamento`,
            details: {
              sourceVariable,
              originalDataCount: sourceData?.length || 0,
              processedDataCount: 0,
              error: "No data after processing"
            },
            timestamp: Date.now()
          });
        }
        
        await this.sendMessage(emptyMessage);
        {
          const outgoing = this.connections.filter(conn => conn.source === node.id);
          const availableHandles = outgoing.map(conn => conn.sourceHandle || '');
          let handleToUse: string | undefined = 'error';
          if (!availableHandles.includes('error')) {
            handleToUse = availableHandles.find(h => h && h !== 'valid') || (outgoing[0]?.sourceHandle || undefined);
          }
          logger.info(`[DYNAMIC MENU] Using handle for error: ${handleToUse}`);
          // Reset resume flag before advancing to next node
          this.isResumedMenuExecution = false;
          await this.continueToNextNode(node.id, handleToUse);
        }
        return;
      }

      // Generate dynamic options
      const dynamicOptions = this.generateDynamicMenuOptions(processedData, displayTemplate, valueTemplate, identifierType);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "dynamicMenu",
          nodeId: node.id,
          nodeType: "dynamicMenu",
          description: `📋 Menu Dinâmico gerado: ${dynamicOptions.length} opção${dynamicOptions.length !== 1 ? 'ões' : ''} a partir de ${sourceVariable}`,
          details: {
            sourceVariable,
            originalDataCount: sourceData?.length || 0,
            processedDataCount: processedData.length,
            optionsGenerated: dynamicOptions.length,
            identifierType,
            options: dynamicOptions.map(opt => ({
              identifier: opt.identifier,
              display: opt.display,
              value: opt.value
            }))
          },
          timestamp: Date.now()
        });
      }
      
      // Build menu text
      const processedMessage = this.replaceVariables(message);
      const optionsText = dynamicOptions.map(opt => `${opt.identifier} - ${opt.display}`).join('\n');
      const menuText = `${processedMessage}\n\n${optionsText}`;

      // Send menu message
      await this.sendMessage(menuText);
      
      // Save state and pause execution to wait for user response
      await this.pauseExecution(node.id, "menuChoice");
      
      logger.info(`Dynamic menu sent with ${dynamicOptions.length} options. Waiting for user response...`);
    }
  }

  /**
   * Process dynamic menu data with filtering, sorting and limiting
   */
  private processDynamicMenuData(
    data: any[], 
    filterCondition?: string, 
    sortBy?: string, 
    sortOrder: 'asc' | 'desc' = 'asc',
    maxOptions?: number
  ): any[] {
    let processedData = [...data];

    // Apply filter condition
    if (filterCondition) {
      try {
        processedData = processedData.filter(item => {
          const condition = this.replaceVariablesInObject(filterCondition, item);
          return this.evaluateFilterCondition(condition);
        });
      } catch (error) {
        logger.warn(`Error applying filter condition: ${error}`);
      }
    }

    // Apply sorting
    if (sortBy) {
      try {
        processedData.sort((a, b) => {
          const aValue = this.getNestedProperty(a, sortBy);
          const bValue = this.getNestedProperty(b, sortBy);
          
          if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
          if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
          return 0;
        });
      } catch (error) {
        logger.warn(`Error applying sort: ${error}`);
      }
    }

    // Apply limit
    if (maxOptions && maxOptions > 0) {
      processedData = processedData.slice(0, maxOptions);
    }

    return processedData;
  }

  /**
   * Generate dynamic menu options from processed data
   */
  private generateDynamicMenuOptions(
    data: any[], 
    displayTemplate: string, 
    valueTemplate: string, 
    identifierType: 'numbers' | 'letters' | 'emojis'
  ): Array<{identifier: string, display: string, value: string, originalItem: any}> {
    return data.map((item, index) => {
      const display = this.replaceVariablesInObject(displayTemplate, item);
      const value = this.replaceVariablesInObject(valueTemplate, item);
      const identifier = this.generateIdentifier(index, identifierType);
      
      return { identifier, display, value, originalItem: item };
    });
  }

  /**
   * Generate identifier based on type and index
   */
  private generateIdentifier(index: number, type: 'numbers' | 'letters' | 'emojis'): string {
    switch (type) {
      case 'letters':
        return String.fromCharCode(65 + index); // A, B, C, ...
      case 'emojis':
        const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        return emojis[index] || `${index + 1}️⃣`;
      case 'numbers':
      default:
        return (index + 1).toString();
    }
  }

  /**
   * Normalize identifier for comparison (removes emojis, converts to number)
   */
  private normalizeIdentifier(identifier: string): string {
    // Map emojis to numbers
    const emojiToNumber: Record<string, string> = {
      '1️⃣': '1',
      '2️⃣': '2',
      '3️⃣': '3',
      '4️⃣': '4',
      '5️⃣': '5',
      '6️⃣': '6',
      '7️⃣': '7',
      '8️⃣': '8',
      '9️⃣': '9',
      '🔟': '10'
    };
    
    // If it's an emoji, convert to number
    if (emojiToNumber[identifier]) {
      return emojiToNumber[identifier];
    }
    
    // Remove emoji characters and extract number
    const numberMatch = identifier.match(/\d+/);
    if (numberMatch) {
      return numberMatch[0];
    }
    
    // Return as-is if no number found
    return identifier.trim();
  }

  /**
   * Replace variables in a string using object properties
   */
  private replaceVariablesInObject(template: string, obj: any): string {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, raw) => {
      const expr = String(raw || '').trim();
      // Support filters with pipe syntax, e.g., "path | date_br" or "path | date_br_slash"
      const parts = expr.split('|').map(p => p.trim()).filter(Boolean);
      const pathExpr = parts.shift() || '';

      // Use evaluatePath to support nested props and array indices (e.g., locations[0].name)
      let value = this.evaluatePath(obj, pathExpr);
      if (value === undefined || value === null) return '';

      let strVal = String(value);
      // Apply filters, if any
      for (const filter of parts) {
        switch (filter) {
          case 'date_br':
            strVal = this.formatDateBR(strVal, '-');
            break;
          case 'date_br_slash':
            strVal = this.formatDateBR(strVal, '/');
            break;
          case 'date_br_weekday':
            strVal = this.formatDateBRWithWeekday(strVal, '-');
            break;
          case 'date_br_weekday_slash':
            strVal = this.formatDateBRWithWeekday(strVal, '/');
            break;
          default:
            // Unknown filter: keep value as is
            break;
        }
      }

      return strVal;
    });
  }

  /**
   * Get nested property from object using dot notation
   */
  private getNestedProperty(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Format date strings from ISO-like formats (YYYY-MM-DD or Date parseable) to BR format.
   * separator '-' -> DD-MM-YYYY, separator '/' -> DD/MM/YYYY
   */
  private formatDateBR(input: string, separator: '-' | '/'): string {
    try {
      const parts = this.parseDateParts(input);
      if (parts) {
        const dd = String(parts.day).padStart(2, '0');
        const mm = String(parts.month).padStart(2, '0');
        const yy = String(parts.year);
        return `${dd}${separator}${mm}${separator}${yy}`;
      }

      // Fallback: try Date parsing
      const dt = new Date(input);
      if (!isNaN(dt.getTime())) {
        const dd = String(dt.getDate()).padStart(2, '0');
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const yy = String(dt.getFullYear());
        return `${dd}${separator}${mm}${separator}${yy}`;
      }

      // If not recognized, return original input
      return input;
    } catch {
      return input;
    }
  }

  private formatDateBRWithWeekday(input: string, separator: '-' | '/'): string {
    try {
      const parts = this.parseDateParts(input);
      if (parts) {
        const dt = new Date(parts.year, parts.month - 1, parts.day);
        const weekday = this.getWeekdayName(dt.getDay());
        const dd = String(parts.day).padStart(2, '0');
        const mm = String(parts.month).padStart(2, '0');
        const yy = String(parts.year);
        return `${dd}${separator}${mm}${separator}${yy} (${weekday})`;
      }

      const dt = new Date(input);
      if (!isNaN(dt.getTime())) {
        const dd = String(dt.getDate()).padStart(2, '0');
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const yy = String(dt.getFullYear());
        const weekday = this.getWeekdayName(dt.getDay());
        return `${dd}${separator}${mm}${separator}${yy} (${weekday})`;
      }

      return input;
    } catch {
      return input;
    }
  }

  private getWeekdayName(idx: number): string {
    switch (idx) {
      case 0: return 'Domingo';
      case 1: return 'Segunda-Feira';
      case 2: return 'Terça-Feira';
      case 3: return 'Quarta-Feira';
      case 4: return 'Quinta-Feira';
      case 5: return 'Sexta-Feira';
      case 6: return 'Sábado';
      default: return '';
    }
  }

  private parseDateParts(input: string): { day: number; month: number; year: number } | null {
    const s = String(input || '').trim();

    // ISO-like YYYY-MM-DD or YYYY/MM/DD
    let m = s.match(/^(\d{4})[-\/]?(\d{2})[-\/]?(\d{2})(?:\D.*)?$/);
    if (m) {
      const year = parseInt(m[1], 10);
      const month = parseInt(m[2], 10);
      const day = parseInt(m[3], 10);
      if (this.isValidYMD(year, month, day)) return { day, month, year };
    }

    // DMY-like DD-MM-YYYY or DD/MM/YYYY
    m = s.match(/^(\d{2})[-\/]?(\d{2})[-\/]?(\d{4})(?:\D.*)?$/);
    if (m) {
      const day = parseInt(m[1], 10);
      const month = parseInt(m[2], 10);
      const year = parseInt(m[3], 10);
      if (this.isValidYMD(year, month, day)) return { day, month, year };
    }

    return null;
  }

  private isValidYMD(year: number, month: number, day: number): boolean {
    if (!year || !month || !day) return false;
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;
    const dt = new Date(year, month - 1, day);
    return dt.getMonth() === month - 1 && dt.getDate() === day && dt.getFullYear() === year;
  }

  /**
   * Evaluate filter condition (simple implementation)
   */
  private evaluateFilterCondition(condition: string): boolean {
    try {
      // Simple evaluation - can be enhanced for more complex conditions
      // For now, support basic comparisons like "true", "false", "== value", etc.
      if (condition === 'true') return true;
      if (condition === 'false') return false;
      
      // For more complex conditions, you might want to use a safe eval library
      // For now, return true as default
      return true;
    } catch (error) {
      logger.warn(`Error evaluating filter condition: ${condition}`);
      return true;
    }
  }

  /**
   * Process setters to map additional variables from selected dynamic menu item
   */
  private processDynamicMenuSetters(
    setters: Record<string, string>,
    selectedItem: any,
    namespacePrefix?: string
  ): void {
    logger.info(`Processing ${Object.keys(setters).length} dynamic menu setters`);
    
    Object.entries(setters).forEach(([variableName, path]) => {
      try {
        logger.info(`Processing setter: ${variableName} = ${path}`);
        
        // Clean the path (remove {{ }} if present)
        const cleanPath = (path || '').replace(/^\{\{|\}\}$/g, '').trim();
        
        // Evaluate the path on the selected item
        const value = this.evaluatePath(selectedItem, cleanPath);
        
        // Apply namespace prefix if specified
        const finalVariableName = namespacePrefix ? `${namespacePrefix}.${variableName}` : variableName;
        
        // Set the variable
        this.context.variables[finalVariableName] = value;
        
        logger.info(`Set variable ${finalVariableName} = ${JSON.stringify(value)} (type: ${typeof value})`);
      } catch (error: any) {
        logger.error(`Error setting variable ${variableName} with path ${path}: ${error.message}`);
        
        // Apply namespace prefix if specified for error case too
        const finalVariableName = namespacePrefix ? `${namespacePrefix}.${variableName}` : variableName;
        this.context.variables[finalVariableName] = null;
      }
    });
  }

  /**
   * Evaluate path in object (similar to HttpNodeExecutor.evaluatePath)
   */
  private evaluatePath(obj: any, path: string): any {
    logger.info(`Evaluating path: "${path}" on object: ${JSON.stringify(obj)}`);
    
    // Normalize incoming path
    const cleanPath = (path || '').replace(/^\{\{|\}\}$/g, '').trim();
    let normalized = cleanPath;

    // Break segments and support bracket indices like items[0]
    const segmentize = (seg: string): (string|number)[] => {
      const parts: (string|number)[] = [];
      const re = /([^\[\]]+)|(\[(\d+)\])/g; // capture name or [index]
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg)) !== null) {
        if (m[1]) parts.push(m[1]);
        else if (m[3]) parts.push(Number(m[3]));
      }
      return parts;
    };

    const segments: (string|number)[] = normalized
      .split('.')
      .filter(Boolean)
      .flatMap(segmentize);

    // Helper to traverse
    const traverse = (root: any, segs: (string|number)[]): any => {
      let current = root;
      for (const s of segs) {
        if (current === undefined || current === null) return undefined;
        if (typeof s === 'number') {
          current = Array.isArray(current) ? current[s] : undefined;
        } else {
          current = current?.[s];
        }
      }
      return current;
    };

    // Try direct path
    const result = traverse(obj, segments);

    logger.info(`Path evaluation result: ${JSON.stringify(result)}`);
    return result;
  }

  /**
   * Execute IF node (conditional)
   */
  private async executeIfNode(node: IIfNode): Promise<void> {
    logger.info(`[DEBUG IF] Executing IF node ${node.id}`);
    logger.info(`[DEBUG IF] Node data:`, JSON.stringify(node.data, null, 2));
    logger.info(`[DEBUG IF] Current variables:`, JSON.stringify(this.context.variables));
    
    let matchedConditionIndex = -1;
    const evaluationDetails: Array<{
      index: number;
      variable: string;
      variableValue: string;
      operator: string;
      compareValue: string;
      result: boolean;
    }> = [];

    try {
      // Evaluate all conditions
      if (node.data.conditions && node.data.conditions.length > 0) {
        logger.info(`[DEBUG IF] Evaluating ${node.data.conditions.length} conditions`);
        
        for (let i = 0; i < node.data.conditions.length; i++) {
          const condition = node.data.conditions[i];
          logger.info(`[DEBUG IF] Evaluating condition ${i}:`, condition);
          
          // Get variable name (remove {{}} if present, then get from context directly)
          let variableName = condition.variable || '';
          // Remove {{}} if present
          variableName = variableName.replace(/^\{\{|\}\}$/g, '').trim();
          
          // Get variable value directly from context (more reliable)
          let variableValue = this.context.variables[variableName];
          if (variableValue === undefined || variableValue === null) {
            // Try with {{}} replacement as fallback
            const variableNameWithBraces = `{{${variableName}}}`;
            variableValue = this.replaceVariables(variableNameWithBraces);
            // If still not replaced (still has {{}}), it means variable doesn't exist
            if (variableValue === variableNameWithBraces) {
              variableValue = '';
            }
          }
          
          // Convert to string and trim
          variableValue = String(variableValue || '').trim();
          
          // Get compare value (replace variables if needed)
          let compareValue = condition.value || '';
          // Check if compareValue has variables to replace
          if (compareValue.includes('{{')) {
            compareValue = this.replaceVariables(compareValue);
          }
          compareValue = compareValue.trim();
          
          logger.info(`[DEBUG IF] Condition ${i}: variable="${variableName}", variableValue="${variableValue}", operator="${condition.operator}", compareValue="${compareValue}"`);
          
          const result = this.evaluateCondition(variableValue, condition.operator, compareValue);
          logger.info(`[DEBUG IF] Condition ${i} result: ${result}`);
          
          evaluationDetails.push({
            index: i,
            variable: variableName,
            variableValue,
            operator: condition.operator,
            compareValue,
            result
          });
          
          if (result) {
            matchedConditionIndex = i;
            logger.info(`[DEBUG IF] ✅ Condition ${i} matched! Breaking evaluation.`);
            break;
          }
        }
      }
    } catch (error) {
      logger.error(`[DEBUG IF] Error evaluating condition: ${error}`);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "if",
          nodeId: node.id,
          nodeType: "if",
          description: `❌ Erro ao avaliar condições: ${error.message || String(error)}`,
          details: { error: error.message || String(error) },
          timestamp: Date.now()
        });
      }
    }

    // Determine the handle based on which condition matched
    let handle: string;
    if (matchedConditionIndex >= 0) {
      // Use output-{index} for matched condition
      handle = `output-${matchedConditionIndex}`;
      logger.info(`[DEBUG IF] Using handle for matched condition: ${handle}`);
    } else {
      // Use the last output (else/senão) - output-{totalConditions}
      const totalConditions = node.data.conditions?.length || 0;
      handle = `output-${totalConditions}`;
      logger.info(`[DEBUG IF] No conditions matched, using else handle: ${handle}`);
    }

    // Add test action to show IF node evaluation
    if (this.isTestMode) {
      const matchedCondition = matchedConditionIndex >= 0 
        ? evaluationDetails[matchedConditionIndex]
        : null;
      
      let description = '';
      if (matchedCondition) {
        description = `🔀 Condição ${matchedConditionIndex + 1} verdadeira: {{${matchedCondition.variable}}} ${this.getOperatorSymbol(matchedCondition.operator)} "${matchedCondition.compareValue}" → Seguindo por "Condição ${matchedConditionIndex + 1}"`;
      } else {
        description = `🔀 Nenhuma condição verdadeira → Seguindo por "Senão"`;
      }
      
      this.testActions.push({
        type: "if",
        nodeId: node.id,
        nodeType: "if",
        description,
        details: {
          matchedConditionIndex,
          totalConditions: node.data.conditions?.length || 0,
          evaluations: evaluationDetails,
          selectedHandle: handle
        },
        timestamp: Date.now()
      });
    }

    logger.info(`[DEBUG IF] Continuing to next node with handle: ${handle}`);
    await this.continueToNextNode(node.id, handle);
  }

  /**
   * Get operator symbol for display
   */
  private getOperatorSymbol(operator: string): string {
    const operatorMap: Record<string, string> = {
      'equals_to': '=',
      'not_equals_to': '≠',
      'contains': 'contém',
      'greater_than': '>',
      'less_than': '<',
      'greater_than_or_equals': '≥',
      'less_than_or_equals': '≤'
    };
    return operatorMap[operator] || operator;
  }

  /**
   * Execute INPUT node (wait for user input)
   */
  private async executeInputNode(node: IInputNode): Promise<void> {
    // Check if this is a resumed execution (user provided input)
    const isResumedExecution = this.isResumedInputExecution;
    
    logger.info(`[DEBUG INPUT] Executing input node ${node.id}, isResumedExecution: ${isResumedExecution}, userInput: ${this.context.userInput}`);
    
    if (isResumedExecution && this.context.userInput) {
      // This is a resumed execution - user has provided input
      // Variable was already set in the resume logic, just continue to next node
      logger.info(`[DEBUG INPUT] Resuming input node - variable already set, continuing to next node`);
      
      // Reset the flag
      this.isResumedInputExecution = false;
      
      // Continue to next node
      await this.continueToNextNode(node.id);
      return;
    }
    
    // First time executing this input node - send message and pause
    const message = this.replaceVariables(node.data.userMessage || "");
    
    await this.sendMessage(message);
    
    // Save state and pause execution
    await this.pauseExecution(node.id, node.data.variableName || "userInput");
    
    logger.info(`Input requested. Waiting for user to provide: ${node.data.variableName}`);
    
    // Execution will be resumed when user sends next message
  }

  /**
   * Execute SET VARIABLE node
   */
  private async executeSetVariableNode(node: ISetVariableNode): Promise<void> {
    const variableName = node.data.variableName || "";
    const value = this.replaceVariables(node.data.value || "");

    this.context.variables[variableName] = value;
    
    logger.info(`Variable ${variableName} set to: ${value}`);
    
    if (this.isTestMode) {
      this.testActions.push({
        type: "setVariable",
        nodeId: node.id,
        nodeType: "setVariable",
        description: `📝 Variável definida: ${variableName} = "${value}"`,
        details: { variableName, value },
        timestamp: Date.now()
      });
    }
    
    // Save modified variables back to FlowBuilder
    await this.saveVariablesToFlowBuilder();
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute MESSAGE BUFFER node (accumulate messages)
   */
  private async executeMessageBufferNode(node: IMessageBufferNode): Promise<void> {
    // Verificar se é uma execução retomada (nova mensagem chegou)
    const isResumedExecution = this.isResumedMessageBufferExecution;
    const outputVariableKey = this.getMessageBufferOutputVariable(node);
    const timeoutMs = Math.max(1, node.data.timeout || 3) * 1000;
    
    logger.info(`[MessageBuffer] Executando node ${node.id}, isResumedExecution: ${isResumedExecution}, userInput: ${this.context.userInput}`);
    MessageBufferScheduler.clear(this.context.ticket.id);
    
    if (isResumedExecution) {
      // Esta é uma execução retomada - nova mensagem chegou ou timeout expirou
      this.isResumedMessageBufferExecution = false;
      
      const bufferName = node.data.name || 'Mensagem Buffer';
      const userMessage = this.context.userInput;
      
      // PRIMEIRO: Verificar se o timeout já expirou ANTES de processar a nova mensagem
      const accumulated = await MessageBufferNodeExecutor.checkAccumulated(
        this.context.ticket.id,
        outputVariableKey,
        this.context.variables
      );
      
      if (accumulated) {
        // Timeout expirado! Continuar fluxo com mensagens acumuladas
        logger.info(`[MessageBuffer] Timeout expirado durante retomada. Continuando fluxo com mensagens acumuladas.`);
        
        // Se há uma nova mensagem, adicionar ao buffer expirado
        if (userMessage) {
          const separator = node.data.separator || ' ';
          const newAccumulated = accumulated + separator + userMessage;
          this.context.variables[outputVariableKey] = newAccumulated;
          logger.info(`[MessageBuffer] Adicionando nova mensagem ao buffer expirado: "${userMessage}"`);
        } else {
          this.context.variables[outputVariableKey] = accumulated;
        }
        
        try {
          await this.saveVariablesToFlowBuilder();
          await this.continueToNextNode(node.id);
        } catch (continueError: any) {
          logger.error(`[MessageBuffer] Erro ao continuar fluxo após timeout: ${continueError?.message || String(continueError)}`);
          logger.error(`[MessageBuffer] Error stack: ${continueError?.stack || 'No stack trace'}`);
          throw continueError;
        }
        return;
      }
      
      // Timeout ainda não expirou, adicionar nova mensagem ao buffer
      if (userMessage) {
        logger.info(`[MessageBuffer] Retomando execução. Adicionando nova mensagem ao buffer.`);
        
        const result = await MessageBufferNodeExecutor.execute(
          node,
          userMessage,
          this.context.ticket.id,
          this.context.variables
        );

        if (!result.success) {
          logger.error(`[MessageBuffer] Erro ao adicionar mensagem: ${result.error}`);
          await this.continueToNextNode(node.id);
          return;
        }

        if (result.shouldPause) {
          // Buffer ainda ativo, pausar novamente e reagendar timeout
          logger.info(`[MessageBuffer] Buffer ainda ativo. Pausando novamente.`);
          const flowExecutionId = await this.pauseExecution(node.id, outputVariableKey);
          
          if (!this.isTestMode && typeof flowExecutionId === "number") {
            MessageBufferScheduler.schedule({
              ticketId: this.context.ticket.id,
              companyId: this.context.companyId,
              flowExecutionId,
              timeoutMs,
              outputVariable: outputVariableKey
            });
          }
          return;
        }

        // Mensagens prontas para envio (limite atingido)
        if (result.accumulatedMessage) {
          logger.info(`[MessageBuffer] Mensagens acumuladas prontas (limite atingido). Continuando fluxo.`);
          await this.saveVariablesToFlowBuilder();
          await this.continueToNextNode(node.id);
          return;
        }
      } else {
        // Sem nova mensagem e timeout não expirado, pausar novamente
        logger.info(`[MessageBuffer] Sem nova mensagem e timeout não expirado. Pausando novamente.`);
        const flowExecutionId = await this.pauseExecution(node.id, outputVariableKey);
        if (!this.isTestMode && typeof flowExecutionId === "number") {
          MessageBufferScheduler.schedule({
            ticketId: this.context.ticket.id,
            companyId: this.context.companyId,
            flowExecutionId,
            timeoutMs,
            outputVariable: outputVariableKey
          });
        }
        return;
      }

      // Fallback
      await this.continueToNextNode(node.id);
      return;
    }
    
    // Primeira execução - verificar se já há mensagens acumuladas (timeout expirou)
    try {
      const bufferName = node.data.name || 'Mensagem Buffer';
      
      logger.info(`[MessageBuffer] Executando node ${node.id} (${bufferName})`);

      if (this.isTestMode) {
        this.testActions.push({
          type: "messageBuffer",
          nodeId: node.id,
          nodeType: "messageBuffer",
          description: `📦 Executando ${bufferName}...`,
          details: {
            bufferName,
            timeout: node.data.timeout || 3,
            separator: node.data.separator || ' ',
              outputVariable: outputVariableKey
          },
          timestamp: Date.now()
        });
      }

      // Verificar se já há mensagens acumuladas (timeout expirou)
      const accumulated = await MessageBufferNodeExecutor.checkAccumulated(
        this.context.ticket.id,
        outputVariableKey,
        this.context.variables
      );

      if (accumulated) {
        // Mensagens já acumuladas, continuar
        logger.info(`[MessageBuffer] Mensagens acumuladas encontradas. Continuando fluxo.`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "messageBuffer",
            nodeId: node.id,
            nodeType: "messageBuffer",
            description: `✅ ${bufferName}: ${accumulated.length} caracteres acumulados enviados`,
            details: {
              bufferName,
              accumulatedLength: accumulated.length,
              accumulatedPreview: accumulated.substring(0, 100)
            },
            timestamp: Date.now()
          });
        }

        await this.saveVariablesToFlowBuilder();
        await this.continueToNextNode(node.id);
        return;
      }

      // Primeira execução - adicionar mensagem atual ao buffer
      const userMessage = this.context.userInput || this.context.variables.message || '';
      
      if (!userMessage) {
        logger.warn(`[MessageBuffer] Nenhuma mensagem disponível. Continuando sem buffer.`);
        await this.continueToNextNode(node.id);
        return;
      }
      
      const result = await MessageBufferNodeExecutor.execute(
        node,
        userMessage,
        this.context.ticket.id,
        this.context.variables
      );

      if (!result.success) {
        logger.error(`[MessageBuffer] Erro ao executar: ${result.error}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "messageBuffer",
            nodeId: node.id,
            nodeType: "messageBuffer",
            description: `❌ ${bufferName}: Erro - ${result.error}`,
            details: { error: result.error },
            timestamp: Date.now()
          });
        }
        
        await this.continueToNextNode(node.id);
        return;
      }

      if (result.shouldPause) {
        // Buffer ativo, pausar execução
        logger.info(`[MessageBuffer] Buffer ativo. Pausando execução e aguardando timeout.`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "messageBuffer",
            nodeId: node.id,
            nodeType: "messageBuffer",
            description: `⏸️ ${bufferName}: Pausado. Aguardando timeout de ${node.data.timeout || 3}s...`,
            details: {
              bufferName,
              timeout: node.data.timeout || 3,
              paused: true
            },
            timestamp: Date.now()
          });
        }

        // Pausar execução
        const flowExecutionId = await this.pauseExecution(node.id, outputVariableKey);

        if (!this.isTestMode && typeof flowExecutionId === "number") {
          MessageBufferScheduler.schedule({
            ticketId: this.context.ticket.id,
            companyId: this.context.companyId,
            flowExecutionId,
            timeoutMs,
            outputVariable: outputVariableKey
          });
        }
        return;
      }

      // Mensagens prontas para envio (limite atingido)
      if (result.accumulatedMessage) {
        logger.info(`[MessageBuffer] Mensagens acumuladas prontas. Continuando fluxo.`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "messageBuffer",
            nodeId: node.id,
            nodeType: "messageBuffer",
            description: `✅ ${bufferName}: ${result.accumulatedMessage.length} caracteres acumulados enviados`,
            details: {
              bufferName,
              accumulatedLength: result.accumulatedMessage.length,
              accumulatedPreview: result.accumulatedMessage.substring(0, 100)
            },
            timestamp: Date.now()
          });
        }

        await this.saveVariablesToFlowBuilder();
        await this.continueToNextNode(node.id);
        return;
      }

      // Fallback: continuar mesmo sem mensagens acumuladas
      await this.continueToNextNode(node.id);

    } catch (error: any) {
      logger.error(`[MessageBuffer] Erro ao executar node: ${error.message}`);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "messageBuffer",
          nodeId: node.id,
          nodeType: "messageBuffer",
          description: `❌ Erro: ${error.message || String(error)}`,
          details: { error: error.message || String(error) },
          timestamp: Date.now()
        });
      }
      
      await this.continueToNextNode(node.id);
    }
  }

  /**
   * Execute INTERVAL node (delay)
   */
  private async executeIntervalNode(node: IIntervalNode): Promise<void> {
    // Verificar e gerenciar limite de execuções (contador)
    if (node.data.enableMaxExecutions) {
      const counterVarName = node.data.counterVariableName || 'interval_count';
      const maxExecutions = node.data.maxExecutions || 10;
      const initialValue = node.data.counterInitialValue || 0;
      
      // Obter contador das variáveis
      let currentCount = this.context.variables[counterVarName];
      
      logger.info(`[INTERVAL] Estado inicial - Variável ${counterVarName}: "${currentCount}" (tipo: ${typeof currentCount})`);
      
      // Verificar se a variável existe e tem valor válido
      let hasValidCounter = false;
      if (currentCount !== undefined && currentCount !== null && currentCount !== '') {
        const parsedCount = parseInt(String(currentCount), 10);
        if (!isNaN(parsedCount)) {
          // Se o valor é válido mas já atingiu ou ultrapassou o limite, resetar
          // Isso pode acontecer se a variável foi persistida de uma execução anterior
          if (parsedCount >= maxExecutions) {
            logger.warn(`[INTERVAL] Contador ${counterVarName} já atingiu o limite (${parsedCount}/${maxExecutions}). Resetando para valor inicial ${initialValue}.`);
            currentCount = initialValue;
            this.context.variables[counterVarName] = String(initialValue);
            hasValidCounter = true;
          } else {
            currentCount = parsedCount;
            hasValidCounter = true;
          }
        }
      }
      
      // Se não tem contador válido, inicializar
      if (!hasValidCounter) {
        currentCount = initialValue;
        this.context.variables[counterVarName] = String(initialValue);
        logger.info(`[INTERVAL] Contador ${counterVarName} inicializado com valor ${initialValue}`);
      }
      
      logger.info(`[INTERVAL] Contador ${counterVarName} ANTES do incremento: ${currentCount}/${maxExecutions}`);
      
      // Incrementar contador
      currentCount = currentCount + 1;
      this.context.variables[counterVarName] = String(currentCount);
      
      logger.info(`[INTERVAL] Contador ${counterVarName} DEPOIS do incremento: ${currentCount}/${maxExecutions}`);
      
      // Verificar se atingiu o limite máximo após incrementar
      if (currentCount >= maxExecutions) {
        logger.warn(`[INTERVAL] Limite de execuções atingido (${currentCount}/${maxExecutions}). Seguindo pelo handle max_reached.`);
        
        // Salvar variáveis atualizadas
        await this.saveVariablesToFlowBuilder();
        
        // Seguir pelo handle "max_reached" em vez do padrão
        await this.continueToNextNode(node.id, 'max_reached');
        return;
      }
      
      // Salvar variáveis atualizadas antes de continuar
      await this.saveVariablesToFlowBuilder();
    }
    
    let seconds = 0;
    
    // Verificar se é a estrutura antiga (compatibilidade)
    if (node.data.sec) {
      seconds = parseInt(node.data.sec, 10);
    } else {
      // Nova estrutura
      const { intervalType = 'fixed', fixedTime = 5, timeUnit = 'minutes', randomMin = 1, randomMax = 10 } = node.data;
      
      switch (intervalType) {
        case 'fixed':
          seconds = this.convertToSeconds(fixedTime, timeUnit);
          break;
        case 'random':
          const randomTime = Math.floor(Math.random() * (randomMax - randomMin + 1)) + randomMin;
          seconds = this.convertToSeconds(randomTime, timeUnit);
          break;
        case 'business_hours':
          // Para horário comercial, usar um tempo padrão de 1 minuto
          // TODO: Implementar lógica de horário comercial
          seconds = 60;
          break;
        case 'variable':
          // Para variável, tentar obter do contexto
          const variableValue = this.context.variables[node.data.variableName || ''];
          seconds = parseInt(variableValue || "60", 10);
          break;
        default:
          seconds = 60; // Padrão de 1 minuto
      }
    }
    
    logger.info(`Waiting ${seconds} seconds (${node.data.intervalType || 'legacy'} interval)...`);
    
    if (this.isTestMode) {
      // Em modo de teste, adicionar ação informativa sobre o delay
      this.testActions.push({
        type: "interval",
        nodeId: node.id,
        nodeType: "interval",
        description: `⏱️ Intervalo: ${seconds} segundos (acelerado em modo de teste)`,
        details: { 
          originalSeconds: seconds,
          intervalType: node.data.intervalType || 'legacy',
          accelerated: true
        },
        timestamp: Date.now()
      });
    }
    
    await this.delay(seconds * 1000);
    
    // Se limite estiver habilitado, usar handle "default" para continuar normalmente
    // Se não estiver habilitado, usar handle padrão (sem especificar)
    const handle = node.data.enableMaxExecutions ? 'default' : undefined;
    await this.continueToNextNode(node.id, handle);
  }

  /**
   * Helper: Convert time to seconds
   */
  private convertToSeconds(time: number, unit: string): number {
    switch (unit) {
      case 'seconds':
        return time;
      case 'minutes':
        return time * 60;
      case 'hours':
        return time * 3600;
      case 'days':
        return time * 86400;
      default:
        return time * 60; // Default to minutes
    }
  }

  /**
   * Execute END node
   * Closes the ticket and finalizes flow execution
   */
  private async executeEndNode(node: IEndNode): Promise<void> {
    // Get action from node data (default to "close_ticket" for backward compatibility)
    const action = node.data?.action || "close_ticket";
    
    logger.info(`[END NODE] Flow execution ended - action: ${action}`);
    logger.info(`[END NODE] Context: ticketId=${this.context.ticket?.id}, companyId=${this.context.companyId}, whatsappId=${this.context.ticket?.whatsappId}`);
    
    try {
      const { ticket, companyId } = this.context;
      
      if (!ticket) {
        logger.error("[END NODE] Cannot process ticket: ticket is missing in context");
        return;
      }

      if (!companyId) {
        logger.error("[END NODE] Cannot process ticket: companyId is missing in context");
        return;
      }

      const whatsappId = ticket.whatsappId;
      logger.info(`[END NODE] Looking for ticket: id=${ticket.id}, whatsappId=${whatsappId}, companyId=${companyId}`);

      // Reload ticket to ensure we have the latest data
      const ticketToProcess = await Ticket.findOne({
        where: { id: ticket.id, companyId }
      });

      if (!ticketToProcess) {
        logger.error(`[END NODE] Ticket ${ticket.id} not found (companyId=${companyId})`);
        return;
      }

      logger.info(`[END NODE] Ticket found: id=${ticketToProcess.id}, status=${ticketToProcess.status}, whatsappId=${ticketToProcess.whatsappId}`);

      // Determine what to do based on action
      const shouldStopFlow = action === "stop_flow" || action === "stop_flow_and_close";
      const shouldCloseTicket = action === "close_ticket" || action === "stop_flow_and_close";

      // Stop flow permanently if requested
      if (shouldStopFlow) {
        logger.info(`[END NODE] Stopping flow permanently for ticket ${ticketToProcess.id}`);
        await ticketToProcess.update({ flowStopped: true });
        logger.info(`[END NODE] Flow stopped permanently for ticket ${ticketToProcess.id}`);
      }

      // Close ticket if requested
      if (shouldCloseTicket) {
        // Check if ticket is already closed
        if (ticketToProcess.status === "closed") {
          logger.info(`[END NODE] Ticket ${ticketToProcess.id} is already closed, skipping closure process`);
        } else {
          logger.info(`[END NODE] Starting ticket closure process for ticket ${ticketToProcess.id}`);

          // Update ticket tracking
          try {
            const ticketTraking = await FindOrCreateATicketTrakingService({
              ticketId: ticketToProcess.id,
              companyId,
              whatsappId: ticketToProcess?.whatsappId || whatsappId,
              userId: ticketToProcess.userId || null
            });

            logger.info(`[END NODE] Ticket tracking found/created: ${ticketTraking.id}`);

            await ticketTraking.update({
              userId: ticketToProcess.userId,
              closedAt: moment().toDate(),
              finishedAt: moment().toDate(),
              whatsappId: ticketToProcess?.whatsappId || whatsappId
            });

            logger.info(`[END NODE] Ticket tracking updated successfully`);
          } catch (trackingError: any) {
            logger.error(`[END NODE] Error updating ticket tracking: ${trackingError?.message || String(trackingError)}`);
          }

          // Create log entry
          try {
            await CreateLogTicketService({
              userId: ticketToProcess.userId,
              queueId: ticketToProcess.queueId,
              ticketId: ticketToProcess.id,
              type: "closed"
            });
            logger.info(`[END NODE] Log entry created successfully`);
          } catch (logError: any) {
            logger.error(`[END NODE] Error creating log entry: ${logError?.message || String(logError)}`);
          }

          // Update ticket status
          try {
            const updateResult = await UpdateTicketService({
              ticketData: {
                status: "closed",
                sendFarewellMessage: false
              },
              ticketId: ticketToProcess.id,
              companyId: companyId
            });

            logger.info(`[END NODE] Ticket ${updateResult.ticket.id} status updated to: ${updateResult.ticket.status} (oldStatus: ${updateResult.oldStatus})`);
          } catch (updateError: any) {
            logger.error(`[END NODE] Error updating ticket status: ${updateError?.message || String(updateError)}`);
            throw updateError;
          }
        }
      }

      // Clear flow-related fields
      await ticketToProcess.update({
        lastFlowId: null,
        dataWebhook: null,
        hashFlowId: null
      });
      logger.info(`[END NODE] Flow-related fields cleared for ticket ${ticketToProcess.id}`);

      logger.info(`[END NODE] Ticket ${ticketToProcess.id} processed successfully (action: ${action})`);

      // Emit flow end event
      try {
        this.emitFlowEvent("flow:ended", {
          flowId: this.context.flowId,
          ticketId: ticketToProcess.id,
          contactId: this.context.contact.id,
          action: action
        });
        logger.info(`[END NODE] Flow end event emitted successfully`);
      } catch (eventError: any) {
        logger.error(`[END NODE] Error emitting flow end event: ${eventError?.message || String(eventError)}`);
      }

    } catch (error: any) {
      logger.error(`[END NODE] Critical error in end node: ${error?.message || String(error)}`);
      logger.error(`[END NODE] Error stack: ${error?.stack || 'No stack trace'}`);
    }
  }

  /**
   * Helper: Send message via WhatsApp
   * Splits large messages into multiple messages (WhatsApp limit: 4096 characters)
   */
  private async sendMessage(text: string): Promise<void> {
    if (!text || text.trim().length === 0) {
      logger.warn("Attempted to send empty message");
      return;
    }

    // WhatsApp message limit is 4096 characters
    const MAX_MESSAGE_LENGTH = 4096;
    
    // In test mode, just capture the message instead of sending
    if (this.isTestMode) {
      // Generate TTS audio if enabled for current node
      let audioBase64: string | undefined;
      
      logger.info(`[TEST sendMessage] currentNodeTTSConfig: ${JSON.stringify(this.currentNodeTTSConfig)}`);
      
      if (this.currentNodeTTSConfig?.enabled) {
        try {
          logger.info(`[TEST TTS] Attempting to generate audio...`);
          const audioBuffer = await this.generateTestTTSAudio(text);
          if (audioBuffer) {
            audioBase64 = audioBuffer.toString('base64');
            logger.info(`[TEST TTS] Audio generated: ${audioBuffer.length} bytes`);
          } else {
            logger.warn(`[TEST TTS] generateTestTTSAudio returned null`);
          }
        } catch (ttsError: any) {
          logger.warn(`[TEST TTS] Failed to generate audio: ${ttsError.message}`);
        }
      } else {
        logger.info(`[TEST sendMessage] TTS not enabled for this message`);
      }
      
      // Split message if needed for test mode too
      if (text.length <= MAX_MESSAGE_LENGTH) {
        this.testMessages.push({
          type: "message",
          content: text,
          timestamp: Date.now(),
          audioBase64
        });
        logger.info(`[TEST] Message would be sent: ${text.substring(0, 100)}...`);
      } else {
        // Split into chunks for test mode
        const chunks = this.splitMessage(text, MAX_MESSAGE_LENGTH);
        chunks.forEach((chunk, index) => {
          this.testMessages.push({
            type: "message",
            content: chunk,
            timestamp: Date.now() + index,
            // Only include audio in first chunk
            audioBase64: index === 0 ? audioBase64 : undefined
          });
        });
        logger.info(`[TEST] Message would be sent in ${chunks.length} parts`);
      }
      return;
    }

    // Detectar canal do ticket para usar o serviço correto
    const ticketChannel = this.context.ticket.channel || "whatsapp";
    const isWebsiteChannel = ticketChannel === "website";
    
    logger.info({
      ticketId: this.context.ticket.id,
      ticketChannel,
      isWebsiteChannel,
      messagePreview: text.substring(0, 50)
    }, `📤 sendMessage: Detectando canal para envio`);

    try {
      // If message is within limit, send as is
      if (text.length <= MAX_MESSAGE_LENGTH) {
        if (isWebsiteChannel) {
          // Canal website: usar SendWebsiteMessage
          await SendWebsiteMessage({
            body: text,
            ticket: this.context.ticket,
            quotedMsg: undefined
          });
          // SendWebsiteMessage já emite Socket.IO via CreateMessageService
        } else {
          // Canal WhatsApp: usar SendWhatsAppMessage (comportamento original)
          await SendWhatsAppMessage({
            body: text,
            ticket: this.context.ticket,
            quotedMsg: undefined
          });

          // Emit socket event for real-time update
          const io = getIO();
          io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
            .emit("appMessage", {
              action: "create",
              message: {
                body: text,
                ticketId: this.context.ticket.id,
                fromMe: true
              }
            });
        }
      } else {
        // Split message into chunks
        const chunks = this.splitMessage(text, MAX_MESSAGE_LENGTH);
        logger.info(`Splitting message into ${chunks.length} parts (total length: ${text.length} chars)`);
        
        // Send each chunk with a small delay between them
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          
          // Add part indicator if message is split
          const messageText = chunks.length > 1 
            ? `${chunk}\n\n[Parte ${i + 1}/${chunks.length}]`
            : chunk;
          
          // Ensure the message with indicator doesn't exceed limit
          const finalText = messageText.length > MAX_MESSAGE_LENGTH
            ? chunk // If adding indicator exceeds limit, send without it
            : messageText;
          
          if (isWebsiteChannel) {
            // Canal website: usar SendWebsiteMessage
            await SendWebsiteMessage({
              body: finalText,
              ticket: this.context.ticket,
              quotedMsg: undefined
            });
            // SendWebsiteMessage já emite Socket.IO via CreateMessageService
          } else {
            // Canal WhatsApp: usar SendWhatsAppMessage (comportamento original)
            await SendWhatsAppMessage({
              body: finalText,
              ticket: this.context.ticket,
              quotedMsg: undefined
            });

            // Emit socket event for each chunk
            const io = getIO();
            io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
              .emit("appMessage", {
                action: "create",
                message: {
                  body: finalText,
                  ticketId: this.context.ticket.id,
                  fromMe: true
                }
              });
          }

          // Small delay between messages to avoid rate limiting
          if (i < chunks.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }
      }
    } catch (error) {
      logger.error(`Error sending message (channel: ${ticketChannel}): ${error}`);
      throw error;
    }
  }

  /**
   * Split message into chunks, trying to break at line breaks when possible
   */
  private splitMessage(text: string, maxLength: number): string[] {
    if (text.length <= maxLength) {
      return [text];
    }

    const chunks: string[] = [];
    let currentIndex = 0;

    while (currentIndex < text.length) {
      const remaining = text.length - currentIndex;
      
      if (remaining <= maxLength) {
        // Last chunk fits entirely
        chunks.push(text.substring(currentIndex));
        break;
      }

      // Try to find a good break point (newline, period, space)
      let chunkEnd = currentIndex + maxLength;
      const chunkStart = currentIndex;
      
      // Look for a newline within the last 20% of the chunk
      const searchStart = Math.max(chunkStart, chunkEnd - Math.floor(maxLength * 0.2));
      const lastNewline = text.lastIndexOf('\n', chunkEnd);
      const lastDoubleNewline = text.lastIndexOf('\n\n', chunkEnd);
      
      if (lastDoubleNewline > searchStart) {
        // Prefer breaking at paragraph break
        chunkEnd = lastDoubleNewline + 2;
      } else if (lastNewline > searchStart) {
        // Break at single newline
        chunkEnd = lastNewline + 1;
      } else {
        // Look for sentence end (period, exclamation, question mark)
        const lastSentenceEnd = Math.max(
          text.lastIndexOf('. ', chunkEnd),
          text.lastIndexOf('! ', chunkEnd),
          text.lastIndexOf('? ', chunkEnd)
        );
        
        if (lastSentenceEnd > searchStart) {
          chunkEnd = lastSentenceEnd + 2;
        } else {
          // Look for space
          const lastSpace = text.lastIndexOf(' ', chunkEnd);
          if (lastSpace > searchStart) {
            chunkEnd = lastSpace + 1;
          }
          // If no good break point found, just cut at maxLength
        }
      }

      chunks.push(text.substring(currentIndex, chunkEnd).trim());
      currentIndex = chunkEnd;
    }

    return chunks;
  }

  /**
   * Helper: Send media for Website channel
   * Salva o arquivo e cria mensagem no banco
   */
  private async sendWebsiteMediaMessage(element: any): Promise<void> {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const { v4: uuidv4 } = await import("uuid");
      const CreateMessageService = (await import("../MessageServices/CreateMessageService")).default;
      
      const mediaData = element.original || element.mediaUrl || element.value || element.fileUrl;
      const fileName = element.fileName || element.mediaName || element.value || "media";
      
      if (!mediaData) {
        logger.warn(`Media data not found for element ${element.number}`);
        return;
      }

      logger.info(`[Website] Sending ${element.type} with fileName: ${fileName}`);

      // Determinar tipo de mídia
      let mediaType = "document";
      let mimeType = "application/octet-stream";
      
      if (element.type === "img" || element.type === "image") {
        mediaType = "image";
        mimeType = "image/jpeg";
      } else if (element.type === "audio") {
        mediaType = "audio";
        mimeType = "audio/mpeg";
      } else if (element.type === "video") {
        mediaType = "video";
        mimeType = "video/mp4";
      }

      let savedFileName = fileName;
      
      // Se for base64, salvar arquivo. Se for apenas filename, resolver caminho.
      if (typeof mediaData === 'string' && mediaData.startsWith('data:')) {
        const [mimeInfo, base64Data] = mediaData.split(',');
        mimeType = mimeInfo.match(/data:([^;]+)/)?.[1] || mimeType;
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Criar diretório se não existir
        const publicFolder = path.resolve(__dirname, "..", "..", "..", "public");
        const companyFolder = path.join(publicFolder, `company${this.context.companyId}`);
        
        if (!fs.existsSync(companyFolder)) {
          fs.mkdirSync(companyFolder, { recursive: true });
        }
        
        // Gerar nome único
        const ext = path.extname(fileName) || `.${mimeType.split('/')[1]}`;
        savedFileName = `${Date.now()}_${uuidv4().substring(0, 8)}${ext}`;
        const filePath = path.join(companyFolder, savedFileName);
        
        fs.writeFileSync(filePath, buffer);
        logger.info(`[Website] Media saved: ${filePath}`);
      }

      // Criar mensagem no banco
      const messageId = `website_media_${uuidv4()}`;
      const captionText = element.caption ? this.replaceVariables(element.caption) : '';
      const messageData = {
        wid: messageId,
        ticketId: this.context.ticket.id,
        body: captionText || fileName,
        contactId: this.context.ticket.contactId,
        fromMe: true,
        read: true,
        mediaType: mediaType,
        mediaUrl: savedFileName,
        ack: 2,
        dataJson: JSON.stringify({
          channel: "website",
          source: "flowbuilder",
          mimeType: mimeType
        })
      };

      await CreateMessageService({
        messageData,
        companyId: this.context.companyId
      });

      logger.info(`[Website] Media message created: ${messageId}`);

    } catch (error: any) {
      logger.error(`[Website] Error sending media ${element.type}: ${error?.message || error}`);
    }
  }

  /**
   * Helper: Send media (image/audio/video) via WhatsApp
   */
  private async sendMediaMessage(element: any): Promise<void> {
    try {
      const { getWbot } = await import("../../libs/wbot");
      const Contact = (await import("../../models/Contact")).default;
      const fs = await import("fs");
      const path = await import("path");
      const os = await import("os");
      
      const mediaData = element.original || element.mediaUrl || element.value || element.fileUrl;
      const fileName = element.fileName || element.mediaName || element.value || "media";
      const caption = element.caption || "";
      
      if (!mediaData) {
        logger.warn(`Media data not found for element ${element.number}`);
        return;
      }

      logger.info(`Sending ${element.type} with fileName: ${fileName}, mediaData type: ${typeof mediaData}, starts with: ${typeof mediaData === 'string' ? mediaData.substring(0, 30) : 'NOT_STRING'}`);

      let options: any = {};
      
      // Check if mediaData is base64 (starts with data:)
      if (typeof mediaData === 'string' && mediaData.startsWith('data:')) {
        // Extract base64 data and mime type
        const [mimeInfo, base64Data] = mediaData.split(',');
        const mimeType = mimeInfo.match(/data:([^;]+)/)?.[1] || 'application/octet-stream';
        const buffer = Buffer.from(base64Data, 'base64');
        
        logger.info(`Processing base64 media with mimeType: ${mimeType}`);
        
        // Create options based on media type
        if (mimeType.startsWith('image/')) {
          options = {
            image: buffer,
            caption: this.replaceVariables(caption)
          };
        } else if (mimeType.startsWith('video/')) {
          options = {
            video: buffer,
            caption: this.replaceVariables(caption),
            fileName: fileName
          };
        } else if (mimeType.startsWith('audio/')) {
          options = {
            audio: buffer,
            mimetype: mimeType,
            ptt: true
          };
        } else {
          options = {
            document: buffer,
            fileName: fileName,
            mimetype: mimeType,
            caption: this.replaceVariables(caption)
          };
        }
      } else {
        // mediaData pode ser um caminho absoluto ou apenas um filename (upload via /flowbuilder/content)
        const { getMessageOptions } = await import("../WbotServices/SendWhatsAppMedia");
        
        let resolvedPath = mediaData;
        
        // Se não é caminho absoluto e não contém separador de diretório, é apenas um filename
        // Resolver para o caminho completo: public/company{companyId}/filename
        if (!path.isAbsolute(mediaData) && !mediaData.includes('/') && !mediaData.includes('\\')) {
          const publicFolder = path.resolve(__dirname, "..", "..", "..", "public");
          resolvedPath = path.join(publicFolder, `company${this.context.companyId}`, mediaData);
          logger.info(`Resolved filename "${mediaData}" to full path: ${resolvedPath}`);
          
          // Verificar se o arquivo existe
          if (!fs.existsSync(resolvedPath)) {
            logger.error(`File not found at resolved path: ${resolvedPath}`);
            return;
          }
        }
        
        options = await getMessageOptions(
          fileName,
          resolvedPath,
          String(this.context.companyId),
          this.replaceVariables(caption)
        );
      }

      if (!options || Object.keys(options).length === 0) {
        logger.error(`Failed to create message options for media: ${fileName}`);
        return;
      }

      // Get WhatsApp bot instance
      const wbot = await getWbot(this.context.ticket.whatsappId);
      
      // Get contact number
      const contactNumber = await Contact.findByPk(this.context.contact.id);
      let number: string;

      if (
        contactNumber.remoteJid &&
        contactNumber.remoteJid !== "" &&
        contactNumber.remoteJid.includes("@")
      ) {
        number = contactNumber.remoteJid;
      } else {
        number = `${contactNumber.number}@${
          this.context.ticket.isGroup ? "g.us" : "s.whatsapp.net"
        }`;
      }

      // Send media message
      await wbot.sendMessage(number, options);

      logger.info(`Media ${element.type} sent successfully to ${number}`);

      // Emit socket event
      const io = getIO();
      const mediaType = element.type === "img" || element.type === "image" ? "image" : element.type;
      io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
        .emit("appMessage", {
          action: "create",
          message: {
            body: (element.type === "img" || element.type === "image") ? "📷 Imagem" : 
                  element.type === "audio" ? "🎵 Áudio" : 
                  element.type === "video" ? "🎥 Vídeo" : "📎 Arquivo",
            ticketId: this.context.ticket.id,
            fromMe: true,
            mediaType: mediaType
          }
        });

    } catch (error) {
      logger.error(`Error sending media ${element.type}: ${error}`);
      // Don't throw, just log and continue
    }
  }

  /**
   * Helper: Emit flow event via WebSocket
   */
  private emitFlowEvent(event: string, data: any): void {
    try {
      const io = getIO();
      io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
        .emit("flowBuilder", {
          event,
          data,
          timestamp: new Date()
        });
    } catch (error) {
      logger.error(`Error emitting flow event: ${error}`);
    }
  }

  /**
   * Helper: Replace variables in text
   */
  private replaceVariables(text: string): string {
    if (!text || typeof text !== 'string') {
      return text || '';
    }
    
    let result = text;

    // Replace {{variableName}} with actual values
    // Sort keys by length (longest first) to avoid partial replacements
    const sortedKeys = Object.keys(this.context.variables).sort((a, b) => b.length - a.length);
    
    sortedKeys.forEach(key => {
      const placeholder = `{{${key}}}`;
      const value = String(this.context.variables[key] ?? "");
      // Use regex for more reliable replacement
      const regex = new RegExp(placeholder.replace(/[{}]/g, '\\$&'), 'g');
      result = result.replace(regex, value);
    });

    return result;
  }

  /**
   * Helper: Evaluate condition
   * Normalizes values (trim, case-insensitive for equals) for better matching
   */
  private evaluateCondition(left: string, operator: string, right: string): boolean {
    // Normalize values (trim whitespace)
    const leftNormalized = String(left || '').trim();
    const rightNormalized = String(right || '').trim();
    
    logger.info(`[EVAL CONDITION] Evaluating: "${leftNormalized}" ${operator} "${rightNormalized}"`);
    
    switch (operator) {
      case "equals_to":
        // Case-insensitive comparison for equals
        return leftNormalized.toLowerCase() === rightNormalized.toLowerCase();
      case "not_equals_to":
        return leftNormalized.toLowerCase() !== rightNormalized.toLowerCase();
      case "contains":
        // Case-insensitive contains
        return leftNormalized.toLowerCase().includes(rightNormalized.toLowerCase());
      case "greater_than":
        const leftNum = Number(leftNormalized);
        const rightNum = Number(rightNormalized);
        if (isNaN(leftNum) || isNaN(rightNum)) {
          logger.warn(`[EVAL CONDITION] Cannot compare as numbers: "${leftNormalized}" > "${rightNormalized}"`);
          return false;
        }
        return leftNum > rightNum;
      case "less_than":
        const leftNumLt = Number(leftNormalized);
        const rightNumLt = Number(rightNormalized);
        if (isNaN(leftNumLt) || isNaN(rightNumLt)) {
          logger.warn(`[EVAL CONDITION] Cannot compare as numbers: "${leftNormalized}" < "${rightNormalized}"`);
          return false;
        }
        return leftNumLt < rightNumLt;
      case "greater_than_or_equals":
        const leftNumGte = Number(leftNormalized);
        const rightNumGte = Number(rightNormalized);
        if (isNaN(leftNumGte) || isNaN(rightNumGte)) {
          logger.warn(`[EVAL CONDITION] Cannot compare as numbers: "${leftNormalized}" >= "${rightNormalized}"`);
          return false;
        }
        return leftNumGte >= rightNumGte;
      case "less_than_or_equals":
        const leftNumLte = Number(leftNormalized);
        const rightNumLte = Number(rightNormalized);
        if (isNaN(leftNumLte) || isNaN(rightNumLte)) {
          logger.warn(`[EVAL CONDITION] Cannot compare as numbers: "${leftNormalized}" <= "${rightNormalized}"`);
          return false;
        }
        return leftNumLte <= rightNumLte;
      default:
        logger.warn(`[EVAL CONDITION] Unknown operator: ${operator}`);
        return false;
    }
  }

  /**
   * Execute SQL node
   */
  private async executeSqlNode(node: ISqlNode): Promise<void> {
    try {
      // Capture variables before execution to detect changes
      const variablesBefore = this.isTestMode ? { ...this.context.variables } : {};
      
      // Get node configuration for test display
      const { type, database, query = '', setters = {} } = node.data || {};
      const dbType = type || database || 'SQL';
      
      // Replace variables in query for display (truncate if too long)
      const displayQuery = this.isTestMode ? this.replaceVariables(query) : query;
      const truncatedQuery = displayQuery.length > 100 
        ? `${displayQuery.substring(0, 100)}...` 
        : displayQuery;
      
      const result = await SqlNodeExecutor.execute(node, this.context.variables);
      
      // Capture variables after execution
      const variablesAfter = this.isTestMode ? { ...this.context.variables } : {};
      
      // Detect which variables were set by setters
      const variablesSet: Record<string, any> = {};
      if (this.isTestMode && setters) {
        Object.keys(setters).forEach(varName => {
          if (variablesAfter[varName] !== variablesBefore[varName]) {
            variablesSet[varName] = variablesAfter[varName];
          }
        });
      }
      
      if (result.success) {
        logger.info(`SQL query executed successfully. Rows: ${result.rowCount}`);
        
        if (this.isTestMode) {
          const settersInfo = Object.keys(variablesSet).length > 0
            ? `\n📝 Variáveis definidas: ${Object.entries(variablesSet).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')}`
            : '';
          
          const rowInfo = result.rowCount !== undefined 
            ? ` (${result.rowCount} linha${result.rowCount !== 1 ? 's' : ''})`
            : '';
          
          this.testActions.push({
            type: "sql",
            nodeId: node.id,
            nodeType: "sql",
            description: `💾 SQL ${dbType}: ${truncatedQuery}${rowInfo}${settersInfo}`,
            details: {
              databaseType: dbType,
              query: displayQuery,
              rowCount: result.rowCount,
              success: true,
              variablesSet: Object.keys(variablesSet).length > 0 ? variablesSet : undefined,
              dataPreview: result.data && Array.isArray(result.data) 
                ? result.data.slice(0, 3) // Preview first 3 rows
                : result.data
            },
            timestamp: Date.now()
          });
        }
        
        // Save modified variables back to FlowBuilder
        await this.saveVariablesToFlowBuilder();
      } else {
        logger.error(`SQL query failed: ${result.error}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "sql",
            nodeId: node.id,
            nodeType: "sql",
            description: `❌ SQL ${dbType}: ${truncatedQuery} → Erro: ${result.error || 'Falha na consulta'}`,
            details: {
              databaseType: dbType,
              query: displayQuery,
              success: false,
              error: result.error
            },
            timestamp: Date.now()
          });
        }
      }
      
      await this.continueToNextNode(node.id);
    } catch (error: any) {
      logger.error(`Error executing SQL node: ${error.message}`);
      
      if (this.isTestMode) {
        const { type, database, query = '' } = node.data || {};
        const dbType = type || database || 'SQL';
        const displayQuery = this.replaceVariables(query);
        const truncatedQuery = displayQuery.length > 100 
          ? `${displayQuery.substring(0, 100)}...` 
          : displayQuery;
        
        this.testActions.push({
          type: "sql",
          nodeId: node.id,
          nodeType: "sql",
          description: `❌ Erro ao executar SQL ${dbType}: ${truncatedQuery} → ${error.message || String(error)}`,
          details: {
            databaseType: dbType,
            query: displayQuery,
            success: false,
            error: error.message || String(error)
          },
          timestamp: Date.now()
        });
      }
      
      throw error;
    }
  }

  /**
   * Execute HTTP node
   */
  private async executeHttpNode(node: IHttpNode): Promise<void> {
    try {
      // Capture variables before execution to detect changes
      const variablesBefore = this.isTestMode ? { ...this.context.variables } : {};
      
      // Get node configuration for test display
      const { method = 'GET', url = '', setters = {} } = node.data || {};
      
      // Replace variables in URL for display
      const displayUrl = this.isTestMode ? this.replaceVariables(url) : url;
      
      const result = await HttpNodeExecutor.execute(node, this.context.variables);
      
      // Capture variables after execution
      const variablesAfter = this.isTestMode ? { ...this.context.variables } : {};
      
      // Detect which variables were set by setters
      const variablesSet: Record<string, any> = {};
      if (this.isTestMode && setters) {
        Object.keys(setters).forEach(varName => {
          if (variablesAfter[varName] !== variablesBefore[varName]) {
            variablesSet[varName] = variablesAfter[varName];
          }
        });
      }
      
      if (result.success) {
        logger.info(`HTTP request successful. Status: ${result.status}`);
        
        if (this.isTestMode) {
          const settersInfo = Object.keys(variablesSet).length > 0
            ? `\n📝 Variáveis definidas: ${Object.entries(variablesSet).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')}`
            : '';
          
          this.testActions.push({
            type: "http",
            nodeId: node.id,
            nodeType: "http",
            description: `✅ HTTP ${method} ${displayUrl} → Status: ${result.status}${settersInfo}`,
            details: {
              method,
              url: displayUrl,
              status: result.status,
              success: true,
              variablesSet: Object.keys(variablesSet).length > 0 ? variablesSet : undefined,
              responseData: result.data
            },
            timestamp: Date.now()
          });
        }
        
        // Save modified variables back to FlowBuilder
        await this.saveVariablesToFlowBuilder();
      } else {
        logger.error(`HTTP request failed: ${result.error}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "http",
            nodeId: node.id,
            nodeType: "http",
            description: `❌ HTTP ${method} ${displayUrl} → Erro: ${result.error || 'Falha na requisição'}${result.status ? ` (Status: ${result.status})` : ''}`,
            details: {
              method,
              url: displayUrl,
              status: result.status,
              success: false,
              error: result.error
            },
            timestamp: Date.now()
          });
        }
      }
      
      await this.continueToNextNode(node.id);
    } catch (error: any) {
      logger.error(`Error executing HTTP node: ${error.message}`);
      
      if (this.isTestMode) {
        const { method = 'GET', url = '' } = node.data || {};
        const displayUrl = this.replaceVariables(url);
        
        this.testActions.push({
          type: "http",
          nodeId: node.id,
          nodeType: "http",
          description: `❌ Erro ao executar HTTP ${method} ${displayUrl}: ${error.message || String(error)}`,
          details: {
            method,
            url: displayUrl,
            success: false,
            error: error.message || String(error)
          },
          timestamp: Date.now()
        });
      }
      
      throw error;
    }
  }

  /**
   * Execute AGENDAMENTO node
   */
  private async executeAgendamentoNode(node: IAgendamentoNode): Promise<void> {
    try {
      // Capture variables before execution to detect changes
      const variablesBefore = this.isTestMode ? { ...this.context.variables } : {};
      
      // Get node configuration for test display
      const { operation = '', apiUrl = '', endpoint = '', setters = {} } = node.data || {};
      
      // Get operation label for display
      const operationLabels: Record<string, string> = {
        'listar_agendamentos': 'Listar Agendamentos',
        'criar_agendamento': 'Criar Agendamento',
        'verificar_disponibilidade': 'Verificar Disponibilidade',
        'listar_dias_disponiveis': 'Listar Dias Disponíveis',
        'listar_servicos': 'Listar Serviços',
        'listar_profissionais': 'Listar Profissionais',
        'cancelar_agendamento': 'Cancelar Agendamento',
        'listar_clientes': 'Listar Clientes',
        'obter_cliente': 'Obter Cliente',
        'criar_cliente': 'Criar Cliente',
        'atualizar_cliente': 'Atualizar Cliente',
        'excluir_cliente': 'Excluir Cliente',
        'gerar_link_pagamento': 'Gerar Link Pagamento',
        'verificar_status_pagamento': 'Verificar Status Pagamento'
      };
      
      const operationLabel = operationLabels[operation] || operation || 'Agendamento';
      const displayEndpoint = endpoint || apiUrl || 'N/A';
      const truncatedEndpoint = displayEndpoint.length > 50 
        ? `${displayEndpoint.substring(0, 50)}...` 
        : displayEndpoint;
      
      const result = await AgendamentoNodeExecutor.execute(node, this.context.variables);
      
      // Capture variables after execution
      const variablesAfter = this.isTestMode ? { ...this.context.variables } : {};
      
      // Detect which variables were set by setters
      const variablesSet: Record<string, any> = {};
      if (this.isTestMode && setters) {
        Object.keys(setters).forEach(varName => {
          if (variablesAfter[varName] !== variablesBefore[varName]) {
            variablesSet[varName] = variablesAfter[varName];
          }
        });
      }
      
      if (result.success) {
        logger.info(`Agendamento request successful. Status: ${result.status}`);
        
        if (this.isTestMode) {
          const settersInfo = Object.keys(variablesSet).length > 0
            ? `\n📝 Variáveis definidas: ${Object.entries(variablesSet).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')}`
            : '';
          
          this.testActions.push({
            type: "agendamento",
            nodeId: node.id,
            nodeType: "agendamento",
            description: `📅 ${operationLabel} → Status: ${result.status}${settersInfo}`,
            details: {
              operation,
              operationLabel,
              endpoint: displayEndpoint,
              status: result.status,
              success: true,
              variablesSet: Object.keys(variablesSet).length > 0 ? variablesSet : undefined,
              responseData: result.data
            },
            timestamp: Date.now()
          });
        }
        
        // Save modified variables back to FlowBuilder
        await this.saveVariablesToFlowBuilder();
      } else {
        logger.error(`Agendamento request failed: ${result.error}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "agendamento",
            nodeId: node.id,
            nodeType: "agendamento",
            description: `❌ ${operationLabel} → Erro: ${result.error || 'Falha na requisição'}${result.status ? ` (Status: ${result.status})` : ''}`,
            details: {
              operation,
              operationLabel,
              endpoint: displayEndpoint,
              status: result.status,
              success: false,
              error: result.error
            },
            timestamp: Date.now()
          });
        }
      }
      
      await this.continueToNextNode(node.id);
    } catch (error: any) {
      logger.error(`Error executing Agendamento node: ${error.message}`);
      
      if (this.isTestMode) {
        const { operation = '', endpoint = '', apiUrl = '' } = node.data || {};
        const operationLabels: Record<string, string> = {
          'listar_agendamentos': 'Listar Agendamentos',
          'criar_agendamento': 'Criar Agendamento',
          'verificar_disponibilidade': 'Verificar Disponibilidade',
          'listar_dias_disponiveis': 'Listar Dias Disponíveis',
          'listar_servicos': 'Listar Serviços',
          'listar_profissionais': 'Listar Profissionais',
          'cancelar_agendamento': 'Cancelar Agendamento',
          'listar_clientes': 'Listar Clientes',
          'obter_cliente': 'Obter Cliente',
          'criar_cliente': 'Criar Cliente',
          'atualizar_cliente': 'Atualizar Cliente',
          'excluir_cliente': 'Excluir Cliente',
          'gerar_link_pagamento': 'Gerar Link Pagamento',
          'verificar_status_pagamento': 'Verificar Status Pagamento'
        };
        const operationLabel = operationLabels[operation] || operation || 'Agendamento';
        const displayEndpoint = endpoint || apiUrl || 'N/A';
        
        this.testActions.push({
          type: "agendamento",
          nodeId: node.id,
          nodeType: "agendamento",
          description: `❌ Erro ao executar ${operationLabel}: ${error.message || String(error)}`,
          details: {
            operation,
            operationLabel,
            endpoint: displayEndpoint,
            success: false,
            error: error.message || String(error)
          },
          timestamp: Date.now()
        });
      }
      
      throw error;
    }
  }

  /**
   * Execute GRUPO node
   */
  private async executeGrupoNode(node: IGrupoNode): Promise<void> {
    try {
      // Capture variables before execution to detect changes
      const variablesBefore = this.isTestMode ? { ...this.context.variables } : {};
      
      // Get node configuration for test display
      const { operation = '', apiUrl = '', endpoint = '', setters = {} } = node.data || {};
      
      // Get operation label for display
      const operationLabels: Record<string, string> = {
        'criar_grupo': 'Criar Grupo',
        'listar_grupos': 'Listar Grupos',
        'obter_grupo': 'Obter Grupo',
        'obter_membros': 'Obter Membros',
        'adicionar_membros': 'Adicionar Membros',
        'remover_membros': 'Remover Membros',
        'promover_admin': 'Promover Admin',
        'rebaixar_admin': 'Rebaixar Admin',
        'atualizar_nome': 'Atualizar Nome',
        'atualizar_descricao': 'Atualizar Descrição',
        'obter_codigo_convite': 'Obter Código de Convite',
        'revogar_codigo_convite': 'Revogar Código de Convite',
        'sair_grupo': 'Sair do Grupo',
        'buscar_por_convite': 'Buscar por Convite'
      };
      
      const operationLabel = operationLabels[operation] || operation || 'Grupo';
      const displayEndpoint = endpoint || apiUrl || 'N/A';
      const truncatedEndpoint = displayEndpoint.length > 50 
        ? `${displayEndpoint.substring(0, 50)}...` 
        : displayEndpoint;
      
      const result = await GrupoNodeExecutor.execute(node, this.context.variables);
      
      // Capture variables after execution
      const variablesAfter = this.isTestMode ? { ...this.context.variables } : {};
      
      // Detect which variables were set by setters
      const variablesSet: Record<string, any> = {};
      if (this.isTestMode && setters) {
        Object.keys(setters).forEach(varName => {
          if (variablesAfter[varName] !== variablesBefore[varName]) {
            variablesSet[varName] = variablesAfter[varName];
          }
        });
      }
      
      if (result.success) {
        logger.info(`Grupo request successful. Status: ${result.status}`);
        
        if (this.isTestMode) {
          const settersInfo = Object.keys(variablesSet).length > 0
            ? `\n📝 Variáveis definidas: ${Object.entries(variablesSet).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')}`
            : '';
          
          this.testActions.push({
            type: "grupo",
            nodeId: node.id,
            nodeType: "grupo",
            description: `👥 ${operationLabel} → Status: ${result.status}${settersInfo}`,
            details: {
              operation,
              operationLabel,
              endpoint: displayEndpoint,
              status: result.status,
              success: true,
              variablesSet: Object.keys(variablesSet).length > 0 ? variablesSet : undefined,
              responseData: result.data
            },
            timestamp: Date.now()
          });
        }
        
        // Save modified variables back to FlowBuilder
        await this.saveVariablesToFlowBuilder();
      } else {
        logger.error(`Grupo request failed: ${result.error}`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "grupo",
            nodeId: node.id,
            nodeType: "grupo",
            description: `❌ ${operationLabel} → Erro: ${result.error || 'Falha na requisição'}${result.status ? ` (Status: ${result.status})` : ''}`,
            details: {
              operation,
              operationLabel,
              endpoint: displayEndpoint,
              status: result.status,
              success: false,
              error: result.error
            },
            timestamp: Date.now()
          });
        }
      }
      
      await this.continueToNextNode(node.id);
    } catch (error: any) {
      logger.error(`Error executing Grupo node: ${error.message}`);
      
      if (this.isTestMode) {
        const { operation = '', endpoint = '', apiUrl = '' } = node.data || {};
        const operationLabels: Record<string, string> = {
          'criar_grupo': 'Criar Grupo',
          'listar_grupos': 'Listar Grupos',
          'obter_grupo': 'Obter Grupo',
          'obter_membros': 'Obter Membros',
          'adicionar_membros': 'Adicionar Membros',
          'remover_membros': 'Remover Membros',
          'promover_admin': 'Promover Admin',
          'rebaixar_admin': 'Rebaixar Admin',
          'atualizar_nome': 'Atualizar Nome',
          'atualizar_descricao': 'Atualizar Descrição',
          'obter_codigo_convite': 'Obter Código de Convite',
          'revogar_codigo_convite': 'Revogar Código de Convite',
          'sair_grupo': 'Sair do Grupo',
          'buscar_por_convite': 'Buscar por Convite'
        };
        const operationLabel = operationLabels[operation] || operation || 'Grupo';
        const displayEndpoint = endpoint || apiUrl || 'N/A';
        
        this.testActions.push({
          type: "grupo",
          nodeId: node.id,
          nodeType: "grupo",
          description: `❌ Erro ao executar ${operationLabel}: ${error.message || String(error)}`,
          details: {
            operation,
            operationLabel,
            endpoint: displayEndpoint,
            success: false,
            error: error.message || String(error)
          },
          timestamp: Date.now()
        });
      }
      
      throw error;
    }
  }

  /**
   * Execute CARTEIRA node
   */
  private async executeCarteiraNode(node: ICarteiraNode): Promise<void> {
    logger.info(`[CARTEIRA] Executando nó carteira ${node.id}`);
    
    const result = await CarteiraNodeExecutor.execute(
      node,
      this.context.contact.id,
      this.context.companyId,
      this.connections,
      this.nodes
    );

    if (result.success) {
      const handle = result.nextNodeHandle || "fallback";
      logger.info(`[CARTEIRA] Continuando para próximo nó com handle: ${handle}`);
      await this.continueToNextNode(node.id, handle);
    } else {
      logger.error(`[CARTEIRA] Erro ao executar nó carteira: ${result.error}`);
      // Em caso de erro, tentar usar fallback
      await this.continueToNextNode(node.id, "fallback");
    }
  }

  /**
   * Execute IA Agent node
   */
  private async executeIAAgentNode(node: IIAAgentNode): Promise<void> {
    try {
      // Get node configuration for test display
      const { model: rawModel = '', provider: rawProvider = '', modelName = '', enableMemory = false, systemPrompt = '' } = node.data || {};
      const model = rawModel || rawProvider;
      const agentName = (node.data as any)?.label || 'Agente IA';
      const isAutonomous = node.data.autonomousConfig?.enabled === true;
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "iaAgent",
          nodeId: node.id,
          nodeType: "iaAgent",
          description: `🤖 Executando ${agentName} (${model}/${modelName})${enableMemory ? ' com memória' : ''}${isAutonomous ? ' [MODO AUTÔNOMO]' : ''}`,
          details: {
            agentName,
            model,
            modelName,
            enableMemory,
            isAutonomous,
            systemPromptPreview: systemPrompt ? (systemPrompt.length > 100 ? `${systemPrompt.substring(0, 100)}...` : systemPrompt) : undefined
          },
          timestamp: Date.now()
        });
      }
      
      // Gerar conversationId para memória baseado no tipo de memória configurado
      // memoryType: 'ticket' = memória por conversa (padrão), 'contact' = memória por cliente
      const memoryType = node.data?.memoryType || 'ticket'; // Default: ticket (comportamento atual)
      let conversationId: string;
      
      logger.info(`[IA Agent ${node.id}] Configuração de memória: enableMemory=${node.data?.enableMemory}, memoryType=${memoryType}`);
      logger.info(`[IA Agent ${node.id}] Context debug: ticket.id=${this.context.ticket?.id}, contact.id=${this.context.contact?.id}, contact=${JSON.stringify(this.context.contact)}`);
      
      if (memoryType === 'contact') {
        // Memória por cliente: persiste entre tickets do mesmo contato
        if (!this.context.contact || !this.context.contact.id) {
          logger.error(`[IA Agent ${node.id}] ERRO: contact ou contact.id não está disponível para memória por cliente. Usando memória por ticket como fallback.`);
          conversationId = `ticket-${this.context.ticket.id}-node-${node.id}`;
        } else {
          conversationId = `contact-${this.context.contact.id}-node-${node.id}`;
          logger.info(`[IA Agent ${node.id}] conversationId gerado (por cliente): ${conversationId} (contactId: ${this.context.contact.id}, nodeId: ${node.id})`);
        }
      } else {
        // Memória por ticket: padrão, persiste apenas durante o ticket aberto
        conversationId = `ticket-${this.context.ticket.id}-node-${node.id}`;
        logger.info(`[IA Agent ${node.id}] conversationId gerado (por conversa): ${conversationId} (ticketId: ${this.context.ticket.id}, nodeId: ${node.id})`);
      }
      
      // Passar conversationId, flowId e companyId para suporte a memória
      const result = await IAAgentNodeExecutor.execute(
        node, 
        this.context.variables,
        [], // conversationHistory (legado, não usado mais)
        conversationId,
        this.context.flowId,
        this.context.companyId
      );
      
      logger.info(`[IA Agent ${node.id}] Execution result: success=${result.success}, type=${result.type}, hasResponse=${!!result.response}, responseLength=${result.response?.length || 0}, displayResponse=${node.data?.displayResponse}`);
      
      // Verificar se a execução foi bem-sucedida
      if (result.success) {
        // ========== MODO AUTÔNOMO ==========
        if (isAutonomous && result.type) {
          logger.info(`[IA Agent ${node.id}] Modo autonomo - tipo de resultado: ${result.type}`);
          
          // Verificar sendMode do TTS para modo autônomo
          // Se o node não tem ttsConfig, fazer fallback para config da empresa
          let ttsEnabledAuto = node.data?.ttsConfig?.enabled === true;
          let ttsSendModeAuto = node.data?.ttsConfig?.sendMode || 'audio_and_text';
          let ttsConfigSourceAuto = 'node';
          
          // Se o node não tem ttsConfig, verificar config da empresa (para modo teste)
          if (this.isTestMode && !node.data?.ttsConfig?.enabled) {
            try {
              const company = await Company.findByPk(this.context.companyId);
              if (company?.ttsProvider && company.ttsProvider !== 'disabled') {
                ttsEnabledAuto = true;
                ttsSendModeAuto = (company.ttsConfig as any)?.sendMode || 'audio_and_text';
                ttsConfigSourceAuto = 'company';
                logger.info(`[IA Agent ${node.id}] Using company TTS config: provider=${company.ttsProvider}`);
              }
            } catch (err: any) {
              logger.warn(`[IA Agent ${node.id}] Failed to fetch company TTS config: ${err.message}`);
            }
          }
          
          const shouldSuppressTextAuto = ttsEnabledAuto && ttsSendModeAuto === 'audio_only';
          
          logger.info(`[IA Agent ${node.id}] TTS Config Check (autonomous): enabled=${ttsEnabledAuto}, sendMode=${ttsSendModeAuto}, source=${ttsConfigSourceAuto}, isTestMode=${this.isTestMode}`);
          
          // Set TTS config for test mode (so sendMessage can generate audio)
          if (this.isTestMode && ttsEnabledAuto && ttsSendModeAuto !== 'text_only') {
            if (ttsConfigSourceAuto === 'node') {
              this.currentNodeTTSConfig = {
                enabled: true,
                provider: node.data?.ttsConfig?.provider,
                voice: node.data?.ttsConfig?.voice,
                apiKey: node.data?.ttsConfig?.apiKey,
                azureRegion: node.data?.ttsConfig?.azureRegion,
                format: node.data?.ttsConfig?.format,
                speed: node.data?.ttsConfig?.speed,
                expressiveness: node.data?.ttsConfig?.expressiveness,
                sentenceSilence: node.data?.ttsConfig?.sentenceSilence
              };
            } else {
              // Usar config da empresa (company_default)
              this.currentNodeTTSConfig = {
                enabled: true,
                provider: 'company_default'
              };
            }
            logger.info(`[IA Agent ${node.id}] TTS Config set for test mode: provider=${this.currentNodeTTSConfig.provider}, source=${ttsConfigSourceAuto}`);
          } else {
            this.currentNodeTTSConfig = null;
            logger.info(`[IA Agent ${node.id}] TTS Config NOT set: isTestMode=${this.isTestMode}, ttsEnabled=${ttsEnabledAuto}, sendMode=${ttsSendModeAuto}`);
          }
          
          switch (result.type) {
            case 'response':
              // Resposta normal - enviar mensagem e CONTINUAR NO LOOP (voltar para o próprio node)
              if (result.response) {
                const shouldDisplayResponse = node.data?.displayResponse !== false;
                
                if (shouldDisplayResponse && !shouldSuppressTextAuto) {
                  logger.info(`[IA Agent ${node.id}] Enviando resposta autonoma ao usuario`);
                  await this.sendMessage(result.response);
                } else if (shouldSuppressTextAuto) {
                  logger.info(`[IA Agent ${node.id}] Texto suprimido (sendMode=audio_only)`);
                  // No modo de teste, ainda precisamos gerar o áudio mesmo que o texto seja suprimido
                  if (this.isTestMode && this.currentNodeTTSConfig?.enabled) {
                    logger.info(`[IA Agent ${node.id}] Gerando audio TTS no modo de teste (audio_only)`);
                    await this.sendMessage(result.response); // sendMessage vai gerar o áudio
                  }
                }
                
                if (this.isTestMode) {
                  const responsePreview = result.response.length > 150 
                    ? `${result.response.substring(0, 150)}...` 
                    : result.response;
                  
                  this.testActions.push({
                    type: "iaAgent",
                    nodeId: node.id,
                    nodeType: "iaAgent",
                    description: `${agentName} respondeu (autonomo - loop ativo): ${responsePreview}`,
                    details: {
                      agentName,
                      model,
                      modelName,
                      response: result.response,
                      responseLength: result.response.length,
                      success: true,
                      autonomous: true,
                      loopActive: true
                    },
                    timestamp: Date.now()
                  });
                }
              }
              
              // LOOP INTERNO: Aguardar próxima mensagem do usuário e voltar para este mesmo node
              // O fluxo NÃO continua para o próximo node - fica em loop no agente
              logger.info(`[IA Agent ${node.id}] Modo autônomo: LOOP ATIVO - aguardando próxima mensagem do usuário`);
              
              // Marcar que o fluxo está em loop autônomo (para quando receber próxima mensagem)
              this.context.variables._autonomousLoopNodeId = node.id;
              this.context.variables._autonomousLoopActive = true;
              
              // CORREÇÃO: Definir estado de pausa para o modo de teste
              // Isso permite que o frontend habilite o input para o usuário continuar a conversa
              if (this.isTestMode) {
                this.testPausedState = {
                  currentNodeId: node.id,
                  variableName: 'message',
                  waitingForInput: true
                };
                logger.info(`[IA Agent ${node.id}] Modo de teste: definido testPausedState para aguardar input do usuário`);
              }
              
              return; // Importante: retornar aqui para não continuar o fluxo
              
            case 'fallback':
              // Fallback - acionar saída de fallback
              logger.info(`[IA Agent ${node.id}] Modo autônomo: FALLBACK acionado - motivo: ${result.reason}`);
              
              if (this.isTestMode) {
                this.testActions.push({
                  type: "iaAgent",
                  nodeId: node.id,
                  nodeType: "iaAgent",
                  description: `🔀 ${agentName} acionou FALLBACK (${result.reason})`,
                  details: {
                    agentName,
                    model,
                    modelName,
                    reason: result.reason,
                    summary: result.summary,
                    success: true,
                    autonomous: true,
                    fallback: true
                  },
                  timestamp: Date.now()
                });
              }
              
              // Salvar resumo nas variáveis (se disponível)
              if (result.summary) {
                this.context.variables.conversationSummary = result.summary;
                this.context.variables.lastUserMessage = result.userMessage || '';
              }
              
              // Continuar para o handle "fallback"
              logger.info(`[IA Agent ${node.id}] Continuando para handle: fallback`);
              await this.continueToNextNode(node.id, 'fallback');
              return;
              
            case 'end':
              // Encerrar fluxo
              logger.info(`[IA Agent ${node.id}] Modo autônomo: encerrando fluxo - motivo: ${result.reason}`);
              
              if (this.isTestMode) {
                this.testActions.push({
                  type: "iaAgent",
                  nodeId: node.id,
                  nodeType: "iaAgent",
                  description: `🛑 ${agentName} encerrou o fluxo (${result.reason})`,
                  details: {
                    agentName,
                    model,
                    modelName,
                    reason: result.reason,
                    success: true,
                    autonomous: true,
                    endFlow: true
                  },
                  timestamp: Date.now()
                });
              }
              
              // Não continuar - fluxo encerrado
              return;
              
            case 'transfer':
              // Transferir para atendente
              logger.info(`[IA Agent ${node.id}] Modo autônomo: transferindo para atendente - motivo: ${result.transferReason}`);
              
              if (this.isTestMode) {
                this.testActions.push({
                  type: "iaAgent",
                  nodeId: node.id,
                  nodeType: "iaAgent",
                  description: `👤 ${agentName} solicitou transferência (${result.transferReason})`,
                  details: {
                    agentName,
                    model,
                    modelName,
                    transferReason: result.transferReason,
                    success: true,
                    autonomous: true,
                    transfer: true
                  },
                  timestamp: Date.now()
                });
              }
              
              // Enviar mensagem informando transferência
              await this.sendMessage(result.transferReason || 'Transferindo para um atendente humano...');
              
              // Continuar para próximo node (que deve ser um node de transferência)
              await this.continueToNextNode(node.id);
              return;
              
            default:
              logger.warn(`[IA Agent ${node.id}] Tipo de resultado desconhecido: ${result.type}`);
              break;
          }
        }
        
        // ========== MODO NORMAL ==========
        // Verificar se deve exibir a resposta como mensagem
        // Se displayResponse for undefined, assume true (compatibilidade com nodes antigos)
        const shouldDisplayResponse = node.data?.displayResponse !== false;
        
        // Verificar sendMode do TTS: audio_only suprime o texto
        // Se o node não tem ttsConfig, fazer fallback para config da empresa
        let ttsSendMode = node.data?.ttsConfig?.sendMode || 'audio_and_text';
        let ttsEnabled = node.data?.ttsConfig?.enabled === true;
        let ttsConfigSource = 'node';
        
        // Se o node não tem ttsConfig, verificar config da empresa (para modo teste)
        if (this.isTestMode && !node.data?.ttsConfig?.enabled) {
          try {
            const company = await Company.findByPk(this.context.companyId);
            if (company?.ttsProvider && company.ttsProvider !== 'disabled') {
              ttsEnabled = true;
              ttsSendMode = (company.ttsConfig as any)?.sendMode || 'audio_and_text';
              ttsConfigSource = 'company';
              logger.info(`[IA Agent ${node.id}] Using company TTS config (normal): provider=${company.ttsProvider}`);
            }
          } catch (err: any) {
            logger.warn(`[IA Agent ${node.id}] Failed to fetch company TTS config (normal): ${err.message}`);
          }
        }
        
        const shouldSuppressText = ttsEnabled && ttsSendMode === 'audio_only';
        
        logger.info(`[IA Agent ${node.id}] shouldDisplayResponse=${shouldDisplayResponse}, ttsEnabled=${ttsEnabled}, ttsSendMode=${ttsSendMode}, shouldSuppressText=${shouldSuppressText}`);
        logger.info(`[IA Agent ${node.id}] TTS Config Check (normal): enabled=${ttsEnabled}, sendMode=${ttsSendMode}, source=${ttsConfigSource}, isTestMode=${this.isTestMode}`);
        
        // Set TTS config for test mode (so sendMessage can generate audio)
        if (this.isTestMode && ttsEnabled && ttsSendMode !== 'text_only') {
          if (ttsConfigSource === 'node') {
            this.currentNodeTTSConfig = {
              enabled: true,
              provider: node.data?.ttsConfig?.provider,
              voice: node.data?.ttsConfig?.voice,
              apiKey: node.data?.ttsConfig?.apiKey,
              azureRegion: node.data?.ttsConfig?.azureRegion,
              format: node.data?.ttsConfig?.format,
              speed: node.data?.ttsConfig?.speed,
              expressiveness: node.data?.ttsConfig?.expressiveness,
              sentenceSilence: node.data?.ttsConfig?.sentenceSilence
            };
          } else {
            // Usar config da empresa (company_default)
            this.currentNodeTTSConfig = {
              enabled: true,
              provider: 'company_default'
            };
          }
          logger.info(`[IA Agent ${node.id}] TTS Config set for test mode (normal): provider=${this.currentNodeTTSConfig.provider}, source=${ttsConfigSource}`);
        } else {
          this.currentNodeTTSConfig = null;
          logger.info(`[IA Agent ${node.id}] TTS Config NOT set (normal): isTestMode=${this.isTestMode}, ttsEnabled=${ttsEnabled}, sendMode=${ttsSendMode}`);
        }
        
        if (shouldDisplayResponse && result.response && !shouldSuppressText) {
          logger.info(`[IA Agent ${node.id}] Sending message to user`);
          await this.sendMessage(result.response);
          logger.info(`IA Agent responded successfully and message sent to user`);
        } else if (shouldSuppressText && result.response) {
          logger.info(`IA Agent responded successfully, text suppressed (sendMode=audio_only)`);
          // No modo de teste, ainda precisamos gerar o áudio mesmo que o texto seja suprimido
          if (this.isTestMode && this.currentNodeTTSConfig?.enabled) {
            logger.info(`[IA Agent ${node.id}] Gerando audio TTS no modo de teste (audio_only)`);
            await this.sendMessage(result.response); // sendMessage vai gerar o áudio
          }
        } else if (!shouldDisplayResponse) {
          logger.info(`IA Agent responded successfully, response saved to variables only (displayResponse=false)`);
        } else {
          logger.warn(`IA Agent succeeded but response is empty or undefined`);
        }
        
        // Clear TTS config after sending
        this.currentNodeTTSConfig = null;
        
        if (this.isTestMode) {
          const responsePreview = result.response && result.response.length > 150 
            ? `${result.response.substring(0, 150)}...` 
            : (result.response || 'Sem resposta');
          
          this.testActions.push({
            type: "iaAgent",
            nodeId: node.id,
            nodeType: "iaAgent",
            description: `✅ ${agentName} respondeu: ${responsePreview}`,
            details: {
              agentName,
              model,
              modelName,
              response: result.response || '',
              responseLength: result.response?.length || 0,
              success: true,
              displayResponse: shouldDisplayResponse
            },
            timestamp: Date.now()
          });
        }
        
        // Continue to next node after successful execution (ALWAYS, regardless of displayResponse)
        logger.info(`[IA Agent ${node.id}] Completed successfully. displayResponse=${shouldDisplayResponse}, continuing to next node...`);
        try {
          await this.continueToNextNode(node.id);
          logger.info(`[IA Agent ${node.id}] Successfully continued to next node`);
        } catch (continueError: any) {
          logger.error(`[IA Agent ${node.id}] Error continuing to next node: ${continueError.message}`);
          logger.error(`[IA Agent ${node.id}] Error stack:`, continueError.stack);
          throw continueError; // Re-throw to be caught by outer catch
        }
      } else {
        logger.error(`IA Agent failed: ${result.error}`);
        
        // ========== TRATAMENTO DE RATE LIMIT ==========
        if (result.isRateLimit) {
          logger.error(`[IA Agent ${node.id}] ⚠️ RATE LIMIT ATINGIDO`);
          
          const waitTimeMsg = result.waitTime 
            ? ` Tente novamente em ${result.waitTime} segundos.` 
            : '';
          
          const friendlyMessage = `Estamos com um alto volume de atendimentos no momento. Por favor, aguarde alguns instantes e tente novamente.${waitTimeMsg}`;
          
          if (this.isTestMode) {
            this.testActions.push({
              type: "iaAgent",
              nodeId: node.id,
              nodeType: "iaAgent",
              description: `⚠️ ${agentName} - Rate Limit Atingido`,
              details: {
                agentName,
                model,
                modelName,
                success: false,
                error: 'RATE_LIMIT_EXCEEDED',
                waitTime: result.waitTime,
                friendlyMessage
              },
              timestamp: Date.now()
            });
          }
          
          // Enviar mensagem amigável ao usuário
          await this.sendMessage(friendlyMessage);
          
          // NÃO continuar para próximo node - finalizar fluxo
          logger.info(`[IA Agent ${node.id}] Fluxo finalizado devido a rate limit`);
          return;
        }
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "iaAgent",
            nodeId: node.id,
            nodeType: "iaAgent",
            description: `❌ ${agentName} falhou: ${result.error || 'Erro desconhecido'}`,
            details: {
              agentName,
              model,
              modelName,
              success: false,
              error: result.error
            },
            timestamp: Date.now()
          });
        }
        
        // Send error message to user so they know what happened
        const errorMessage = result.error || "Ocorreu um erro ao processar sua solicitação com o agente IA.";
        await this.sendMessage(`Desculpe, ${errorMessage}`);
        
        // Continue to next node even on error (unless configured otherwise)
        logger.info(`IA Agent node ${node.id} failed, but continuing to next node`);
        await this.continueToNextNode(node.id);
      }
    } catch (error: any) {
      logger.error(`Error executing IA Agent node ${node.id}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Execute CLASSIFIER node
   */
  private async executeClassifierNode(node: IClassifierNode): Promise<void> {
    try {
      const { model: rawModel, provider: rawProvider, modelName, systemPrompt } = node.data;
      const model = (rawModel || rawProvider) as string;
      const classifierName = (node.data as any)?.label || 'Classificador';
      
      logger.info(`Executing Classifier node ${node.id} (${model}/${modelName})`);

      if (this.isTestMode) {
        this.testActions.push({
          type: "classifier",
          nodeId: node.id,
          nodeType: "classifier",
          description: `🔀 Executando ${classifierName}...`,
          details: {
            classifierName,
            model,
            modelName,
            systemPrompt: systemPrompt?.substring(0, 100) || '',
            outputsCount: node.data.outputs?.length || 0
          },
          timestamp: Date.now()
        });
      }

      // Execute classifier
      // Preparar nodeInput com resumo se disponível
      const nodeInput = this.context.variables.conversationSummary 
        ? { 
            conversationSummary: this.context.variables.conversationSummary,
            message: this.context.variables.message || this.context.variables.lastUserMessage
          }
        : undefined;
      
      const result = await ClassifierNodeExecutor.execute(
        node,
        this.context.variables,
        nodeInput
      );

      if (result.success && result.selectedOutput) {
        logger.info(`[Classifier ${node.id}] Classificação bem-sucedida. Saída selecionada: ${result.selectedOutput}`);
        
        if (this.isTestMode) {
          const selectedOutputData = node.data.outputs?.find(o => o.id === result.selectedOutput);
          const outputLabel = selectedOutputData?.label || result.selectedOutput;
          const outputValue = selectedOutputData?.value || '';
          
          this.testActions.push({
            type: "classifier",
            nodeId: node.id,
            nodeType: "classifier",
            description: `✅ ${classifierName} classificou como: ${outputLabel} (${outputValue})`,
            details: {
              classifierName,
              model,
              modelName,
              selectedOutput: result.selectedOutput,
              selectedLabel: outputLabel,
              selectedValue: outputValue,
              matchType: result.outputs?.matchType || 'unknown',
              classification: result.outputs?.classification || '',
              success: true
            },
            timestamp: Date.now()
          });
        }

        // Salvar resultado da classificação em variáveis (opcional)
        if (result.outputs) {
          this.context.variables.classification = result.outputs.classification || '';
          this.context.variables.selectedOutput = result.outputs.selectedOutput || '';
          this.context.variables.selectedLabel = result.outputs.selectedLabel || '';
        }

        // Continuar para o node conectado ao handle da saída selecionada
        // O selectedOutput é o ID da saída, que corresponde ao sourceHandle da conexão
        logger.info(`[Classifier ${node.id}] Continuando para handle: ${result.selectedOutput}`);
        await this.continueToNextNode(node.id, result.selectedOutput);
      } else {
        // ========== TRATAMENTO DE FALHA DO CLASSIFICADOR ==========
        logger.error(`[Classifier ${node.id}] Classificação falhou: ${result.error || 'Erro desconhecido'}`);
        
        // Verificar se é erro de rate limit
        const isRateLimit = result.error === 'RATE_LIMIT_EXCEEDED';
        
        if (isRateLimit) {
          logger.warn(`[Classifier ${node.id}] 🚨 RATE LIMIT detectado - Não enviando mensagem de erro técnico`);
          
          if (this.isTestMode) {
            this.testActions.push({
              type: "classifier",
              nodeId: node.id,
              nodeType: "classifier",
              description: `⚠️ ${classifierName} atingiu limite de requisições (rate limit)`,
              details: {
                classifierName,
                model,
                modelName,
                success: false,
                error: 'Rate limit exceeded',
                waitTime: result.outputs?.waitTime
              },
              timestamp: Date.now()
            });
          }
          
          // Enviar mensagem amigável ao usuário
          await this.sendMessage(
            "Estamos com um alto volume de atendimentos no momento. " +
            "Por favor, aguarde alguns instantes ou fale com um de nossos atendentes. 😊"
          );
          
          // NÃO continuar para primeira saída (evita loop)
          // Finalizar fluxo ou transferir para humano
          logger.info(`[Classifier ${node.id}] Finalizando fluxo devido a rate limit`);
          return; // Para a execução do fluxo
          
        } else {
          // Outros erros: comportamento normal
          if (this.isTestMode) {
            this.testActions.push({
              type: "classifier",
              nodeId: node.id,
              nodeType: "classifier",
              description: `❌ ${classifierName} falhou: ${result.error || 'Erro desconhecido'}`,
              details: {
                classifierName,
                model,
                modelName,
                success: false,
                error: result.error
              },
              timestamp: Date.now()
            });
          }

          // Enviar mensagem de erro ao usuário
          const errorMessage = result.error || "Ocorreu um erro ao processar a classificação.";
          await this.sendMessage(`Desculpe, ${errorMessage}`);
          
          // Tentar continuar para a primeira saída disponível como fallback
          if (node.data.outputs && node.data.outputs.length > 0) {
            logger.warn(`[Classifier ${node.id}] Usando primeira saída como fallback`);
            await this.continueToNextNode(node.id, node.data.outputs[0].id);
          } else {
            // Se não houver saídas, continuar sem handle específico
            logger.warn(`[Classifier ${node.id}] Nenhuma saída disponível, continuando sem handle específico`);
            await this.continueToNextNode(node.id);
          }
        }
      }
    } catch (error: any) {
      logger.error(`Error executing Classifier node ${node.id}: ${error.message}`);
      
      if (this.isTestMode) {
        const { model = '', modelName = '' } = node.data || {};
        const agentName = (node.data as any)?.label || 'Agente IA';
        
        this.testActions.push({
          type: "iaAgent",
          nodeId: node.id,
          nodeType: "iaAgent",
          description: `❌ Erro ao executar ${agentName}: ${error.message || String(error)}`,
          details: {
            agentName,
            model,
            modelName,
            success: false,
            error: error.message || String(error)
          },
          timestamp: Date.now()
        });
      }
      
      // Send error message to user
      await this.sendMessage(`Desculpe, ocorreu um erro ao processar sua solicitação: ${error.message || "Erro desconhecido"}`);
      // Continue execution even on error
      await this.continueToNextNode(node.id);
    }
  }

  /**
   * Execute TAG node
   */
  private async executeTagNode(node: ITagNode): Promise<void> {
    const { tagIds, method: rawMethod } = node.data;
    const method = rawMethod || (node.data as any).action || 'add'; // Fallback: nodes antigos usavam 'action' em vez de 'method'
    
    logger.info(`[DEBUG] Executing TAG node - Method: ${method}, TagIds: ${JSON.stringify(tagIds)}`);
    logger.info(`[DEBUG] Contact ID: ${this.context.contact?.id}, Contact: ${JSON.stringify(this.context.contact)}`);
    
    try {
      const ContactTag = (await import("../../models/ContactTag")).default;
      const Tag = (await import("../../models/Tag")).default;
      
      if (method === "add") {
        logger.info(`[DEBUG] Adding ${tagIds.length} tags to contact ${this.context.contact.id}`);
        
        const tagNames: string[] = [];
        
        // Add tags to contact
        for (const tagId of tagIds) {
          logger.info(`[DEBUG] Processing tagId: ${tagId}`);
          
          // Verify tag exists and is a service tag (kanban: 0)
          const tag = await Tag.findOne({
            where: {
              id: tagId,
              companyId: this.context.companyId,
              kanban: 0
            }
          });
          
          if (!tag) {
            logger.warn(`[DEBUG] Tag ${tagId} not found or is not a service tag (kanban: 0)`);
            if (this.isTestMode) {
              tagNames.push(`Tag ${tagId} (não encontrada)`);
            }
            continue;
          }
          
          tagNames.push(tag.name);
          logger.info(`[DEBUG] Tag found: ${JSON.stringify(tag)}`);
          
          if (!this.isTestMode) {
            const [contactTag, created] = await ContactTag.findOrCreate({
              where: {
                contactId: this.context.contact.id,
                tagId
              }
            });
            
            logger.info(`[DEBUG] ContactTag result - Created: ${created}, ContactTag: ${JSON.stringify(contactTag)}`);
          }
        }
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "tag",
            nodeId: node.id,
            nodeType: "tag",
            description: method === "add" 
              ? `🏷️ Tags adicionadas ao contato: ${tagNames.join(", ") || "Nenhuma tag encontrada"}`
              : `🏷️ Tags removidas do contato: ${tagNames.join(", ") || "Nenhuma tag encontrada"}`,
            details: {
              method,
              tagIds,
              tagNames: tagNames.length > 0 ? tagNames : undefined
            },
            timestamp: Date.now()
          });
        }
        
        logger.info(`Added ${tagIds.length} tags to contact ${this.context.contact.id}`);
      } else if (method === "remove") {
        logger.info(`[DEBUG] Removing ${tagIds.length} tags from contact ${this.context.contact.id}`);
        
        const tagNames: string[] = [];
        
        // Get tag names for test mode
        if (this.isTestMode) {
          for (const tagId of tagIds) {
            const tag = await Tag.findOne({
              where: {
                id: tagId,
                companyId: this.context.companyId,
                kanban: 0
              }
            });
            if (tag) {
              tagNames.push(tag.name);
            } else {
              tagNames.push(`Tag ${tagId} (não encontrada)`);
            }
          }
        }
        
        if (!this.isTestMode) {
          // Remove tags from contact
          const destroyResult = await ContactTag.destroy({
            where: {
              contactId: this.context.contact.id,
              tagId: tagIds
            }
          });
          
          logger.info(`[DEBUG] Destroyed ${destroyResult} ContactTag records`);
        }
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "tag",
            nodeId: node.id,
            nodeType: "tag",
            description: `🏷️ Tags removidas do contato: ${tagNames.join(", ") || "Nenhuma tag encontrada"}`,
            details: {
              method,
              tagIds,
              tagNames: tagNames.length > 0 ? tagNames : undefined
            },
            timestamp: Date.now()
          });
        }
        
        logger.info(`Removed ${tagIds.length} tags from contact ${this.context.contact.id}`);
      }
    } catch (error) {
      logger.error(`[DEBUG] Error executing TAG node: ${error}`);
      logger.error(`[DEBUG] Error stack: ${error.stack}`);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "tag",
          nodeId: node.id,
          nodeType: "tag",
          description: `❌ Erro ao executar node de Tag: ${error.message || String(error)}`,
          details: { error: error.message || String(error) },
          timestamp: Date.now()
        });
      }
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute LANE node (Kanban Lane via TicketTag)
   */
  private async executeLaneNode(node: ILaneNode): Promise<void> {
    const { laneId, method: rawMethod } = node.data;
    const method = rawMethod || 'move'; // Fallback: nodes salvos antes do fix não tinham method
    
    logger.info(`[DEBUG] Executing LANE node - Method: ${method}, LaneId: ${laneId}, LaneId Type: ${typeof laneId}`);
    logger.info(`[DEBUG] Current ticket ID: ${this.context.ticket.id}, Current queueId: ${this.context.ticket.queueId}`);
    logger.info(`[DEBUG] Node data: ${JSON.stringify(node.data)}`);
    logger.info(`[DEBUG] Full node: ${JSON.stringify(node)}`);
    
    try {
      const Tag = (await import("../../models/Tag")).default;
      const TicketTag = (await import("../../models/TicketTag")).default;
      
      if (method === "move" && laneId !== "default") {
        logger.info(`[DEBUG] Attempting to move ticket ${this.context.ticket.id} to lane ${laneId}`);
        
        // Verificar se a lane (tag com kanban=1) existe
        const targetLane = await Tag.findOne({
          where: {
            id: laneId,
            companyId: this.context.companyId,
            kanban: 1 // Lane tags have kanban=1
          }
        });
        
        if (!targetLane) {
          logger.error(`[DEBUG] Lane ${laneId} not found for company ${this.context.companyId}`);
          logger.error(`[DEBUG] Available lanes for company:`, await Tag.findAll({
            where: { companyId: this.context.companyId, kanban: 1 },
            attributes: ['id', 'name', 'color']
          }));
          
          if (this.isTestMode) {
            this.testActions.push({
              type: "lane",
              nodeId: node.id,
              nodeType: "lane",
              description: `❌ Erro: Fila/Lane ${laneId} não encontrada`,
              details: { method, laneId, error: "Lane not found" },
              timestamp: Date.now()
            });
          }
        } else {
          logger.info(`[DEBUG] Target lane found: ${targetLane.name} (ID: ${targetLane.id})`);
          
          if (this.isTestMode) {
            this.testActions.push({
              type: "lane",
              nodeId: node.id,
              nodeType: "lane",
              description: `📋 Ticket movido para fila: ${targetLane.name}`,
              details: { method, laneId, laneName: targetLane.name },
              timestamp: Date.now()
            });
          } else {
            // Remove existing lane tags (kanban=1) from ticket
            const existingLaneTags = await TicketTag.findAll({
              where: { ticketId: this.context.ticket.id },
              include: [{
                model: Tag,
                as: 'tag',
                where: { kanban: 1 }
              }]
            });
            
            if (existingLaneTags.length > 0) {
              await TicketTag.destroy({
                where: {
                  ticketId: this.context.ticket.id,
                  tagId: existingLaneTags.map(tt => tt.tagId)
                }
              });
            logger.info(`[DEBUG] Removed ${existingLaneTags.length} existing lane tags from ticket`);
          }
          
            // Add new lane tag
            const [ticketTag, created] = await TicketTag.findOrCreate({
              where: {
                ticketId: this.context.ticket.id,
                tagId: laneId as number
              }
            });
            
            logger.info(`[DEBUG] Lane tag ${created ? 'created' : 'already exists'}: ${JSON.stringify(ticketTag)}`);
            logger.info(`Moved ticket ${this.context.ticket.id} to lane ${targetLane.name} (${laneId})`);
            
            // Emit socket event for ticket update
            const io = getIO();
            io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
              .emit("ticket", {
                action: "update",
                ticket: this.context.ticket
              });
            
            logger.info(`[DEBUG] Socket event emitted for ticket lane update`);
          }
        }
      } else if (method === "move" && laneId === "default") {
        logger.info(`[DEBUG] Moving ticket ${this.context.ticket.id} to default lane (removing all lane tags)`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "lane",
            nodeId: node.id,
            nodeType: "lane",
            description: `📋 Ticket movido para fila padrão (Em aberto)`,
            details: { method, laneId: "default" },
            timestamp: Date.now()
          });
        } else {
          // Remove all lane tags (kanban=1) from ticket for default lane
          const existingLaneTags = await TicketTag.findAll({
            where: { ticketId: this.context.ticket.id },
            include: [{
              model: Tag,
              as: 'tag',
              where: { kanban: 1 }
            }]
          });
          
          if (existingLaneTags.length > 0) {
            await TicketTag.destroy({
              where: {
                ticketId: this.context.ticket.id,
                tagId: existingLaneTags.map(tt => tt.tagId)
              }
            });
            logger.info(`[DEBUG] Removed ${existingLaneTags.length} lane tags for default lane`);
          }
          
          logger.info(`Moved ticket ${this.context.ticket.id} to default lane`);
          
          // Emit socket event
          const io = getIO();
          io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
            .emit("ticket", {
              action: "update",
              ticket: this.context.ticket
            });
        }
      } else {
        logger.info(`[DEBUG] Lane node execution skipped - Method: ${method}, LaneId: ${laneId}`);
      }
    } catch (error) {
      logger.error(`[DEBUG] Error executing LANE node: ${error}`);
      logger.error(`[DEBUG] Error details:`, error);
      if (error.name === 'SequelizeForeignKeyConstraintError') {
        logger.error(`[DEBUG] Foreign key constraint error - invalid tagId: ${laneId}`);
      }
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute TICKET node
   */
  private async executeTicketNode(node: ITicketNode): Promise<void> {
    const { queue, user } = node.data;
    
    try {
      const updateData: any = {};
      const actionDetails: string[] = [];
      
      if (queue) {
        updateData.queueId = queue.id;
        actionDetails.push(`Fila: ${queue.name || queue.id}`);
      }
      
      if (user) {
        updateData.userId = user.id;
        updateData.status = "open"; // Assign ticket when user is set
        actionDetails.push(`Usuário: ${user.name || user.id}`);
      }
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "ticket",
          nodeId: node.id,
          nodeType: "ticket",
          description: `🎫 Ticket atualizado${actionDetails.length > 0 ? `: ${actionDetails.join(", ")}` : ""}`,
          details: { queue, user, updateData },
          timestamp: Date.now()
        });
      } else {
        await this.context.ticket.update(updateData);
        
        logger.info(`Updated ticket ${this.context.ticket.id}`);
        
        // Emit socket event
        const io = getIO();
        io.to(`company-${this.context.companyId}-ticket-${this.context.ticket.id}`)
          .emit("ticket", {
            action: "update",
            ticket: this.context.ticket
          });
      }
    } catch (error) {
      logger.error(`Error executing TICKET node: ${error}`);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "ticket",
          nodeId: node.id,
          nodeType: "ticket",
          description: `❌ Erro ao atualizar ticket: ${error.message || String(error)}`,
          details: { error: error.message || String(error) },
          timestamp: Date.now()
        });
      }
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute RANDOMIZER node
   */
  private async executeRandomizerNode(node: IRandomizerNode): Promise<void> {
    const { percentages } = node.data;
    
    try {
      logger.info(`[RANDOMIZER] Executing randomizer node ${node.id} with percentages:`, percentages);
      
      if (!percentages || percentages.length === 0) {
        logger.warn(`Randomizer node ${node.id} has no percentages, using default path`);
        
        if (this.isTestMode) {
          this.testActions.push({
            type: "randomizer",
            nodeId: node.id,
            nodeType: "randomizer",
            description: `🎲 Randomizador: Sem porcentagens configuradas, usando caminho padrão`,
            details: { error: "No percentages configured" },
            timestamp: Date.now()
          });
        }
        
        await this.continueToNextNode(node.id);
        return;
      }
      
      // Generate random number from 0 to 100 (exclusive of 100)
      // Use Math.random() * 100 to get 0-99.999...
      const random = Math.random() * 100;
      logger.info(`[RANDOMIZER] Generated random number: ${random.toFixed(4)}`);
      logger.info(`[RANDOMIZER] Percentages array:`, percentages);
      
      // Validate percentages sum to 100 (with tolerance)
      const totalPercentage = percentages.reduce((sum, p) => sum + p, 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        logger.warn(`[RANDOMIZER] Percentages sum to ${totalPercentage}%, not 100%. Normalizing...`);
      }
      
      // Find which option to execute based on percentages
      let accumulated = 0;
      let selectedHandle = null;
      let selectedIndex = -1;
      
      for (let i = 0; i < percentages.length; i++) {
        const previousAccumulated = accumulated;
        accumulated += percentages[i];
        logger.info(`[RANDOMIZER] Index ${i}: percentage=${percentages[i]}%, range=[${previousAccumulated.toFixed(2)}, ${accumulated.toFixed(2)}], random=${random.toFixed(4)}, match=${random <= accumulated}`);
        
        // Select this option if random falls within its range
        // For first option: random should be <= first percentage
        // For subsequent options: random should be > previous accumulated AND <= current accumulated
        if (i === 0) {
          // First option: 0 to percentages[0]
          if (random <= accumulated) {
            selectedHandle = `a${i + 1}`; // Frontend uses a1, a2, a3, etc.
            selectedIndex = i;
            logger.info(`[RANDOMIZER] ✅ Selected first option (index ${i}) because random ${random.toFixed(4)} <= ${accumulated.toFixed(2)}`);
            break;
          }
        } else {
          // Subsequent options: previous accumulated < random <= current accumulated
          if (random > previousAccumulated && random <= accumulated) {
            selectedHandle = `a${i + 1}`;
            selectedIndex = i;
            logger.info(`[RANDOMIZER] ✅ Selected option ${i + 1} (index ${i}) because ${previousAccumulated.toFixed(2)} < ${random.toFixed(4)} <= ${accumulated.toFixed(2)}`);
            break;
          }
        }
      }
      
      // Fallback to last option if no match (shouldn't happen if percentages sum to 100)
      if (!selectedHandle) {
        selectedHandle = `a${percentages.length}`;
        selectedIndex = percentages.length - 1;
        logger.warn(`[RANDOMIZER] No handle selected, using fallback: ${selectedHandle} (last option)`);
      }
      
      logger.info(`[RANDOMIZER] Node ${node.id} selected handle "${selectedHandle}" (index ${selectedIndex}) with random: ${random.toFixed(2)}%, accumulated: ${accumulated.toFixed(2)}%`);
      
      // Add test action to show randomizer execution
      if (this.isTestMode) {
        const percentageText = percentages.map((p, idx) => `Divisão ${idx + 1}: ${p}%`).join(', ');
        this.testActions.push({
          type: "randomizer",
          nodeId: node.id,
          nodeType: "randomizer",
          description: `🎲 Randomizador: Número gerado ${random.toFixed(2)}% → Selecionado: Divisão ${selectedIndex + 1} (${percentages[selectedIndex]}%)`,
          details: { 
            random: random.toFixed(2),
            selectedIndex: selectedIndex + 1,
            selectedPercentage: percentages[selectedIndex],
            percentages: percentages,
            handle: selectedHandle
          },
          timestamp: Date.now()
        });
      }
      
      // Continue to the selected path
      await this.continueToNextNode(node.id, selectedHandle);
    } catch (error) {
      logger.error(`[RANDOMIZER] Error executing RANDOMIZER node: ${error}`);
      
      if (this.isTestMode) {
        this.testActions.push({
          type: "randomizer",
          nodeId: node.id,
          nodeType: "randomizer",
          description: `❌ Erro ao executar Randomizador: ${error.message || String(error)}`,
          details: { error: error.message || String(error) },
          timestamp: Date.now()
        });
      }
      
      // Fallback to default path on error
      await this.continueToNextNode(node.id);
    }
  }

  /**
   * Execute CALL FLOW node (SubFlow)
   * Improved implementation with:
   * - Variable mapping (input/output)
   * - Loop detection
   * - Configurable timeout
   * - Error handling
   * - Deep copy of variables
   */
  private async executeCallFlowNode(node: IFlowNode): Promise<void> {
    logger.info(`[CALL FLOW] Executing callFlow node ${node.id}, node.data:`, JSON.stringify(node.data, null, 2));
    
    const { 
      flowId, 
      flowName, 
      variableMappings = [],
      returnMappings = [],
      waitForCompletion = true,
      timeout = 300,
      onTimeout = 'continue',
      onError = 'continue'
    } = node.data;
    
    // Validação: verificar se flowId existe
    if (!flowId) {
      logger.error(`[CALL FLOW] Node ${node.id} has no flowId in data:`, node.data);
      throw new AppError(`CallFlow node ${node.id} is missing flowId`, 400);
    }
    
    try {
      logger.info(`[CALL FLOW] Calling sub-flow "${flowName || 'unnamed'}" (ID: ${flowId}) from node ${node.id}`);
      
      // 1. VALIDATION: Check if flow exists and is active (allow inactive in test mode)
      const whereClause: any = {
        id: flowId,
        companyId: this.context.companyId
      };
      
      // In test mode, allow inactive flows
      if (!this.isTestMode) {
        whereClause.active = true;
      }
      
      const targetFlow = await FlowBuilder.findOne({
        where: whereClause
      });
      
      if (!targetFlow) {
        throw new AppError(`Sub-flow "${flowName}" (ID: ${flowId}) not found${!this.isTestMode ? ' or inactive' : ''}`, 404);
      }
      
      if (!this.isTestMode && !targetFlow.active) {
        throw new AppError(`Sub-flow "${flowName}" (ID: ${flowId}) is inactive`, 400);
      }
      
      // 2. LOOP DETECTION: Check for circular calls
      const currentDepth = this.callStack.length;
      const isCircular = this.callStack.some(call => call.flowId === flowId);
      
      if (isCircular) {
        logger.error(`[CALL FLOW] Circular call detected! Flow ${flowId} already in call stack`);
        throw new AppError(`Circular call detected: Flow "${flowName}" is already being executed in the call chain`, 400);
      }
      
      if (currentDepth >= this.MAX_CALL_DEPTH) {
        logger.error(`[CALL FLOW] Maximum call depth (${this.MAX_CALL_DEPTH}) reached`);
        throw new AppError(`Maximum call depth (${this.MAX_CALL_DEPTH}) reached. Possible infinite loop.`, 400);
      }
      
      // 3. VARIABLE MAPPING: Prepare variables for sub-flow
      const subFlowVariables: Record<string, any> = {};
      
      // Start with deep copy of current variables
      const baseVariables = deepClone(this.context.variables);
      
      // Apply variable mappings (from parent to sub-flow)
      if (variableMappings.length > 0) {
        variableMappings.forEach(mapping => {
          const sourceValue = baseVariables[mapping.sourceVariable];
          if (sourceValue !== undefined) {
            subFlowVariables[mapping.targetVariable] = sourceValue;
          } else if (mapping.defaultValue !== undefined && mapping.defaultValue !== '') {
            subFlowVariables[mapping.targetVariable] = mapping.defaultValue;
          }
          logger.info(`[CALL FLOW] Mapped variable: ${mapping.sourceVariable} -> ${mapping.targetVariable} = ${subFlowVariables[mapping.targetVariable]}`);
        });
      } else {
        // If no mappings, pass all variables (backward compatibility)
        Object.assign(subFlowVariables, baseVariables);
        logger.info(`[CALL FLOW] No variable mappings defined, passing all variables`);
      }
      
      // 4. EXECUTE SUB-FLOW with timeout protection
      const subFlowExecutor = new ExecuteFlowBuilderService();
      
      // Add to call stack
      const callStackEntry: FlowCallStack = {
        flowId: this.context.flowId,
        nodeId: node.id,
        depth: currentDepth + 1,
        startTime: Date.now()
      };
      this.callStack.push(callStackEntry);
      
      // Pass call stack to sub-executor (incluindo a entrada atual)
      const subFlowCallStack = [...this.callStack, {
        flowId: +flowId,
        nodeId: 'start',
        depth: currentDepth + 1,
        startTime: Date.now()
      }];
      (subFlowExecutor as any).callStack = subFlowCallStack;
      
      // Preservar call stack no contexto para retomada de sessão
      (this.context as any).callStack = this.callStack;
      
      let subFlowCompleted = false;
      let subFlowError: Error | null = null;
      let subFlowTestResult: any = null;
      
      try {
        // Check if we're in test mode
        if (this.isTestMode) {
          logger.info(`[CALL FLOW] Executing sub-flow "${flowName}" in TEST MODE`);
          
          // Add action to test actions
          this.testActions.push({
            type: "callFlow",
            nodeId: node.id,
            nodeType: "callFlow",
            description: `📞 Chamando fluxo: ${flowName || `ID ${flowId}`}`,
            details: {
              flowId,
              flowName,
              executionMode: waitForCompletion ? 'sync' : 'async'
            },
            timestamp: Date.now()
          });
          
          // Execute sub-flow in test mode
          const timeoutMs = timeout * 1000;
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => {
              reject(new Error(`Sub-flow "${flowName}" timed out after ${timeout} seconds`));
            }, timeoutMs);
          });
          
          subFlowTestResult = await Promise.race([
            subFlowExecutor.test({
              flowId,
              companyId: this.context.companyId,
              message: this.context.userInput || "",
              testVariables: subFlowVariables,
              sessionId: null,
              userInput: null
            }),
            timeoutPromise
          ]);
          
          // Aggregate test results from sub-flow to parent flow
          if (subFlowTestResult) {
            // Add sub-flow messages to parent flow messages
            if (subFlowTestResult.messages && Array.isArray(subFlowTestResult.messages)) {
              this.testMessages.push(...subFlowTestResult.messages);
              logger.info(`[CALL FLOW] Added ${subFlowTestResult.messages.length} messages from sub-flow "${flowName}"`);
            }
            
            // Add sub-flow actions to parent flow actions
            if (subFlowTestResult.actions && Array.isArray(subFlowTestResult.actions)) {
              this.testActions.push(...subFlowTestResult.actions);
              logger.info(`[CALL FLOW] Added ${subFlowTestResult.actions.length} actions from sub-flow "${flowName}"`);
            }
            
            // Add sub-flow nodes executed to parent flow
            if (subFlowTestResult.nodesExecuted && Array.isArray(subFlowTestResult.nodesExecuted)) {
              this.testNodesExecuted.push(...subFlowTestResult.nodesExecuted);
              logger.info(`[CALL FLOW] Added ${subFlowTestResult.nodesExecuted.length} nodes executed from sub-flow "${flowName}"`);
            }
            
            // Merge sub-flow variables into parent context
            if (subFlowTestResult.variables) {
              Object.assign(this.context.variables, subFlowTestResult.variables);
            }
            
            // Check if sub-flow is waiting for input
            if (subFlowTestResult.waitingForInput) {
              logger.info(`[CALL FLOW] Sub-flow "${flowName}" is waiting for input, pausing parent flow`);
              // Set pause state in parent flow
              this.testPausedState = {
                currentNodeId: node.id,
                variableName: subFlowTestResult.waitingForVariable || '',
                waitingForInput: true
              };
              // Store sub-flow session ID for resuming
              (this.context as any).subFlowSessionId = subFlowTestResult.sessionId;
              (this.context as any).subFlowId = flowId;
              
              // Create a special error object to signal pause (not a real error)
              const pauseError: any = new Error(`Sub-flow "${flowName}" is waiting for input`);
              pauseError.isPause = true;
              pauseError.statusCode = 200;
              throw pauseError;
            }
            
            // Access sub-flow context variables for return mapping
            (subFlowExecutor as any).context = {
              variables: subFlowTestResult.variables || {}
            };
          }
          
          subFlowCompleted = true;
          logger.info(`[CALL FLOW] Sub-flow "${flowName}" completed successfully in test mode`);
        } else {
          // Normal execution mode
          if (waitForCompletion) {
            // Execute with timeout
            const timeoutMs = timeout * 1000;
            const timeoutPromise = new Promise<never>((_, reject) => {
              setTimeout(() => {
                reject(new Error(`Sub-flow "${flowName}" timed out after ${timeout} seconds`));
              }, timeoutMs);
            });
            
            await Promise.race([
              subFlowExecutor.execute({
                flowId,
                ticketId: this.context.ticket.id,
                contactId: this.context.contact.id,
                companyId: this.context.companyId,
                message: this.context.userInput,
                variables: subFlowVariables,
                callStackDepth: currentDepth + 1
              }),
              timeoutPromise
            ]);
            
            subFlowCompleted = true;
            logger.info(`[CALL FLOW] Sub-flow "${flowName}" completed successfully`);
          } else {
            // Async execution (fire and forget)
            subFlowExecutor.execute({
              flowId,
              ticketId: this.context.ticket.id,
              contactId: this.context.contact.id,
              companyId: this.context.companyId,
              message: this.context.userInput,
              variables: subFlowVariables,
              callStackDepth: currentDepth + 1
            }).catch(err => {
              logger.error(`[CALL FLOW] Async sub-flow "${flowName}" error: ${err}`);
            });
            
            subFlowCompleted = true;
            logger.info(`[CALL FLOW] Sub-flow "${flowName}" started asynchronously`);
          }
        }
      } catch (error: any) {
        // Check if it's a pause (waiting for input) in test mode
        if (this.isTestMode && error.isPause === true) {
          // This is a pause, not an error - rethrow to propagate pause state
          throw error;
        }
        
        subFlowError = error;
        logger.error(`[CALL FLOW] Error executing sub-flow "${flowName}": ${error.message || String(error)}`);
        
        // Handle timeout
        if (error.message && error.message.includes('timed out')) {
          logger.warn(`[CALL FLOW] Sub-flow "${flowName}" timed out after ${timeout} seconds`);
          
          if (onTimeout === 'stop') {
            throw new AppError(`Sub-flow "${flowName}" timed out and execution stopped`, 408);
          } else if (onTimeout === 'retry') {
            logger.info(`[CALL FLOW] Retry not fully implemented, continuing...`);
            // Retry logic could be implemented here
          }
          // onTimeout === 'continue' - will continue below
        } else {
          // Other errors
          if (onError === 'stop') {
            throw new AppError(`Sub-flow "${flowName}" failed: ${error.message || String(error)}`, 500);
          } else if (onError === 'retry') {
            logger.info(`[CALL FLOW] Retry not fully implemented, continuing...`);
          }
          // onError === 'continue' - will continue below
        }
      } finally {
        // Remove from call stack
        this.callStack.pop();
      }
      
      // 5. RETURN VARIABLE MAPPING: Map variables back from sub-flow to parent
      if (subFlowCompleted && returnMappings.length > 0 && !subFlowError) {
        // Access sub-flow context variables
        let subFlowVars: Record<string, any> = {};
        
        if (this.isTestMode && subFlowTestResult) {
          // In test mode, use variables from test result
          subFlowVars = subFlowTestResult.variables || {};
        } else {
          // In normal mode, use context from executor
          subFlowVars = (subFlowExecutor as any).context?.variables || {};
        }
        
        returnMappings.forEach(mapping => {
          const sourceValue = subFlowVars[mapping.sourceVariable];
          if (sourceValue !== undefined) {
            // Deep clone the value to avoid reference issues
            this.context.variables[mapping.targetVariable] = deepClone(sourceValue);
            logger.info(`[CALL FLOW] Return mapped variable: ${mapping.sourceVariable} -> ${mapping.targetVariable} = ${JSON.stringify(sourceValue)}`);
          } else {
            logger.warn(`[CALL FLOW] Return variable "${mapping.sourceVariable}" not found in sub-flow, skipping mapping`);
          }
        });
      }
      
      // 6. CONTINUE TO NEXT NODE
      if (!subFlowError || onError === 'continue') {
        await this.continueToNextNode(node.id);
      } else {
        throw subFlowError;
      }
      
    } catch (error: any) {
      logger.error(`[CALL FLOW] Error in CallFlow node ${node.id}: ${error.message || String(error)}`);
      
      // Handle based on onError setting
      const errorHandling = node.data.onError || 'continue';
      
      if (errorHandling === 'stop') {
        throw error; // Stop execution
      } else {
        // onError === 'continue' - continue execution
        await this.continueToNextNode(node.id);
      }
    }
  }

  /**
   * Pause execution and save state
   */
  private async pauseExecution(currentNodeId: string, variableName: string): Promise<number | void> {
    // In test mode, store pause state in memory instead of database
    if (this.isTestMode) {
      this.testPausedState = {
        currentNodeId,
        variableName,
        waitingForInput: true
      };
      logger.info(`[TEST] Flow execution paused at node ${currentNodeId}, waiting for variable: ${variableName}`);
      return;
    }

    try {
      const FlowExecution = (await import("../../models/FlowExecution")).default;
      
      const flowExecution = await FlowExecution.create({
        flowBuilderId: this.context.flowId,
        ticketId: this.context.ticket.id,
        contactId: this.context.contact.id,
        companyId: this.context.companyId,
        currentNodeId,
        variables: {
          ...this.context.variables,
          __awaiting_variable: variableName
        },
        status: "paused",
        lastExecutedAt: new Date()
      });
      
      logger.info(`Flow execution paused at node ${currentNodeId}, waiting for variable: ${variableName}`);
      return flowExecution.id;
    } catch (error) {
      logger.error(`Error pausing execution: ${error}`);
      throw error;
    }
  }
  
  /**
   * Resume a paused execution
   */
  async resume(flowExecutionId: number, userInput: string): Promise<void> {
    try {
      const FlowExecution = (await import("../../models/FlowExecution")).default;
      const execution = await FlowExecution.findByPk(flowExecutionId);
      
      if (!execution || execution.status !== "paused") {
        throw new AppError("No paused execution found", 404);
      }
      
      // Load flow
      await this.loadFlow(execution.flowBuilderId, execution.companyId);
      
      // Load ticket and contact (incluindo channel para detectar canal website)
      const ticket = await Ticket.findByPk(execution.ticketId, {
        attributes: ['id', 'status', 'channel', 'contactId', 'companyId', 'whatsappId', 'queueId', 'userId', 'flowStopped', 'lastMessage', 'unreadMessages']
      });
      const contact = await Contact.findByPk(execution.contactId);
      
      if (!ticket || !contact) {
        throw new AppError("Ticket or Contact not found", 404);
      }
      
      // Verificar se o ticket ainda está elegível para execução de fluxo
      // O bot só deve executar quando o ticket está em "pending" (aguardando)
      if (ticket.status !== "pending") {
        logger.info(`[RESUME] Ticket ${ticket.id} não está mais em status "pending" (status atual: ${ticket.status}). Cancelando retomada do fluxo.`);
        
        // Limpar timer do Message Buffer se existir
        const { MessageBufferScheduler } = await import("./MessageBufferScheduler");
        MessageBufferScheduler.clear(ticket.id);
        
        // Atualizar status da execução para "cancelled"
        execution.status = "cancelled";
        await execution.save();
        
        throw new AppError(`Ticket ${ticket.id} não está mais elegível para execução de fluxo (status: ${ticket.status})`, 400);
      }
      
      // Restore context
      await this.initializeContext(ticket, contact, userInput, execution.flowBuilderId, execution.companyId);
      this.context.variables = execution.variables;
      this.context.userInput = userInput;
      // Update message variable when userInput is set
      this.context.variables.message = userInput || "";
      
      // Get the variable name we were waiting for
      const variableName = execution.variables.__awaiting_variable;
      if (variableName) {
        this.context.variables[variableName] = userInput;
        delete this.context.variables.__awaiting_variable;
      }
      
      // Initialize execution tracking
      this.executionStartTime = Date.now();
      this.nodesExecutedCount = 0;
      
      logger.info(`Resuming flow execution from node ${execution.currentNodeId} with userInput: ${userInput}`);
      
      // Find the node we paused at
      const currentNode = this.nodes.find(n => n.id === execution.currentNodeId);
      if (currentNode) {
        let handle: string | undefined = undefined;
        
        // If we're resuming from a menu node, we need to determine the correct handle
        if (currentNode.type === "menu") {
          const menuNode = currentNode as IMenuNode;
          const userChoice = userInput.trim();
          
          logger.info(`[DEBUG RESUME] Processing menu choice: ${userChoice} for menu node ${currentNode.id}`);
          
          // Set flag to indicate this is a resumed menu execution
          this.isResumedMenuExecution = true;
          
          // Find the selected option
          const selectedOption = menuNode.data.arrayOption?.find(option => 
            option.number.toString() === userChoice
          );
          
          if (selectedOption) {
            handle = `a${selectedOption.number}`;
            logger.info(`[DEBUG RESUME] ✅ Generated handle for menu choice: "${handle}"`);
            // Reset flag since we found a valid option and will continue to next node
            this.isResumedMenuExecution = false;
            // Continue to next node with the appropriate handle
            await this.continueToNextNode(execution.currentNodeId, handle);
            return;
          } else {
            logger.info(`[DEBUG RESUME] ❌ Invalid menu choice: ${userChoice}`);
            // Re-execute the menu node to show error and re-send menu
            // Keep the flag set so executeMenuNode knows this is a resumed execution
            await this.executeNode(currentNode);
            return;
          }
        }
        
        // If we're resuming from a dynamic menu node, we need to determine the correct handle
        if (currentNode.type === "dynamicMenu") {
          const dynamicMenuNode = currentNode as IDynamicMenuNode;
          const userChoice = userInput.trim();
          
          logger.info(`[DEBUG RESUME] Processing dynamic menu choice: ${userChoice} for dynamic menu node ${currentNode.id}`);
          
          // Set flag to indicate this is a resumed menu execution
          this.isResumedMenuExecution = true;
          
          // Re-execute the dynamic menu node to handle the user choice
          // The executeDynamicMenuNode function will handle the choice validation and variable setting
          await this.executeNode(currentNode);
          return;
        }
        
        // If we're resuming from a messageBuffer node, check if timeout expired
        if (currentNode.type === "messageBuffer") {
          const messageBufferNode = currentNode as IMessageBufferNode;
          
          // Verificar se o timeout já expirou
          const accumulated = await MessageBufferNodeExecutor.checkAccumulated(
            ticket.id,
            messageBufferNode.data.outputVariable || 'mensagem_acumulada',
            this.context.variables
          );
          
          if (accumulated) {
            // Timeout expirado, continuar fluxo
            logger.info(`[RESUME] MessageBuffer timeout expired for ticket ${ticket.id}. Continuing flow with accumulated messages.`);
            this.context.variables[messageBufferNode.data.outputVariable || 'mensagem_acumulada'] = accumulated;
            try {
              await this.saveVariablesToFlowBuilder();
              // Continuar execução normalmente (não atualizar status aqui, deixar que continueToNextNode gerencie)
              await this.continueToNextNode(currentNode.id);
              // Se chegou aqui sem erro, a execução continuou normalmente
              // Não atualizar status para "completed" aqui, pois a execução pode continuar
              logger.info(`[RESUME] MessageBuffer flow continued successfully after timeout`);
              return;
            } catch (continueError: any) {
              logger.error(`[RESUME MessageBuffer] Erro ao continuar fluxo após timeout: ${continueError?.message || String(continueError)}`);
              logger.error(`[RESUME MessageBuffer] Error stack: ${continueError?.stack || 'No stack trace'}`);
              throw continueError;
            }
          }
          
          // Timeout ainda não expirou, adicionar nova mensagem se houver
          if (userInput) {
            this.isResumedMessageBufferExecution = true;
            logger.info(`[RESUME] Resuming messageBuffer node ${currentNode.id} with new message: "${userInput}"`);
            await this.executeNode(currentNode);
            return;
          } else {
            // Sem nova mensagem e timeout não expirado
            // Verificar novamente se o timeout expirou (pode ter expirado entre a verificação anterior e agora)
            const accumulatedAgain = await MessageBufferNodeExecutor.checkAccumulated(
              ticket.id,
              messageBufferNode.data.outputVariable || 'mensagem_acumulada',
              this.context.variables
            );
            
            if (accumulatedAgain) {
              // Timeout expirou agora, continuar fluxo
              logger.info(`[RESUME] MessageBuffer timeout expired now. Continuing flow with accumulated messages.`);
              this.context.variables[messageBufferNode.data.outputVariable || 'mensagem_acumulada'] = accumulatedAgain;
              try {
                await this.saveVariablesToFlowBuilder();
                // Continuar execução normalmente
                await this.continueToNextNode(currentNode.id);
                logger.info(`[RESUME] MessageBuffer flow continued successfully after timeout (second check)`);
                return;
              } catch (continueError: any) {
                logger.error(`[RESUME MessageBuffer] Erro ao continuar fluxo após timeout (segunda verificação): ${continueError?.message || String(continueError)}`);
                logger.error(`[RESUME MessageBuffer] Error stack: ${continueError?.stack || 'No stack trace'}`);
                throw continueError;
              }
            }
            
            // Ainda não expirou, pausar novamente
            logger.info(`[RESUME] MessageBuffer timeout not expired yet, pausing again`);
            await this.pauseExecution(currentNode.id, messageBufferNode.data.outputVariable || 'mensagem_acumulada');
            return;
          }
        }
        
        // Continue to next node with the appropriate handle (for non-menu nodes)
        await this.continueToNextNode(execution.currentNodeId, handle);
      }
      
      // Update execution status
      await execution.update({
        status: "completed",
        completedAt: new Date(),
        variables: this.context.variables
      });
      
      logger.info(`Flow execution resumed and completed`);
    } catch (error: any) {
      logger.error(`Error resuming execution: ${error?.message || String(error)}`);
      logger.error(`Error stack: ${error?.stack || 'No stack trace'}`);
      logger.error(`Error details:`, JSON.stringify(error, Object.getOwnPropertyNames(error)));
      throw error;
    }
  }

  /**
   * Save modified variables back to FlowBuilder
   */
  private async saveVariablesToFlowBuilder(): Promise<void> {
    try {
      logger.info(`🔧 [VARIABLE DEBUG] Starting saveVariablesToFlowBuilder for flow ${this.context.flowId}`);
      logger.info(`🔧 [VARIABLE DEBUG] All context variables: ${JSON.stringify(this.context.variables)}`);
      
      // Import UpdateFlowBuilderService dynamically to avoid circular dependency
      const { default: UpdateFlowBuilderService } = await import("./UpdateFlowBuilderService");
      
      // Filter out system variables that shouldn't be persisted
      const systemVariables = [
        'firstName', 'name', 'number', 'ticketId', 'user', 'ms', 'hour', 
        'date', 'dataHora', 'weekDay', 'queue', 'connection', '__awaiting_variable'
      ];
      
      const variablesToSave: Record<string, any> = {};
      Object.entries(this.context.variables).forEach(([key, value]) => {
        if (!systemVariables.includes(key)) {
          if (value !== null && value !== undefined) {
            variablesToSave[key] = value;
            logger.info(`🔧 [VARIABLE DEBUG] Including variable: ${key} = ${JSON.stringify(value)}`);
          } else {
            logger.info(`🔧 [VARIABLE DEBUG] Skipping variable with null/undefined to preserve existing: ${key}`);
          }
        } else {
          logger.info(`🔧 [VARIABLE DEBUG] Excluding system variable: ${key}`);
        }
      });
      
      logger.info(`🔧 [VARIABLE DEBUG] Variables to save: ${JSON.stringify(variablesToSave)}`);
      logger.info(`🔧 [VARIABLE DEBUG] Calling UpdateFlowBuilderService with flowId: ${this.context.flowId}, companyId: ${this.context.companyId}`);
      
      const result = await UpdateFlowBuilderService({
        id: this.context.flowId,
        companyId: this.context.companyId,
        variables: variablesToSave
      });
      
      logger.info(`✅ [VARIABLE DEBUG] Variables successfully saved to FlowBuilder ${this.context.flowId}`);
      logger.info(`✅ [VARIABLE DEBUG] UpdateFlowBuilderService result: ${JSON.stringify({ id: result.id, updatedAt: result.updatedAt })}`);
    } catch (error) {
      logger.error(`❌ [VARIABLE DEBUG] Error saving variables to FlowBuilder: ${error}`);
      logger.error(`❌ [VARIABLE DEBUG] Error stack: ${error.stack}`);
    }
  }

  /**
   * Helper: Send presence update for next element (only for WhatsApp)
   * Shows "typing..." for text messages or "recording..." for audio
   */
  private async sendPresenceUpdateForNextElement(nextElementType: string): Promise<void> {
    try {
      // Only for WhatsApp channel
      if (this.context.ticket.channel !== "whatsapp") {
        return;
      }

      const { getWbot } = await import("../../libs/wbot");
      const Contact = (await import("../../models/Contact")).default;

      // Get WhatsApp bot instance
      const wbot = await getWbot(this.context.ticket.whatsappId);
      
      // Get contact
      const contact = await Contact.findByPk(this.context.contact.id);
      if (!contact) {
        logger.warn(`Contact not found for presence update`);
        return;
      }

      // Build remoteJid (same pattern as sendMediaMessage)
      let remoteJid: string;
      if (
        contact.remoteJid &&
        contact.remoteJid !== "" &&
        contact.remoteJid.includes("@")
      ) {
        remoteJid = contact.remoteJid;
      } else {
        remoteJid = `${contact.number}@${
          this.context.ticket.isGroup ? "g.us" : "s.whatsapp.net"
        }`;
      }

      // Subscribe to presence first
      await wbot.presenceSubscribe(remoteJid);
      
      // Small delay to ensure WhatsApp processes the subscribe before sending presence update
      // This is especially important for the first message
      await this.delay(500);

      // Determine presence type based on next element
      let presenceType: "composing" | "recording" = "composing";
      
      if (nextElementType === "audio") {
        presenceType = "recording";
        logger.info(`Sending presence update: recording (next element is audio)`);
      } else if (nextElementType === "message") {
        presenceType = "composing";
        logger.info(`Sending presence update: composing (next element is message)`);
      } else {
        // For other types (image, video, file), use composing as default
        presenceType = "composing";
        logger.info(`Sending presence update: composing (next element is ${nextElementType})`);
      }

      await wbot.sendPresenceUpdate(presenceType, remoteJid);
      logger.info(`Presence update sent: ${presenceType} to ${remoteJid}`);
    } catch (error) {
      logger.error(`Error sending presence update: ${error}`);
      // Don't throw, just log and continue
    }
  }

  /**
   * Helper: Stop presence update (only for WhatsApp)
   */
  private async stopPresenceUpdate(): Promise<void> {
    try {
      // Only for WhatsApp channel
      if (this.context.ticket.channel !== "whatsapp") {
        return;
      }

      const { getWbot } = await import("../../libs/wbot");
      const Contact = (await import("../../models/Contact")).default;

      // Get WhatsApp bot instance
      const wbot = await getWbot(this.context.ticket.whatsappId);
      
      // Get contact
      const contact = await Contact.findByPk(this.context.contact.id);
      if (!contact) {
        return;
      }

      // Build remoteJid (same pattern as sendMediaMessage)
      let remoteJid: string;
      if (
        contact.remoteJid &&
        contact.remoteJid !== "" &&
        contact.remoteJid.includes("@")
      ) {
        remoteJid = contact.remoteJid;
      } else {
        remoteJid = `${contact.number}@${
          this.context.ticket.isGroup ? "g.us" : "s.whatsapp.net"
        }`;
      }

      await wbot.sendPresenceUpdate("paused", remoteJid);
      logger.info(`Presence update stopped (paused) for ${remoteJid}`);
    } catch (error) {
      logger.error(`Error stopping presence update: ${error}`);
      // Don't throw, just log and continue
    }
  }

  /**
   * Helper: Delay
   * Em modo de teste, acelera delays para tornar testes mais rápidos
   */
  private delay(ms: number): Promise<void> {
    if (this.isTestMode) {
      // Em modo de teste, reduzir delay para máximo 100ms para manter a lógica mas acelerar
      // Se o delay original for menor que 100ms, mantém o original
      const testDelay = Math.min(ms, 100);
      logger.info(`[TEST] Delay acelerado: ${ms}ms -> ${testDelay}ms`);
      return new Promise(resolve => setTimeout(resolve, testDelay));
    }
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Initialize test execution (creates test context)
   */
  private initializeTestExecution({
    flowId,
    companyId,
    message = "",
    testVariables = {}
  }: {
    flowId: number | string;
    companyId: number;
    message?: string;
    testVariables?: Record<string, any>;
  }): void {
    // Enable test mode
    this.isTestMode = true;
    this.testMessages = [];
    this.testNodesExecuted = [];
    this.testActions = [];
    this.testPausedState = null;

    // Create mock ticket and contact
    const mockContact = {
      id: 999999,
      name: "Contato de Teste",
      number: "5511999999999",
      email: "teste@teste.com"
    } as Contact;

    const mockTicket = {
      id: 999999,
      status: "pending",
      userId: null,
      queueId: null,
      whatsappId: null,
      companyId
    } as Ticket;

    // Initialize context with test data
    const flowVariables = (this.flowBuilder?.variables as Record<string, any>) || {};
    const variables = {
      ...flowVariables,
      ...testVariables
    };

    // Get system variable values using helper functions from Mustache.ts (same as production)
    const greeting = msgsd(); // Returns "Bom dia", "Boa tarde", "Boa noite", or "Boa madrugada"
    const hourValue = hourFunc(); // Returns "HH:MM:SS"
    const dateValue = dateFunc(); // Returns "DD-MM-YYYY"
    const protocolValue = control() + (mockTicket.id?.toString() || ""); // Protocol format
    
    // Format dataHora: "DD-MM-YYYY às HH:MM:SS"
    const dataHoraValue = `${dateValue} às ${hourValue}`;
    
    // Get weekday name (pt-BR)
    const weekDayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const weekDayValue = weekDayNames[new Date().getDay()] || '';
    
    this.context = {
      ticket: mockTicket,
      contact: mockContact,
      flowId: +flowId,
      companyId,
      currentNodeId: null,
      userInput: message,
      variables: {
        ...variables,
        // System variables - using same format as production (Mustache.ts)
        message: message || "",
        firstName: mockContact.name?.split(" ")[0] || "Teste",
        name: mockContact.name || "Contato de Teste",
        number: mockContact.number || "5511999999999",
        ticketId: mockTicket.id,
        ticket_id: mockTicket.id, // Alias for ticketId
        user: mockTicket.userId || "",
        userName: "", // Mock user name
        ms: greeting, // Saudação: "Bom dia", "Boa tarde", "Boa noite", "Boa madrugada"
        hour: hourValue, // Format: "HH:MM:SS"
        date: dateValue, // Format: "DD-MM-YYYY"
        dataHora: dataHoraValue, // Format: "DD-MM-YYYY às HH:MM:SS"
        weekDay: weekDayValue, // Day name: "Segunda", "Terça", etc.
        queue: "", // Mock queue name
        connection: "", // Mock connection name
        protocol: protocolValue, // Protocol format
        nameCompany: "", // Mock company name
        name_company: "" // Alias for nameCompany
      }
    };

    // Initialize execution tracking
    this.executionStartTime = Date.now();
    this.nodesExecutedCount = 0;
  }

  /**
   * Limpa a memória de teste para evitar acúmulo de interações entre testes
   * O mockTicket.id é sempre 999999, então a memória persiste entre testes
   * Isso causava o problema de FALLBACK imediato por max_interactions
   */
  private async clearTestMemory(flowId: number, companyId: number): Promise<void> {
    try {
      // O conversationId de teste segue o padrão: ticket-999999-node-{nodeId}
      // Vamos limpar todas as memórias que começam com "ticket-999999"
      const IAAgentMemory = (await import("../../models/IAAgentMemory")).default;
      const { Op } = await import("sequelize");
      
      const deletedCount = await IAAgentMemory.destroy({
        where: {
          conversationId: {
            [Op.like]: 'ticket-999999%'
          },
          companyId
        }
      });
      
      if (deletedCount > 0) {
        logger.info(`[TEST] 🧹 Memória de teste limpa: ${deletedCount} mensagens removidas (companyId=${companyId})`);
      }
    } catch (error: any) {
      // Não bloquear o teste se a limpeza falhar
      logger.warn(`[TEST] Erro ao limpar memória de teste (não crítico): ${error.message}`);
    }
  }

  /**
   * Test flow execution without creating real tickets or sending messages
   * Returns immediately if flow pauses (waiting for input)
   */
  /**
   * Helper: Merge messages and actions into a single timeline ordered by timestamp
   */
  private mergeMessagesAndActions(): Array<{ type: string; content: string; timestamp: number; isAction?: boolean; actionDetails?: any; audioBase64?: string }> {
    const timeline: Array<{ type: string; content: string; timestamp: number; isAction?: boolean; actionDetails?: any; audioBase64?: string }> = [];
    
    // Add all messages
    this.testMessages.forEach(msg => {
      timeline.push({
        type: msg.type || 'message',
        content: msg.content,
        timestamp: msg.timestamp,
        isAction: false,
        audioBase64: msg.audioBase64
      });
    });
    
    // Add all actions as messages
    this.testActions.forEach(action => {
      timeline.push({
        type: 'action',
        content: action.description,
        timestamp: action.timestamp,
        isAction: true,
        actionDetails: {
          nodeId: action.nodeId,
          nodeType: action.nodeType,
          type: action.type,
          details: action.details
        }
      });
    });
    
    // Sort by timestamp (ascending order)
    timeline.sort((a, b) => a.timestamp - b.timestamp);
    
    return timeline;
  }

  async test({
    flowId,
    companyId,
    message = "",
    testVariables = {},
    sessionId = null,
    userInput = null
  }: {
    flowId: number | string;
    companyId: number;
    message?: string;
    testVariables?: Record<string, any>;
    sessionId?: string | null;
    userInput?: string | null;
  }): Promise<{
    success: boolean;
    messages: Array<{ type: string; content: string; timestamp: number; isAction?: boolean; actionDetails?: any; audioBase64?: string }>;
    variables: Record<string, any>;
    nodesExecuted: string[];
    actions: Array<{ 
      type: string; 
      nodeId: string; 
      nodeType: string;
      description: string; 
      details?: Record<string, any>;
      timestamp: number 
    }>;
    error?: string;
    executionTime: number;
    waitingForInput?: boolean;
    pausedAtNodeId?: string;
    waitingForVariable?: string;
    sessionId?: string;
  }> {
    const startTime = Date.now();
    let testError: string | undefined;
    const sessionIdToUse = sessionId || `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Load flow (allow inactive flows for testing)
      this.flowBuilder = await FlowBuilder.findOne({
        where: {
          id: flowId,
          companyId
        }
      });

      if (!this.flowBuilder) {
        throw new AppError("Flow not found", 404);
      }

      const flow = this.flowBuilder.flow as any;
      const rawNodes = flow?.nodes || [];
      
      // Normalizar tipos de nodes para garantir compatibilidade
      this.nodes = normalizeNodeTypes(rawNodes);
      this.connections = flow?.connections || [];

      // Validate flow integrity before testing
      if (!sessionId || !userInput) {
        // Only validate on new test execution, not when resuming
        this.validateFlowIntegrity();
      }

      // Check if resuming from existing session
      let session = testSessions.get(sessionIdToUse);
      
      // Atualizar última atividade se sessão existir
      if (session) {
        session.lastActivity = Date.now();
      }
      
      if (session && userInput) {
        // Restore state from session
        this.flowBuilder = session.flowBuilder;
        // Normalizar tipos de nodes ao restaurar da sessão
        this.nodes = normalizeNodeTypes(session.nodes || []);
        this.connections = session.connections;
        this.context = { ...session.context };
        this.testPausedState = session.pausedState ? { ...session.pausedState } : null;
        this.testMessages = [...session.messages];
        this.testNodesExecuted = [...session.nodesExecuted];
        this.testActions = [...session.actions];
        this.executionStartTime = session.executionStartTime;
        this.nodesExecutedCount = session.nodesExecutedCount;
        this.isTestMode = true;

        // Set user input in context
        this.context.userInput = userInput;
        // Update message variable when userInput is set
        this.context.variables.message = userInput || "";
        
        // Check if we're resuming a sub-flow that was paused
        const subFlowSessionId = (this.context as any).subFlowSessionId;
        const subFlowId = (this.context as any).subFlowId;
        const parentCallStack = (this.context as any).callStack || [];
        
        if (subFlowSessionId && subFlowId && this.testPausedState) {
          logger.info(`[TEST] Resuming sub-flow ${subFlowId} with session ${subFlowSessionId}`);
          logger.info(`[TEST] Parent call stack depth: ${parentCallStack.length}`);
          
          // Create sub-flow executor
          const subFlowExecutor = new ExecuteFlowBuilderService();
          
          // Preservar call stack do fluxo pai para evitar loops infinitos
          if (parentCallStack.length > 0) {
            (subFlowExecutor as any).callStack = [...parentCallStack];
            logger.info(`[TEST] Restored call stack with ${parentCallStack.length} entries`);
          }
          
          // Validar se o sub-flow ainda existe e está acessível
          try {
            const targetFlow = await FlowBuilder.findOne({
              where: {
                id: subFlowId,
                companyId
              }
            });
            
            if (!targetFlow) {
              throw new AppError(`Sub-flow ${subFlowId} not found or no longer accessible`, 404);
            }
            
            logger.info(`[TEST] Sub-flow ${subFlowId} validated successfully`);
          } catch (error: any) {
            logger.error(`[TEST] Error validating sub-flow ${subFlowId}: ${error.message}`);
            throw new AppError(`Cannot resume sub-flow: ${error.message}`, 404);
          }
          
          // Resume sub-flow with user input
          const subFlowResult = await subFlowExecutor.test({
            flowId: subFlowId,
            companyId,
            message: this.context.userInput || "",
            testVariables: this.context.variables,
            sessionId: subFlowSessionId,
            userInput: userInput
          });
          
          // Aggregate sub-flow results
          if (subFlowResult.messages && Array.isArray(subFlowResult.messages)) {
            this.testMessages.push(...subFlowResult.messages);
          }
          if (subFlowResult.actions && Array.isArray(subFlowResult.actions)) {
            this.testActions.push(...subFlowResult.actions);
          }
          if (subFlowResult.nodesExecuted && Array.isArray(subFlowResult.nodesExecuted)) {
            this.testNodesExecuted.push(...subFlowResult.nodesExecuted);
          }
          if (subFlowResult.variables) {
            Object.assign(this.context.variables, subFlowResult.variables);
          }
          
          // Check if sub-flow is still waiting for input
          if (subFlowResult.waitingForInput) {
            // Sub-flow still paused, keep parent paused
            this.testPausedState = {
              currentNodeId: this.testPausedState.currentNodeId,
              variableName: subFlowResult.waitingForVariable || '',
              waitingForInput: true
            };
            (this.context as any).subFlowSessionId = subFlowResult.sessionId;
            // Don't continue execution, return pause state
            return {
              success: true,
              messages: this.testMessages,
              variables: this.context.variables,
              nodesExecuted: this.testNodesExecuted,
              actions: this.testActions,
              executionTime: Date.now() - startTime,
              waitingForInput: true,
              pausedAtNodeId: this.testPausedState.currentNodeId,
              waitingForVariable: this.testPausedState.variableName,
              sessionId: sessionIdToUse
            };
          }
          
          // Sub-flow completed, clear sub-flow references and continue
          delete (this.context as any).subFlowSessionId;
          delete (this.context as any).subFlowId;
          // Preservar call stack no contexto para próxima retomada
          (this.context as any).callStack = this.callStack;
          
          // Find the callFlow node we paused at
          const pausedNode = this.nodes.find(n => n.id === this.testPausedState!.currentNodeId);
          if (pausedNode && pausedNode.type === 'flow') {
            logger.info(`[TEST] Sub-flow completed, continuing from flow node: ${pausedNode.id}`);
            // Continue execution from flow node (it will continue to next node)
            this.testPausedState = null;
            await this.continueToNextNode(pausedNode.id);
          } else {
            logger.error(`[TEST] Paused node not found or not a flow: ${this.testPausedState?.currentNodeId}`);
            this.testPausedState = null;
          }
        } else {
          // Normal resume (not a sub-flow)
          // Set the variable we were waiting for
          if (this.testPausedState && this.testPausedState.variableName) {
            // Remove {{}} if present in variable name
            let varName = this.testPausedState.variableName;
            varName = varName.replace(/^\{\{|\}\}$/g, '').trim();
            
            this.context.variables[varName] = userInput;
            logger.info(`[TEST] Set variable "${varName}" = "${userInput}"`);
            logger.info(`[TEST] All variables after setting:`, JSON.stringify(this.context.variables));
          }
          
          // Also set userInput in context for input nodes
          this.context.userInput = userInput;
          // Update message variable when userInput is set
          this.context.variables.message = userInput || "";

          // Find the node we paused at
          const pausedNode = this.nodes.find(n => n.id === this.testPausedState!.currentNodeId);
          if (pausedNode) {
            logger.info(`[TEST] Resuming from paused node: ${pausedNode.id} (type: ${pausedNode.type})`);
            logger.info(`[TEST] User input: "${userInput}"`);
            logger.info(`[TEST] Waiting for variable: ${this.testPausedState.variableName}`);
            
            // Set flag for menu/input nodes to know this is a resumed execution
            if (pausedNode.type === "menu" || pausedNode.type === "dynamicMenu") {
              this.isResumedMenuExecution = true;
              logger.info(`[TEST] Set isResumedMenuExecution = true for ${pausedNode.type} node`);
            } else if (pausedNode.type === "input") {
              this.isResumedInputExecution = true;
              logger.info(`[TEST] Set isResumedInputExecution = true for input node`);
            } else if (pausedNode.type === "messageBuffer") {
              this.isResumedMessageBufferExecution = true;
              logger.info(`[TEST] Set isResumedMessageBufferExecution = true for messageBuffer node`);
            } else if (pausedNode.type === "iaAgent") {
              // Para iaAgent em modo autônomo, garantir que o loop continue funcionando
              logger.info(`[TEST] Resuming iaAgent node in autonomous mode`);
              // Manter as flags de loop autônomo ativas
              this.context.variables._autonomousLoopNodeId = pausedNode.id;
              this.context.variables._autonomousLoopActive = true;
            }
            
            // Continue execution from paused node
            this.testPausedState = null;
            await this.executeNode(pausedNode);
          } else {
            logger.error(`[TEST] Paused node not found: ${this.testPausedState!.currentNodeId}`);
          }
        }
      } else {
        // Initialize new test execution
        this.initializeTestExecution({
          flowId,
          companyId,
          message,
          testVariables
        });

        // Limpar memória de teste anterior para evitar acúmulo de interações
        // O mockTicket.id é sempre 999999, então a memória persiste entre testes
        await this.clearTestMemory(+flowId, companyId);

        // Get start node
        const startNode = this.getStartNode();
        if (!startNode) {
          throw new AppError("Start node not found in flow", 400);
        }

        // Execute flow
        await this.executeNode(startNode);
      }

      // Save session state
      const now = Date.now();
      const existingSession = testSessions.get(sessionIdToUse);
      
      session = {
        flowId: +flowId,
        companyId,
        context: { ...this.context },
        nodes: [...this.nodes],
        connections: [...this.connections],
        flowBuilder: this.flowBuilder!,
        pausedState: this.testPausedState ? { ...this.testPausedState } : null,
        messages: [...this.testMessages],
        nodesExecuted: [...this.testNodesExecuted],
        actions: [...this.testActions],
        executionStartTime: this.executionStartTime,
        nodesExecutedCount: this.nodesExecutedCount,
        lastActivity: now,
        createdAt: existingSession?.createdAt || now // Preserva data de criação se já existir
      };
      testSessions.set(sessionIdToUse, session);

      // Check if execution paused (waiting for input)
      if (this.testPausedState && this.testPausedState.waitingForInput) {
        const executionTime = Date.now() - startTime;
        const mergedMessages = this.mergeMessagesAndActions();
        return {
          success: true,
          messages: mergedMessages,
          variables: this.context.variables,
          nodesExecuted: this.testNodesExecuted,
          actions: this.testActions,
          executionTime,
          waitingForInput: true,
          pausedAtNodeId: this.testPausedState.currentNodeId,
          waitingForVariable: this.testPausedState.variableName,
          sessionId: sessionIdToUse
        };
      }

      const executionTime = Date.now() - startTime;
      const mergedMessages = this.mergeMessagesAndActions();

      return {
        success: true,
        messages: mergedMessages,
        variables: this.context.variables,
        nodesExecuted: this.testNodesExecuted,
        actions: this.testActions,
        executionTime,
        waitingForInput: false,
        sessionId: sessionIdToUse
      };

    } catch (error: any) {
      // Check if it's a pause (not a real error)
      if (error.isPause === true && this.testPausedState && this.testPausedState.waitingForInput) {
        // This is a pause from callFlow, return pause state
        const executionTime = Date.now() - startTime;
        const mergedMessages = this.mergeMessagesAndActions();
        return {
          success: true,
          messages: mergedMessages,
          variables: this.context.variables,
          nodesExecuted: this.testNodesExecuted,
          actions: this.testActions,
          executionTime,
          waitingForInput: true,
          pausedAtNodeId: this.testPausedState.currentNodeId,
          waitingForVariable: this.testPausedState.variableName,
          sessionId: sessionIdToUse
        };
      }
      
      testError = error.message || String(error);
      logger.error(`[TEST] Error executing flow test: ${error}`);
      const mergedMessages = this.mergeMessagesAndActions();
      
      return {
        success: false,
        messages: mergedMessages,
        variables: this.context?.variables || {},
        nodesExecuted: this.testNodesExecuted,
        actions: this.testActions,
        error: testError,
        executionTime: Date.now() - startTime,
        waitingForInput: false
      };
    } finally {
      // Don't disable test mode or clear session if we're waiting for input
      if (!this.testPausedState || !this.testPausedState.waitingForInput) {
        this.isTestMode = false;
        this.testMessages = [];
        this.testNodesExecuted = [];
        this.testPausedState = null;
        // Clear session when execution completes
        testSessions.delete(sessionIdToUse);
      }
    }
  }

  /**
   * Normaliza o nome da variável de saída do Message Buffer
   */
  private getMessageBufferOutputVariable(node: IMessageBufferNode): string {
    const fallback = 'mensagem_acumulada';
    if (!node?.data) {
      return fallback;
    }
    const raw = node.data.outputVariable || fallback;
    const sanitized = raw.replace(/[{}]/g, '').trim();
    return sanitized || fallback;
  }

  /**
   * Generate TTS audio for test mode
   * Uses the current node's TTS config or falls back to company config
   */
  private async generateTestTTSAudio(text: string): Promise<Buffer | null> {
    try {
      logger.info(`[TEST TTS generateTestTTSAudio] Starting... currentNodeTTSConfig=${JSON.stringify(this.currentNodeTTSConfig)}`);
      
      if (!this.currentNodeTTSConfig?.enabled) {
        logger.info(`[TEST TTS generateTestTTSAudio] TTS not enabled in currentNodeTTSConfig`);
        return null;
      }

      let ttsConfig: TTSConfig | null = null;
      let ttsOptions: {
        voice?: string;
        format?: 'mp3' | 'wav' | 'ogg';
        speed?: number;
        expressiveness?: number;
        sentenceSilence?: number;
      } = {};

      const nodeProvider = this.currentNodeTTSConfig.provider as string;
      logger.info(`[TEST TTS generateTestTTSAudio] nodeProvider=${nodeProvider}, companyId=${this.context.companyId}`);

      if (nodeProvider && nodeProvider !== 'disabled' && nodeProvider !== 'company_default') {
        // Node has its own TTS config
        ttsConfig = {
          provider: nodeProvider as TTSProviderType,
          voice: this.currentNodeTTSConfig.voice,
          apiKey: this.currentNodeTTSConfig.apiKey,
          azureRegion: this.currentNodeTTSConfig.azureRegion,
          format: (this.currentNodeTTSConfig.format as 'mp3' | 'wav' | 'ogg') || 'mp3'
        };
        ttsOptions = {
          voice: this.currentNodeTTSConfig.voice,
          format: (this.currentNodeTTSConfig.format as 'mp3' | 'wav' | 'ogg') || 'mp3',
          speed: this.currentNodeTTSConfig.speed,
          expressiveness: this.currentNodeTTSConfig.expressiveness,
          sentenceSilence: this.currentNodeTTSConfig.sentenceSilence
        };
        logger.info(`[TEST TTS] Using node config: ${ttsConfig.provider}`);
      } else if (this.context.companyId) {
        // Fallback to company config (including company_default)
        logger.info(`[TEST TTS] Fetching company config for companyId=${this.context.companyId}`);
        const company = await Company.findByPk(this.context.companyId);
        
        logger.info(`[TEST TTS] Company found: ${!!company}, ttsProvider=${company?.ttsProvider}`);

        if (!company || !company.ttsProvider || company.ttsProvider === 'disabled') {
          logger.debug(`[TEST TTS] TTS disabled for company ${this.context.companyId}`);
          return null;
        }

        ttsConfig = {
          provider: company.ttsProvider as TTSProviderType,
          voice: company.ttsConfig?.voice,
          apiKey: company.ttsConfig?.apiKey,
          azureRegion: company.ttsConfig?.azureRegion,
          format: (company.ttsConfig?.format as 'mp3' | 'wav' | 'ogg') || 'mp3'
        };
        ttsOptions = {
          voice: company.ttsConfig?.voice,
          format: (company.ttsConfig?.format as 'mp3' | 'wav' | 'ogg') || 'mp3',
          speed: company.ttsConfig?.speed,
          expressiveness: company.ttsConfig?.expressiveness,
          sentenceSilence: company.ttsConfig?.sentenceSilence
        };
        logger.info(`[TEST TTS] Using company config: ${ttsConfig.provider}`);
      } else {
        logger.warn(`[TEST TTS] No TTS config available - no companyId`);
        return null;
      }

      // Create provider and generate audio
      const provider = TTSServiceFactory.create(ttsConfig);

      // Check availability
      const isAvailable = await provider.isAvailable();
      if (!isAvailable) {
        logger.error(`[TEST TTS] Provider ${ttsConfig.provider} is not available`);
        return null;
      }

      // Generate audio
      logger.info(`[TEST TTS] Generating audio with ${ttsConfig.provider} (${text.length} chars)`);
      const audioBuffer = await provider.textToSpeech(text, ttsOptions);

      logger.info(`[TEST TTS] Audio generated successfully (${audioBuffer.length} bytes)`);
      return audioBuffer;

    } catch (error: any) {
      logger.error(`[TEST TTS] Error generating audio: ${error.message}`, {
        error: error.message,
        stack: error.stack
      });
      return null;
    }
  }
}

export default ExecuteFlowBuilderService;

