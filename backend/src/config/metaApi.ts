/**
 * Configurações da Meta WhatsApp Cloud API
 */

export default {
  // Versão da Graph API (atualizar conforme necessário)
  GRAPH_API_VERSION: process.env.META_GRAPH_API_VERSION || "v21.0",
  
  // URLs base
  GRAPH_API_BASE_URL: process.env.META_GRAPH_API_URL || "https://graph.facebook.com",
  OAUTH_BASE_URL: "https://www.facebook.com",
  
  // Token de verificação do webhook (gerado pelo sistema)
  // Aceita META_WEBHOOK_VERIFY_TOKEN ou VERIFY_TOKEN (fallback)
  WEBHOOK_VERIFY_TOKEN: process.env.META_WEBHOOK_VERIFY_TOKEN || process.env.VERIFY_TOKEN || "helpchats_meta_verify_token",
  
  // Timeouts
  REQUEST_TIMEOUT: 30000, // 30 segundos
  WEBHOOK_TIMEOUT: 5000,  // 5 segundos
  
  // Retries
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 segundo
  
  // Rate Limits (ajustar conforme tier)
  RATE_LIMIT_MESSAGES_PER_SECOND: 80,
  RATE_LIMIT_MESSAGES_PER_PHONE_PER_SECOND: 10,
  
  // Janela de conversa (24 horas em ms)
  CONVERSATION_WINDOW_MS: 24 * 60 * 60 * 1000,
  
  // Tipos de mídia suportados
  SUPPORTED_MEDIA_TYPES: {
    image: ["image/jpeg", "image/png", "image/webp"],
    video: ["video/mp4", "video/3gpp"],
    audio: ["audio/aac", "audio/mp4", "audio/mpeg", "audio/amr", "audio/ogg"],
    document: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ],
    sticker: ["image/webp"]
  },
  
  // Limites de tamanho (em bytes)
  MAX_FILE_SIZE: {
    image: 5 * 1024 * 1024,      // 5MB
    video: 16 * 1024 * 1024,     // 16MB
    audio: 16 * 1024 * 1024,     // 16MB
    document: 100 * 1024 * 1024, // 100MB
    sticker: 500 * 1024          // 500KB
  },
  
  // Mensagens de erro
  ERROR_MESSAGES: {
    INVALID_TOKEN: "Token de acesso inválido ou expirado",
    RATE_LIMITED: "Limite de taxa excedido. Tente novamente mais tarde",
    TEMPLATE_NOT_APPROVED: "Template não aprovado para envio",
    OUTSIDE_WINDOW: "Mensagem fora da janela de 24 horas. Use um template",
    NUMBER_NOT_ALLOWED: "Número não está na lista de permissões. Adicione o número no Facebook Developer (modo de teste) ou use um template aprovado",
    INVALID_PHONE: "Número de telefone inválido",
    MEDIA_TOO_LARGE: "Arquivo de mídia muito grande",
    UNSUPPORTED_MEDIA: "Tipo de mídia não suportado"
  }
};

/**
 * Constrói URL da Graph API
 * @param endpoint Endpoint da API (ex: "{phone_id}/messages")
 * @param version Versão da API (opcional, usa a padrão se não fornecido)
 * @returns URL completa
 */
export const buildGraphApiUrl = (
  endpoint: string,
  version?: string
): string => {
  const config = require("./metaApi").default;
  const v = version || config.GRAPH_API_VERSION;
  return `${config.GRAPH_API_BASE_URL}/${v}/${endpoint}`;
};

/**
 * Verifica se está dentro da janela de conversa de 24 horas
 * @param lastMessageAt Data da última mensagem recebida do contato
 * @returns true se está dentro da janela, false caso contrário
 */
export const isWithinConversationWindow = (lastMessageAt: Date | null): boolean => {
  if (!lastMessageAt) return false;
  const config = require("./metaApi").default;
  const now = Date.now();
  const lastMsg = new Date(lastMessageAt).getTime();
  return (now - lastMsg) < config.CONVERSATION_WINDOW_MS;
};
