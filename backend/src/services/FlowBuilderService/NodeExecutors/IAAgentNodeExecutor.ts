import { IIAAgentNode } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import OpenAI from "openai";
import { GetIAAgentMemoryService, SaveIAAgentMemoryService } from "../IAAgentMemoryService";
import { limitMessagesToTokenBudget } from "../../../utils/tokenEstimator";

interface IAAgentExecutorResult {
  success: boolean;
  response?: string;
  error?: string;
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
    conversationHistory: string[] = [],
    conversationId?: string,
    flowId?: number,
    companyId?: number
  ): Promise<IAAgentExecutorResult> {
    try {
      const { 
        model, 
        modelName, 
        systemPrompt, 
        userPromptTemplate,
        temperature, 
        maxTokens,
        openaiApiKey,
        anthropicApiKey,
        geminiApiKey,
        groqApiKey,
        customEndpoint,
        enableMemory,
        memoryTurnLimit,
        memoryContextWindow
      } = node.data;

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
      
      logger.info(`[IAAgent] ========== INTERPOLAÇÃO DE VARIÁVEIS ==========`);
      logger.info(`[IAAgent] Variáveis disponíveis: ${JSON.stringify(Object.keys(variables))}`);
      logger.info(`[IAAgent] Valores das variáveis principais:`, {
        mensagem_usuario: variables.mensagem_usuario,
        message: variables.message,
        userInput: variables.userInput
      });
      logger.info(`[IAAgent] userPromptTemplate original: '${userPromptTemplate || "{{message}}"}'`);
      
      // Process user prompt template
      // If template is empty or not provided, use {{message}} as default
      let userPromptTemplateProcessed = userPromptTemplate || "{{message}}";
      
      // Replace {{userInput}} with {{message}} for backward compatibility
      userPromptTemplateProcessed = userPromptTemplateProcessed.replace(/\{\{userInput\}\}/g, "{{message}}");
      
      // Verificar se o template contém QUALQUER variável (padrão {{...}})
      // O template deve aceitar qualquer variável, não apenas as 3 conhecidas
      const templateHasAnyVariable = userPromptTemplateProcessed && /\{\{[^}]+\}\}/.test(userPromptTemplateProcessed);
      
      let processedUserPrompt: string;
      
      // Se o template NÃO contém NENHUMA variável (texto estático) E temos mensagem_usuario/message/userInput nas variáveis,
      // significa que estamos em modo de TESTE e o usuário quer usar a mensagem de teste diretamente
      // IMPORTANTE: Em produção, a variável "message" sempre existe, mas só entramos em modo teste
      // se o template for realmente texto estático (sem variáveis)
      if (!templateHasAnyVariable && (variables.mensagem_usuario || variables.message || variables.userInput)) {
        // Usar diretamente a mensagem de teste (prioridade: mensagem_usuario > message > userInput)
        processedUserPrompt = variables.mensagem_usuario || variables.message || variables.userInput || "";
        logger.info(`[IAAgent] 🔄 MODO TESTE DETECTADO: Template não contém variáveis (texto estático), usando mensagem de teste diretamente`);
        logger.info(`[IAAgent] Mensagem de teste usada: '${processedUserPrompt}'`);
      } else {
        // If template doesn't contain {{message}} and is not empty, it means it's a hardcoded text
        // In this case, use the template as-is (it will be processed for other variables like {{variavel}})
        // Only if template is empty or undefined, use {{message}} as default
        if (!userPromptTemplateProcessed || userPromptTemplateProcessed.trim() === "") {
          userPromptTemplateProcessed = "{{message}}";
        }
        
        // Process the template with variables (this will replace {{message}}, {{variavel}}, etc.)
        // O replaceVariables processa QUALQUER variável que esteja no objeto variables
        processedUserPrompt = this.replaceVariables(userPromptTemplateProcessed, variables);
        logger.info(`[IAAgent] Template processado normalmente com substituição de variáveis`);
        if (templateHasAnyVariable) {
          logger.info(`[IAAgent] Template contém variável(is) - processando todas as variáveis disponíveis`);
        }
      }
      
      // Log for debugging
      logger.info(`[IAAgent] User prompt template: "${userPromptTemplateProcessed}" -> Processed: "${processedUserPrompt}"`);
      logger.info(`[IAAgent] User prompt processado (primeiros 200 chars): ${processedUserPrompt.substring(0, 200)}...`);
      
      // Verificar se a substituição funcionou (apenas se não estivermos em modo teste)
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
      const apiKey = this.getApiKeyForModel(model, {
        openaiApiKey,
        anthropicApiKey,
        geminiApiKey,
        groqApiKey
      }) || this.getEnvApiKey(model) || "";
      
      // Validate API key for models that require it
      if (!apiKey && model !== "ollama" && model !== "custom") {
        throw new Error(`API key for ${model} is required. Please configure it in the node settings or environment variables.`);
      }

      // Preparar mensagens com histórico se memória estiver habilitada
      const useMemory = enableMemory && memoryMessages.length > 0;
      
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
}

export default IAAgentNodeExecutor;


