import logger from "../../../utils/logger";
import { IMessageBufferNode } from "@shared/types/FlowbuilderNodes";
import { MessageBufferService } from "../MessageBufferService";

interface ExecuteResult {
  success: boolean;
  shouldPause: boolean;
  accumulatedMessage?: string;
  error?: string;
}

/**
 * Executor para o Message Buffer Node
 * 
 * Este node acumula múltiplas mensagens recebidas em um período de tempo.
 * Quando o timeout expira sem novas mensagens, todas as mensagens são concatenadas.
 */
export class MessageBufferNodeExecutor {
  /**
   * Executa o Message Buffer Node
   */
  static async execute(
    node: IMessageBufferNode,
    userMessage: string | undefined,
    ticketId: number,
    variables: Record<string, any>
  ): Promise<ExecuteResult> {
    try {
      const {
        timeout = 3,
        separator = ' ',
        outputVariable = 'mensagem_acumulada',
        maxMessages
      } = node.data;

      const sanitizedOutputVariable = this.sanitizeVariableName(outputVariable);

      if (!userMessage) {
        logger.warn(`[MessageBuffer] Nenhuma mensagem fornecida para o ticket ${ticketId}`);
        return {
          success: false,
          shouldPause: false,
          error: "Nenhuma mensagem fornecida"
        };
      }

      logger.info(`[MessageBuffer] Processando mensagem para ticket ${ticketId}. Timeout: ${timeout}s, Separador: "${separator}"`);

      // PRIMEIRO: Verificar se já existe um buffer e se o timeout expirou ANTES de adicionar a nova mensagem
      const accumulated = await MessageBufferService.checkAndGetAccumulated(ticketId);
      
      if (accumulated) {
        // Timeout já expirou antes desta mensagem chegar
        // Adicionar a nova mensagem ao buffer e enviar tudo junto
        logger.info(`[MessageBuffer] Timeout já expirado. Adicionando nova mensagem ao buffer expirado e enviando tudo`);
        
        // Adicionar nova mensagem ao buffer expirado
        const newAccumulated = accumulated + separator + userMessage;
        variables[sanitizedOutputVariable] = newAccumulated;
        
        // Limpar buffer antigo
        await MessageBufferService.clearBuffer(ticketId);
        
        return {
          success: true,
          shouldPause: false,
          accumulatedMessage: newAccumulated
        };
      }

      // Adicionar mensagem ao buffer
      const result = await MessageBufferService.addMessage(
        ticketId,
        userMessage,
        timeout,
        separator,
        sanitizedOutputVariable,
        maxMessages
      );

      if (result.shouldSend && result.accumulatedMessage) {
        // Limite atingido, enviar imediatamente
        logger.info(`[MessageBuffer] Limite de mensagens atingido. Enviando ${result.accumulatedMessage.length} caracteres acumulados`);
        
        // Salvar na variável de saída
        variables[sanitizedOutputVariable] = result.accumulatedMessage;
        
        return {
          success: true,
          shouldPause: false,
          accumulatedMessage: result.accumulatedMessage
        };
      }

      // Buffer ativo, pausar execução e aguardar timeout
      logger.info(`[MessageBuffer] Buffer ativo. Pausando execução e aguardando timeout de ${timeout}s`);
      
      return {
        success: true,
        shouldPause: true
      };

    } catch (error: any) {
      logger.error(`[MessageBuffer] Erro ao executar node: ${error.message}`);
      return {
        success: false,
        shouldPause: false,
        error: error.message || "Erro desconhecido"
      };
    }
  }

  /**
   * Verifica se há mensagens acumuladas prontas para envio
   * (chamado quando o fluxo é retomado após timeout)
   */
  static async checkAccumulated(
    ticketId: number,
    outputVariable: string,
    variables: Record<string, any>
  ): Promise<string | null> {
    try {
      const sanitizedOutputVariable = this.sanitizeVariableName(outputVariable);
      const accumulated = await MessageBufferService.checkAndGetAccumulated(ticketId);
      
      if (accumulated) {
        variables[sanitizedOutputVariable] = accumulated;
        logger.info(`[MessageBuffer] Mensagens acumuladas encontradas: ${accumulated.length} caracteres`);
        return accumulated;
      }

      return null;
    } catch (error: any) {
      logger.error(`[MessageBuffer] Erro ao verificar mensagens acumuladas: ${error.message}`);
      return null;
    }
  }

  /**
   * Sanitiza o nome da variável removendo chaves e espaços extras
   */
  private static sanitizeVariableName(name?: string): string {
    const fallback = 'mensagem_acumulada';
    if (!name) {
      return fallback;
    }
    const sanitized = name.replace(/[{}]/g, '').trim();
    return sanitized || fallback;
  }
}

