import { IIAAgentNode, IIAAgentNodeData } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import OpenAI from "openai";
import { GetIAAgentMemoryService, SaveIAAgentMemoryService } from "../IAAgentMemoryService";
import { limitMessagesToTokenBudget } from "../../../utils/tokenEstimator";
import { 
  IAAgentAutonomousOutput, 
  ConversationSummary, 
  IAAgentNodeInput 
} from "@shared/types/FlowExecutionContext";
import { TTSServiceFactory, TTSConfig, TTSProviderType } from "../../TTSService";
import Company from "../../../models/Company";
import fs from "fs";
import path from "path";
import { getWbot } from "../../../libs/wbot";

interface IAAgentExecutorResult {
  success: boolean;
  response?: string;
  error?: string;
  // NOVO: Propriedades para modo autônomo
  type?: 'response' | 'fallback' | 'end' | 'transfer';
  reason?: string;
  summary?: ConversationSummary;
  userMessage?: string;
  shouldContinue?: boolean;
  transferReason?: string;
  // NOVO: Propriedades para rate limit
  isRateLimit?: boolean;
  waitTime?: number;
}

/**
 * Helper function to detect and handle rate limit errors
 */
function isRateLimitError(error: any): { isRateLimit: boolean; waitTime?: number; message?: string } {
  const errorMessage = error.response?.data?.error?.message || error.message || '';
  const status = error.response?.status;
  
  const isRateLimit = status === 429 || errorMessage.toLowerCase().includes('rate limit');
  
  if (!isRateLimit) {
    return { isRateLimit: false };
  }
  
  // Extrair tempo de espera sugerido
  const waitTimeMatch = errorMessage.match(/try again in ([\d.]+)s/i);
  const waitTime = waitTimeMatch ? parseFloat(waitTimeMatch[1]) : null;
  
  return {
    isRateLimit: true,
    waitTime: waitTime || undefined,
    message: errorMessage
  };
}

/**
 * Execute IA Agent Node
 * Supports OpenAI, Claude (Anthropic), Gemini, Groq, Ollama
 */
export class IAAgentNodeExecutor {
  /**
   * Execute IA Agent based on node configuration
   */
  static async execute(
    node: IIAAgentNode,
    variables: Record<string, any>,
    conversationHistory: Array<{role: string; content: string}> = [],
    conversationId?: string,
    flowId?: number,
    companyId?: number,
    // NOVO: Input do node anterior (para modo autônomo)
    nodeInput?: IAAgentNodeInput
  ): Promise<IAAgentExecutorResult> {
    try {
      // Verificar se está em modo autônomo
      const isAutonomous = node.data.autonomousConfig?.enabled === true;
      
      if (isAutonomous) {
        logger.info(`[IAAgent] 🤖 Modo AUTÔNOMO ativado para node ${node.id}`);
        return await this.executeAutonomousMode(
          node,
          variables,
          conversationHistory,
          conversationId,
          flowId,
          companyId,
          nodeInput
        );
      }
      
      // Modo normal (comportamento atual)
      logger.info(`[IAAgent] 📝 Modo NORMAL para node ${node.id}`);
      return await this.executeNormalMode(
        node,
        variables,
        conversationHistory,
        conversationId,
        flowId,
        companyId,
        nodeInput
      );
      
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || 
                          error.response?.data?.message || 
                          error.message || 
                          'Unknown error occurred';
      const errorDetails = error.response?.data ? JSON.stringify(error.response.data) : '';
      
      logger.error(`Error executing IA Agent node: ${errorMessage}`, {
        error: errorMessage,
        details: errorDetails,
        stack: error.stack
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }
  
  /**
   * Executa agente em modo NORMAL (comportamento atual)
   */
  private static async executeNormalMode(
    node: IIAAgentNode,
    variables: Record<string, any>,
    conversationHistory: Array<{role: string; content: string}> = [],
    conversationId?: string,
    flowId?: number,
    companyId?: number,
    nodeInput?: IAAgentNodeInput
  ): Promise<IAAgentExecutorResult> {
    try {
      const { 
        model: rawModel, 
        provider,
        modelName, 
        systemPrompt, 
        userPromptTemplate,
        temperature, 
        maxTokens,
        openaiApiKey,
        anthropicApiKey,
        geminiApiKey,
        groqApiKey,
        apiKey: singleApiKey,
        customEndpoint,
        enableMemory,
        memoryTurnLimit,
        memoryContextWindow
      } = node.data;

      // Fallback: Berry frontend saves 'provider', old format uses 'model'
      const model = rawModel || provider;

      // Validate required fields
      if (!model) {
        throw new Error("Model provider is required");
      }
      if (!modelName) {
        throw new Error("Model name is required");
      }
      if (!systemPrompt) {
        throw new Error("System prompt is required");
      }

      // Validate custom endpoint if using custom model
      if (model === "custom" && !customEndpoint) {
        throw new Error("Custom endpoint is required when using custom model");
      }

      // Process prompts with variables
      const processedSystemPrompt = this.replaceVariables(systemPrompt || "", variables);
      
      logger.info(`[IAAgent] ========== CONFIGURAÇÃO DE ENTRADA ==========`);
      
      // ========== NOVO: TRANSCRIÇÃO DE ÁUDIO (se necessário) ==========
      const audioResolvedInput = await this.resolveAudioInput(
        variables,
        node.data.audioConfig,
        variables._messageId,
        companyId
      );
      
      // Sobrescrever message com transcrição de áudio (se foi transcrito)
      if (audioResolvedInput && audioResolvedInput !== variables.message) {
        logger.info(`[IAAgent] 🎙️ Áudio transcrito, sobrescrevendo variável message`);
        variables.message = audioResolvedInput;
        variables.mensagem_usuario = audioResolvedInput;
      }
      
      // ========== RESOLVER INPUT BASEADO NA CONFIGURAÇÃO ==========
      const resolvedInput = this.resolveInput(node.data, variables, nodeInput);
      
      // Adicionar o input resolvido às variáveis para uso no template
      variables._resolvedInput = resolvedInput;
      
      logger.info(`[IAAgent] Input resolvido (primeiros 200 chars): ${resolvedInput.substring(0, 200)}...`);
      logger.info(`[IAAgent] Variáveis disponíveis: ${JSON.stringify(Object.keys(variables))}`);
      logger.info(`[IAAgent] userPromptTemplate original: '${userPromptTemplate || "{{message}}"}'`);
      
      // Process user prompt template
      // If template is empty or not provided, use {{message}} as default
      let userPromptTemplateProcessed = userPromptTemplate || "{{message}}";
      
      // Replace {{userInput}} with {{message}} for backward compatibility
      userPromptTemplateProcessed = userPromptTemplateProcessed.replace(/\{\{userInput\}\}/g, "{{message}}");
      
      // Verificar se o template contém QUALQUER variável (padrão {{...}})
      const templateHasAnyVariable = userPromptTemplateProcessed && /\{\{[^}]+\}\}/.test(userPromptTemplateProcessed);
      
      let processedUserPrompt: string;
      
      // Se o template NÃO contém NENHUMA variável (texto estático)
      if (!templateHasAnyVariable) {
        // Usar o template como está (texto estático)
        processedUserPrompt = userPromptTemplateProcessed;
        logger.info(`[IAAgent] Template é texto estático, usando como está`);
      } else {
        // Process the template with variables (this will replace {{message}}, {{variavel}}, etc.)
        processedUserPrompt = this.replaceVariables(userPromptTemplateProcessed, variables);
        logger.info(`[IAAgent] Template processado com substituição de variáveis`);
      }
      
      // Log for debugging
      logger.info(`[IAAgent] User prompt template: "${userPromptTemplateProcessed}" -> Processed: "${processedUserPrompt}"`);
      logger.info(`[IAAgent] User prompt processado (primeiros 200 chars): ${processedUserPrompt.substring(0, 200)}...`);
      
      // Verificar se a substituição funcionou
      if (templateHasAnyVariable && processedUserPrompt.includes('{{')) {
        logger.warn(`[IAAgent] ⚠️ ATENÇÃO: Ainda há placeholders não substituídos no userPrompt: '${processedUserPrompt}'`);
        logger.warn(`[IAAgent] Isso pode indicar que a variável não foi encontrada ou está com nome diferente.`);
        logger.warn(`[IAAgent] Variáveis disponíveis: ${JSON.stringify(Object.keys(variables))}`);
      }

      logger.info(`Executing IA Agent (${model}/${modelName})`);

      // Recuperar histórico de memória se habilitado
      let memoryMessages: Array<{role: string; content: string}> = [];
      if (enableMemory && conversationId && flowId && companyId) {
        try {
          const memoryTurnLimitValue = memoryTurnLimit || 10;
          logger.info(`[MEMORY GET] ========== INICIANDO RECUPERAÇÃO ==========`);
          logger.info(`[MEMORY GET] conversationId: ${conversationId}`);
          logger.info(`[MEMORY GET] nodeId: ${node.id}`);
          logger.info(`[MEMORY GET] flowId: ${flowId}`);
          logger.info(`[MEMORY GET] companyId: ${companyId}`);
          logger.info(`[MEMORY GET] memoryTurnLimit: ${memoryTurnLimitValue}`);
          
          const retrievedMessages = await GetIAAgentMemoryService(
            conversationId,
            node.id,
            flowId,
            companyId,
            memoryTurnLimitValue
          );
          
          logger.info(`[MEMORY GET] ✅ Recuperadas ${retrievedMessages.length} mensagens do banco de dados`);
          
          // Aplicar limite de tokens se configurado
          const contextLimit = memoryContextWindow || 4096;
          if (retrievedMessages.length > 0) {
            logger.info(`[MEMORY GET] Primeiras 3 mensagens recuperadas: ${JSON.stringify(retrievedMessages.slice(0, 3).map(m => ({ role: m.role, content: m.content.substring(0, 80) + '...' })))}`);
            
            // Construir array completo para calcular limite de tokens
            // Incluir system prompt e mensagem atual do usuário para cálculo correto
            const allMessages = [
              { role: 'system', content: processedSystemPrompt },
              ...retrievedMessages,
              { role: 'user', content: processedUserPrompt }
            ];
            
            logger.info(`[MEMORY GET] Total de mensagens antes do limite de tokens: ${allMessages.length} (system + ${retrievedMessages.length} histórico + 1 atual)`);
            
            // Aplicar limite de tokens (mantém system e user atual, limita histórico)
            const limitedMessages = limitMessagesToTokenBudget(allMessages, contextLimit);
            
            logger.info(`[MEMORY GET] Mensagens após limite de tokens: ${limitedMessages.length}`);
            
            // Extrair apenas o histórico (remover system e user atual)
            memoryMessages = limitedMessages.filter(m => m.role !== 'system');
            // Remover a última mensagem se for 'user' (mensagem atual)
            if (memoryMessages.length > 0 && memoryMessages[memoryMessages.length - 1].role === 'user') {
              memoryMessages.pop();
            }
            
            logger.info(`[MEMORY GET] ✅ Histórico final para enviar à IA: ${memoryMessages.length} mensagens`);
            if (memoryMessages.length > 0) {
              logger.info(`[MEMORY GET] Primeiras 2 mensagens do histórico: ${JSON.stringify(memoryMessages.slice(0, 2).map(m => ({ role: m.role, content: m.content.substring(0, 80) + '...' })))}`);
            }
            logger.info(`[MEMORY GET] ========== RECUPERAÇÃO CONCLUÍDA ==========`);
          } else {
            logger.warn(`[MEMORY GET] ⚠️ Nenhuma mensagem recuperada do banco para conversationId: ${conversationId}, nodeId: ${node.id}`);
            logger.warn(`[MEMORY GET] Isso pode significar que é a primeira vez que este conversationId é usado ou que não há mensagens anteriores salvas.`);
            logger.info(`[MEMORY GET] ========== RECUPERAÇÃO CONCLUÍDA (SEM MENSAGENS) ==========`);
          }
        } catch (memoryError: any) {
          logger.error(`[MEMORY GET] ❌ ERRO ao carregar memória: ${memoryError.message}`);
          logger.error(`[MEMORY GET] Stack: ${memoryError.stack}`);
          logger.info(`[MEMORY GET] Continuando sem histórico.`);
        }
      }

      let response: string;

      // Get API key (from node config or environment)
      // Berry frontend saves a single 'apiKey' field; old format uses per-provider keys
      const apiKey = this.getApiKeyForModel(model, {
        openaiApiKey,
        anthropicApiKey,
        geminiApiKey,
        groqApiKey
      }) || singleApiKey || this.getEnvApiKey(model) || "";
      
      // Validate API key for models that require it
      if (!apiKey && model !== "ollama" && model !== "custom") {
        throw new Error(`API key for ${model} is required. Please configure it in the node settings or environment variables.`);
      }

      // Preparar mensagens com histórico se memória estiver habilitada
      const useMemory = enableMemory && memoryMessages.length > 0;

      try {
        switch (model) {
          case "openai":
            response = await this.executeOpenAI({
              apiKey,
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              maxTokens,
              conversationHistory: useMemory ? memoryMessages : (conversationHistory || [])
            });
            break;

          case "anthropic":
            response = await this.executeAnthropic({
              apiKey,
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              maxTokens,
              conversationHistory: useMemory ? memoryMessages : []
            });
            break;

          case "gemini":
            response = await this.executeGemini({
              apiKey,
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              maxTokens,
              conversationHistory: useMemory ? memoryMessages : []
            });
            break;

          case "groq":
            response = await this.executeGroq({
              apiKey,
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              maxTokens,
              conversationHistory: useMemory ? memoryMessages : []
            });
            break;

          case "ollama":
            response = await this.executeOllama({
              endpoint: customEndpoint || "http://localhost:11434",
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              conversationHistory: useMemory ? memoryMessages : []
            });
            break;

          case "custom":
            response = await this.executeCustom({
              endpoint: customEndpoint || "",
              modelName,
              systemPrompt: processedSystemPrompt,
              userPrompt: processedUserPrompt,
              temperature,
              maxTokens,
              conversationHistory: useMemory ? memoryMessages : []
            });
            break;

          default:
            throw new Error(`Unsupported IA model: ${model}`);
        }
      } catch (error: any) {
        // Verificar se é erro de rate limit
        if (error.message === 'RATE_LIMIT_EXCEEDED' && error.isRateLimit) {
          logger.error(`[IAAgent Normal Mode] Rate limit detectado`);
          return {
            success: false,
            error: 'RATE_LIMIT_EXCEEDED',
            isRateLimit: true,
            waitTime: error.waitTime
          };
        }
        // Se não for rate limit, lançar erro normalmente
        throw error;
      }

      // Salvar mensagens na memória se habilitado
      if (enableMemory && conversationId && flowId && companyId && response) {
        try {
          logger.info(`[MEMORY SAVE] ========== INICIANDO SALVAMENTO ==========`);
          logger.info(`[MEMORY SAVE] conversationId: ${conversationId}`);
          logger.info(`[MEMORY SAVE] nodeId: ${node.id}`);
          logger.info(`[MEMORY SAVE] flowId: ${flowId}`);
          logger.info(`[MEMORY SAVE] companyId: ${companyId}`);
          logger.info(`[MEMORY SAVE] Mensagem do usuário (primeiros 100 chars): "${processedUserPrompt.substring(0, 100)}..."`);
          logger.info(`[MEMORY SAVE] Resposta do assistente (primeiros 100 chars): "${response.substring(0, 100)}..."`);
          
          // Salvar mensagem do usuário
          await SaveIAAgentMemoryService(
            conversationId,
            node.id,
            flowId,
            companyId,
            'user',
            processedUserPrompt
          );
          
          logger.info(`[MEMORY SAVE] ✅ Mensagem do usuário salva com sucesso`);
          
          // Salvar resposta do assistente
          await SaveIAAgentMemoryService(
            conversationId,
            node.id,
            flowId,
            companyId,
            'assistant',
            response
          );
          
          logger.info(`[MEMORY SAVE] ✅ Resposta do assistente salva com sucesso`);
          logger.info(`[MEMORY SAVE] ========== SALVAMENTO CONCLUÍDO ==========`);
        } catch (memoryError: any) {
          logger.error(`[MEMORY SAVE] ❌ ERRO ao salvar memória: ${memoryError.message}`);
          logger.error(`[MEMORY SAVE] Stack: ${memoryError.stack}`);
          // Não lançar exceção para não interromper o fluxo
        }
      } else {
        if (!enableMemory) {
          logger.info(`[MEMORY] Memória desabilitada, não salvando`);
        } else if (!conversationId) {
          logger.warn(`[MEMORY] conversationId não fornecido, não salvando`);
        } else if (!flowId) {
          logger.warn(`[MEMORY] flowId não fornecido, não salvando`);
        } else if (!companyId) {
          logger.warn(`[MEMORY] companyId não fornecido, não salvando`);
        } else if (!response) {
          logger.warn(`[MEMORY] Resposta vazia, não salvando`);
        }
      }

      // Store default response in variables (backward compatibility)
      variables.iaResponse = response;
      
      // Process setters - assign response data to variables
      const setters = node.data.setters;
      const hasSetters = setters && (
        Array.isArray(setters) ? setters.length > 0 : Object.keys(setters).length > 0
      );
      
      if (hasSetters) {
        const settersCount = Array.isArray(setters) ? setters.length : Object.keys(setters).length;
        logger.info(`Processing ${settersCount} setters for IA Agent response`);
        
        // Create response object for setters (similar to HTTP node)
        const responseObject = {
          response: response,
          content: response,
          text: response,
          // Support JSON parsing if response is JSON string
          ...(this.tryParseJSON(response) || {})
        };
        
        this.processSetters(setters, responseObject, variables);
        logger.info(`Variables after processing setters: ${JSON.stringify(Object.keys(variables))}`);
      }

      // ========== NOVO: GERAR E ENVIAR ÁUDIO TTS ==========
      // Verificar sendMode: audio_and_text, audio_only, text_only
      const ttsSendMode = node.data.ttsConfig?.sendMode || 'audio_and_text';
      const shouldGenerateAudio = ttsSendMode !== 'text_only';
      
      if (node.data.ttsConfig?.enabled && variables._ticketId && companyId && shouldGenerateAudio) {
        logger.info(`[TTS] Iniciando geracao de audio TTS (sendMode: ${ttsSendMode})`);
        
        // Enviar status "gravando audio" antes de gerar
        await this.sendRecordingStatus(variables._ticketId, true);
        
        try {
          const audioBuffer = await this.generateTTSAudio(response, node.data, companyId);
          
          if (audioBuffer) {
            const sent = await this.sendTTSAudio(audioBuffer, variables._ticketId, companyId);
            if (sent) {
              logger.info(`[TTS] Audio TTS enviado com sucesso`);
            } else {
              logger.warn(`[TTS] Falha ao enviar audio TTS`);
            }
          } else {
            logger.debug(`[TTS] Nenhum audio gerado (TTS pode estar desabilitado ou erro)`);
          }
        } finally {
          // Sempre parar o status de gravacao, mesmo em caso de erro
          await this.sendRecordingStatus(variables._ticketId, false);
        }
      } else if (node.data.ttsConfig?.enabled && ttsSendMode === 'text_only') {
        logger.info(`[TTS] sendMode=text_only, pulando geracao de audio`);
      }

      return {
        success: true,
        response
      };
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || 
                          error.response?.data?.message || 
                          error.message || 
                          'Unknown error occurred';
      const errorDetails = error.response?.data ? JSON.stringify(error.response.data) : '';
      
      logger.error(`Error executing IA Agent node (normal mode): ${errorMessage}`, {
        error: errorMessage,
        details: errorDetails,
        stack: error.stack
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }
  
  /**
   * Executa agente em modo AUTÔNOMO
   * O agente responde automaticamente, escuta a próxima mensagem e decide se continua ou aciona fallback
   */
  private static async executeAutonomousMode(
    node: IIAAgentNode,
    variables: Record<string, any>,
    conversationHistory: Array<{role: string; content: string}> = [],
    conversationId?: string,
    flowId?: number,
    companyId?: number,
    nodeInput?: IAAgentNodeInput
  ): Promise<IAAgentExecutorResult> {
    
    const config = node.data.autonomousConfig!;
    const { 
      model: rawModel, 
      provider,
      modelName, 
      systemPrompt, 
      userPromptTemplate,
      temperature, 
      maxTokens,
      openaiApiKey,
      anthropicApiKey,
      geminiApiKey,
      groqApiKey,
      apiKey: singleApiKey,
      customEndpoint,
      enableMemory,
      memoryTurnLimit,
      memoryContextWindow
    } = node.data;

    // Fallback: Berry frontend saves 'provider', old format uses 'model'
    const model = rawModel || provider;
    
    logger.info(`[AUTONOMOUS] ========== INICIANDO MODO AUTÔNOMO ==========`);
    logger.info(`[AUTONOMOUS] Node: ${node.id}`);
    logger.info(`[AUTONOMOUS] ConversationId: ${conversationId}`);
    logger.info(`[AUTONOMOUS] FlowId: ${flowId}`);
    logger.info(`[AUTONOMOUS] CompanyId: ${companyId}`);
    
    // 1. Verificar timeout (se habilitado)
    if (config.timeout?.enabled && conversationId && flowId && companyId) {
      const timeoutResult = await this.checkTimeout(
        conversationId,
        node.id,
        flowId,
        companyId,
        config.timeout,
        conversationHistory,
        variables,
        node.data
      );
      
      if (timeoutResult) {
        logger.info(`[AUTONOMOUS] ⏱️ Timeout acionado`);
        return timeoutResult;
      }
    }
    
    // 2. Verificar limite de interações (se habilitado)
    const maxInteractions = config.maxInteractions || 10;
    const interactionCount = await this.getInteractionCount(
      conversationId || '',
      node.id,
      flowId || 0,
      companyId || 0
    );
    
    if (interactionCount >= maxInteractions) {
      logger.info(`[AUTONOMOUS] 🔄 Limite de interações atingido: ${interactionCount}/${maxInteractions}`);
      
      // Gerar resumo e acionar fallback
      if (config.enableFallback && config.generateSummary) {
        const summary = await this.generateConversationSummary(
          conversationHistory,
          variables,
          node.data
        );
        
        // Salvar resumo em variável (se configurado)
        if (config.saveSummaryToVariable) {
          // Salvar como string formatada para exibição
          variables[config.saveSummaryToVariable] = this.formatSummaryAsString(summary);
          // Também salvar o objeto completo em uma variável separada (para uso programático)
          variables[`${config.saveSummaryToVariable}_object`] = summary;
        }
        
        return {
          success: true,
          type: 'fallback',
          reason: 'max_interactions',
          summary: summary,
          userMessage: variables.message || '',
          response: undefined
        };
      }
    }
    
    // 3. Preparar system prompt com auto-avaliação
    const enhancedSystemPrompt = this.buildAutonomousSystemPrompt(
      systemPrompt,
      config.selfEvaluationPrompt
    );
    
    // 4. ========== NOVO: TRANSCRIÇÃO DE ÁUDIO (se necessário) ==========
    const audioResolvedInput = await this.resolveAudioInput(
      variables,
      node.data.audioConfig,
      variables._messageId,
      companyId
    );
    
    // Sobrescrever message com transcrição de áudio (se foi transcrito)
    if (audioResolvedInput && audioResolvedInput !== variables.message) {
      logger.info(`[AUTONOMOUS] 🎙️ Áudio transcrito, sobrescrevendo variável message`);
      variables.message = audioResolvedInput;
      variables.mensagem_usuario = audioResolvedInput;
    }
    
    // 5. ========== RESOLVER INPUT BASEADO NA CONFIGURAÇÃO ==========
    const resolvedInput = this.resolveInput(node.data, variables, nodeInput);
    
    // Adicionar o input resolvido às variáveis
    variables._resolvedInput = resolvedInput;
    
    logger.info(`[AUTONOMOUS] Input resolvido (primeiros 200 chars): ${resolvedInput.substring(0, 200)}...`);
    
    // 6. Preparar user prompt com contexto (se vem de fallback)
    let contextualizedUserPrompt = userPromptTemplate || "{{message}}";
    
    if (nodeInput?.conversationSummary) {
      logger.info(`[AUTONOMOUS] 📋 Recebeu resumo de conversa anterior`);
      logger.info(`[AUTONOMOUS] Resumo:`, JSON.stringify(nodeInput.conversationSummary, null, 2));
      
      // Adicionar contexto do resumo ao prompt
      const contextPrompt = `
[CONTEXTO DA CONVERSA ANTERIOR]
Cliente: ${nodeInput.conversationSummary.clientName}
Estava falando sobre: ${nodeInput.conversationSummary.context}
Última mensagem: ${nodeInput.conversationSummary.lastMessage}
Intenção detectada: ${nodeInput.conversationSummary.detectedIntent}

[MENSAGEM ATUAL DO USUÁRIO]
{{message}}

Use o contexto acima para dar uma resposta fluida e conectada com a conversa anterior.
      `.trim();
      
      contextualizedUserPrompt = contextPrompt;
    }
    
    // 6. Processar prompts com variáveis
    const processedSystemPrompt = this.replaceVariables(enhancedSystemPrompt, variables);
    const processedUserPrompt = this.replaceVariables(contextualizedUserPrompt, variables);
    
    logger.info(`[AUTONOMOUS] System prompt (primeiros 200 chars): ${processedSystemPrompt.substring(0, 200)}...`);
    logger.info(`[AUTONOMOUS] User prompt: ${processedUserPrompt}`);
    
    // 7. Recuperar memória (se habilitada)
    let memoryMessages: Array<{role: string; content: string}> = [];
    if (enableMemory && conversationId && flowId && companyId) {
      try {
        const memoryTurnLimitValue = memoryTurnLimit || 10;
        logger.info(`[AUTONOMOUS MEMORY] Recuperando últimos ${memoryTurnLimitValue} turnos`);
        
        const retrievedMessages = await GetIAAgentMemoryService(
          conversationId,
          node.id,
          flowId,
          companyId,
          memoryTurnLimitValue
        );
        
        logger.info(`[AUTONOMOUS MEMORY] ✅ Recuperadas ${retrievedMessages.length} mensagens`);
        
        // Aplicar limite de tokens
        const contextLimit = memoryContextWindow || 4096;
        if (retrievedMessages.length > 0) {
          const allMessages = [
            { role: 'system', content: processedSystemPrompt },
            ...retrievedMessages,
            { role: 'user', content: processedUserPrompt }
          ];
          
          const limitedMessages = limitMessagesToTokenBudget(allMessages, contextLimit);
          
          // Extrair apenas o histórico
          memoryMessages = limitedMessages.filter(m => m.role !== 'system');
          if (memoryMessages.length > 0 && memoryMessages[memoryMessages.length - 1].role === 'user') {
            memoryMessages.pop();
          }
          
          logger.info(`[AUTONOMOUS MEMORY] ✅ Histórico final: ${memoryMessages.length} mensagens`);
        }
      } catch (memoryError: any) {
        logger.error(`[AUTONOMOUS MEMORY] ❌ Erro ao carregar memória: ${memoryError.message}`);
      }
    }
    
    // 7. Obter API key
    // Berry frontend saves a single 'apiKey' field; old format uses per-provider keys
    const apiKey = this.getApiKeyForModel(model, {
      openaiApiKey,
      anthropicApiKey,
      geminiApiKey,
      groqApiKey
    }) || singleApiKey || this.getEnvApiKey(model) || "";
    
    if (!apiKey && model !== "ollama" && model !== "custom") {
      throw new Error(`API key for ${model} is required`);
    }
    
    // 8. Executar IA
    let response: string;
    
    try {
      switch (model) {
        case "openai":
          response = await this.executeOpenAI({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: memoryMessages
          });
          break;

        case "anthropic":
          response = await this.executeAnthropic({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: memoryMessages
          });
          break;

        case "gemini":
          response = await this.executeGemini({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: memoryMessages
          });
          break;

        case "groq":
          response = await this.executeGroq({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: memoryMessages
          });
          break;

        case "ollama":
          response = await this.executeOllama({
            endpoint: customEndpoint || "http://localhost:11434",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            conversationHistory: memoryMessages
          });
          break;

        case "custom":
          response = await this.executeCustom({
            endpoint: customEndpoint || "",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: memoryMessages
          });
          break;

        default:
          throw new Error(`Unsupported IA model: ${model}`);
      }
    } catch (error: any) {
      // Verificar se é erro de rate limit
      if (error.message === 'RATE_LIMIT_EXCEEDED' && error.isRateLimit) {
        logger.error(`[IAAgent Autonomous Mode] Rate limit detectado`);
        
        // Gerar resumo se configurado
        let summary: ConversationSummary | undefined;
        if (config.generateSummary) {
          summary = await this.generateConversationSummary(
            memoryMessages,
            variables,
            node.data
          );
          
          // Salvar resumo em variável (se configurado)
          if (config.saveSummaryToVariable) {
            variables[config.saveSummaryToVariable] = this.formatSummaryAsString(summary);
            variables[`${config.saveSummaryToVariable}_object`] = summary;
          }
        }
        
        return {
          success: false,
          error: 'RATE_LIMIT_EXCEEDED',
          isRateLimit: true,
          waitTime: error.waitTime,
          type: 'fallback',
          reason: 'rate_limit',
          summary: summary,
          userMessage: variables.message || ''
        };
      }
      // Se não for rate limit, lançar erro normalmente
      throw error;
    }
    
    logger.info(`[AUTONOMOUS] 🤖 Resposta da IA (primeiros 200 chars): ${response.substring(0, 200)}...`);
    
    // 9. Auto-avaliação: Perguntar à IA se consegue responder adequadamente
    const canRespond = await this.evaluateIfCanRespond(
      response,
      processedUserPrompt,
      processedSystemPrompt,
      model,
      modelName,
      apiKey,
      temperature,
      customEndpoint
    );
    
    if (!canRespond && config.enableFallback) {
      logger.info(`[AUTONOMOUS] 🔀 Auto-avaliação: IA decidiu que NÃO pode responder adequadamente`);
      
      // Gerar resumo
      let summary: ConversationSummary | undefined;
      if (config.generateSummary) {
        summary = await this.generateConversationSummary(
          memoryMessages,
          variables,
          node.data
        );
        
        logger.info(`[AUTONOMOUS] 📋 Resumo gerado:`, JSON.stringify(summary, null, 2));
        
        // Salvar resumo em variável (se configurado)
        if (config.saveSummaryToVariable) {
          // Salvar como string formatada para exibição
          variables[config.saveSummaryToVariable] = this.formatSummaryAsString(summary);
          // Também salvar o objeto completo em uma variável separada (para uso programático)
          variables[`${config.saveSummaryToVariable}_object`] = summary;
          logger.info(`[AUTONOMOUS] 💾 Resumo salvo em variável: ${config.saveSummaryToVariable}`);
        }
      }
      
      // NÃO salvar na memória (não é uma resposta real)
      
      return {
        success: true,
        type: 'fallback',
        reason: 'self_evaluation',
        summary: summary,
        userMessage: variables.message || '',
        response: undefined
      };
    }
    
    logger.info(`[AUTONOMOUS] ✅ Auto-avaliação: IA decidiu que PODE responder adequadamente`);
    
    // 10. Resposta normal - salvar na memória e retornar
    if (enableMemory && conversationId && flowId && companyId) {
      try {
        logger.info(`[AUTONOMOUS MEMORY] 💾 Salvando interação na memória`);
        
        // Salvar mensagem do usuário
        await SaveIAAgentMemoryService(
          conversationId,
          node.id,
          flowId,
          companyId,
          'user',
          processedUserPrompt
        );
        
        // Salvar resposta do assistente
        await SaveIAAgentMemoryService(
          conversationId,
          node.id,
          flowId,
          companyId,
          'assistant',
          response
        );
        
        logger.info(`[AUTONOMOUS MEMORY] ✅ Interação salva com sucesso`);
      } catch (memoryError: any) {
        logger.error(`[AUTONOMOUS MEMORY] ❌ Erro ao salvar memória: ${memoryError.message}`);
      }
    }
    
    // 11. Incrementar contador de interações
    await this.incrementInteractionCount(
      conversationId || '',
      node.id,
      flowId || 0,
      companyId || 0
    );
    
    // 12. Processar setters (se configurado)
    const setters = node.data.setters;
    const hasSetters = setters && (
      Array.isArray(setters) ? setters.length > 0 : Object.keys(setters).length > 0
    );
    
    if (hasSetters) {
      const responseObject = {
        response: response,
        content: response,
        text: response,
        ...(this.tryParseJSON(response) || {})
      };
      
      this.processSetters(setters, responseObject, variables);
    }
    
    // 13. Salvar resposta em variável padrão
    variables.iaResponse = response;
    
    // ========== NOVO: GERAR E ENVIAR ÁUDIO TTS ==========
    // Verificar sendMode: audio_and_text, audio_only, text_only
    const ttsSendModeAutonomous = node.data.ttsConfig?.sendMode || 'audio_and_text';
    const shouldGenerateAudioAutonomous = ttsSendModeAutonomous !== 'text_only';
    
    if (node.data.ttsConfig?.enabled && variables._ticketId && companyId && shouldGenerateAudioAutonomous) {
      logger.info(`[TTS AUTONOMOUS] Iniciando geracao de audio TTS (sendMode: ${ttsSendModeAutonomous})`);
      
      // Enviar status "gravando audio" antes de gerar
      await this.sendRecordingStatus(variables._ticketId, true);
      
      try {
        const audioBuffer = await this.generateTTSAudio(response, node.data, companyId);
        
        if (audioBuffer) {
          const sent = await this.sendTTSAudio(audioBuffer, variables._ticketId, companyId);
          if (sent) {
            logger.info(`[TTS AUTONOMOUS] Audio TTS enviado com sucesso`);
          } else {
            logger.warn(`[TTS AUTONOMOUS] Falha ao enviar audio TTS`);
          }
        } else {
          logger.debug(`[TTS AUTONOMOUS] Nenhum audio gerado (TTS pode estar desabilitado ou erro)`);
        }
      } finally {
        // Sempre parar o status de gravacao, mesmo em caso de erro
        await this.sendRecordingStatus(variables._ticketId, false);
      }
    } else if (node.data.ttsConfig?.enabled && ttsSendModeAutonomous === 'text_only') {
      logger.info(`[TTS AUTONOMOUS] sendMode=text_only, pulando geracao de audio`);
    }
    
    logger.info(`[AUTONOMOUS] Resposta processada com sucesso`);
    logger.info(`[AUTONOMOUS] ========== FIM MODO AUTONOMO ==========`);
    
    return {
      success: true,
      type: 'response',
      response: response,
      shouldContinue: true // Indica que deve aguardar próxima mensagem
    };
  }

  /**
   * Execute OpenAI request
   */
  private static async executeOpenAI(config: {
    apiKey: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    conversationHistory: Array<{role: string; content: string}> | string[];
  }): Promise<string> {
    try {
      const openai = new OpenAI({ apiKey: config.apiKey });

      const messages: any[] = [
        { role: "system", content: config.systemPrompt }
      ];

      // Add conversation history if enabled
      if (config.conversationHistory && config.conversationHistory.length > 0) {
        // Check if it's the new format (array of objects) or old format (array of strings)
        if (typeof config.conversationHistory[0] === 'string') {
          // Old format: array of strings
          (config.conversationHistory as string[]).forEach((msg, index) => {
        messages.push({
          role: index % 2 === 0 ? "user" : "assistant",
          content: msg
        });
      });
        } else {
          // New format: array of objects with role and content
          (config.conversationHistory as Array<{role: string; content: string}>).forEach((msg) => {
            messages.push({
              role: msg.role,
              content: msg.content
            });
          });
        }
      }

      // Add current user message
      messages.push({ role: "user", content: config.userPrompt });

      const response = await openai.chat.completions.create({
        model: config.modelName || "gpt-4o",
        messages,
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 2000
      });

      if (!response || !response.choices || !Array.isArray(response.choices) || response.choices.length === 0) {
        logger.error(`OpenAI response invalid: ${JSON.stringify(response)}`);
        throw new Error("Invalid response from OpenAI API: no choices returned");
      }

      return response.choices[0]?.message?.content || "";
    } catch (error: any) {
      // Verificar se é rate limit
      const rateLimitInfo = isRateLimitError(error);
      if (rateLimitInfo.isRateLimit) {
        logger.warn(`[OpenAI] ⚠️ RATE LIMIT detectado! WaitTime: ${rateLimitInfo.waitTime}s`);
        // Re-lançar com informação de rate limit
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitInfo.waitTime;
        rateLimitError.originalMessage = rateLimitInfo.message;
        throw rateLimitError;
      }
      // Outros erros: re-lançar normalmente
      throw error;
    }
  }

  /**
   * Execute Anthropic (Claude) request
   */
  private static async executeAnthropic(config: {
    apiKey: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    conversationHistory?: Array<{role: string; content: string}>;
  }): Promise<string> {
    // TODO: Implement Anthropic SDK
    // For now, use HTTP request
    const axios = require("axios");

    // Preparar mensagens com histórico
    const messages: Array<{role: string; content: string}> = [];
    
    // Adicionar histórico se disponível
    if (config.conversationHistory && config.conversationHistory.length > 0) {
      messages.push(...config.conversationHistory);
    }
    
    // Adicionar mensagem atual do usuário
    messages.push({ role: "user", content: config.userPrompt });

    try {
      const response = await axios.post(
        "https://api.anthropic.com/v1/messages",
        {
          model: config.modelName || "claude-3-5-sonnet-20241022",
          max_tokens: config.maxTokens || 2000,
          temperature: config.temperature || 0.7,
          system: config.systemPrompt,
          messages
        },
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": config.apiKey,
            "anthropic-version": "2023-06-01"
          }
        }
      );

      if (!response || !response.data || !response.data.content || !Array.isArray(response.data.content) || response.data.content.length === 0) {
        logger.error(`Anthropic response invalid: ${JSON.stringify(response?.data)}`);
        throw new Error("Invalid response from Anthropic API: no content returned");
      }

      return response.data.content[0]?.text || "";
    } catch (error: any) {
      const rateLimitCheck = isRateLimitError(error);
      if (rateLimitCheck.isRateLimit) {
        logger.error(`[Anthropic] Rate limit atingido: ${rateLimitCheck.message}`);
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitCheck.waitTime;
        throw rateLimitError;
      }
      throw error;
    }
  }

  /**
   * Execute Google Gemini request
   */
  private static async executeGemini(config: {
    apiKey: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    conversationHistory?: Array<{role: string; content: string}>;
  }): Promise<string> {
    const axios = require("axios");

    // Preparar histórico para Gemini
    // Gemini usa formato de mensagens similar ao OpenAI
    const contents: Array<{role: string; parts: Array<{text: string}>}> = [];
    
    // Adicionar histórico se disponível
    if (config.conversationHistory && config.conversationHistory.length > 0) {
      config.conversationHistory.forEach(msg => {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        });
      });
    }
    
    // Adicionar mensagem atual do usuário
    contents.push({
      role: 'user',
      parts: [{ text: config.userPrompt }]
    });

    // System instruction é enviado separadamente no Gemini
    const systemInstruction = config.systemPrompt;

    const requestBody: any = {
      contents,
        generationConfig: {
          temperature: config.temperature || 0.7,
        maxOutputTokens: config.maxTokens || 2000
        }
    };

    // Adicionar system instruction se disponível
    if (systemInstruction) {
      requestBody.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${config.modelName || "gemini-2.5-flash"}:generateContent?key=${config.apiKey}`,
        requestBody,
        {
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      if (!response || !response.data || !response.data.candidates || !Array.isArray(response.data.candidates) || response.data.candidates.length === 0) {
        logger.error(`Gemini response invalid: ${JSON.stringify(response?.data)}`);
        throw new Error("Invalid response from Gemini API: no candidates returned");
      }

      const candidate = response.data.candidates[0];
      
      // Check for errors in the response first
      if (candidate.finishReason === "SAFETY") {
        logger.warn(`Gemini response blocked by safety filters: ${JSON.stringify(candidate)}`);
        throw new Error("A resposta foi bloqueada pelos filtros de segurança do Gemini");
      }
      
      // Check if candidate has content and parts
      const hasContent = candidate && candidate.content;
      const hasParts = hasContent && candidate.content.parts && Array.isArray(candidate.content.parts) && candidate.content.parts.length > 0;
      const text = hasParts ? (candidate.content.parts[0]?.text || "") : "";
      
      // Handle MAX_TOKENS case
      if (candidate.finishReason === "MAX_TOKENS") {
        logger.warn(`Gemini response truncated due to max tokens: ${JSON.stringify(candidate)}`);
        if (text) {
          // Return partial response with warning
          return text + "\n\n[Resposta truncada devido ao limite de tokens. Considere aumentar o valor de 'Máximo de Tokens' nas configurações.]";
        } else {
          // No text generated at all - likely maxOutputTokens is too low
          throw new Error("A resposta foi truncada porque atingiu o limite máximo de tokens antes de gerar qualquer conteúdo. Por favor, aumente o valor de 'Máximo de Tokens' nas configurações do agente (recomendado: pelo menos 2000).");
        }
      }
      
      // If no content at all
      if (!hasContent) {
        logger.error(`Gemini candidate invalid: ${JSON.stringify(candidate)}`);
        const finishReason = candidate.finishReason || 'unknown';
        throw new Error(`A resposta do Gemini não contém conteúdo. Motivo: ${finishReason}. Tente ajustar os parâmetros ou verificar a configuração do modelo.`);
      }
      
      // If content exists but no parts
      if (!hasParts) {
        logger.error(`Gemini candidate has no parts: ${JSON.stringify(candidate)}`);
        const finishReason = candidate.finishReason || 'unknown';
        throw new Error(`A resposta do Gemini não contém texto. Motivo: ${finishReason}. Tente ajustar os parâmetros ou verificar a configuração do modelo.`);
      }
      
      // If parts exist but text is empty
      if (!text) {
        logger.warn(`Gemini returned empty text: ${JSON.stringify(candidate)}`);
        throw new Error("A resposta do Gemini está vazia. Tente reformular sua pergunta ou verificar as configurações do modelo.");
      }
      
      return text;
    } catch (error: any) {
      const rateLimitCheck = isRateLimitError(error);
      if (rateLimitCheck.isRateLimit) {
        logger.error(`[Gemini] Rate limit atingido: ${rateLimitCheck.message}`);
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitCheck.waitTime;
        throw rateLimitError;
      }
      throw error;
    }
  }

  /**
   * Execute Groq request
   */
  private static async executeGroq(config: {
    apiKey: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    conversationHistory?: Array<{role: string; content: string}>;
  }): Promise<string> {
    const openai = new OpenAI({
      apiKey: config.apiKey,
      baseURL: "https://api.groq.com/openai/v1"
    });

    // Preparar mensagens com histórico
    const messages: any[] = [
      { role: "system", content: config.systemPrompt }
    ];
    
    // Adicionar histórico se disponível
    if (config.conversationHistory && config.conversationHistory.length > 0) {
      messages.push(...config.conversationHistory);
    }
    
    // Adicionar mensagem atual do usuário
    messages.push({ role: "user", content: config.userPrompt });

    try {
      const response = await openai.chat.completions.create({
        model: config.modelName || "llama-3.3-70b-versatile",
        messages,
        temperature: config.temperature || 0.7,
        max_tokens: config.maxTokens || 2000
      });

      if (!response || !response.choices || !Array.isArray(response.choices) || response.choices.length === 0) {
        logger.error(`Groq response invalid: ${JSON.stringify(response)}`);
        throw new Error("Invalid response from Groq API: no choices returned");
      }

      return response.choices[0]?.message?.content || "";
    } catch (error: any) {
      const rateLimitCheck = isRateLimitError(error);
      if (rateLimitCheck.isRateLimit) {
        logger.error(`[Groq] Rate limit atingido: ${rateLimitCheck.message}`);
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitCheck.waitTime;
        throw rateLimitError;
      }
      throw error;
    }
  }

  /**
   * Execute Ollama request (local)
   */
  private static async executeOllama(config: {
    endpoint: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    conversationHistory?: Array<{role: string; content: string}>;
  }): Promise<string> {
    const axios = require("axios");

    // Preparar histórico para Ollama
    // Ollama usa formato de chat similar ao OpenAI
    const messages: Array<{role: string; content: string}> = [
      { role: "system", content: config.systemPrompt }
    ];
    
    // Adicionar histórico se disponível
    if (config.conversationHistory && config.conversationHistory.length > 0) {
      messages.push(...config.conversationHistory);
    }
    
    // Adicionar mensagem atual do usuário
    messages.push({ role: "user", content: config.userPrompt });

    try {
      const response = await axios.post(
        `${config.endpoint}/api/chat`,
        {
          model: config.modelName || "llama3.2",
          messages,
          temperature: config.temperature || 0.7,
          stream: false
        }
      );

      return response.data.response || "";
    } catch (error: any) {
      const rateLimitCheck = isRateLimitError(error);
      if (rateLimitCheck.isRateLimit) {
        logger.error(`[Ollama] Rate limit atingido: ${rateLimitCheck.message}`);
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitCheck.waitTime;
        throw rateLimitError;
      }
      throw error;
    }
  }

  /**
   * Execute Custom endpoint request
   */
  private static async executeCustom(config: {
    endpoint: string;
    modelName: string;
    systemPrompt: string;
    userPrompt: string;
    temperature: number;
    maxTokens: number;
    conversationHistory?: Array<{role: string; content: string}>;
  }): Promise<string> {
    const axios = require("axios");

    // Preparar mensagens com histórico (formato OpenAI-like)
    const messages: Array<{role: string; content: string}> = [
      { role: "system", content: config.systemPrompt }
    ];
    
    // Adicionar histórico se disponível
    if (config.conversationHistory && config.conversationHistory.length > 0) {
      messages.push(...config.conversationHistory);
    }
    
    // Adicionar mensagem atual do usuário
    messages.push({ role: "user", content: config.userPrompt });

    try {
      const response = await axios.post(
        config.endpoint,
        {
          model: config.modelName,
          messages,
          temperature: config.temperature,
          max_tokens: config.maxTokens
        },
        {
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      // Try different response formats
      return response.data.response || 
             response.data.text || 
             response.data.content ||
             response.data.output ||
             "";
    } catch (error: any) {
      const rateLimitCheck = isRateLimitError(error);
      if (rateLimitCheck.isRateLimit) {
        logger.error(`[Custom] Rate limit atingido: ${rateLimitCheck.message}`);
        const rateLimitError: any = new Error('RATE_LIMIT_EXCEEDED');
        rateLimitError.isRateLimit = true;
        rateLimitError.waitTime = rateLimitCheck.waitTime;
        throw rateLimitError;
      }
      throw error;
    }
  }

  /**
   * Replace variables in text
   */
  private static replaceVariables(text: string, variables: Record<string, any>): string {
    let result = text;

    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      result = result.split(placeholder).join(String(value || ""));
    });

    return result;
  }

  /**
   * Try to parse JSON string
   */
  private static tryParseJSON(str: string): any {
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  }

  /**
   * Process setters - assign response data to variables
   * Example: { "resposta_ia": "response", "sentimento": "response.sentiment" }
   */
  private static processSetters(
    setters: Record<string, string> | Array<{ key: string; path: string }>,
    responseData: any,
    variables: Record<string, any>
  ): void {
    logger.info(`Processing setters for IA Agent response`);
    
    // Support both object format and array format
    const settersArray: Array<{ key: string; path: string }> = Array.isArray(setters)
      ? setters
      : Object.entries(setters || {}).map(([key, path]) => ({ key, path: path as string }));

    settersArray.forEach(({ key, path }) => {
      try {
        logger.info(`Processing setter: ${key} = ${path}`);
        const value = this.evaluatePath(responseData, path);
        variables[key] = value;
        logger.info(`Set variable ${key} = ${JSON.stringify(value)} (type: ${typeof value})`);
      } catch (error: any) {
        logger.error(`Error setting variable ${key} with path ${path}: ${error.message}`);
        variables[key] = null;
      }
    });
  }

  /**
   * Evaluate path in object (e.g., "response", "content", "response.data.items[0].id")
   */
  private static evaluatePath(obj: any, path: string): any {
    if (!path || !path.trim()) {
      return obj;
    }

    logger.info(`Evaluating path: "${path}" on response object`);
    
    // Normalize path
    const cleanPath = (path || '').replace(/^\{\{|\}\}$/g, '').trim();
    let normalized = cleanPath;

    // Remove common top-level aliases
    normalized = normalized.replace(/^(response|resp|content|text)\./, '');

    // If path is empty after normalization, return the whole object
    if (!normalized) {
      return obj;
    }

    // Break segments and support bracket indices like items[0]
    const segmentize = (seg: string): (string|number)[] => {
      const parts: (string|number)[] = [];
      const re = /([^\[\]]+)|(\[(\d+)\])/g;
      let match;
      while ((match = re.exec(seg)) !== null) {
        if (match[1]) {
          parts.push(match[1]);
        } else if (match[3]) {
          parts.push(parseInt(match[3], 10));
        }
      }
      return parts;
    };

    const segments = segmentize(normalized);
    let current = obj;

    for (const segment of segments) {
      if (current === null || current === undefined) {
        logger.warn(`Path evaluation stopped: current value is null/undefined at segment "${segment}"`);
        return null;
      }
      
      // Check if accessing array index
      if (typeof segment === 'number') {
        if (!Array.isArray(current)) {
          logger.warn(`Path evaluation error: trying to access index ${segment} on non-array value`);
          return null;
        }
        if (segment < 0 || segment >= current.length) {
          logger.warn(`Path evaluation error: index ${segment} out of bounds (array length: ${current.length})`);
          return null;
        }
      }
      
      current = current[segment];
    }

    return current;
  }

  /**
   * Get API key for specific model from node data
   */
  private static getApiKeyForModel(
    model: string,
    keys: {
      openaiApiKey?: string;
      anthropicApiKey?: string;
      geminiApiKey?: string;
      groqApiKey?: string;
    }
  ): string {
    switch (model) {
      case "openai":
        return keys.openaiApiKey || "";
      case "anthropic":
        return keys.anthropicApiKey || "";
      case "gemini":
        return keys.geminiApiKey || "";
      case "groq":
        return keys.groqApiKey || "";
      default:
        return "";
    }
  }

  /**
   * Get API key from environment variables
   */
  private static getEnvApiKey(model: string): string {
    switch (model) {
      case "openai":
        return process.env.OPENAI_API_KEY || "";
      case "anthropic":
        return process.env.ANTHROPIC_API_KEY || "";
      case "gemini":
        return process.env.GEMINI_API_KEY || "";
      case "groq":
        return process.env.GROQ_API_KEY || "";
      default:
        return "";
    }
  }
  
  // ========== MÉTODOS AUXILIARES PARA MODO AUTÔNOMO ==========
  
  /**
   * Constrói system prompt com instruções de auto-avaliação
   */
  private static buildAutonomousSystemPrompt(
    baseSystemPrompt: string,
    selfEvaluationPrompt?: string
  ): string {
    // Não adicionar mais instruções de auto-avaliação no system prompt
    // A avaliação será feita em uma chamada separada
    return baseSystemPrompt;
  }
  
  /**
   * Avalia se a IA consegue responder adequadamente à pergunta
   * Retorna true se pode responder, false se precisa de fallback
   */
  private static async evaluateIfCanRespond(
    aiResponse: string,
    userPrompt: string,
    systemPrompt: string,
    model: string,
    modelName: string,
    apiKey: string,
    temperature: number,
    customEndpoint?: string
  ): Promise<boolean> {
    logger.info(`[AUTONOMOUS EVAL] 🔍 Iniciando auto-avaliação`);
    
    // Prompt de avaliação
    const evaluationPrompt = `
Você é um avaliador crítico. Analise a seguinte interação:

CONTEXTO DO AGENTE:
${systemPrompt}

PERGUNTA DO USUÁRIO:
${userPrompt}

RESPOSTA GERADA:
${aiResponse}

AVALIE:
1. A resposta está completa e adequada?
2. A pergunta está dentro do escopo do agente?
3. O agente conseguiu responder com confiança?

Responda APENAS com "SIM" se a resposta é adequada, ou "NAO" se precisa de fallback/ajuda humana.
Não adicione explicações, apenas SIM ou NAO.
    `.trim();
    
    try {
      let evaluation: string;
      
      // Executar avaliação usando o mesmo modelo
      switch (model) {
        case "openai":
          evaluation = await this.executeOpenAI({
            apiKey,
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1, // Baixa temperatura para resposta determinística
            maxTokens: 10,
            conversationHistory: []
          });
          break;

        case "anthropic":
          evaluation = await this.executeAnthropic({
            apiKey,
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1,
            maxTokens: 10,
            conversationHistory: []
          });
          break;

        case "gemini":
          evaluation = await this.executeGemini({
            apiKey,
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1,
            maxTokens: 10,
            conversationHistory: []
          });
          break;

        case "groq":
          evaluation = await this.executeGroq({
            apiKey,
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1,
            maxTokens: 10,
            conversationHistory: []
          });
          break;

        case "ollama":
          evaluation = await this.executeOllama({
            endpoint: customEndpoint || "http://localhost:11434",
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1,
            conversationHistory: []
          });
          break;

        case "custom":
          evaluation = await this.executeCustom({
            endpoint: customEndpoint || "",
            modelName,
            systemPrompt: "Você é um avaliador crítico e objetivo. Responda apenas SIM ou NAO.",
            userPrompt: evaluationPrompt,
            temperature: 0.1,
            maxTokens: 10,
            conversationHistory: []
          });
          break;

        default:
          // Se modelo não suportado, assumir que pode responder
          logger.warn(`[AUTONOMOUS EVAL] ⚠️ Modelo ${model} não suportado para avaliação, assumindo SIM`);
          return true;
      }
      
      const normalizedEval = evaluation.trim().toUpperCase();
      const canRespond = normalizedEval.includes('SIM') || normalizedEval.includes('YES');
      
      logger.info(`[AUTONOMOUS EVAL] 📊 Avaliação: ${evaluation.trim()} → ${canRespond ? 'PODE RESPONDER' : 'PRECISA FALLBACK'}`);
      
      return canRespond;
      
    } catch (error: any) {
      logger.error(`[AUTONOMOUS EVAL] ❌ Erro na avaliação: ${error.message}`);
      // Em caso de erro, assumir que pode responder (fail-safe)
      return true;
    }
  }
  
  /**
   * Gera resumo da conversa a partir do histórico
   */
  private static async generateConversationSummary(
    conversationHistory: Array<{role: string; content: string}>,
    variables: Record<string, any>,
    nodeData: IIAAgentNodeData
  ): Promise<ConversationSummary> {
    logger.info(`[AUTONOMOUS SUMMARY] Gerando resumo da conversa`);
    
    // Extrair informações do histórico
    const userMessages = conversationHistory.filter(m => m.role === 'user');
    const lastUserMessage = userMessages[userMessages.length - 1]?.content || variables.message || '';
    
    // Extrair nome do cliente (prioridade: variável firstName > name > "Cliente")
    const clientName = variables.firstName || variables.name || 'Cliente';
    
    // Extrair contexto (resumo das mensagens)
    const context = this.extractContext(conversationHistory);
    
    // Detectar intenção
    const detectedIntent = this.detectIntent(lastUserMessage, conversationHistory);
    
    // Extrair tópicos principais
    const keyTopics = this.extractTopics(conversationHistory);
    
    const summary: ConversationSummary = {
      clientName,
      context,
      lastMessage: lastUserMessage,
      detectedIntent,
      conversationLength: Math.floor(conversationHistory.length / 2), // Número de turnos
      keyTopics,
      timestamp: Date.now()
    };
    
    logger.info(`[AUTONOMOUS SUMMARY] Resumo gerado:`, JSON.stringify(summary, null, 2));
    
    return summary;
  }
  
  /**
   * Formata o resumo da conversa como string legível
   */
  private static formatSummaryAsString(summary: ConversationSummary): string {
    const lines = [
      `📋 RESUMO DA CONVERSA`,
      ``,
      `👤 Cliente: ${summary.clientName}`,
      `💬 Contexto: ${summary.context}`,
      `📝 Última mensagem: ${summary.lastMessage}`,
      `🎯 Intenção detectada: ${summary.detectedIntent}`,
      `🔢 Número de interações: ${summary.conversationLength}`,
      `🏷️ Tópicos principais: ${summary.keyTopics.join(', ')}`,
      `⏰ Timestamp: ${new Date(summary.timestamp).toLocaleString('pt-BR')}`
    ];
    
    return lines.join('\n');
  }
  
  /**
   * Resolve o input baseado na configuração do node
   */
  private static resolveInput(
    nodeData: IIAAgentNodeData,
    variables: Record<string, any>,
    nodeInput?: IAAgentNodeInput
  ): string {
    const inputConfig = nodeData.inputConfig;
    
    // Se não houver configuração, usar comportamento padrão (mensagem do usuário)
    if (!inputConfig || inputConfig.source === 'user_message') {
      logger.info(`[IAAgent INPUT] Usando mensagem do usuário (padrão)`);
      return variables.message || variables.mensagem_usuario || variables.userInput || '';
    }
    
    // Se for variável específica
    if (inputConfig.source === 'variable' && inputConfig.variableName) {
      const value = variables[inputConfig.variableName];
      logger.info(`[IAAgent INPUT] Usando variável específica: ${inputConfig.variableName} = ${value}`);
      return value || '';
    }
    
    // Se for output do node anterior
    if (inputConfig.source === 'previous_node') {
      if (nodeInput?.previousNodeOutput) {
        logger.info(`[IAAgent INPUT] Usando output do node anterior: ${nodeInput.previousNodeOutput.substring(0, 100)}...`);
        return nodeInput.previousNodeOutput;
      } else if (nodeInput?.conversationSummary) {
        // Se não houver output direto, mas houver resumo (fallback de agente autônomo)
        const summary = this.formatSummaryAsString(nodeInput.conversationSummary);
        logger.info(`[IAAgent INPUT] Usando resumo do node anterior (fallback autônomo)`);
        return summary;
      } else {
        logger.warn(`[IAAgent INPUT] ⚠️ Output do node anterior não disponível, usando mensagem do usuário como fallback`);
        return variables.message || variables.mensagem_usuario || variables.userInput || '';
      }
    }
    
    // Fallback
    logger.warn(`[IAAgent INPUT] ⚠️ Configuração de input inválida, usando mensagem do usuário`);
    return variables.message || variables.mensagem_usuario || variables.userInput || '';
  }
  
  /**
   * ========== NOVO: TRANSCRIÇÃO DE ÁUDIO ==========
   * Resolve input de áudio: reutiliza transcrição existente ou transcreve sob demanda
   */
  private static async resolveAudioInput(
    variables: Record<string, any>,
    audioConfig: any, // IAudioTranscriptionConfig
    messageId: number | undefined,
    companyId: number
  ): Promise<string> {
    
    // 1. Verificar se é áudio PRIMEIRO
    const isAudio = variables._originalMediaType === 'audio' || 
                    variables._originalMediaType === 'audioMessage';
    
    // 2. Se já tem texto na mensagem E não é áudio (ou é áudio mas tem transcrição real), usar
    const audioPlaceholders = ['Áudio', 'Audio', '[Áudio]', '[Audio]'];
    const hasRealText = variables.message && 
                       variables.message.trim() && 
                       !audioPlaceholders.includes(variables.message.trim());
    
    if (hasRealText && !isAudio) {
      logger.info(`[AUDIO] Mensagem já contém texto, usando diretamente`);
      return variables.message;
    }
    
    if (!isAudio) {
      logger.info(`[AUDIO] Não é áudio, retornando mensagem vazia`);
      return variables.message || '';
    }
    
    logger.info(`[AUDIO] 🎙️ Detectado áudio - verificando transcrição`);
    
    // 3. PRIORIDADE 1: Buscar transcrição automática existente
    if (messageId) {
      const existingTranscription = await this.getExistingTranscription(messageId);
      
      if (existingTranscription) {
        logger.info(`[AUDIO] ✅ Transcrição automática encontrada (reutilizando)`);
        logger.info(`[AUDIO] Transcrição: "${existingTranscription.substring(0, 100)}..."`);
        return existingTranscription;
      }
      
      logger.info(`[AUDIO] ⚠️ Transcrição automática não encontrada`);
    }
    
    // 4. PRIORIDADE 2: Verificar se node aceita áudio
    if (!audioConfig || !audioConfig.enabled) {
      logger.warn(`[AUDIO] Node não está configurado para aceitar áudio`);
      
      // Comportamento de fallback
      const fallback = audioConfig?.fallbackBehavior || 'placeholder';
      
      switch (fallback) {
        case 'ignore':
          return '';
        case 'error':
          throw new Error('Node não aceita mensagens de áudio');
        case 'placeholder':
        default:
          return '[Áudio recebido - transcrição não disponível]';
      }
    }
    
    // 5. PRIORIDADE 3: Transcrever sob demanda
    if (!messageId) {
      logger.error(`[AUDIO] ❌ messageId não disponível, não é possível transcrever`);
      return '[Áudio recebido - erro: messageId não disponível]';
    }
    
    logger.info(`[AUDIO] 🎙️ Transcrevendo áudio sob demanda`);
    logger.info(`[AUDIO] Provider: ${audioConfig.provider || 'groq'}`);
    logger.info(`[AUDIO] Model: ${audioConfig.model || 'whisper-large-v3-turbo'}`);
    
    try {
      const transcription = await this.transcribeAudioOnDemand(
        messageId,
        companyId,
        audioConfig
      );
      
      logger.info(`[AUDIO] ✅ Transcrição sob demanda concluída`);
      logger.info(`[AUDIO] Transcrição: "${transcription.substring(0, 100)}..."`);
      
      return transcription;
    } catch (error: any) {
      logger.error(`[AUDIO] ❌ Erro ao transcrever: ${error.message}`);
      
      // Fallback em caso de erro
      return '[Áudio recebido - erro na transcrição]';
    }
  }
  
  /**
   * Busca transcrição automática existente no banco
   */
  private static async getExistingTranscription(
    messageId: number
  ): Promise<string | null> {
    try {
      const Message = (await import("../../../models/Message")).default;
      const message = await Message.findByPk(messageId);
      
      if (!message) return null;
      
      // Transcrição está no campo body
      // Mas precisamos ignorar placeholders de áudio
      const audioPlaceholders = ['Áudio', 'Audio', '[Áudio]', '[Audio]'];
      
      if (message.body && message.body.trim() && !audioPlaceholders.includes(message.body.trim())) {
        return message.body;
      }
      
      return null;
    } catch (error: any) {
      logger.error(`[AUDIO] Erro ao buscar transcrição existente: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Transcreve áudio sob demanda usando configuração do node
   */
  private static async transcribeAudioOnDemand(
    messageId: number,
    companyId: number,
    audioConfig: any // IAudioTranscriptionConfig
  ): Promise<string> {
    
    // 1. Determinar API key (node ou empresa)
    let apiKey = audioConfig.apiKey;
    
    if (!apiKey) {
      // Buscar API key da empresa
      const CompaniesSettings = (await import("../../../models/CompaniesSettings")).default;
      const settings = await CompaniesSettings.findOne({
        where: { companyId }
      });
      
      if (!settings) {
        throw new Error(`Configurações da empresa ${companyId} não encontradas`);
      }
      
      const provider = audioConfig.provider || 'groq';
      
      switch (provider) {
        case 'groq':
          apiKey = settings.aiTranscriberGroqApiKey;
          break;
        case 'openai':
          apiKey = settings.aiTranscriberOpenAiApiKey;
          break;
        case 'gemini':
          apiKey = settings.aiTranscriberGeminiApiKey;
          break;
      }
      
      if (!apiKey) {
        throw new Error(`API key não configurada para ${provider}`);
      }
    }
    
    // 2. Criar transcriptor
    const model = audioConfig.model || 'whisper-large-v3-turbo';
    
    const { AudioTranscriptorFactory } = await import("../../AudioTranscriptor/AudioTranscriptorFactory");
    
    const transcriptor = AudioTranscriptorFactory.createFromModel(model, {
      openai: audioConfig.provider === 'openai' ? apiKey : '',
      groq: audioConfig.provider === 'groq' ? apiKey : '',
      gemini: audioConfig.provider === 'gemini' ? apiKey : ''
    });
    
    // 3. Transcrever
    const TranscribeAudioMessageService = (await import("../../TranscriberServices/TranscribeAudioMessageService")).default;
    
    const transcription = await TranscribeAudioMessageService({
      messageId,
      transcriptor,
      transcriptorModel: model
    });
    
    return transcription;
  }
  
  /**
   * Extrai contexto resumido do histórico
   */
  private static extractContext(
    conversationHistory: Array<{role: string; content: string}>
  ): string {
    // Pegar últimas 3 interações (6 mensagens)
    const recentHistory = conversationHistory.slice(-6);
    
    // Resumir cada mensagem (primeiros 100 caracteres)
    const summaries = recentHistory.map(msg => {
      const role = msg.role === 'user' ? 'Cliente' : 'Assistente';
      const content = msg.content.substring(0, 100);
      return `${role}: ${content}${msg.content.length > 100 ? '...' : ''}`;
    });
    
    return summaries.join('\n');
  }
  
  /**
   * Detecta intenção da última mensagem
   */
  private static detectIntent(
    lastMessage: string,
    conversationHistory: Array<{role: string; content: string}>
  ): string {
    const lowerMessage = lastMessage.toLowerCase();
    
    // Palavras-chave para diferentes intenções
    const intentKeywords: Record<string, string[]> = {
      'dúvida': ['como', 'o que', 'qual', 'quando', 'onde', 'por que', 'dúvida', 'pergunta'],
      'problema': ['problema', 'erro', 'não funciona', 'bug', 'falha', 'não consigo'],
      'solicitação': ['quero', 'preciso', 'gostaria', 'pode', 'solicito', 'pedido'],
      'reclamação': ['reclamação', 'insatisfeito', 'ruim', 'péssimo', 'horrível'],
      'agradecimento': ['obrigado', 'obrigada', 'agradeço', 'valeu', 'thanks'],
      'saudação': ['oi', 'olá', 'bom dia', 'boa tarde', 'boa noite', 'hey'],
      'despedida': ['tchau', 'até logo', 'até mais', 'bye', 'adeus']
    };
    
    // Verificar cada categoria
    for (const [intent, keywords] of Object.entries(intentKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        return intent;
      }
    }
    
    return 'conversa geral';
  }
  
  /**
   * Extrai tópicos principais mencionados
   */
  private static extractTopics(
    conversationHistory: Array<{role: string; content: string}>
  ): string[] {
    // Juntar todas as mensagens
    const allText = conversationHistory
      .map(m => m.content)
      .join(' ')
      .toLowerCase();
    
    // Palavras-chave comuns (pode ser expandido)
    const topicKeywords: Record<string, string[]> = {
      'pagamento': ['pagamento', 'pagar', 'fatura', 'cobrança', 'valor', 'preço'],
      'produto': ['produto', 'item', 'compra', 'venda'],
      'suporte': ['suporte', 'ajuda', 'problema', 'erro'],
      'agendamento': ['agendamento', 'agendar', 'horário', 'data', 'marcar'],
      'cancelamento': ['cancelar', 'cancelamento', 'desistir'],
      'informação': ['informação', 'saber', 'conhecer', 'entender']
    };
    
    const topics: string[] = [];
    
    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(keyword => allText.includes(keyword))) {
        topics.push(topic);
      }
    }
    
    return topics.length > 0 ? topics : ['conversa geral'];
  }
  
  /**
   * Verifica timeout de inatividade
   */
  private static async checkTimeout(
    conversationId: string,
    nodeId: string,
    flowId: number,
    companyId: number,
    timeoutConfig: NonNullable<IIAAgentNodeData['autonomousConfig']>['timeout'],
    conversationHistory: Array<{role: string; content: string}>,
    variables: Record<string, any>,
    nodeData: IIAAgentNodeData
  ): Promise<IAAgentExecutorResult | null> {
    if (!timeoutConfig || !timeoutConfig.enabled) {
      return null;
    }
    
    const lastInteractionTime = await this.getLastInteractionTime(
      conversationId,
      nodeId,
      flowId,
      companyId
    );
    
    if (!lastInteractionTime) {
      // Primeira interação, não há timeout
      return null;
    }
    
    const elapsedSeconds = (Date.now() - lastInteractionTime) / 1000;
    const timeoutDuration = timeoutConfig.duration || 300;
    
    if (elapsedSeconds < timeoutDuration) {
      // Ainda dentro do prazo
      return null;
    }
    
    logger.info(`[AUTONOMOUS TIMEOUT] Timeout acionado: ${elapsedSeconds}s > ${timeoutDuration}s`);
    
    // Executar ação configurada
    switch (timeoutConfig.action) {
      case 'fallback':
        // Gerar resumo e acionar fallback
        const summary = await this.generateConversationSummary(
          conversationHistory,
          variables,
          nodeData
        );
        
        return {
          success: true,
          type: 'fallback',
          reason: 'timeout',
          summary: summary,
          userMessage: variables.message || ''
        };
        
      case 'end_flow':
        return {
          success: true,
          type: 'end',
          reason: 'timeout'
        };
        
      case 'transfer_agent':
        return {
          success: true,
          type: 'transfer',
          reason: 'timeout',
          transferReason: 'Timeout de inatividade'
        };
        
      default:
        return null;
    }
  }
  
  /**
   * Obtém timestamp da última interação
   */
  private static async getLastInteractionTime(
    conversationId: string,
    nodeId: string,
    flowId: number,
    companyId: number
  ): Promise<number | null> {
    try {
      // Buscar última mensagem na memória
      const messages = await GetIAAgentMemoryService(
        conversationId,
        nodeId,
        flowId,
        companyId,
        1 // Apenas última mensagem
      );
      
      if (messages.length === 0) {
        return null;
      }
      
      // Retornar timestamp da última mensagem
      // Assumindo que IAAgentMemory tem campo createdAt
      return (messages[0] as any).createdAt?.getTime() || Date.now();
    } catch (error: any) {
      logger.error(`[AUTONOMOUS] Erro ao obter última interação: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Obtém contador de interações
   */
  private static async getInteractionCount(
    conversationId: string,
    nodeId: string,
    flowId: number,
    companyId: number
  ): Promise<number> {
    try {
      // Buscar todas as mensagens do usuário na memória
      const messages = await GetIAAgentMemoryService(
        conversationId,
        nodeId,
        flowId,
        companyId,
        100 // Limite alto para contar todas
      );
      
      // Contar apenas mensagens do usuário (cada turno)
      const userMessages = messages.filter(m => m.role === 'user');
      
      return userMessages.length;
    } catch (error: any) {
      logger.error(`[AUTONOMOUS] Erro ao obter contador de interações: ${error.message}`);
      return 0;
    }
  }
  
  /**
   * Incrementa contador de interações
   * (Não precisa fazer nada, pois o contador é baseado nas mensagens salvas)
   */
  private static async incrementInteractionCount(
    conversationId: string,
    nodeId: string,
    flowId: number,
    companyId: number
  ): Promise<void> {
    // O contador é baseado nas mensagens salvas na memória
    // Não precisa incrementar manualmente
    logger.debug(`[AUTONOMOUS] Contador de interações incrementado automaticamente via memória`);
  }

  /**
   * ========== MÉTODOS TTS (TEXT-TO-SPEECH) ==========
   */

  /**
   * Gera áudio TTS a partir do texto da resposta
   * @param text Texto para converter em áudio
   * @param nodeData Dados do node (pode ter config TTS específica)
   * @param companyId ID da empresa (para buscar config padrão)
   * @returns Buffer do áudio MP3 ou null se TTS desabilitado
   */
  private static async generateTTSAudio(
    text: string,
    nodeData: IIAAgentNodeData,
    companyId?: number
  ): Promise<Buffer | null> {
    try {
      // 1. Verificar se TTS está habilitado no node
      const nodeTTSConfig = nodeData.ttsConfig;
      
      if (!nodeTTSConfig?.enabled) {
        logger.debug(`[TTS] TTS desabilitado no node`);
        return null;
      }

      // 2. Buscar configuração da empresa (fallback)
      let ttsConfig: TTSConfig | null = null;
      let ttsOptions: {
        voice?: string;
        format?: 'mp3' | 'wav' | 'ogg';
        speed?: number;
        expressiveness?: number;
        sentenceSilence?: number;
      } = {};

      const nodeProvider = nodeTTSConfig.provider as string;
      
      if (nodeProvider && nodeProvider !== 'disabled' && nodeProvider !== 'company_default') {
        // Node tem configuração própria
        ttsConfig = {
          provider: nodeTTSConfig.provider as TTSProviderType,
          voice: nodeTTSConfig.voice,
          apiKey: nodeTTSConfig.apiKey,
          azureRegion: nodeTTSConfig.azureRegion,
          format: (nodeTTSConfig.format as 'mp3' | 'wav' | 'ogg') || 'mp3'
        };
        // Parâmetros avançados do node
        ttsOptions = {
          voice: nodeTTSConfig.voice,
          format: (nodeTTSConfig.format as 'mp3' | 'wav' | 'ogg') || 'mp3',
          speed: nodeTTSConfig.speed,
          expressiveness: nodeTTSConfig.expressiveness,
          sentenceSilence: nodeTTSConfig.sentenceSilence
        };
        logger.info(`[TTS] Usando config do node: ${ttsConfig.provider}`);
      } else if (companyId) {
        // Buscar config da empresa
        const company = await Company.findByPk(companyId);
        
        if (!company || !company.ttsProvider || company.ttsProvider === 'disabled') {
          logger.debug(`[TTS] TTS desabilitado na empresa ${companyId}`);
          return null;
        }

        ttsConfig = {
          provider: company.ttsProvider as TTSProviderType,
          voice: company.ttsConfig?.voice,
          apiKey: company.ttsConfig?.apiKey,
          azureRegion: company.ttsConfig?.azureRegion,
          format: (company.ttsConfig?.format as 'mp3' | 'wav' | 'ogg') || 'mp3'
        };
        // Parâmetros avançados da empresa
        ttsOptions = {
          voice: company.ttsConfig?.voice,
          format: (company.ttsConfig?.format as 'mp3' | 'wav' | 'ogg') || 'mp3',
          speed: company.ttsConfig?.speed,
          expressiveness: company.ttsConfig?.expressiveness,
          sentenceSilence: company.ttsConfig?.sentenceSilence
        };
        logger.info(`[TTS] Usando config da empresa: ${ttsConfig.provider}`);
      } else {
        logger.warn(`[TTS] Nenhuma configuração TTS disponível`);
        return null;
      }

      // 3. Criar provider e gerar áudio
      const provider = TTSServiceFactory.create(ttsConfig);
      
      // Verificar disponibilidade
      const isAvailable = await provider.isAvailable();
      if (!isAvailable) {
        logger.error(`[TTS] Provider ${ttsConfig.provider} não está disponível`);
        return null;
      }

      // Gerar áudio com parâmetros avançados
      logger.info(`[TTS] Gerando áudio com ${ttsConfig.provider} (${text.length} caracteres)`);
      if (ttsOptions.speed !== undefined && ttsOptions.speed !== 1.0) {
        logger.debug(`[TTS] Velocidade: ${ttsOptions.speed}x`);
      }
      if (ttsOptions.expressiveness !== undefined) {
        logger.debug(`[TTS] Expressividade: ${(ttsOptions.expressiveness * 100).toFixed(0)}%`);
      }
      if (ttsOptions.sentenceSilence !== undefined && ttsOptions.sentenceSilence > 0) {
        logger.debug(`[TTS] Pausa entre frases: ${ttsOptions.sentenceSilence}s`);
      }
      
      const audioBuffer = await provider.textToSpeech(text, ttsOptions);

      logger.info(`[TTS] Audio gerado com sucesso (${audioBuffer.length} bytes)`);
      return audioBuffer;

    } catch (error: any) {
      logger.error(`[TTS] Erro ao gerar audio TTS: ${error.message}`, {
        error: error.message,
        stack: error.stack
      });
      return null;
    }
  }

  /**
   * Envia status de "gravando audio" para o cliente via WhatsApp
   * @param ticketId ID do ticket
   * @param isRecording true para iniciar gravacao, false para parar
   */
  private static async sendRecordingStatus(ticketId: number, isRecording: boolean): Promise<void> {
    try {
      // Buscar ticket para obter whatsappId e contato
      const Ticket = (await import('../../../models/Ticket')).default;
      const ticket = await Ticket.findByPk(ticketId, {
        include: ['contact', 'whatsapp']
      });

      if (!ticket || !ticket.whatsappId || !ticket.contact) {
        logger.debug(`[TTS Recording Status] Ticket ${ticketId} nao encontrado ou sem WhatsApp/contato`);
        return;
      }

      // Verificar se e canal WhatsApp
      if (ticket.channel !== 'whatsapp') {
        logger.debug(`[TTS Recording Status] Canal nao e WhatsApp, ignorando status`);
        return;
      }

      // Obter conexao do WhatsApp
      const wbot = getWbot(ticket.whatsappId);
      if (!wbot) {
        logger.debug(`[TTS Recording Status] Wbot nao encontrado para whatsappId ${ticket.whatsappId}`);
        return;
      }

      // Construir remoteJid
      const remoteJid = `${ticket.contact.number}@s.whatsapp.net`;

      // Enviar status de presenca
      const presenceType = isRecording ? 'recording' : 'paused';
      await wbot.sendPresenceUpdate(presenceType, remoteJid);
      
      logger.info(`[TTS Recording Status] Status '${presenceType}' enviado para ${remoteJid}`);

    } catch (error: any) {
      // Nao lancar erro, apenas logar - o status e opcional
      logger.debug(`[TTS Recording Status] Erro ao enviar status: ${error.message}`);
    }
  }

  /**
   * Envia audio TTS via WhatsApp
   * @param audioBuffer Buffer do audio MP3
   * @param ticketId ID do ticket
   * @param companyId ID da empresa
   * @returns true se enviado com sucesso
   */
  private static async sendTTSAudio(
    audioBuffer: Buffer,
    ticketId: number,
    companyId: number
  ): Promise<boolean> {
    try {
      // Buscar ticket completo do banco
      const Ticket = (await import('../../../models/Ticket')).default;
      const ticket = await Ticket.findByPk(ticketId, {
        include: ['contact', 'whatsapp']
      });

      if (!ticket) {
        logger.error(`[TTS] ❌ Ticket ${ticketId} não encontrado`);
        return false;
      }

      if (!ticket.whatsappId) {
        logger.error(`[TTS] ❌ Ticket ${ticketId} não tem WhatsApp associado`);
        return false;
      }

      // Salvar áudio temporariamente
      const tempDir = path.join(__dirname, '../../../../public/temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      // Determinar extensão baseado no conteúdo do buffer
      // WAV começa com "RIFF", MP3 começa com "ID3" ou 0xFF
      const isWav = audioBuffer.toString('utf8', 0, 4) === 'RIFF';
      const extension = isWav ? 'wav' : 'mp3';
      const mimetype = isWav ? 'audio/wav' : 'audio/mpeg';
      
      const filename = `tts_${Date.now()}_${Math.random().toString(36).substring(7)}.${extension}`;
      const filepath = path.join(tempDir, filename);
      
      // Salvar arquivo
      fs.writeFileSync(filepath, audioBuffer);
      logger.info(`[TTS] Áudio salvo temporariamente: ${filepath}`);

      // Criar objeto compatível com Express.Multer.File
      const mediaFile = {
        fieldname: 'media',
        originalname: filename,
        encoding: '7bit',
        mimetype: mimetype,
        destination: tempDir,
        filename: filename,
        path: filepath,
        size: audioBuffer.length
      } as Express.Multer.File;

      // Importar serviço de mensagem dinamicamente para evitar dependência circular
      const { default: SendWhatsAppMedia } = await import('../../WbotServices/SendWhatsAppMedia');
      
      // Enviar áudio
      await SendWhatsAppMedia({
        ticket,
        media: mediaFile,
        body: '' // Sem legenda
      });

      logger.info(`[TTS] ✅ Áudio TTS enviado com sucesso para ticket ${ticketId}`);

      // Limpar arquivo temporário após 30 segundos
      setTimeout(() => {
        try {
          if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
            logger.debug(`[TTS] Arquivo temporário removido: ${filepath}`);
          }
        } catch (err: any) {
          logger.warn(`[TTS] Erro ao remover arquivo temporário: ${err.message}`);
        }
      }, 30000);

      return true;

    } catch (error: any) {
      logger.error(`[TTS] ❌ Erro ao enviar áudio TTS: ${error.message}`, {
        error: error.message,
        stack: error.stack
      });
      return false;
    }
  }
}

export default IAAgentNodeExecutor;


