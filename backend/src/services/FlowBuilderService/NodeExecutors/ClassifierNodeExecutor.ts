import { IClassifierNode } from "@shared/types/FlowbuilderNodes";
import logger from "../../../utils/logger";
import axios from "axios";

interface ClassifierExecutorResult {
  success: boolean;
  selectedOutput?: string; // ID da saída selecionada
  outputs?: Record<string, any>;
  error?: string;
}

/**
 * Execute Classifier Node
 * Supports OpenAI, Gemini, Groq, Anthropic, Ollama, Custom
 */
export class ClassifierNodeExecutor {
  /**
   * Execute Classifier based on node configuration
   */
  static async execute(
    node: IClassifierNode,
    variables: Record<string, any>
  ): Promise<ClassifierExecutorResult> {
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
        customHeaders,
        apiKey,
        outputs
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
      if (!outputs || outputs.length === 0) {
        throw new Error("At least one output must be configured");
      }

      // Validate custom endpoint if using custom model
      if (model === "custom" && !customEndpoint) {
        throw new Error("Custom endpoint is required when using custom model");
      }

      logger.info(`[Classifier] Executando nó Classificador ${node.id}`);
      logger.info(`[Classifier] Modelo: ${model}/${modelName}`);
      logger.info(`[Classifier] Saídas configuradas: ${outputs.length}`);

      // 1. Interpolar variáveis nos prompts
      const processedSystemPrompt = this.replaceVariables(systemPrompt, variables);
      const processedUserPrompt = this.replaceVariables(userPromptTemplate || "{{message}}", variables);

      logger.info(`[Classifier] System prompt processado: ${processedSystemPrompt.substring(0, 100)}...`);
      logger.info(`[Classifier] User prompt processado: ${processedUserPrompt.substring(0, 100)}...`);

      // 2. Preparar o prompt de classificação
      const outputOptions = outputs.map(output => `${output.value}: ${output.label}`).join('\n');
      const outputValues = outputs.map(o => o.value).join(', ');
      const classificationPrompt = `${processedSystemPrompt}\n\nOpções de classificação disponíveis:\n${outputOptions}\n\nTexto para classificar: ${processedUserPrompt}\n\nResponda APENAS com o valor da classificação (${outputValues}).`;

      // 3. Preparar a chamada para a API de IA
      let apiEndpoint = '';
      let apiKeyToUse = '';
      let requestBody: any = {};
      let apiResponse: any;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      const messages = [
        { role: 'user', content: classificationPrompt }
      ];

      // 4. Configurar API baseado no modelo
      switch (model) {
        case 'openai':
          apiKeyToUse = openaiApiKey || process.env.OPENAI_API_KEY;
          apiEndpoint = 'https://api.openai.com/v1/chat/completions';
          if (!apiKeyToUse) {
            throw new Error('OpenAI API Key não fornecida ou configurada');
          }
          headers['Authorization'] = `Bearer ${apiKeyToUse}`;
          requestBody = {
            model: modelName,
            messages: messages,
            temperature: temperature || 0.7,
            max_tokens: maxTokens || 100
          };
          logger.debug(`[Classifier] Chamando OpenAI API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          break;

        case 'gemini':
          apiKeyToUse = geminiApiKey || process.env.GEMINI_API_KEY;
          if (!apiKeyToUse) {
            throw new Error('Gemini API Key não fornecida ou configurada');
          }
          apiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKeyToUse}`;
          
          // Gemini precisa de systemInstruction separado e contents apenas com user messages
          const userMessage = messages.find(msg => msg.role === 'user') || messages[0];
          requestBody = {
            contents: [{
              role: 'user',
              parts: [{ text: userMessage.content }]
            }],
            systemInstruction: {
              parts: [{ text: processedSystemPrompt }]
            },
            generationConfig: {
              temperature: temperature || 0.7,
              maxOutputTokens: maxTokens && maxTokens > 0 ? maxTokens : 100
            }
          };
          logger.debug(`[Classifier] Chamando Gemini API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          logger.debug(`[Classifier] Gemini requestBody: ${JSON.stringify(requestBody).substring(0, 500)}`);
          break;

        case 'groq':
          apiKeyToUse = groqApiKey || process.env.GROQ_API_KEY;
          apiEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
          if (!apiKeyToUse) {
            throw new Error('Groq API Key não fornecida ou configurada');
          }
          headers['Authorization'] = `Bearer ${apiKeyToUse}`;
          requestBody = {
            model: modelName,
            messages: messages,
            temperature: temperature || 0.7,
            max_tokens: maxTokens || 100
          };
          logger.debug(`[Classifier] Chamando Groq API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          break;

        case 'anthropic':
          apiKeyToUse = anthropicApiKey || process.env.ANTHROPIC_API_KEY;
          apiEndpoint = 'https://api.anthropic.com/v1/messages';
          if (!apiKeyToUse) {
            throw new Error('Anthropic API Key não fornecida ou configurada');
          }
          headers['x-api-key'] = apiKeyToUse;
          headers['anthropic-version'] = '2023-06-01';
          requestBody = {
            model: modelName,
            max_tokens: maxTokens || 100,
            messages: messages.map(msg => ({
              role: msg.role === 'user' ? 'user' : 'assistant',
              content: msg.content
            }))
          };
          logger.debug(`[Classifier] Chamando Anthropic API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          break;

        case 'ollama':
          apiEndpoint = customEndpoint || process.env.OLLAMA_ENDPOINT || 'http://localhost:11434/api/generate';
          requestBody = {
            model: modelName,
            prompt: classificationPrompt,
            stream: false,
            options: {
              temperature: temperature || 0.7,
              num_predict: maxTokens || 100
            }
          };
          logger.debug(`[Classifier] Chamando Ollama API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          break;

        case 'custom':
          if (!customEndpoint) {
            throw new Error('Custom endpoint is required for custom model');
          }
          apiEndpoint = customEndpoint;
          if (customHeaders) {
            Object.assign(headers, customHeaders);
          }
          if (apiKey) {
            headers['Authorization'] = `Bearer ${apiKey}`;
          }
          requestBody = {
            model: modelName,
            messages: messages,
            temperature: temperature || 0.7,
            max_tokens: maxTokens || 100
          };
          logger.debug(`[Classifier] Chamando Custom API: Endpoint=${apiEndpoint}, Modelo=${modelName}`);
          break;

        default:
          throw new Error(`Modelo desconhecido: ${model}`);
      }

      // 5. Fazer a chamada para a API
      try {
        logger.info(`[Classifier] Enviando requisição para ${model}...`);
        apiResponse = (await axios.post(apiEndpoint, requestBody, { headers })).data;
        logger.info(`[Classifier] Resposta recebida da API ${model}`);
      } catch (apiError: any) {
        logger.error(`[Classifier] Erro na chamada da API ${model}:`, {
          message: apiError.message,
          status: apiError.response?.status,
          data: apiError.response?.data
        });
        throw new Error(apiError.response?.data?.error?.message || apiError.message || `Erro ao chamar API ${model}`);
      }

      // 6. Extrair a resposta do assistente baseado no modelo
      let assistantResponse = "";
      
      logger.info(`[Classifier] Extraindo resposta da API ${model}...`);
      logger.debug(`[Classifier] Estrutura da resposta: ${JSON.stringify(apiResponse).substring(0, 500)}`);
      
      if (model === 'openai' || model === 'groq') {
        assistantResponse = apiResponse?.choices?.[0]?.message?.content || "";
        logger.debug(`[Classifier] OpenAI/Groq - Resposta extraída: "${assistantResponse.substring(0, 100)}"`);
      } else if (model === 'gemini') {
        // Gemini retorna em formato específico
        if (!apiResponse || !apiResponse.candidates || !Array.isArray(apiResponse.candidates) || apiResponse.candidates.length === 0) {
          logger.error(`[Classifier] Gemini response invalid: ${JSON.stringify(apiResponse)}`);
          throw new Error("Invalid response from Gemini API: no candidates returned");
        }
        
        const candidate = apiResponse.candidates[0];
        
        // Verificar finishReason
        if (candidate.finishReason === "SAFETY") {
          logger.warn(`[Classifier] Gemini response blocked by safety filters`);
          throw new Error("A resposta foi bloqueada pelos filtros de segurança do Gemini");
        }
        
        if (candidate.finishReason === "MAX_TOKENS") {
          logger.warn(`[Classifier] Gemini response truncated due to max tokens`);
        }
        
        // Extrair texto da resposta
        if (candidate.content && candidate.content.parts && Array.isArray(candidate.content.parts) && candidate.content.parts.length > 0) {
          assistantResponse = candidate.content.parts[0]?.text || "";
        }
        
        if (!assistantResponse) {
          logger.error(`[Classifier] Gemini candidate has no text. Finish reason: ${candidate.finishReason}`);
          logger.error(`[Classifier] Candidate structure: ${JSON.stringify(candidate)}`);
          throw new Error(`A resposta do Gemini não contém texto. Motivo: ${candidate.finishReason || 'unknown'}`);
        }
        
        logger.debug(`[Classifier] Gemini - Resposta extraída: "${assistantResponse.substring(0, 100)}"`);
      } else if (model === 'anthropic') {
        assistantResponse = apiResponse?.content?.[0]?.text || "";
        logger.debug(`[Classifier] Anthropic - Resposta extraída: "${assistantResponse.substring(0, 100)}"`);
      } else if (model === 'ollama') {
        assistantResponse = apiResponse?.response || "";
        logger.debug(`[Classifier] Ollama - Resposta extraída: "${assistantResponse.substring(0, 100)}"`);
      } else if (model === 'custom') {
        // Tentar diferentes formatos comuns de resposta
        assistantResponse = apiResponse?.choices?.[0]?.message?.content || 
                           apiResponse?.response || 
                           apiResponse?.text || 
                           apiResponse?.content || 
                           "";
        logger.debug(`[Classifier] Custom - Resposta extraída: "${assistantResponse.substring(0, 100)}"`);
      }

      if (!assistantResponse || assistantResponse.trim() === "") {
        logger.warn(`[Classifier] ⚠️ Resposta vazia da API ${model}`);
        logger.warn(`[Classifier] Resposta completa da API: ${JSON.stringify(apiResponse)}`);
        assistantResponse = "[Resposta vazia da API - nenhum texto retornado]";
      }

      // 7. Processar a classificação
      const classification = assistantResponse.trim().toLowerCase();
      logger.info(`[Classifier] Resposta da IA: '${assistantResponse}'`);
      logger.info(`[Classifier] Classificação processada: '${classification}'`);
      logger.info(`[Classifier] Saídas disponíveis: ${JSON.stringify(outputs.map(o => ({value: o.value, label: o.label})))}`);

      // 8. Encontrar a saída correspondente com lógica melhorada
      let matchedOutput = null;
      let matchType = '';
      
      // Primeiro: correspondência exata com o valor (case insensitive)
      matchedOutput = outputs.find(output => 
        output.value.toLowerCase().trim() === classification
      );
      
      if (matchedOutput) {
        matchType = 'valor exato';
        logger.info(`[Classifier] Correspondência exata encontrada por valor: '${matchedOutput.value}'`);
      } else {
        // Segundo: correspondência exata com o label (case insensitive)
        matchedOutput = outputs.find(output => 
          output.label.toLowerCase().trim() === classification
        );
        
        if (matchedOutput) {
          matchType = 'label exato';
          logger.info(`[Classifier] Correspondência exata encontrada por label: '${matchedOutput.label}'`);
        } else {
          // Terceiro: verificar se a resposta contém algum dos valores ou labels
          matchedOutput = outputs.find(output => {
            const valueInResponse = classification.includes(output.value.toLowerCase().trim());
            const labelInResponse = classification.includes(output.label.toLowerCase().trim());
            return valueInResponse || labelInResponse;
          });
          
          if (matchedOutput) {
            matchType = 'contém na resposta';
            logger.info(`[Classifier] Correspondência por conteúdo encontrada: '${matchedOutput.value}' (${matchedOutput.label})`);
          } else {
            // Quarto: verificar se algum valor/label está contido na resposta (busca mais ampla)
            matchedOutput = outputs.find(output => {
              const valueLower = output.value.toLowerCase().trim();
              const labelLower = output.label.toLowerCase().trim();
              const responseContainsValue = valueLower.length > 2 && classification.includes(valueLower);
              const responseContainsLabel = labelLower.length > 2 && classification.includes(labelLower);
              return responseContainsValue || responseContainsLabel;
            });
            
            if (matchedOutput) {
              matchType = 'busca ampla';
              logger.info(`[Classifier] Correspondência ampla encontrada: '${matchedOutput.value}' (${matchedOutput.label})`);
            } else {
              // Quinto: busca por palavras-chave individuais
              const words = classification.split(/\s+/).filter(word => word.length > 2);
              logger.info(`[Classifier] Tentando correspondência por palavras-chave: ${JSON.stringify(words)}`);
              
              for (const word of words) {
                matchedOutput = outputs.find(output => {
                  const valueMatch = output.value.toLowerCase().includes(word) || word.includes(output.value.toLowerCase());
                  const labelMatch = output.label.toLowerCase().includes(word) || word.includes(output.label.toLowerCase());
                  return valueMatch || labelMatch;
                });
                
                if (matchedOutput) {
                  matchType = `palavra-chave: '${word}'`;
                  logger.info(`[Classifier] Correspondência por palavra-chave '${word}' encontrada: '${matchedOutput.value}' (${matchedOutput.label})`);
                  break;
                }
              }
            }
          }
        }
      }

      // 9. Se não encontrou correspondência, tentar fallback inteligente
      if (!matchedOutput) {
        logger.warn(`[Classifier] NENHUMA correspondência encontrada para '${classification}'. Detalhes:`);
        logger.warn(`[Classifier] - Resposta original: '${assistantResponse}'`);
        logger.warn(`[Classifier] - Classificação processada: '${classification}'`);
        logger.warn(`[Classifier] - Saídas disponíveis: ${JSON.stringify(outputs)}`);
        
        // Fallback inteligente: tentar fazer correspondência baseada no userPrompt original
        // quando a resposta da IA está vazia ou não corresponde
        let fallbackOutput = null;
        let fallbackType = 'fallback - primeira saída';
        
        if (assistantResponse && assistantResponse.includes('[Resposta vazia')) {
          // Se a resposta está vazia, tentar análise semântica básica do userPrompt
          const userPromptLower = processedUserPrompt.toLowerCase();
          logger.info(`[Classifier] Tentando fallback inteligente baseado no userPrompt: '${userPromptLower}'`);
          
          // Buscar palavras-chave relacionadas a cada saída no userPrompt
          for (const output of outputs) {
            const valueLower = output.value.toLowerCase();
            const labelLower = output.label.toLowerCase();
            
            // Palavras-chave comuns para cada categoria (pode ser expandido)
            const keywords: Record<string, string[]> = {
              'financeiro': ['cobrança', 'fatura', 'pagamento', 'financeiro', 'dinheiro', 'valor', 'reembolso', 'conta', 'débito', 'crédito'],
              'vendas': ['produto', 'compra', 'venda', 'preço', 'orçamento', 'catálogo', 'demonstração', 'novo produto'],
              'suporte': ['problema', 'bug', 'erro', 'ajuda', 'suporte', 'configuração', 'login', 'sistema', 'acessar', 'conta']
            };
            
            // Verificar se há palavras-chave relacionadas
            const categoryKeywords = keywords[valueLower] || [];
            const hasKeyword = categoryKeywords.some(keyword => userPromptLower.includes(keyword));
            
            if (hasKeyword) {
              fallbackOutput = output;
              fallbackType = `fallback inteligente - palavra-chave relacionada a '${valueLower}'`;
              logger.info(`[Classifier] ✅ Fallback inteligente encontrado: '${output.value}' (${output.label})`);
              break;
            }
          }
        }
        
        // Se ainda não encontrou, usar primeira saída
        if (!fallbackOutput) {
          fallbackOutput = outputs[0];
          logger.warn(`[Classifier] Usando primeira saída como fallback final: '${fallbackOutput.value}'`);
        }
        
        return {
          success: true,
          outputs: { 
            classification: assistantResponse, 
            selectedOutput: fallbackOutput.value,
            selectedLabel: fallbackOutput.label,
            matchType: fallbackType,
            debugInfo: {
              originalResponse: assistantResponse,
              processedClassification: classification,
              userPrompt: processedUserPrompt,
              availableOutputs: outputs
            }
          },
          selectedOutput: fallbackOutput.id
        };
      }

      logger.info(`[Classifier] ✅ SUCESSO: Classificação '${classification}' corresponde à saída '${matchedOutput.value}' (${matchedOutput.label}) via ${matchType}`);

      // 10. Retornar resultado
      const resultOutputs: Record<string, any> = {
        classification: assistantResponse,
        selectedOutput: matchedOutput.value,
        selectedLabel: matchedOutput.label,
        matchType: matchType,
        debugInfo: {
          originalResponse: assistantResponse,
          processedClassification: classification,
          userPrompt: processedUserPrompt,
          interpolatedVariables: variables
        }
      };

      logger.info(`[Classifier] ✅ Execução do nó Classificador ${node.id} concluída com SUCESSO!`);
      logger.info(`[Classifier] - Saída selecionada: '${matchedOutput.value}' (${matchedOutput.label})`);
      logger.info(`[Classifier] - ID da saída: '${matchedOutput.id}'`);
      logger.info(`[Classifier] - Método de correspondência: ${matchType}`);

      return {
        success: true,
        outputs: resultOutputs,
        selectedOutput: matchedOutput.id // Retornar o ID da saída para roteamento
      };

    } catch (error: any) {
      logger.error(`[Classifier] Erro ao executar nó Classificador ${node.id}:`, error);
      return {
        success: false,
        error: error.message || "Erro desconhecido ao executar classificador"
      };
    }
  }

  /**
   * Replace variables in text with actual values
   */
  private static replaceVariables(text: string, variables: Record<string, any>): string {
    if (!text || typeof text !== 'string') {
      return text || '';
    }
    
    let result = text;

    // Replace {{variableName}} with actual values
    // Sort keys by length (longest first) to avoid partial replacements
    const sortedKeys = Object.keys(variables).sort((a, b) => b.length - a.length);
    
    sortedKeys.forEach(key => {
      const placeholder = `{{${key}}}`;
      const value = String(variables[key] ?? "");
      // Use regex for more reliable replacement
      const regex = new RegExp(placeholder.replace(/[{}]/g, '\\$&'), 'g');
      result = result.replace(regex, value);
    });

    return result;
  }
}

