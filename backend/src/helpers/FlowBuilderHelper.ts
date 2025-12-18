import logger from "../utils/logger";
import Ticket from "../models/Ticket";
import Contact from "../models/Contact";
import Whatsapp from "../models/Whatsapp";
import FlowBuilder from "../models/FlowBuilder";
import GetActiveFlowService from "../services/FlowBuilderService/GetActiveFlowService";
import ExecuteFlowBuilderService from "../services/FlowBuilderService/ExecuteFlowBuilderService";

interface HandleFlowRequest {
  ticket: Ticket;
  contact: Contact;
  message?: string;
  companyId: number;
  whatsappId?: number;
  isFirstMessage?: boolean;
}

/**
 * Helper to check and execute flows for incoming messages
 * This should be called from wbotMessageListener
 */
export const handleFlowExecution = async ({
  ticket,
  contact,
  message,
  companyId,
  whatsappId,
  isFirstMessage = false
}: HandleFlowRequest): Promise<boolean> => {
  try {
    // First, try to resume any paused execution (this will check timeout internally)
    const resumed = await resumeFlowExecution({
      ticket,
      contact,
      message,
      companyId
    });
    
    if (resumed) {
      logger.info(`Resumed paused flow for ticket ${ticket.id}`);
      return true;
    }

    // Check if ticket is eligible for flow execution
    if (!shouldExecuteFlow(ticket)) {
      return false;
    }

    let flowToExecute: FlowBuilder | null = null;
    let shouldUseFallback = true; // Flag to control if we should use GetActiveFlowService

    // Priority 1: Check if connection has a configured flow
    if (whatsappId) {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      
      if (whatsapp) {
        // If it's the first message, check welcome flow configuration
        if (isFirstMessage) {
          // Verificar se flowIdWelcome foi explicitamente desmarcado (null)
          if (whatsapp.flowIdWelcome === null) {
            // Usuário desmarcou explicitamente o fluxo - NÃO usar fallback
            shouldUseFallback = false;
            logger.info(`Welcome flow explicitly disabled (null) for connection ${whatsappId} - not using fallback`);
            return false;
          }
          
          // Se flowIdWelcome existe e não é null, tentar usar o fluxo configurado
          if (whatsapp.flowIdWelcome) {
          const welcomeFlow = await FlowBuilder.findByPk(whatsapp.flowIdWelcome);
          if (welcomeFlow && welcomeFlow.active) {
            flowToExecute = welcomeFlow;
            shouldUseFallback = false; // Don't use fallback when we have a configured flow
            logger.info(`Using welcome flow ${welcomeFlow.id} (${welcomeFlow.name}) from connection ${whatsappId}`);
          } else if (welcomeFlow && !welcomeFlow.active) {
            // Flow is configured but inactive - don't execute any flow
            logger.info(`Welcome flow ${welcomeFlow.id} (${welcomeFlow.name}) is configured but inactive - not executing any flow`);
            shouldUseFallback = false; // Don't use fallback when flow is explicitly configured but inactive
            return false;
          } else {
            // Flow ID configured but flow doesn't exist
            logger.warn(`Welcome flow ID ${whatsapp.flowIdWelcome} configured but flow not found`);
            shouldUseFallback = false; // Don't use fallback when flow ID is invalid
            return false;
          }
          } else {
            // flowIdWelcome é undefined, 0, ou falsy - nunca foi configurado, pode usar fallback
          shouldUseFallback = true;
            logger.info(`No welcome flow configured for connection ${whatsappId} - fallback allowed`);
          }
        }
      }
    }

    // Priority 2: If no connection flow configured, try to get active flow by triggers
    if (!flowToExecute && shouldUseFallback) {
      flowToExecute = await GetActiveFlowService({
        companyId,
        queueId: ticket.queueId,
        ticket,
        message
      });
    }

    if (!flowToExecute) {
      logger.info(`No active flow found for company ${companyId}`);
      return false;
    }

    // Execute flow
    logger.info(`Executing flow ${flowToExecute.id} (${flowToExecute.name}) for ticket ${ticket.id}`);
    
    const executor = new ExecuteFlowBuilderService();
    await executor.execute({
      flowId: flowToExecute.id,
      ticketId: ticket.id,
      contactId: contact.id,
      message,
      companyId
    });

    return true;

  } catch (error) {
    logger.error(`Error in handleFlowExecution: ${error}`);
    return false;
  }
};

/**
 * Check if ticket should trigger flow execution
 */
const shouldExecuteFlow = (ticket: Ticket): boolean => {
  // Don't execute flow if:
  // - Ticket is closed
  // - Ticket has flowStopped = true (flow permanently disabled)
  // - Ticket has a user assigned (being attended)
  // - Ticket is already in a flow (TODO: add flow state tracking)
  
  logger.info({
    ticketId: ticket.id,
    ticketStatus: ticket.status,
    flowStopped: ticket.flowStopped,
    userId: ticket.userId,
    channel: ticket.channel
  }, `[shouldExecuteFlow] Verificando elegibilidade do ticket`);
  
  if (ticket.status === "closed") {
    logger.info(`[shouldExecuteFlow] Ticket ${ticket.id} está fechado - não executar flow`);
    return false;
  }

  // Check if flow was permanently stopped for this ticket
  if (ticket.flowStopped) {
    logger.info(`[shouldExecuteFlow] Flow is permanently stopped for ticket ${ticket.id}`);
    return false;
  }

  // Execute for pending tickets
  if (ticket.status === "pending") {
    logger.info(`[shouldExecuteFlow] Ticket ${ticket.id} está pending - executar flow`);
    return true;
  }

  // Para canal website: também executar se ticket está "open" mas sem atendente
  if (ticket.channel === "website" && ticket.status === "open" && !ticket.userId) {
    logger.info(`[shouldExecuteFlow] Ticket ${ticket.id} website está open sem atendente - executar flow`);
    return true;
  }

  logger.info(`[shouldExecuteFlow] Ticket ${ticket.id} status=${ticket.status} - não executar flow`);
  return false;
};

/**
 * Helper to resume flow execution when user responds
 */
export const resumeFlowExecution = async ({
  ticket,
  contact,
  message,
  companyId
}: HandleFlowRequest): Promise<boolean> => {
  try {
    const FlowExecution = (await import("../models/FlowExecution")).default;
    
    // Look for paused execution for this ticket
    const pausedExecution = await FlowExecution.findOne({
      where: {
        ticketId: ticket.id,
        companyId,
        status: "paused"
      },
      order: [["lastExecutedAt", "DESC"]]
    });

    if (!pausedExecution) {
      logger.info(`No paused execution found for ticket ${ticket.id}`);
      return false;
    }

    // Recarregar ticket para garantir que flowStopped está atualizado
    await ticket.reload({ attributes: ['id', 'status', 'flowStopped', 'userId', 'queueId', 'channel'] });

    // Verificar se o fluxo foi permanentemente parado para este ticket
    if (ticket.flowStopped) {
      logger.info(`[resumeFlowExecution] Flow is permanently stopped for ticket ${ticket.id}. Cancelling resume.`);
      
      // Limpar timer do Message Buffer se existir
      const { MessageBufferScheduler } = await import("../services/FlowBuilderService/MessageBufferScheduler");
      MessageBufferScheduler.clear(ticket.id);
      
      // Atualizar status da execução para "cancelled"
      pausedExecution.status = "cancelled";
      await pausedExecution.save();
      
      return false;
    }

    // Verificar se o ticket ainda está elegível para execução de fluxo
    // O bot só deve executar quando o ticket está em "pending" (aguardando)
    if (ticket.status !== "pending") {
      logger.info(`[resumeFlowExecution] Ticket ${ticket.id} não está mais em status "pending" (status atual: ${ticket.status}). Cancelando retomada do fluxo.`);
      
      // Limpar timer do Message Buffer se existir
      const { MessageBufferScheduler } = await import("../services/FlowBuilderService/MessageBufferScheduler");
      MessageBufferScheduler.clear(ticket.id);
      
      // Atualizar status da execução para "cancelled"
      pausedExecution.status = "cancelled";
      await pausedExecution.save();
      
      return false;
    }

    logger.info(`Found paused execution ${pausedExecution.id} for ticket ${ticket.id}, resuming...`);
    
    // Resume execution with user input
    const executor = new ExecuteFlowBuilderService();
    await executor.resume(pausedExecution.id, message || "");

    return true;

  } catch (error: any) {
    logger.error(`Error in resumeFlowExecution: ${error?.message || String(error)}`);
    logger.error(`Error stack: ${error?.stack || 'No stack trace'}`);
    logger.error(`Error details:`, JSON.stringify(error, Object.getOwnPropertyNames(error)));
    return false;
  }
};

/**
 * Helper to execute "not understood" flow when system doesn't understand message
 * This should be called when chatbot doesn't find a response
 */
export const handleNotUnderstoodFlow = async ({
  ticket,
  contact,
  message,
  companyId,
  whatsappId
}: HandleFlowRequest): Promise<boolean> => {
  try {
    if (!whatsappId) {
      return false;
    }

    const whatsapp = await Whatsapp.findByPk(whatsappId);
    
    if (!whatsapp || !whatsapp.flowIdNotPhrase) {
      logger.info(`No "not understood" flow configured for connection ${whatsappId}`);
      return false;
    }

    const notPhraseFlow = await FlowBuilder.findByPk(whatsapp.flowIdNotPhrase);
    
    if (!notPhraseFlow || !notPhraseFlow.active) {
      logger.info(`"Not understood" flow ${whatsapp.flowIdNotPhrase} not found or inactive`);
      return false;
    }

    logger.info(`Executing "not understood" flow ${notPhraseFlow.id} (${notPhraseFlow.name}) for ticket ${ticket.id}`);
    
    const executor = new ExecuteFlowBuilderService();
    await executor.execute({
      flowId: notPhraseFlow.id,
      ticketId: ticket.id,
      contactId: contact.id,
      message,
      companyId
    });

    return true;

  } catch (error) {
    logger.error(`Error in handleNotUnderstoodFlow: ${error}`);
    return false;
  }
};

export default {
  handleFlowExecution,
  resumeFlowExecution,
  handleNotUnderstoodFlow
};

