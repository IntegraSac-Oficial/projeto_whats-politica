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
export const DEFAULT_CLASSIFIER_PROMPT = `Você é um classificador de mensagens. Classifique a mensagem do usuário em uma das categorias disponíveis.

REGRAS:
- Analise o contexto e intenção da mensagem
- Responda APENAS com o valor exato da categoria
- Não adicione explicações ou texto extra`;
