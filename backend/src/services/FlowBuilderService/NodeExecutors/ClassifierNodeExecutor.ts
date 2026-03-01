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
    variables: Record<string, any>,
    // NOVO: Input do node anterior (para receber resumo de conversa)
    nodeInput?: { conversationSummary?: any; message?: string }
  ): Promise<ClassifierExecutorResult> {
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
        customEndpoint,
        customHeaders,
        apiKey,
        outputs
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
      
      // Verificar se recebeu resumo de conversa anterior
      if (nodeInput?.conversationSummary) {
        logger.info(`[Classifier] 📋 Recebeu resumo de conversa anterior do agente autônomo`);
        logger.info(`[Classifier] Resumo:`, JSON.stringify(nodeInput.conversationSummary, null, 2));
      }

      // 1. Interpolar variáveis nos prompts
      logger.info(`[Classifier] ========== INTERPOLAÇÃO DE VARIÁVEIS ==========`);
      logger.info(`[Classifier] Variáveis disponíveis: ${JSON.stringify(Object.keys(variables))}`);
      logger.info(`[Classifier] Valores das variáveis principais:`, {
        mensagem_usuario: variables.mensagem_usuario,
        message: variables.message,
        userInput: variables.userInput,
        conversationSummary: variables.conversationSummary
      });
      logger.info(`[Classifier] userPromptTemplate original: '${userPromptTemplate || "{{message}}"}'`);
      
      // Processar system prompt com contexto adicional se houver resumo
      let processedSystemPrompt = this.replaceVariables(systemPrompt, variables);
      
      // Se recebeu resumo, adicionar contexto ao system prompt
      if (nodeInput?.conversationSummary) {
        const summary = nodeInput.conversationSummary;
        const contextPrompt = `
[CONTEXTO DA CONVERSA ANTERIOR]
Cliente: ${summary.clientName || 'Cliente'}
Estava falando sobre: ${summary.context || 'Conversa anterior'}
Última mensagem: ${summary.lastMessage || ''}
Intenção detectada: ${summary.detectedIntent || 'não identificada'}
Tópicos mencionados: ${summary.keyTopics?.join(', ') || 'nenhum'}

Use este contexto para fazer uma classificação mais precisa da mensagem atual do usuário.
        `.trim();
        
        processedSystemPrompt = `${processedSystemPrompt}\n\n${contextPrompt}`;
        logger.info(`[Classifier] ✅ Contexto de conversa anterior adicionado ao system prompt`);
      }
      
      // ========== NOVO: TRANSCRIÇÃO DE ÁUDIO (se necessário) ==========
      const audioResolvedInput = await this.resolveAudioInput(
        variables,
        node.data.audioConfig,
        variables._messageId,
        variables.companyId || variables._companyId // Buscar companyId das variáveis
      );
      
      // Sobrescrever message com transcrição de áudio (se foi transcrito)
      if (audioResolvedInput && audioResolvedInput !== variables.message) {
        logger.info(`[Classifier] 🎙️ Áudio transcrito, sobrescrevendo variável message`);
        variables.message = audioResolvedInput;
        variables.mensagem_usuario = audioResolvedInput;
      }
      
      // ========== RESOLVER INPUT BASEADO NA CONFIGURAÇÃO ==========
      const resolvedInput = this.resolveInput(node.data, variables, nodeInput);
      
      // IMPORTANTE: Sobrescrever as variáveis de mensagem com o input resolvido
      // Isso garante que {{message}} e {{mensagem_usuario}} usem o input correto
      variables.message = resolvedInput;
      variables.mensagem_usuario = resolvedInput;
      variables._resolvedInput = resolvedInput; // Manter para compatibilidade
      
      logger.info(`[Classifier] Input resolvido (primeiros 200 chars): ${resolvedInput.substring(0, 200)}...`);
      
      // Verificar se o template contém QUALQUER variável (padrão {{...}})
      const templateHasAnyVariable = userPromptTemplate && /\{\{[^}]+\}\}/.test(userPromptTemplate);
      
      let processedUserPrompt: string;
      
      // Se o template NÃO contém NENHUMA variável (texto estático)
      if (!templateHasAnyVariable) {
        // Usar o template como está (texto estático)
        processedUserPrompt = userPromptTemplate || resolvedInput;
        logger.info(`[Classifier] Template é texto estático, usando como está`);
      } else {
        // Processar normalmente com substituição de variáveis
        processedUserPrompt = this.replaceVariables(userPromptTemplate || "{{message}}", variables);
        logger.info(`[Classifier] Template processado com substituição de variáveis`);
      }

      logger.info(`[Classifier] System prompt processado: ${processedSystemPrompt.substring(0, 200)}...`);
      logger.info(`[Classifier] User prompt processado: '${processedUserPrompt}'`);
      logger.info(`[Classifier] User prompt processado (primeiros 200 chars): ${processedUserPrompt.substring(0, 200)}...`);
      
      // Verificar se a substituição funcionou
      if (templateHasAnyVariable && processedUserPrompt.includes('{{')) {
        logger.warn(`[Classifier] ⚠️ ATENÇÃO: Ainda há placeholders não substituídos no userPrompt: '${processedUserPrompt}'`);
        logger.warn(`[Classifier] Isso pode indicar que a variável não foi encontrada ou está com nome diferente.`);
        logger.warn(`[Classifier] Variáveis disponíveis: ${JSON.stringify(Object.keys(variables))}`);
      }

      // 2. Preparar o prompt de classificação
      const outputOptions = outputs.map(output => `${output.value}: ${output.label}`).join('\n');
      const outputValues = outputs.map(o => o.value).join(', ');
      const classificationPrompt = `${processedSystemPrompt}\n\nOpções de classificação disponíveis:\n${outputOptions}\n\nTexto para classificar: ${processedUserPrompt}\n\nIMPORTANTE: Responda APENAS com o valor exato da classificação, sem pontuação ou espaços extras. Valores válidos: ${outputValues}`;
      
      logger.info(`[Classifier] ========== PROMPT DE CLASSIFICAÇÃO ==========`);
      logger.info(`[Classifier] System Prompt: ${processedSystemPrompt.substring(0, 200)}...`);
      logger.info(`[Classifier] User Prompt: ${processedUserPrompt.substring(0, 200)}...`);
      logger.info(`[Classifier] Output Options:\n${outputOptions}`);
      logger.info(`[Classifier] Output Values: ${outputValues}`);
      logger.info(`[Classifier] Prompt completo (primeiros 500 chars): ${classificationPrompt.substring(0, 500)}...`);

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
          apiKeyToUse = openaiApiKey || apiKey || process.env.OPENAI_API_KEY;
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
          apiKeyToUse = geminiApiKey || apiKey || process.env.GEMINI_API_KEY;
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
          apiKeyToUse = groqApiKey || apiKey || process.env.GROQ_API_KEY;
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
          apiKeyToUse = anthropicApiKey || apiKey || process.env.ANTHROPIC_API_KEY;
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
        
        // ========== TRATAMENTO DE RATE LIMIT ==========
        const errorMessage = apiError.response?.data?.error?.message || apiError.message || '';
        const isRateLimit = apiError.response?.status === 429 || errorMessage.toLowerCase().includes('rate limit');
        
        if (isRateLimit) {
          logger.warn(`[Classifier] ⚠️ RATE LIMIT detectado! Não enviando erro técnico para o cliente.`);
          
          // Extrair tempo de espera sugerido (se disponível)
          const waitTimeMatch = errorMessage.match(/try again in ([\d.]+)s/i);
          const waitTime = waitTimeMatch ? parseFloat(waitTimeMatch[1]) : null;
          
          if (waitTime) {
            logger.info(`[Classifier] API sugere aguardar ${waitTime}s antes de tentar novamente`);
          }
          
          // Retornar erro especial de rate limit (será tratado pelo ExecuteFlowBuilderService)
          return {
            success: false,
            error: 'RATE_LIMIT_EXCEEDED',
            selectedOutput: undefined,
            outputs: {
              errorType: 'rate_limit',
              waitTime: waitTime,
              originalError: errorMessage
            }
          };
        }
        
        // Outros erros: lançar normalmente
        throw new Error(errorMessage || `Erro ao chamar API ${model}`);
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

      // 7. Processar a classificação - remover pontuação e espaços extras
      let classification = assistantResponse.trim();
      
      // Remover pontuação comum no final (., !, ?, etc)
      classification = classification.replace(/[.,!?;:]+$/, '').trim();
      
      // Converter para lowercase para comparação
      const classificationLower = classification.toLowerCase();
      
      logger.info(`[Classifier] ========== PROCESSAMENTO DE CLASSIFICAÇÃO ==========`);
      logger.info(`[Classifier] Resposta original da IA: '${assistantResponse}'`);
      logger.info(`[Classifier] Classificação após limpeza: '${classification}'`);
      logger.info(`[Classifier] Classificação em lowercase: '${classificationLower}'`);
      logger.info(`[Classifier] Saídas disponíveis: ${JSON.stringify(outputs.map(o => ({id: o.id, value: o.value, label: o.label})))}`);

      // 8. Encontrar a saída correspondente com lógica melhorada
      // IMPORTANTE: Verificar na ordem de prioridade, mas evitar que "outro" seja sempre escolhido
      let matchedOutput = null;
      let matchType = '';
      
      // Primeiro: correspondência exata com o valor (case insensitive) - MAIS PRIORITÁRIO
      matchedOutput = outputs.find(output => {
        const outputValueLower = output.value.toLowerCase().trim();
        const exactMatch = outputValueLower === classificationLower;
        if (exactMatch) {
          logger.info(`[Classifier] ✅ Match exato por valor: '${output.value}' === '${classification}'`);
        }
        return exactMatch;
      });
      
      if (matchedOutput) {
        matchType = 'valor exato';
        logger.info(`[Classifier] ✅ Correspondência EXATA encontrada por valor: '${matchedOutput.value}'`);
      } else {
        // Segundo: correspondência exata com o label (case insensitive)
        matchedOutput = outputs.find(output => {
          const outputLabelLower = output.label.toLowerCase().trim();
          const exactMatch = outputLabelLower === classificationLower;
          if (exactMatch) {
            logger.info(`[Classifier] ✅ Match exato por label: '${output.label}' === '${classification}'`);
          }
          return exactMatch;
        });
        
        if (matchedOutput) {
          matchType = 'label exato';
          logger.info(`[Classifier] ✅ Correspondência EXATA encontrada por label: '${matchedOutput.label}'`);
        } else {
          // Terceiro: verificar se algum valor/label está contido na resposta
          // IMPORTANTE: Verificar na ordem dos outputs (não usar find que retorna o primeiro)
          // e priorizar matches mais longos para evitar que "outro" seja sempre escolhido
          let bestMatch: { output: typeof outputs[0], score: number } | null = null;
          
          for (const output of outputs) {
            const valueLower = output.value.toLowerCase().trim();
            const labelLower = output.label.toLowerCase().trim();
            
            // Score baseado no tamanho do match (matches maiores têm prioridade)
            let score = 0;
            
            // Verificar se o valor está na resposta
            if (classificationLower.includes(valueLower)) {
              score = valueLower.length; // Score baseado no tamanho
              logger.info(`[Classifier] 🔍 Valor '${valueLower}' encontrado na resposta (score: ${score})`);
            }
            
            // Verificar se o label está na resposta
            if (classificationLower.includes(labelLower)) {
              score = Math.max(score, labelLower.length); // Usar o maior score
              logger.info(`[Classifier] 🔍 Label '${labelLower}' encontrado na resposta (score: ${score})`);
            }
            
            // Verificar se a resposta está contida no valor/label (match reverso)
            if (valueLower.includes(classificationLower) && classificationLower.length > 2) {
              score = Math.max(score, classificationLower.length * 2); // Match reverso tem score maior
              logger.info(`[Classifier] 🔍 Resposta '${classificationLower}' contida no valor '${valueLower}' (score: ${score})`);
            }
            
            if (labelLower.includes(classificationLower) && classificationLower.length > 2) {
              score = Math.max(score, classificationLower.length * 2);
              logger.info(`[Classifier] 🔍 Resposta '${classificationLower}' contida no label '${labelLower}' (score: ${score})`);
            }
            
            if (score > 0 && (!bestMatch || score > bestMatch.score)) {
              bestMatch = { output, score };
            }
          }
          
          if (bestMatch) {
            matchedOutput = bestMatch.output;
            matchType = 'contém na resposta (melhor match)';
            logger.info(`[Classifier] ✅ Correspondência por conteúdo encontrada: '${matchedOutput.value}' (${matchedOutput.label}) com score ${bestMatch.score}`);
          } else {
            // Quarto: busca por palavras-chave individuais (apenas se não encontrou nada)
            const words = classificationLower.split(/[\s,.;:!?]+/).filter(word => word.length > 2);
            logger.info(`[Classifier] Tentando correspondência por palavras-chave: ${JSON.stringify(words)}`);
            
            for (const word of words) {
              matchedOutput = outputs.find(output => {
                const valueLower = output.value.toLowerCase().trim();
                const labelLower = output.label.toLowerCase().trim();
                const valueMatch = valueLower === word || valueLower.includes(word) || word.includes(valueLower);
                const labelMatch = labelLower === word || labelLower.includes(word) || word.includes(labelLower);
                return valueMatch || labelMatch;
              });
              
              if (matchedOutput) {
                matchType = `palavra-chave: '${word}'`;
                logger.info(`[Classifier] ✅ Correspondência por palavra-chave '${word}' encontrada: '${matchedOutput.value}' (${matchedOutput.label})`);
                break;
              }
            }
          }
        }
      }

      // 9. Se não encontrou correspondência, tentar fallback inteligente
      if (!matchedOutput) {
        logger.warn(`[Classifier] ⚠️ NENHUMA correspondência encontrada para '${classification}'. Detalhes:`);
        logger.warn(`[Classifier] - Resposta original da IA: '${assistantResponse}'`);
        logger.warn(`[Classifier] - Classificação processada: '${classification}'`);
        logger.warn(`[Classifier] - Classificação em lowercase: '${classificationLower}'`);
        logger.warn(`[Classifier] - Saídas disponíveis: ${JSON.stringify(outputs.map(o => ({id: o.id, value: o.value, label: o.label})))}`);
        
        // Fallback inteligente: tentar fazer correspondência baseada no userPrompt original
        // quando a resposta da IA está vazia ou não corresponde
        let fallbackOutput = null;
        let fallbackType = 'fallback - última saída (geralmente "outro")';
        
        // IMPORTANTE: Se há uma saída chamada "outro", ela deve ser usada apenas como último recurso
        // Priorizar outras saídas primeiro
        const otherOutputs = outputs.filter(o => o.value.toLowerCase() !== 'outro' && o.label.toLowerCase() !== 'outro');
        const outroOutput = outputs.find(o => o.value.toLowerCase() === 'outro' || o.label.toLowerCase() === 'outro');
        
        if (assistantResponse && assistantResponse.includes('[Resposta vazia')) {
          // Se a resposta está vazia, tentar análise semântica básica do userPrompt
          const userPromptLower = processedUserPrompt.toLowerCase();
          logger.info(`[Classifier] Tentando fallback inteligente baseado no userPrompt: '${userPromptLower}'`);
          
          // Buscar palavras-chave relacionadas a cada saída no userPrompt
          // Priorizar saídas que não sejam "outro"
          for (const output of otherOutputs.length > 0 ? otherOutputs : outputs) {
            const valueLower = output.value.toLowerCase();
            const labelLower = output.label.toLowerCase();
            
            // Verificar se o valor ou label aparece no userPrompt
            if (userPromptLower.includes(valueLower) || userPromptLower.includes(labelLower)) {
              fallbackOutput = output;
              fallbackType = `fallback inteligente - '${valueLower}' encontrado no userPrompt`;
              logger.info(`[Classifier] ✅ Fallback inteligente encontrado: '${output.value}' (${output.label})`);
              break;
            }
            
            // Palavras-chave comuns para cada categoria (pode ser expandido)
            const keywords: Record<string, string[]> = {
              'atendente': ['atendente', 'humano', 'pessoa', 'perdido', 'não entendo', 'confuso', 'ajuda humana', 'falar com alguém'],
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
        
        // Se ainda não encontrou e há outras saídas além de "outro", usar a primeira delas
        if (!fallbackOutput && otherOutputs.length > 0) {
          fallbackOutput = otherOutputs[0];
          fallbackType = 'fallback - primeira saída (não "outro")';
          logger.warn(`[Classifier] Usando primeira saída (não "outro") como fallback: '${fallbackOutput.value}'`);
        }
        
        // Se ainda não encontrou, usar "outro" como último recurso
        if (!fallbackOutput && outroOutput) {
          fallbackOutput = outroOutput;
          fallbackType = 'fallback - saída "outro" (último recurso)';
          logger.warn(`[Classifier] Usando saída "outro" como fallback final: '${fallbackOutput.value}'`);
        }
        
        // Se ainda não encontrou (não há "outro"), usar primeira saída
        if (!fallbackOutput) {
          fallbackOutput = outputs[0];
          fallbackType = 'fallback - primeira saída disponível';
          logger.warn(`[Classifier] Usando primeira saída disponível como fallback: '${fallbackOutput.value}'`);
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
              processedClassificationLower: classificationLower,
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
   * Resolve o input baseado na configuração do node
   */
  private static resolveInput(
    nodeData: any,
    variables: Record<string, any>,
    nodeInput?: { conversationSummary?: any; message?: string; previousNodeOutput?: string }
  ): string {
    const inputConfig = nodeData.inputConfig;
    
    // Se não houver configuração, usar comportamento padrão (mensagem do usuário)
    if (!inputConfig || inputConfig.source === 'user_message') {
      logger.info(`[Classifier INPUT] Usando mensagem do usuário (padrão)`);
      return variables.message || variables.mensagem_usuario || variables.userInput || '';
    }
    
    // Se for variável específica
    if (inputConfig.source === 'variable' && inputConfig.variableName) {
      const value = variables[inputConfig.variableName];
      logger.info(`[Classifier INPUT] Usando variável específica: ${inputConfig.variableName} = ${value}`);
      return value || '';
    }
    
    // Se for output do node anterior
    if (inputConfig.source === 'previous_node') {
      if (nodeInput?.previousNodeOutput) {
        logger.info(`[Classifier INPUT] Usando output do node anterior: ${nodeInput.previousNodeOutput.substring(0, 100)}...`);
        return nodeInput.previousNodeOutput;
      } else if (nodeInput?.conversationSummary) {
        // Se não houver output direto, mas houver resumo (fallback de agente autônomo)
        const summary = nodeInput.conversationSummary;
        const summaryText = `Cliente: ${summary.clientName}\nContexto: ${summary.context}\nÚltima mensagem: ${summary.lastMessage}\nIntenção: ${summary.detectedIntent}`;
        logger.info(`[Classifier INPUT] Usando resumo do node anterior (fallback autônomo)`);
        return summaryText;
      } else {
        logger.warn(`[Classifier INPUT] ⚠️ Output do node anterior não disponível, usando mensagem do usuário como fallback`);
        return variables.message || variables.mensagem_usuario || variables.userInput || '';
      }
    }
    
    // Fallback
    logger.warn(`[Classifier INPUT] ⚠️ Configuração de input inválida, usando mensagem do usuário`);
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
      // Escape special regex characters in the placeholder
      const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escapedPlaceholder, 'g');
      result = result.replace(regex, value);
    });

    return result;
  }
}

