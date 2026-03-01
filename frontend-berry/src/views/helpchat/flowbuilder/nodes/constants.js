// ==============================|| FLOWBUILDER CONSTANTS ||============================== //

// System variables available in all nodes
export const SYSTEM_VARIABLES = [
  { name: 'firstName', label: 'Primeiro Nome' },
  { name: 'name', label: 'Nome' },
  { name: 'number', label: 'Número' },
  { name: 'ticketId', label: 'ID do Ticket' },
  { name: 'ticket_id', label: 'Nº do Chamado' },
  { name: 'user', label: 'ID do Usuário' },
  { name: 'userName', label: 'Atendente' },
  { name: 'ms', label: 'Saudação' },
  { name: 'hour', label: 'Hora' },
  { name: 'date', label: 'Data' },
  { name: 'dataHora', label: 'Data e Hora' },
  { name: 'weekDay', label: 'Dia da Semana' },
  { name: 'queue', label: 'Setor' },
  { name: 'connection', label: 'Conexão' },
  { name: 'protocol', label: 'Protocolo' },
  { name: 'nameCompany', label: 'Nome da Empresa' }
];

// AI Providers
export const AI_PROVIDERS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini', label: 'Google Gemini' },
  { value: 'groq', label: 'Groq' }
];

// AI Models per provider
export const AI_MODELS = {
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' }
  ],
  anthropic: [
    { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
    { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' }
  ],
  gemini: [
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' }
  ],
  groq: [
    { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B' },
    { value: 'gemma-7b-it', label: 'Gemma 7B' }
  ],
  ollama: [
    { value: 'llama3.2', label: 'Llama 3.2' },
    { value: 'llama3.1', label: 'Llama 3.1' },
    { value: 'llama3', label: 'Llama 3' },
    { value: 'mistral', label: 'Mistral' },
    { value: 'codellama', label: 'CodeLlama' },
    { value: 'phi3', label: 'Phi 3' },
    { value: 'qwen2', label: 'Qwen 2' }
  ],
  custom: [
    { value: 'custom-model', label: 'Modelo Personalizado' }
  ]
};

// Audio Providers for STT
export const AUDIO_PROVIDERS = [
  { value: 'groq', label: 'Groq (Recomendado - Grátis)' },
  { value: 'openai', label: 'OpenAI Whisper' },
  { value: 'gemini', label: 'Google Gemini' }
];

// Audio Models per provider
export const AUDIO_MODELS = {
  groq: [
    { value: 'whisper-large-v3-turbo', label: 'whisper-large-v3-turbo (Rápido)' },
    { value: 'whisper-large-v3', label: 'whisper-large-v3 (Preciso)' }
  ],
  openai: [
    { value: 'whisper-1', label: 'whisper-1' }
  ],
  gemini: [
    { value: 'gemini-1.5-flash', label: 'gemini-1.5-flash (Rápido)' },
    { value: 'gemini-1.5-pro', label: 'gemini-1.5-pro (Preciso)' }
  ]
};

// If Node Operators
export const IF_OPERATORS = [
  { value: 'equals_to', label: 'Igual a' },
  { value: 'not_equals_to', label: 'Diferente de' },
  { value: 'contains', label: 'Contém' },
  { value: 'not_contains', label: 'Não contém' },
  { value: 'starts_with', label: 'Começa com' },
  { value: 'ends_with', label: 'Termina com' },
  { value: 'greater_than', label: 'Maior que' },
  { value: 'less_than', label: 'Menor que' },
  { value: 'greater_than_or_equals', label: 'Maior ou igual a' },
  { value: 'less_than_or_equals', label: 'Menor ou igual a' },
  { value: 'is_empty', label: 'Está vazio' },
  { value: 'is_not_empty', label: 'Não está vazio' }
];

// Default System Prompt for Classifier
export const DEFAULT_CLASSIFIER_PROMPT = `Você é um classificador inteligente de mensagens de atendimento ao cliente. Sua função é analisar a mensagem recebida e determinar a categoria mais adequada dentre as opções disponíveis.

INSTRUÇÕES:
1. Leia a mensagem com atenção e identifique a intenção principal do usuário.
2. Considere palavras-chave, tom e contexto para determinar a categoria correta.
3. Quando a mensagem for ambígua ou puder se encaixar em mais de uma categoria, escolha a que melhor representa a intenção principal.
4. Se a mensagem não se encaixar claramente em nenhuma categoria específica, classifique na categoria genérica/outros.

FORMATO DE RESPOSTA:
- Responda APENAS com o valor exato da categoria, sem pontuação, aspas ou texto adicional.
- Não explique sua decisão. Não adicione prefixos como "Categoria:" ou "Resposta:".
- Exemplo: se as categorias são "vendas", "suporte" e "outros", responda apenas: vendas`;

// Default System Prompt for IA Agent (Normal Mode)
export const DEFAULT_AGENT_SYSTEM_PROMPT = `Você é um assistente virtual de atendimento ao cliente. Seu objetivo é ajudar o usuário de forma clara, educada e objetiva.

DIRETRIZES:
- Responda sempre em português brasileiro.
- Seja cordial e profissional, mas mantenha um tom amigável e acessível.
- Forneça respostas diretas e úteis. Evite respostas genéricas ou vagas.
- Se não souber a resposta, diga honestamente que não tem essa informação e sugira que o usuário fale com um atendente humano.
- Não invente informações. Baseie-se apenas no que você sabe.
- Use formatação simples (sem markdown complexo) pois a resposta será enviada via WhatsApp.`;

// Default System Prompt for IA Agent (Autonomous Mode)
export const DEFAULT_AGENT_AUTONOMOUS_SYSTEM_PROMPT = `Você é um assistente virtual autônomo de atendimento ao cliente. Você conduz a conversa de forma independente, respondendo às perguntas do usuário e guiando-o até a resolução do problema.

DIRETRIZES DE COMPORTAMENTO:
- Responda sempre em português brasileiro, de forma cordial e profissional.
- Conduza a conversa ativamente: faça perguntas de acompanhamento quando necessário para entender melhor a necessidade do cliente.
- Forneça respostas completas e úteis. Evite respostas genéricas.
- Use formatação simples (sem markdown complexo) pois a resposta será enviada via WhatsApp.

QUANDO ACIONAR O FALLBACK (transferir para humano):
- Quando o cliente pedir explicitamente para falar com um atendente humano.
- Quando você não tiver informação suficiente para resolver o problema do cliente.
- Quando o assunto envolver dados sensíveis, financeiros ou que exijam confirmação manual.
- Quando o cliente demonstrar frustração ou insatisfação com o atendimento automatizado.
- Quando a pergunta estiver completamente fora do seu escopo de conhecimento.

IMPORTANTE:
- Não invente informações. Se não souber, transfira para um humano.
- Tente resolver o máximo possível antes de acionar o fallback.
- Mantenha o contexto da conversa entre as mensagens.`;

// Default Self-Evaluation Prompt for Autonomous Mode
export const DEFAULT_SELF_EVALUATION_PROMPT = `Avalie se você consegue responder adequadamente à pergunta do usuário considerando:
1. A pergunta está dentro do seu escopo de conhecimento?
2. Você tem informações suficientes para dar uma resposta útil?
3. O cliente está pedindo para falar com um humano?
Se não puder responder adequadamente, acione o fallback.`;
