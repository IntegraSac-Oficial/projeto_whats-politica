/**
 * Estima o número de tokens em um texto
 * Aproximação: 1 token ≈ 4 caracteres (para português/inglês)
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  // Aproximação conservadora: 1 token = 4 caracteres
  return Math.ceil(text.length / 4);
}

/**
 * Limita uma lista de mensagens a um tamanho máximo de tokens
 * Mantém sempre o system prompt (se presente) e as mensagens mais recentes
 */
export function limitMessagesToTokenBudget(
  messages: Array<{role: string; content: string}>,
  maxTokens: number = 4096
): Array<{role: string; content: string}> {
  // Se não há mensagens, retornar array vazio
  if (!messages || messages.length === 0) return [];
  
  // Separar system message das outras
  const systemMessages = messages.filter(m => m.role === 'system');
  const nonSystemMessages = messages.filter(m => m.role !== 'system');
  
  // Estimar tokens no system prompt
  const systemTokens = systemMessages.reduce(
    (total, msg) => total + estimateTokens(msg.content),
    0
  );
  
  // Tokens disponíveis para o resto das mensagens
  const remainingTokens = maxTokens - systemTokens;
  
  if (remainingTokens <= 0) {
    // Se não sobram tokens, retornar apenas o system prompt truncado
    return systemMessages.map(msg => ({
      role: msg.role,
      content: msg.content.substring(0, maxTokens * 4) // Aproximação
    }));
  }
  
  // Começa das mensagens mais recentes e vai adicionando até atingir o limite
  const result = [...systemMessages];
  let usedTokens = systemTokens;
  
  // Inverter para começar das mais recentes
  const reversedMessages = [...nonSystemMessages].reverse();
  
  for (const message of reversedMessages) {
    const msgTokens = estimateTokens(message.content);
    
    if (usedTokens + msgTokens <= remainingTokens) {
      // Pode adicionar mensagem completa
      result.push(message);
      usedTokens += msgTokens;
    } else {
      // Adicionar versão truncada da mensagem se possível
      const remainingSpace = remainingTokens - usedTokens;
      if (remainingSpace > 50) { // Só vale a pena se for um espaço razoável
        const truncatedContent = message.content.substring(0, remainingSpace * 4);
        result.push({
          role: message.role,
          content: truncatedContent + "... [truncado]"
        });
      }
      break; // Parar de adicionar mensagens
    }
  }
  
  // Reordenar para manter a ordem correta (system primeiro, depois as mensagens em ordem cronológica)
  return result.sort((a, b) => {
    if (a.role === 'system') return -1;
    if (b.role === 'system') return 1;
    return 0;
  });
}

