import logger from "../../utils/logger";

interface ScheduleOptions {
  ticketId: number;
  companyId: number;
  flowExecutionId: number;
  timeoutMs: number;
  outputVariable: string;
}

/**
 * Scheduler responsável por retomar automaticamente fluxos pausados pelo Message Buffer
 * quando o timeout expira e não chegam novas mensagens.
 */
export class MessageBufferScheduler {
  private static timers: Map<number, NodeJS.Timeout> = new Map();

  static schedule(options: ScheduleOptions): void {
    if (!options.timeoutMs || options.timeoutMs <= 0) {
      return;
    }

    this.clear(options.ticketId);

    logger.info(`[MessageBufferScheduler] Agendando timeout para ticket ${options.ticketId} em ${options.timeoutMs}ms`);

    const timer = setTimeout(() => {
      this.handleTimeout(options).catch(error => {
        logger.error(`[MessageBufferScheduler] Erro ao processar timeout para ticket ${options.ticketId}: ${error?.message || error}`);
      });
    }, options.timeoutMs);

    this.timers.set(options.ticketId, timer);
  }

  static clear(ticketId: number): void {
    const timer = this.timers.get(ticketId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(ticketId);
      logger.info(`[MessageBufferScheduler] Timeout limpo para ticket ${ticketId}`);
    }
  }

  private static async handleTimeout(options: ScheduleOptions): Promise<void> {
    this.timers.delete(options.ticketId);
    logger.info(`[MessageBufferScheduler] Timeout atingido para ticket ${options.ticketId}. Retomando fluxo automaticamente...`);

    try {
      const { default: ExecuteFlowBuilderService } = await import("./ExecuteFlowBuilderService");
      const executor = new ExecuteFlowBuilderService();
      await executor.resume(options.flowExecutionId, "");
      logger.info(`[MessageBufferScheduler] Fluxo retomado para ticket ${options.ticketId} após timeout`);
    } catch (error: any) {
      if (error?.message === "No paused execution found") {
        logger.warn(`[MessageBufferScheduler] Nenhuma execução pausada encontrada para ticket ${options.ticketId}. Timeout ignorado.`);
        return;
      }
      logger.error(`[MessageBufferScheduler] Erro ao retomar fluxo para ticket ${options.ticketId}: ${error?.message || error}`);
      logger.error(`[MessageBufferScheduler] Stack: ${error?.stack || "sem stack"}`);
      throw error;
    }
  }
}

