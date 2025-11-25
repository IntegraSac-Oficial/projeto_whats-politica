import cache from "../../libs/cache";
import logger from "../../utils/logger";

interface BufferState {
  ticketId: number;
  messages: string[];
  lastMessageTime: number;
  timeout: number; // em segundos
  separator: string;
  outputVariable: string;
  maxMessages?: number;
  timerId?: string; // ID do timer para cancelar se necessário
}

const BUFFER_PREFIX = "messageBuffer:";
const TIMER_PREFIX = "messageBufferTimer:";

/**
 * Serviço para gerenciar o estado do Message Buffer usando Dragonfly/Redis
 */
export class MessageBufferService {
  /**
   * Gera a chave do buffer para um ticket
   */
  private static getBufferKey(ticketId: number): string {
    return `${BUFFER_PREFIX}${ticketId}`;
  }

  /**
   * Gera a chave do timer para um ticket
   */
  private static getTimerKey(ticketId: number): string {
    return `${TIMER_PREFIX}${ticketId}`;
  }

  /**
   * Adiciona uma mensagem ao buffer e reinicia o timer
   */
  static async addMessage(
    ticketId: number,
    message: string,
    timeout: number,
    separator: string,
    outputVariable: string,
    maxMessages?: number
  ): Promise<{ shouldSend: boolean; accumulatedMessage?: string }> {
    try {
      const bufferKey = this.getBufferKey(ticketId);
      const timerKey = this.getTimerKey(ticketId);

      // Buscar estado atual do buffer
      const currentStateJson = await cache.get(bufferKey);
      let state: BufferState;

      if (currentStateJson) {
        state = JSON.parse(currentStateJson);
        // Adicionar nova mensagem
        state.messages.push(message);
        state.lastMessageTime = Date.now();
      } else {
        // Criar novo estado
        state = {
          ticketId,
          messages: [message],
          lastMessageTime: Date.now(),
          timeout,
          separator,
          outputVariable,
          maxMessages
        };
      }

      // Verificar se atingiu o limite máximo
      if (state.maxMessages && state.messages.length >= state.maxMessages) {
        logger.info(`[MessageBuffer] Limite de ${state.maxMessages} mensagens atingido para ticket ${ticketId}`);
        const accumulatedMessage = state.messages.join(state.separator);
        await this.clearBuffer(ticketId);
        return { shouldSend: true, accumulatedMessage };
      }

      // Salvar estado atualizado
      // TTL: timeout + 60s de margem (em segundos)
      await cache.set(bufferKey, JSON.stringify(state), "EX", timeout + 60);

      // Criar/atualizar timer (usando TTL do Redis/Dragonfly)
      // O timer será verificado quando uma nova mensagem chegar
      await cache.set(timerKey, Date.now().toString(), "EX", timeout + 10);

      logger.info(`[MessageBuffer] Mensagem adicionada ao buffer do ticket ${ticketId}. Total: ${state.messages.length}`);

      return { shouldSend: false };
    } catch (error) {
      logger.error(`[MessageBuffer] Erro ao adicionar mensagem ao buffer: ${error}`);
      throw error;
    }
  }

  /**
   * Verifica se o timeout expirou e retorna as mensagens acumuladas
   */
  static async checkAndGetAccumulated(ticketId: number): Promise<string | null> {
    try {
      const bufferKey = this.getBufferKey(ticketId);
      const timerKey = this.getTimerKey(ticketId);

      const stateJson = await cache.get(bufferKey);
      const timerValue = await cache.get(timerKey);

      if (!stateJson) {
        return null; // Não há buffer ativo
      }

      const state: BufferState = JSON.parse(stateJson);

      // Verificar se o timeout expirou
      const now = Date.now();
      const timeSinceLastMessage = (now - state.lastMessageTime) / 1000; // em segundos

      if (timeSinceLastMessage >= state.timeout) {
        // Timeout expirado, retornar mensagens acumuladas
        const accumulatedMessage = state.messages.join(state.separator);
        await this.clearBuffer(ticketId);
        logger.info(`[MessageBuffer] Timeout expirado para ticket ${ticketId}. Enviando ${state.messages.length} mensagens acumuladas`);
        return accumulatedMessage;
      }

      return null; // Ainda não expirou
    } catch (error) {
      logger.error(`[MessageBuffer] Erro ao verificar buffer: ${error}`);
      return null;
    }
  }

  /**
   * Limpa o buffer de um ticket
   */
  static async clearBuffer(ticketId: number): Promise<void> {
    try {
      const bufferKey = this.getBufferKey(ticketId);
      const timerKey = this.getTimerKey(ticketId);

      await cache.del(bufferKey);
      await cache.del(timerKey);

      logger.debug(`[MessageBuffer] Buffer limpo para ticket ${ticketId}`);
    } catch (error) {
      logger.error(`[MessageBuffer] Erro ao limpar buffer: ${error}`);
    }
  }

  /**
   * Obtém o estado atual do buffer (para debug)
   */
  static async getBufferState(ticketId: number): Promise<BufferState | null> {
    try {
      const bufferKey = this.getBufferKey(ticketId);
      const stateJson = await cache.get(bufferKey);

      if (!stateJson) {
        return null;
      }

      return JSON.parse(stateJson);
    } catch (error) {
      logger.error(`[MessageBuffer] Erro ao obter estado do buffer: ${error}`);
      return null;
    }
  }
}

