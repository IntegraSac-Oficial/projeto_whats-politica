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
    logger.info(`[MessageBufferScheduler] Timeout atingido para ticket ${options.ticketId}. Verificando elegibilidade antes de retomar...`);

    try {
      // Verificar status do ticket antes de retomar
      const { default: Ticket } = await import("../../models/Ticket");
      const ticket = await Ticket.findByPk(options.ticketId);
      
      if (!ticket) {
        logger.warn(`[MessageBufferScheduler] Ticket ${options.ticketId} não encontrado. Cancelando retomada.`);
        return;
      }
      
      // O bot só deve executar quando o ticket está em "pending" (aguardando)
      if (ticket.status !== "pending") {
        logger.info(`[MessageBufferScheduler] Ticket ${options.ticketId} não está mais em status "pending" (status atual: ${ticket.status}). Cancelando retomada automática do fluxo.`);
        
        // Atualizar status da execução para "cancelled"
        const { default: FlowExecution } = await import("../../models/FlowExecution");
        const execution = await FlowExecution.findByPk(options.flowExecutionId);
        if (execution && execution.status === "paused") {
          execution.status = "cancelled";
          await execution.save();
          logger.info(`[MessageBufferScheduler] Execução ${options.flowExecutionId} marcada como cancelada.`);
        }
        
        return;
      }
      
      // Ticket ainda está elegível, retomar execução
      logger.info(`[MessageBufferScheduler] Ticket ${options.ticketId} ainda está elegível. Retomando fluxo automaticamente...`);
      const { default: ExecuteFlowBuilderService } = await import("./ExecuteFlowBuilderService");
      const executor = new ExecuteFlowBuilderService();
      await executor.resume(options.flowExecutionId, "");
      logger.info(`[MessageBufferScheduler] Fluxo retomado para ticket ${options.ticketId} após timeout`);
    } catch (error: any) {
      if (error?.message === "No paused execution found") {
        logger.warn(`[MessageBufferScheduler] Nenhuma execução pausada encontrada para ticket ${options.ticketId}. Timeout ignorado.`);
        return;
      }
      
      // Se o erro for sobre ticket não elegível, já foi logado acima, apenas retornar
      if (error?.message?.includes("não está mais elegível") || error?.message?.includes("não está mais em status")) {
        return;
      }
      
      logger.error(`[MessageBufferScheduler] Erro ao retomar fluxo para ticket ${options.ticketId}: ${error?.message || error}`);
      logger.error(`[MessageBufferScheduler] Stack: ${error?.stack || "sem stack"}`);
      throw error;
    }
  }
}

