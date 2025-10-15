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

      // Process prompts with variables
      const processedSystemPrompt = this.replaceVariables(systemPrompt || "", variables);
      const processedUserPrompt = this.replaceVariables(
        userPromptTemplate || "{{userInput}}", 
        variables
      );

      logger.info(`Executing IA Agent (${model}/${modelName})`);

      let response: string;

      switch (model) {
        case "openai":
          response = await this.executeOpenAI({
            apiKey: openaiApiKey || process.env.OPENAI_API_KEY || "",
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
            apiKey: anthropicApiKey || process.env.ANTHROPIC_API_KEY || "",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        case "gemini":
          response = await this.executeGemini({
            apiKey: geminiApiKey || process.env.GEMINI_API_KEY || "",
            modelName,
            systemPrompt: processedSystemPrompt,
            userPrompt: processedUserPrompt,
            temperature,
            maxTokens
          });
          break;

        case "groq":
          response = await this.executeGroq({
            apiKey: groqApiKey || process.env.GROQ_API_KEY || "",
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

      // Store response in variables
      variables.iaResponse = response;

      return {
        success: true,
        response
      };

    } catch (error: any) {
      logger.error(`Error executing IA Agent node: ${error.message}`);
      return {
        success: false,
        error: error.message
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
      model: config.modelName || "gpt-4",
      messages,
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 1000
    });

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
        model: config.modelName || "claude-3-sonnet-20240229",
        max_tokens: config.maxTokens || 1000,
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
      `https://generativelanguage.googleapis.com/v1beta/models/${config.modelName || "gemini-pro"}:generateContent?key=${config.apiKey}`,
      {
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxTokens || 1000
        }
      },
      {
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    return response.data.candidates[0]?.content?.parts[0]?.text || "";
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
      model: config.modelName || "mixtral-8x7b-32768",
      messages: [
        { role: "system", content: config.systemPrompt },
        { role: "user", content: config.userPrompt }
      ],
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 1000
    });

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
        model: config.modelName || "llama2",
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
}

export default IAAgentNodeExecutor;

