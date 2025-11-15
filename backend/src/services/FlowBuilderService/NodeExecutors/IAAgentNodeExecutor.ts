import { IIAAgentNode } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import OpenAI from "openai";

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
    conversationHistory: string[] = []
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
        memoryTurnLimit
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
      
      // Process user prompt template
      // If template is empty or not provided, use {{message}} as default
      let userPromptTemplateProcessed = userPromptTemplate || "{{message}}";
      
      // Replace {{userInput}} with {{message}} for backward compatibility
      userPromptTemplateProcessed = userPromptTemplateProcessed.replace(/\{\{userInput\}\}/g, "{{message}}");
      
      // If template doesn't contain {{message}} and is not empty, it means it's a hardcoded text
      // In this case, use the template as-is (it will be processed for other variables like {{variavel}})
      // Only if template is empty or undefined, use {{message}} as default
      if (!userPromptTemplateProcessed || userPromptTemplateProcessed.trim() === "") {
        userPromptTemplateProcessed = "{{message}}";
      }
      
      // Process the template with variables (this will replace {{message}}, {{variavel}}, etc.)
      const processedUserPrompt = this.replaceVariables(userPromptTemplateProcessed, variables);
      
      // Log for debugging
      logger.info(`User prompt template: "${userPromptTemplateProcessed}" -> Processed: "${processedUserPrompt}"`);

      logger.info(`Executing IA Agent (${model}/${modelName})`);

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

      switch (model) {
        case "openai":
          response = await this.executeOpenAI({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens,
            conversationHistory: enableMemory ? conversationHistory : []
          });
          break;

        case "anthropic":
          response = await this.executeAnthropic({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        case "gemini":
          response = await this.executeGemini({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        case "groq":
          response = await this.executeGroq({
            apiKey,
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        case "ollama":
          response = await this.executeOllama({
            endpoint: customEndpoint || "http://localhost:11434",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature
          });
          break;

        case "custom":
          response = await this.executeCustom({
            endpoint: customEndpoint || "",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        default:
          throw new Error(`Unsupported IA model: ${model}`);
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
    conversationHistory: string[];
  }): Promise<string> {
    const openai = new OpenAI({ apiKey: config.apiKey });

    const messages: any[] = [
      { role: "system", content: config.systemPrompt }
    ];

    // Add conversation history if enabled
    config.conversationHistory.forEach((msg, index) => {
      messages.push({
        role: index % 2 === 0 ? "user" : "assistant",
        content: msg
      });
    });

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
  }): Promise<string> {
    // TODO: Implement Anthropic SDK
    // For now, use HTTP request
    const axios = require("axios");

    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: config.modelName || "claude-3-5-sonnet-20241022",
        max_tokens: config.maxTokens || 2000,
        temperature: config.temperature || 0.7,
        system: config.systemPrompt,
        messages: [
          { role: "user", content: config.userPrompt }
        ]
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
  }): Promise<string> {
    const axios = require("axios");

    const fullPrompt = `${config.systemPrompt}\n\nUser: ${config.userPrompt}`;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.modelName || "gemini-2.5-flash"}:generateContent?key=${config.apiKey}`,
      {
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxTokens || 2000
        }
      },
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
  }): Promise<string> {
    const openai = new OpenAI({
      apiKey: config.apiKey,
      baseURL: "https://api.groq.com/openai/v1"
    });

    const response = await openai.chat.completions.create({
      model: config.modelName || "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: config.userPrompt }
      ],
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
  }): Promise<string> {
    const axios = require("axios");

    const fullPrompt = `${config.systemPrompt}\n\nUser: ${config.userPrompt}`;

    const response = await axios.post(
      `${config.endpoint}/api/generate`,
      {
        model: config.modelName || "llama3.2",
        prompt: fullPrompt,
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
  }): Promise<string> {
    const axios = require("axios");

    const response = await axios.post(
      config.endpoint,
      {
        model: config.modelName,
        system: config.systemPrompt,
        prompt: config.userPrompt,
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


