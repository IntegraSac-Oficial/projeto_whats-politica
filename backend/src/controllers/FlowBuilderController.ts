import { Request, Response } from "express";
import CreateFlowBuilderService from "../services/FlowBuilderService/CreateFlowBuilderService";
import ListFlowBuildersService from "../services/FlowBuilderService/ListFlowBuildersService";
import ShowFlowBuilderService from "../services/FlowBuilderService/ShowFlowBuilderService";
import UpdateFlowBuilderService from "../services/FlowBuilderService/UpdateFlowBuilderService";
import DeleteFlowBuilderService from "../services/FlowBuilderService/DeleteFlowBuilderService";
import { ClearIAAgentMemoryByContactService, ListIAAgentMemoryByContactService } from "../services/FlowBuilderService/IAAgentMemoryService";
import logger from "../utils/logger";
import { IHttpNode, ISqlNode, IAgendamentoNode, IGrupoNode, IIAAgentNode, IClassifierNode } from "@shared/types/FlowbuilderNodes";

type IndexQuery = {
  searchParam?: string;
  pageNumber?: string;
};

// List all flowbuilders
export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as IndexQuery;
  const { companyId } = req.user;

  const { flowBuilders, count, hasMore } = await ListFlowBuildersService({
    companyId,
    searchParam,
    pageNumber
  });

  return res.json({ flows: flowBuilders, count, hasMore });
};

// Create a new flowbuilder
export const store = async (req: Request, res: Response): Promise<Response> => {
  const { name, flow, variables, active } = req.body;
  const { id, companyId } = req.user;

  const flowBuilder = await CreateFlowBuilderService({
    name,
    flow,
    variables,
    userId: +id, // Convert string to number
    companyId,
    active
  });

  return res.status(201).json(flowBuilder);
};

// Show a specific flowbuilder
export const show = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const flowBuilder = await ShowFlowBuilderService({
    id,
    companyId
  });

  return res.status(200).json({ flow: flowBuilder });
};

// Show flow details (for FlowBuilderConfig page)
export const showFlow = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  logger.info(`🔧 [CONTROLLER DEBUG] showFlow called for flowId: ${id}, companyId: ${companyId}`);

  const flowBuilder = await ShowFlowBuilderService({
    id,
    companyId
  });

  logger.info(`🔧 [CONTROLLER DEBUG] FlowBuilder found: ${flowBuilder.id}`);
  logger.info(`🔧 [CONTROLLER DEBUG] FlowBuilder variables from DB: ${JSON.stringify(flowBuilder.variables)}`);

  const response = { 
    id: flowBuilder.id,
    name: flowBuilder.name,
    active: flowBuilder.active,
    flow: flowBuilder.flow || { nodes: [], connections: [] },
    variables: flowBuilder.variables || {}
  };

  logger.info(`✅ [CONTROLLER DEBUG] Returning response with variables: ${JSON.stringify(response.variables)}`);

  return res.status(200).json(response);
};

// Show full flow details
export const showFlowFull = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  const flowBuilder = await ShowFlowBuilderService({
    id,
    companyId
  });

  return res.status(200).json({ 
    id: flowBuilder.id,
    name: flowBuilder.name,
    active: flowBuilder.active,
    flow: flowBuilder.flow || { nodes: [], connections: [] },
    variables: flowBuilder.variables || {},
    userId: flowBuilder.userId,
    companyId: flowBuilder.companyId,
    createdAt: flowBuilder.createdAt,
    updatedAt: flowBuilder.updatedAt
  });
};

// Save/Update flow (used when editing the flow canvas)
export const saveFlow = async (req: Request, res: Response): Promise<Response> => {
  const { flowBuilderId, nodes, connections, variables } = req.body;
  const { companyId } = req.user;

  // DEBUG: Log da requisição de salvamento
  console.log('🔧 [DEBUG] saveFlow chamado:', {
    flowBuilderId,
    companyId,
    nodesCount: nodes?.length || 0,
    connectionsCount: connections?.length || 0,
    variablesKeys: variables ? Object.keys(variables) : [],
    timestamp: new Date().toISOString()
  });

  if (nodes && nodes.length > 0) {
    const singleBlockNodes = nodes.filter(n => n.type === 'singleBlock');
    singleBlockNodes.forEach((node, idx) => {
      console.log(`   📋 SingleBlock ${idx + 1}:`, {
        id: node.id,
        dataType: typeof node.data,
        elementsType: typeof node.data?.elements,
        elementsIsArray: Array.isArray(node.data?.elements),
        elementsValue: node.data?.elements,
        fullNodeData: node.data
      });
    });
  }

  // Guard: não enviar variables vazias para evitar apagar dados no DB
  const variablesPayload = variables && Object.keys(variables).length > 0 ? variables : undefined;

  const flowBuilder = await UpdateFlowBuilderService({
    id: flowBuilderId.toString(),
    companyId,
    flow: { nodes, connections },
    variables: variablesPayload
  });

  console.log('✅ [DEBUG] Flow salvo com sucesso:', {
    flowId: flowBuilder.id,
    updatedAt: flowBuilder.updatedAt
  });

  return res.status(200).json({ message: "Flow saved successfully", flow: flowBuilder });
};

// Update a flowbuilder
export const update = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { name, flow, variables, active } = req.body;
  const { companyId } = req.user;

  // DEBUG: Log da requisição de atualização
  console.log('🔧 [DEBUG] update chamado:', {
    flowId: id,
    companyId,
    name,
    hasFlow: !!flow,
    hasVariables: !!variables,
    active,
    timestamp: new Date().toISOString()
  });

  if (flow && typeof flow === 'object') {
    console.log('   📋 Flow recebido:', {
      nodesCount: flow.nodes?.length || 0,
      connectionsCount: flow.connections?.length || 0
    });
  }

  // Guard: não enviar variables vazias
  const variablesPayload = variables && Object.keys(variables).length > 0 ? variables : undefined;

  const flowBuilder = await UpdateFlowBuilderService({
    id,
    companyId,
    name,
    flow,
    variables: variablesPayload,
    active
  });

  console.log('✅ [DEBUG] FlowBuilder atualizado:', {
    flowId: flowBuilder.id,
    updatedAt: flowBuilder.updatedAt
  });

  return res.status(200).json(flowBuilder);
};

// Delete a flowbuilder
export const remove = async (req: Request, res: Response): Promise<Response> => {
  const { id } = req.params;
  const { companyId } = req.user;

  await DeleteFlowBuilderService({
    id,
    companyId
  });

  return res.status(200).json({ message: "FlowBuilder deleted successfully" });
};

// Duplicate a flowbuilder
export const duplicate = async (req: Request, res: Response): Promise<Response> => {
  const { flowId } = req.body;
  const { id: userId, companyId } = req.user;

  // Get the original flow
  const originalFlow = await ShowFlowBuilderService({
    id: flowId.toString(),
    companyId
  });

  // Create a copy with a new name
  const duplicatedFlow = await CreateFlowBuilderService({
    name: `${originalFlow.name} (cópia)`,
    flow: originalFlow.flow || { nodes: [], connections: [] },
    variables: originalFlow.variables || {},
    userId: +userId,
    companyId,
    active: false // Duplicated flows start as inactive
  });

  return res.status(201).json({ 
    message: "Flow duplicated successfully", 
    flow: duplicatedFlow 
  });
};

// Test HTTP request
export const testHttp = async (req: Request, res: Response): Promise<Response> => {
  const { method, url, queryParams, headers, body, variables } = req.body;

  try {
    // Import HttpNodeExecutor
    const { HttpNodeExecutor } = await import("../services/FlowBuilderService/NodeExecutors/HttpNodeExecutor");

    // Create a mock HTTP node with the test data
    const mockNode: IHttpNode = {
      id: "test-node",
      type: "http",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        method,
        url,
        headers: headers || [],
        queryParams: queryParams || [],
        body: body || "",
        setters: {},
        variablesTestValues: {}
      }
    };

    // Execute the HTTP request
    const result = await HttpNodeExecutor.execute(mockNode, variables || {});

    return res.status(200).json({
      success: result.success,
      data: result.data,
      status: result.status,
      headers: result.headers,
      error: result.error
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// Test SQL query
export const testSql = async (req: Request, res: Response): Promise<Response> => {
  const { query, database, dbConfig, timeout, variables } = req.body;

  try {
    // Import SqlNodeExecutor
    const SqlNodeExecutor = (await import("../services/FlowBuilderService/NodeExecutors/SqlNodeExecutor")).default;

    // Create a mock SQL node with the test data
    const mockNode: ISqlNode = {
      id: "test-node",
      type: "sql",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        type: database, // MySQL, PostgreSQL, etc.
        host: dbConfig.host,
        port: dbConfig.port || (database === "MySQL" ? "3306" : "5432"),
        database: dbConfig.databaseName,
        user: dbConfig.username,
        password: dbConfig.password,
        query: query,
        setters: {}
      }
    };

    // Execute the SQL query
    const result = await SqlNodeExecutor.execute(mockNode, variables || {});

    return res.status(200).json({
      success: result.success,
      data: result.data,
      rowCount: result.rowCount,
      error: result.error
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// Test agendamento
export const testAgendamento = async (req: Request, res: Response): Promise<Response> => {
  const { apiUrl, apiToken, operation, parameters, variables } = req.body;

  console.log('🔍 [AGENDAMENTO TEST] Dados recebidos:', {
    apiUrl,
    apiToken: apiToken ? '***' : 'undefined',
    operation,
    parameters,
    variables
  });

  try {
    // Import AgendamentoNodeExecutor
    const { AgendamentoNodeExecutor } = await import("../services/FlowBuilderService/NodeExecutors/AgendamentoNodeExecutor");

    // Create a mock agendamento node with the test data
    const mockNode: IAgendamentoNode = {
      id: "test-node",
      type: "agendamento",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        apiUrl,
        apiToken,
        operation,
        endpoint: "",
        parameters: parameters || {},
        setters: {},
        variablesTestValues: {},
        configured: true
      }
    };

    // Execute the agendamento request
    const result = await AgendamentoNodeExecutor.test(mockNode, variables || {});

    return res.status(200).json({
      success: result.success,
      data: result.data,
      status: result.status,
      headers: result.headers,
      error: result.error
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// Test grupo
export const testGrupo = async (req: Request, res: Response): Promise<Response> => {
  const { apiUrl, apiToken, operation, parameters, variables } = req.body;

  console.log('🔍 [GRUPO TEST] Dados recebidos:', {
    apiUrl,
    apiToken: apiToken ? '***' : 'undefined',
    operation,
    parameters,
    variables
  });

  try {
    // Import GrupoNodeExecutor
    const { GrupoNodeExecutor } = await import("../services/FlowBuilderService/NodeExecutors/GrupoNodeExecutor");

    // Create a mock grupo node with the test data
    const mockNode: IGrupoNode = {
      id: "test-node",
      type: "grupo",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        apiUrl: apiUrl || '',
        apiToken,
        operation,
        endpoint: "",
        parameters: parameters || {},
        setters: {},
        variablesTestValues: {},
        configured: true
      }
    };

    // Execute the grupo request
    const result = await GrupoNodeExecutor.test(mockNode, variables || {});

    return res.status(200).json({
      success: result.success,
      data: result.data,
      status: result.status,
      headers: result.headers,
      error: result.error
    });

  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// Test IA Agent
export const testIAAgent = async (req: Request, res: Response): Promise<Response> => {
  const { 
    model, 
    modelName, 
    systemPrompt, 
    userPromptTemplate,
    testMessage, // Mensagem de teste do usuário
    temperature, 
    maxTokens,
    enableMemory,
    memoryTurnLimit,
    memoryContextWindow,
    apiKey,
    customEndpoint,
    variables 
  } = req.body;

  try {
    // Import IAAgentNodeExecutor
    const { IAAgentNodeExecutor } = await import("../services/FlowBuilderService/NodeExecutors/IAAgentNodeExecutor");

    // Criar conversationId de teste único para cada sessão de teste
    // Isso permite testar a memória sem interferir em conversas reais
    const testConversationId = `test-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    const testFlowId = 0; // ID fictício para testes
    const companyId = req.user?.companyId || 0;

    // Create a mock IA Agent node with the test data
    const mockNode: IIAAgentNode = {
      id: "test-node",
      type: "iaAgent",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        model: model || "openai",
        modelName: modelName || "gpt-4o",
        systemPrompt: systemPrompt || "Você é um assistente útil.",
        userPromptTemplate: userPromptTemplate || "{{message}}",
        temperature: temperature || 0.7,
        maxTokens: maxTokens || 2000,
        enableMemory: enableMemory || false,
        openaiApiKey: model === "openai" ? apiKey : "",
        anthropicApiKey: model === "anthropic" ? apiKey : "",
        geminiApiKey: model === "gemini" ? apiKey : "",
        groqApiKey: model === "groq" ? apiKey : "",
        customEndpoint: model === "custom" ? customEndpoint : "",
        memoryTurnLimit: memoryTurnLimit || 10,
        memoryContextWindow: memoryContextWindow || 4000,
        tools: [],
        setters: {}
      }
    };

    // Criar variáveis de teste incluindo a mensagem do usuário
    // IMPORTANTE: testMessage sempre tem prioridade sobre variables para garantir que a mensagem de teste seja usada
    // Primeiro, criar um objeto base com variables (se existir), mas REMOVER mensagem_usuario, message e userInput
    // para evitar conflitos
    const baseVariables = { ...(variables || {}) };
    
    // Remover variáveis que serão sobrescritas pelo testMessage
    delete baseVariables.mensagem_usuario;
    delete baseVariables.message;
    delete baseVariables.userInput;
    
    // Depois, adicionar testMessage com PRIORIDADE MÁXIMA
    // Se testMessage estiver vazio, usar string vazia (não usar valor de variables)
    const testVariables = {
      ...baseVariables,
      // Estas variáveis têm PRIORIDADE MÁXIMA e sempre usam testMessage (mesmo que vazio)
      message: testMessage !== undefined && testMessage !== null ? String(testMessage) : "",
      userInput: testMessage !== undefined && testMessage !== null ? String(testMessage) : "",
      mensagem_usuario: testMessage !== undefined && testMessage !== null ? String(testMessage) : ""
    };
    
    logger.info(`[TestIAAgent] ========== VARIÁVEIS DE TESTE ==========`);
    logger.info(`[TestIAAgent] testMessage recebido: '${testMessage}'`);
    logger.info(`[TestIAAgent] variables recebidas do frontend: ${JSON.stringify(baseVariables)}`);
    logger.info(`[TestIAAgent] testVariables finais (após aplicar testMessage): ${JSON.stringify({
      ...testVariables,
      // Não logar valores sensíveis se houver
      mensagem_usuario: testVariables.mensagem_usuario?.substring(0, 100) || 'vazio',
      message: testVariables.message?.substring(0, 100) || 'vazio',
      userInput: testVariables.userInput?.substring(0, 100) || 'vazio'
    })}`);
    logger.info(`[TestIAAgent] userPromptTemplate: '${userPromptTemplate}'`);
    logger.info(`[TestIAAgent] Verificando se mensagem_usuario será substituído corretamente...`);
    
    // Verificar se o template contém a variável
    if (userPromptTemplate && userPromptTemplate.includes('{{mensagem_usuario}}')) {
      logger.info(`[TestIAAgent] ✅ Template contém {{mensagem_usuario}}, valor será: '${testVariables.mensagem_usuario}'`);
    } else if (userPromptTemplate && userPromptTemplate.includes('{{message}}')) {
      logger.info(`[TestIAAgent] ✅ Template contém {{message}}, valor será: '${testVariables.message}'`);
    } else if (userPromptTemplate && userPromptTemplate.includes('{{userInput}}')) {
      logger.info(`[TestIAAgent] ✅ Template contém {{userInput}}, valor será: '${testVariables.userInput}'`);
    } else {
      logger.warn(`[TestIAAgent] ⚠️ Template não contém nenhuma variável conhecida. Template: '${userPromptTemplate}'`);
    }

    // Execute the IA Agent request with memory support if enabled
    const result = await IAAgentNodeExecutor.execute(
      mockNode, 
      testVariables, 
      [], // conversationHistory (legado)
      enableMemory ? testConversationId : undefined,
      enableMemory ? testFlowId : undefined,
      enableMemory ? companyId : undefined
    );

    return res.status(200).json({
      success: result.success,
      response: result.response,
      error: result.error,
      // Incluir informação sobre memória para debug
      ...(enableMemory ? { 
        memoryInfo: {
          conversationId: testConversationId,
          enabled: true,
          turnLimit: memoryTurnLimit,
          contextWindow: memoryContextWindow
        }
      } : {})
    });

  } catch (error: any) {
    logger.error(`Error testing IA Agent: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

export const testClassifier = async (req: Request, res: Response): Promise<Response> => {
  const { 
    model, 
    modelName, 
    systemPrompt, 
    userPromptTemplate,
    testPrompt, // Mensagem de teste do usuário
    temperature, 
    maxTokens,
    outputs,
    variables,
    openaiApiKey,
    anthropicApiKey,
    geminiApiKey,
    groqApiKey,
    customEndpoint,
    customHeaders,
    apiKey
  } = req.body;

  try {
    // Import ClassifierNodeExecutor
    const { ClassifierNodeExecutor } = await import("../services/FlowBuilderService/NodeExecutors/ClassifierNodeExecutor");

    // Create a mock Classifier node with the test data
    const mockNode: IClassifierNode = {
      id: "test-classifier-node",
      type: "classifier",
      position: { x: 0, y: 0 },
      style: { backgroundColor: "", color: "" },
      width: 0,
      height: 0,
      selected: false,
      positionAbsolute: { x: 0, y: 0 },
      dragging: false,
      data: {
        model: model || "openai",
        modelName: modelName || "gpt-4o",
        systemPrompt: systemPrompt || "Você é um classificador de mensagens.",
        userPromptTemplate: userPromptTemplate || "{{message}}",
        temperature: temperature || 0.7,
        maxTokens: maxTokens || 100,
        outputs: outputs || [
          { id: "1", label: "Categoria 1", value: "cat1" },
          { id: "2", label: "Categoria 2", value: "cat2" }
        ],
        openaiApiKey: model === "openai" ? (openaiApiKey || apiKey) : "",
        anthropicApiKey: model === "anthropic" ? (anthropicApiKey || apiKey) : "",
        geminiApiKey: model === "gemini" ? (geminiApiKey || apiKey) : "",
        groqApiKey: model === "groq" ? (groqApiKey || apiKey) : "",
        customEndpoint: model === "custom" ? customEndpoint : "",
        customHeaders: model === "custom" && customHeaders ? (typeof customHeaders === 'string' ? JSON.parse(customHeaders) : customHeaders) : undefined,
        apiKey: apiKey || ""
      }
    };

    // Criar variáveis de teste incluindo a mensagem do usuário
    // IMPORTANTE: testPrompt sempre tem prioridade sobre variables para garantir que a mensagem de teste seja usada
    // Primeiro, criar um objeto base com variables (se existir), mas REMOVER mensagem_usuario, message e userInput
    // para evitar conflitos
    const baseVariables = { ...(variables || {}) };
    
    // Remover variáveis que serão sobrescritas pelo testPrompt
    delete baseVariables.mensagem_usuario;
    delete baseVariables.message;
    delete baseVariables.userInput;
    
    // Depois, adicionar testPrompt com PRIORIDADE MÁXIMA
    // Se testPrompt estiver vazio, usar string vazia (não usar valor de variables)
    const testVariables = {
      ...baseVariables,
      // Estas variáveis têm PRIORIDADE MÁXIMA e sempre usam testPrompt (mesmo que vazio)
      message: testPrompt !== undefined && testPrompt !== null ? String(testPrompt) : "",
      userInput: testPrompt !== undefined && testPrompt !== null ? String(testPrompt) : "",
      mensagem_usuario: testPrompt !== undefined && testPrompt !== null ? String(testPrompt) : ""
    };
    
    logger.info(`[TestClassifier] ========== VARIÁVEIS DE TESTE ==========`);
    logger.info(`[TestClassifier] testPrompt recebido: '${testPrompt}'`);
    logger.info(`[TestClassifier] variables recebidas do frontend: ${JSON.stringify(baseVariables)}`);
    logger.info(`[TestClassifier] testVariables finais (após aplicar testPrompt): ${JSON.stringify({
      ...testVariables,
      // Não logar valores sensíveis se houver
      mensagem_usuario: testVariables.mensagem_usuario?.substring(0, 100) || 'vazio',
      message: testVariables.message?.substring(0, 100) || 'vazio',
      userInput: testVariables.userInput?.substring(0, 100) || 'vazio'
    })}`);
    logger.info(`[TestClassifier] userPromptTemplate: '${userPromptTemplate}'`);
    logger.info(`[TestClassifier] Verificando se mensagem_usuario será substituído corretamente...`);
    
    // Verificar se o template contém a variável
    if (userPromptTemplate && userPromptTemplate.includes('{{mensagem_usuario}}')) {
      logger.info(`[TestClassifier] ✅ Template contém {{mensagem_usuario}}, valor será: '${testVariables.mensagem_usuario}'`);
    } else if (userPromptTemplate && userPromptTemplate.includes('{{message}}')) {
      logger.info(`[TestClassifier] ✅ Template contém {{message}}, valor será: '${testVariables.message}'`);
    } else if (userPromptTemplate && userPromptTemplate.includes('{{userInput}}')) {
      logger.info(`[TestClassifier] ✅ Template contém {{userInput}}, valor será: '${testVariables.userInput}'`);
    } else {
      logger.warn(`[TestClassifier] ⚠️ Template não contém nenhuma variável conhecida. Template: '${userPromptTemplate}'`);
    }

    // Execute the Classifier request
    const result = await ClassifierNodeExecutor.execute(
      mockNode, 
      testVariables
    );

    return res.status(200).json({
      success: result.success,
      selectedOutput: result.selectedOutput,
      outputs: result.outputs,
      error: result.error
    });

  } catch (error: any) {
    logger.error(`Error testing Classifier: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// Execute a flowbuilder
export const execute = async (req: Request, res: Response): Promise<Response> => {
  const { id: flowId } = req.params;
  const { ticketId, contactId, message } = req.body;
  const { companyId } = req.user;

  const ExecuteFlowBuilderService = (await import("../services/FlowBuilderService/ExecuteFlowBuilderService")).default;
  const executor = new ExecuteFlowBuilderService();

  await executor.execute({
    flowId,
    ticketId,
    contactId,
    message,
    companyId
  });

  return res.status(200).json({ 
    message: "Flow execution started successfully"
  });
};

// Test a flowbuilder (without creating real tickets or sending messages)
export const test = async (req: Request, res: Response): Promise<Response> => {
  const { id: flowId } = req.params;
  const { message, variables, sessionId, userInput } = req.body;
  const { companyId } = req.user;

  try {
    const ExecuteFlowBuilderService = (await import("../services/FlowBuilderService/ExecuteFlowBuilderService")).default;
    const executor = new ExecuteFlowBuilderService();

    const result = await executor.test({
      flowId,
      companyId,
      message: message || "",
      testVariables: variables || {},
      sessionId: sessionId || null,
      userInput: userInput || null
    });

    return res.status(200).json(result);
  } catch (error: any) {
    logger.error(`Error testing flow ${flowId}: ${error}`);
    return res.status(500).json({
      success: false,
      error: error.message || "Erro ao testar fluxo",
      messages: [],
      variables: {},
      nodesExecuted: [],
      executionTime: 0,
      waitingForInput: false
    });
  }
};

// Clear IA Agent memory by contact
export const clearIAAgentMemoryByContact = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { contactId } = req.params;
    const { nodeId, flowId } = req.query;
    const { companyId } = req.user;

    if (!contactId) {
      return res.status(400).json({
        success: false,
        error: "contactId é obrigatório"
      });
    }

    const deletedCount = await ClearIAAgentMemoryByContactService(
      parseInt(contactId),
      companyId,
      nodeId as string | undefined,
      flowId ? parseInt(flowId as string) : undefined
    );

    return res.status(200).json({
      success: true,
      message: `Memória limpa com sucesso`,
      deletedCount
    });
  } catch (error: any) {
    logger.error(`Error clearing IA Agent memory by contact: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

// List IA Agent memories by contact
export const listIAAgentMemoryByContact = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { contactId } = req.params;
    const { limit } = req.query;
    const { companyId } = req.user;

    if (!contactId) {
      return res.status(400).json({
        success: false,
        error: "contactId é obrigatório"
      });
    }

    const memories = await ListIAAgentMemoryByContactService(
      parseInt(contactId),
      companyId,
      limit ? parseInt(limit as string) : 50
    );

    return res.status(200).json({
      success: true,
      memories,
      count: memories.length
    });
  } catch (error: any) {
    logger.error(`Error listing IA Agent memory by contact: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message || "Erro interno do servidor"
    });
  }
};

