import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Message from "../../models/Message";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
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
  IConnections,
  ISqlNode,
  IHttpNode,
  IIAAgentNode,
  ITagNode,
  ILaneNode,
  ITicketNode,
  IRandomizerNode,
  IFlowNode,
  IAgendamentoNode,
  ICarteiraNode
} from "@shared/types/FlowbuilderNodes";
import { SqlNodeExecutor } from "./NodeExecutors/SqlNodeExecutor";
import { HttpNodeExecutor } from "./NodeExecutors/HttpNodeExecutor";
import { IAAgentNodeExecutor } from "./NodeExecutors/IAAgentNodeExecutor";
import { AgendamentoNodeExecutor } from "./NodeExecutors/AgendamentoNodeExecutor";
import { CarteiraNodeExecutor } from "./NodeExecutors/CarteiraNodeExecutor";

interface ExecuteRequest {
  flowId: number | string;
  ticketId: number;
  contactId: number;
  message?: string;
  companyId: number;
  variables?: Record<string, any>;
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
  messages: Array<{ type: string; content: string; timestamp: number }>;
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
}

const testSessions = new Map<string, TestSession>();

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
  
  // Test mode
  private isTestMode: boolean = false;
  private testMessages: Array<{ type: string; content: string; timestamp: number }> = [];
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
    variables
  }: ExecuteRequest): Promise<void> {
    try {
      // Load flow
      await this.loadFlow(flowId, companyId);
      
      // Load ticket and contact
      const ticket = await Ticket.findByPk(ticketId);
      const contact = await Contact.findByPk(contactId);

      if (!ticket || !contact) {
        throw new AppError("Ticket or Contact not found", 404);
      }

      // Initialize context
      this.initializeContext(ticket, contact, message, +flowId, companyId, variables);
      
      // Initialize execution tracking
      this.executionStartTime = Date.now();
      this.nodesExecutedCount = 0;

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
        throw new AppError("Start node not found in flow", 400);
      }

      // Execute flow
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
    this.nodes = flow?.nodes || [];
    this.connections = flow?.connections || [];

    logger.info(`Flow ${flowId} loaded with ${this.nodes.length} nodes`);
  }

  /**
   * Initialize execution context
   */
  private initializeContext(
    ticket: Ticket,
    contact: Contact,
    message: string | undefined,
    flowId: number,
    companyId: number,
    externalVariables?: Record<string, any>
  ): void {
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
    
    // Add system variables
    this.context = {
      ticket,
      contact,
      flowId,
      companyId,
      currentNodeId: null,
      userInput: message,
      variables: {
        ...variables,
        // System variables
        firstName: contact.name?.split(" ")[0] || "",
        name: contact.name || "",
        number: contact.number || "",
        ticketId: ticket.id,
        user: ticket.userId || "",
        ms: Date.now(),
        hour: new Date().getHours(),
        date: new Date().toLocaleDateString("pt-BR"),
        dataHora: new Date().toLocaleString("pt-BR"),
        weekDay: new Date().getDay(),
        queue: ticket.queueId || "",
        connection: ticket.whatsappId || ""
      }
    };
    
    logger.info(`✅ [CONTEXT DEBUG] Final context variables: ${JSON.stringify(this.context.variables)}`);
  }

  /**
   * Get start node from flow
   */
  private getStartNode(): TNodes | null {
    return this.nodes.find(node => node.type === "start") || null;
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

    logger.info(`[DEBUG] Found connection:`, connection);
    const nextNode = this.nodes.find(node => node.id === connection.target) || null;
    logger.info(`[DEBUG] Next node:`, nextNode ? { id: nextNode.id, type: nextNode.type } : null);
    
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
      switch (node.type) {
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
        case "carteira":
          await this.executeCarteiraNode(node as ICarteiraNode);
          break;
        case "iaAgent":
          await this.executeIAAgentNode(node as IIAAgentNode);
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
          logger.warn(`Node type ${node.type} not implemented yet`);
          // Don't continue automatically for unimplemented node types
          // This prevents fallback to first connection
          logger.error(`Cannot continue execution: Node type ${node.type} is not implemented`);
          throw new AppError(`Node type ${node.type} is not implemented`, 501);
      }
    } catch (error) {
      logger.error(`Error executing node ${node.id}: ${error}`);
      logger.error(`Error details:`, error);
      // Don't continue to next node on error - this was causing the fallback to first connection
      throw error;
    }
  }

  /**
   * Continue to next node
   */
  private async continueToNextNode(currentNodeId: string, handle?: string): Promise<void> {
    const nextNode = this.getNextNode(currentNodeId, handle);
    
    if (nextNode) {
      await this.executeNode(nextNode);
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
    
    // Execute elements in sequence
    for (const elementId of node.data.seq || []) {
      logger.info(`Processing element: ${elementId}`);
      
      // Access element by key (elements is an object, not array)
      const element = node.data.elements[elementId];
      
      if (!element) {
        logger.warn(`Element ${elementId} not found in elements`);
        continue;
      }

      logger.info(`Element data:`, JSON.stringify(element, null, 2));

      if (element.type === "message") {
        // Use 'content' field instead of 'value'
        const message = this.replaceVariables(element.content || element.value || "");
        logger.info(`Sending message: ${message}`);
        await this.sendMessage(message);
      } else if (element.type === "interval") {
        const seconds = parseInt(element.seconds || element.value || "0", 10);
        logger.info(`Waiting ${seconds} seconds`);
        await this.delay(seconds * 1000);
      } else if (element.type === "img" || element.type === "image" || element.type === "audio" || element.type === "video" || element.type === "file") {
        logger.info(`Sending media: ${element.type}`);
        await this.sendMediaMessage(element);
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
        
        // Save variables and continue to next node
        await this.saveVariablesToFlowBuilder();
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
    
    let matchedConditionIndex = -1;

    try {
      // Evaluate all conditions
      if (node.data.conditions && node.data.conditions.length > 0) {
        logger.info(`[DEBUG IF] Evaluating ${node.data.conditions.length} conditions`);
        
        for (let i = 0; i < node.data.conditions.length; i++) {
          const condition = node.data.conditions[i];
          logger.info(`[DEBUG IF] Evaluating condition ${i}:`, condition);
          
          // Handle variable name - check if it already has {{}} or not
          let variableName = condition.variable;
          if (!variableName.startsWith('{{')) {
            variableName = `{{${variableName}}}`;
          }
          
          const variableValue = this.replaceVariables(variableName);
          const compareValue = this.replaceVariables(condition.value);
          
          logger.info(`[DEBUG IF] Variable name: "${variableName}", Variable value: "${variableValue}", Compare value: "${compareValue}", Operator: "${condition.operator}"`);
          
          const result = this.evaluateCondition(variableValue, condition.operator, compareValue);
          logger.info(`[DEBUG IF] Condition ${i} result: ${result}`);
          
          if (result) {
            matchedConditionIndex = i;
            logger.info(`[DEBUG IF] Condition ${i} matched! Breaking evaluation.`);
            break;
          }
        }
      }
    } catch (error) {
      logger.error(`[DEBUG IF] Error evaluating condition: ${error}`);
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

    logger.info(`[DEBUG IF] Continuing to next node with handle: ${handle}`);
    await this.continueToNextNode(node.id, handle);
  }

  /**
   * Execute INPUT node (wait for user input)
   */
  private async executeInputNode(node: IInputNode): Promise<void> {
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
   */
  private async executeEndNode(node: IEndNode): Promise<void> {
    logger.info("Flow execution ended");
    
    // End node just marks the end of flow
    // Ticket closing logic can be added here if needed
  }

  /**
   * Helper: Send message via WhatsApp
   */
  private async sendMessage(text: string): Promise<void> {
    // In test mode, just capture the message instead of sending
    if (this.isTestMode) {
      this.testMessages.push({
        type: "message",
        content: text,
        timestamp: Date.now()
      });
      logger.info(`[TEST] Message would be sent: ${text}`);
      return;
    }

    try {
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

    } catch (error) {
      logger.error(`Error sending message: ${error}`);
      throw error;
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
      
      const mediaData = element.original || element.value || element.fileUrl;
      const fileName = element.fileName || element.value || "media";
      
      if (!mediaData) {
        logger.warn(`Media data not found for element ${element.number}`);
        return;
      }

      logger.info(`Sending ${element.type} with fileName: ${fileName}`);

      let options: any = {};
      
      // Check if mediaData is base64 (starts with data:)
      if (mediaData.startsWith('data:')) {
        // Extract base64 data and mime type
        const [mimeInfo, base64Data] = mediaData.split(',');
        const mimeType = mimeInfo.match(/data:([^;]+)/)?.[1] || 'application/octet-stream';
        const buffer = Buffer.from(base64Data, 'base64');
        
        logger.info(`Processing base64 media with mimeType: ${mimeType}`);
        
        // Create options based on media type
        if (mimeType.startsWith('image/')) {
          options = {
            image: buffer,
            caption: ""
          };
        } else if (mimeType.startsWith('video/')) {
          options = {
            video: buffer,
            caption: "",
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
            caption: ""
          };
        }
      } else {
        // Assume it's a file path
        const { getMessageOptions } = await import("../WbotServices/SendWhatsAppMedia");
        options = await getMessageOptions(
          fileName,
          mediaData,
          String(this.context.companyId),
          ""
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
    let result = text;

    // Replace {{variableName}} with actual values
    Object.keys(this.context.variables).forEach(key => {
      const placeholder = `{{${key}}}`;
      const value = String(this.context.variables[key] || "");
      result = result.split(placeholder).join(value);
    });

    return result;
  }

  /**
   * Helper: Evaluate condition
   */
  private evaluateCondition(left: string, operator: string, right: string): boolean {
    switch (operator) {
      case "equals_to":
        return left === right;
      case "not_equals_to":
        return left !== right;
      case "contains":
        return left.includes(right);
      case "greater_than":
        return Number(left) > Number(right);
      case "less_than":
        return Number(left) < Number(right);
      case "greater_than_or_equals":
        return Number(left) >= Number(right);
      case "less_than_or_equals":
        return Number(left) <= Number(right);
      default:
        return false;
    }
  }

  /**
   * Execute SQL node
   */
  private async executeSqlNode(node: ISqlNode): Promise<void> {
    const result = await SqlNodeExecutor.execute(node, this.context.variables);
    
    if (result.success) {
      logger.info(`SQL query executed successfully. Rows: ${result.rowCount}`);
      
      // Save modified variables back to FlowBuilder
      await this.saveVariablesToFlowBuilder();
    } else {
      logger.error(`SQL query failed: ${result.error}`);
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute HTTP node
   */
  private async executeHttpNode(node: IHttpNode): Promise<void> {
    const result = await HttpNodeExecutor.execute(node, this.context.variables);
    
    if (result.success) {
      logger.info(`HTTP request successful. Status: ${result.status}`);
      
      // Save modified variables back to FlowBuilder
      await this.saveVariablesToFlowBuilder();
    } else {
      logger.error(`HTTP request failed: ${result.error}`);
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute AGENDAMENTO node
   */
  private async executeAgendamentoNode(node: IAgendamentoNode): Promise<void> {
    const result = await AgendamentoNodeExecutor.execute(node, this.context.variables);
    
    if (result.success) {
      logger.info(`Agendamento request successful. Status: ${result.status}`);
      
      // Save modified variables back to FlowBuilder
      await this.saveVariablesToFlowBuilder();
    } else {
      logger.error(`Agendamento request failed: ${result.error}`);
    }
    
    await this.continueToNextNode(node.id);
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
    const result = await IAAgentNodeExecutor.execute(node, this.context.variables);
    
    if (result.success && result.response) {
      await this.sendMessage(result.response);
      logger.info(`IA Agent responded`);
    } else {
      logger.error(`IA Agent failed: ${result.error}`);
    }
    
    await this.continueToNextNode(node.id);
  }

  /**
   * Execute TAG node
   */
  private async executeTagNode(node: ITagNode): Promise<void> {
    const { tagIds, method } = node.data;
    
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
    const { laneId, method } = node.data;
    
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
        await this.continueToNextNode(node.id);
        return;
      }
      
      // Generate random number from 0 to 100
      const random = Math.random() * 100;
      logger.info(`[RANDOMIZER] Generated random number: ${random.toFixed(2)}`);
      
      // Find which option to execute based on percentages
      let accumulated = 0;
      let selectedHandle = null;
      let selectedIndex = -1;
      
      for (let i = 0; i < percentages.length; i++) {
        accumulated += percentages[i];
        logger.info(`[RANDOMIZER] Index ${i}: percentage=${percentages[i]}%, accumulated=${accumulated.toFixed(2)}%`);
        
        if (random <= accumulated) {
          selectedHandle = `a${i + 1}`; // Frontend uses a1, a2, a3, etc.
          selectedIndex = i;
          break;
        }
      }
      
      // Fallback to first option if no match
      if (!selectedHandle) {
        selectedHandle = 'a1';
        selectedIndex = 0;
        logger.warn(`[RANDOMIZER] No handle selected, using fallback: ${selectedHandle}`);
      }
      
      logger.info(`[RANDOMIZER] Node ${node.id} selected handle "${selectedHandle}" (index ${selectedIndex}) with random: ${random.toFixed(2)}%, accumulated: ${accumulated.toFixed(2)}%`);
      
      // Continue to the selected path
      await this.continueToNextNode(node.id, selectedHandle);
    } catch (error) {
      logger.error(`[RANDOMIZER] Error executing RANDOMIZER node: ${error}`);
      // Fallback to default path on error
      await this.continueToNextNode(node.id);
    }
  }

  /**
   * Execute CALL FLOW node (SubFlow)
   */
  private async executeCallFlowNode(node: IFlowNode): Promise<void> {
    const { flowId, flowName } = node.data;
    
    try {
      logger.info(`Calling sub-flow "${flowName}" (ID: ${flowId}) from node ${node.id}`);
      
      // Create new instance to execute sub-flow
      const subFlowExecutor = new ExecuteFlowBuilderService();
      
      // Execute sub-flow with current context
      await subFlowExecutor.execute({
        flowId,
        ticketId: this.context.ticket.id,
        contactId: this.context.contact.id,
        companyId: this.context.companyId,
        message: this.context.userInput,
        variables: { ...this.context.variables } // Pass a copy of variables
      });
      
      logger.info(`Sub-flow "${flowName}" completed successfully`);
      
      // Continue to next node after sub-flow completes
      await this.continueToNextNode(node.id);
    } catch (error) {
      logger.error(`Error executing CallFlow node: ${error}`);
      // Continue even if sub-flow fails
      await this.continueToNextNode(node.id);
    }
  }

  /**
   * Pause execution and save state
   */
  private async pauseExecution(currentNodeId: string, variableName: string): Promise<void> {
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
      
      await FlowExecution.create({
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
      
      // Load ticket and contact
      const ticket = await Ticket.findByPk(execution.ticketId);
      const contact = await Contact.findByPk(execution.contactId);
      
      if (!ticket || !contact) {
        throw new AppError("Ticket or Contact not found", 404);
      }
      
      // Restore context
      this.initializeContext(ticket, contact, userInput, execution.flowBuilderId, execution.companyId);
      this.context.variables = execution.variables;
      this.context.userInput = userInput;
      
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
    } catch (error) {
      logger.error(`Error resuming execution: ${error}`);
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
   * Helper: Delay
   */
  private delay(ms: number): Promise<void> {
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

    this.context = {
      ticket: mockTicket,
      contact: mockContact,
      flowId: +flowId,
      companyId,
      currentNodeId: null,
      userInput: message,
      variables: {
        ...variables,
        // System variables
        firstName: mockContact.name?.split(" ")[0] || "Teste",
        name: mockContact.name || "Contato de Teste",
        number: mockContact.number || "5511999999999",
        ticketId: mockTicket.id,
        user: mockTicket.userId || "",
        ms: Date.now(),
        hour: new Date().getHours(),
        date: new Date().toLocaleDateString("pt-BR"),
        dataHora: new Date().toLocaleString("pt-BR"),
        weekDay: new Date().getDay(),
        queue: mockTicket.queueId || "",
        connection: mockTicket.whatsappId || ""
      }
    };

    // Initialize execution tracking
    this.executionStartTime = Date.now();
    this.nodesExecutedCount = 0;
  }

  /**
   * Test flow execution without creating real tickets or sending messages
   * Returns immediately if flow pauses (waiting for input)
   */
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
    messages: Array<{ type: string; content: string; timestamp: number }>;
    variables: Record<string, any>;
    nodesExecuted: string[];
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
      this.nodes = flow?.nodes || [];
      this.connections = flow?.connections || [];

      // Check if resuming from existing session
      let session = testSessions.get(sessionIdToUse);
      
      if (session && userInput) {
        // Restore state from session
        this.flowBuilder = session.flowBuilder;
        this.nodes = session.nodes;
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
        
        // Set the variable we were waiting for
        if (this.testPausedState && this.testPausedState.variableName) {
          this.context.variables[this.testPausedState.variableName] = userInput;
        }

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
          }
          
          // Continue execution from paused node
          this.testPausedState = null;
          await this.executeNode(pausedNode);
        } else {
          logger.error(`[TEST] Paused node not found: ${this.testPausedState!.currentNodeId}`);
        }
      } else {
        // Initialize new test execution
        this.initializeTestExecution({
          flowId,
          companyId,
          message,
          testVariables
        });

        // Get start node
        const startNode = this.getStartNode();
        if (!startNode) {
          throw new AppError("Start node not found in flow", 400);
        }

        // Execute flow
        await this.executeNode(startNode);
      }

      // Save session state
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
        nodesExecutedCount: this.nodesExecutedCount
      };
      testSessions.set(sessionIdToUse, session);

      // Check if execution paused (waiting for input)
      if (this.testPausedState && this.testPausedState.waitingForInput) {
        const executionTime = Date.now() - startTime;
        return {
          success: true,
          messages: this.testMessages,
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

      return {
        success: true,
        messages: this.testMessages,
        variables: this.context.variables,
        nodesExecuted: this.testNodesExecuted,
        actions: this.testActions,
        executionTime,
        waitingForInput: false,
        sessionId: sessionIdToUse
      };

    } catch (error: any) {
      testError = error.message || String(error);
      logger.error(`[TEST] Error executing flow test: ${error}`);
      
      return {
        success: false,
        messages: this.testMessages,
        variables: this.context?.variables || {},
        nodesExecuted: this.testNodesExecuted,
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
}

export default ExecuteFlowBuilderService;

