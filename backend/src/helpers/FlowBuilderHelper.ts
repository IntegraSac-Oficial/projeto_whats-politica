import logger from "../utils/logger";
import Ticket from "../models/Ticket";
import Contact from "../models/Contact";
import Whatsapp from "../models/Whatsapp";
import FlowBuilder from "../models/FlowBuilder";
import FlowExecution from "../models/FlowExecution";
import GetActiveFlowService from "../services/FlowBuilderService/GetActiveFlowService";
import ExecuteFlowBuilderService from "../services/FlowBuilderService/ExecuteFlowBuilderService";
import { FlowExecutionLock } from "./FlowExecutionLock";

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
    logger.debug({
      ticketId: ticket.id,
      companyId,
      whatsappId,
      isFirstMessage,
      ticketStatus: ticket.status,
      messagePreview: message?.substring(0, 50) || ""
    }, `[handleFlowExecution] Iniciando verificação de fluxo para ticket ${ticket.id}`);

    // Recarregar ticket para garantir dados atualizados
    await ticket.reload({ 
      attributes: ['id', 'status', 'flowStopped', 'userId', 'queueId', 'channel', 'useIntegration', 'integrationId'] 
    });

    // First, try to resume any paused execution (this will check timeout internally)
    const resumed = await resumeFlowExecution({
      ticket,
      contact,
      message,
      companyId
    });
    
    if (resumed) {
      logger.debug({
        ticketId: ticket.id,
        companyId
      }, `[handleFlowExecution] Resumed paused flow for ticket ${ticket.id}`);
      return true;
    }

    // Check if ticket is eligible for flow execution
    if (!shouldExecuteFlow(ticket)) {
      logger.debug({
        ticketId: ticket.id,
        companyId,
        reason: "ticket_not_eligible"
      }, `[handleFlowExecution] Ticket ${ticket.id} não é elegível para execução de fluxo`);
      return false;
    }

    let flowToExecute: FlowBuilder | null = null;
    let shouldUseFallback = true; // Flag to control if we should use GetActiveFlowService
    let flowSelectionReason = "";

    // Priority 1: Check if connection has a configured flow
    if (whatsappId) {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      
      if (whatsapp) {
        logger.debug({
          ticketId: ticket.id,
          whatsappId,
          isFirstMessage,
          flowIdWelcome: whatsapp.flowIdWelcome,
          flowIdWelcomeType: typeof whatsapp.flowIdWelcome
        }, `[handleFlowExecution] Verificando configuração de fluxo na conexão ${whatsappId}`);

        // If it's the first message, check welcome flow configuration
        if (isFirstMessage) {
          // Verificar se flowIdWelcome foi explicitamente desmarcado (null)
          if (whatsapp.flowIdWelcome === null) {
            // Usuário desmarcou explicitamente o fluxo - NÃO usar fallback
            shouldUseFallback = false;
            flowSelectionReason = "welcome_explicitly_disabled";
            logger.debug({
              ticketId: ticket.id,
              whatsappId,
              reason: flowSelectionReason
            }, `[handleFlowExecution] Welcome flow explicitly disabled (null) for connection ${whatsappId} - not using fallback`);
            return false;
          }
          
          // Se flowIdWelcome existe e não é null, tentar usar o fluxo configurado
          if (whatsapp.flowIdWelcome) {
            const welcomeFlow = await FlowBuilder.findByPk(whatsapp.flowIdWelcome);
            if (welcomeFlow && welcomeFlow.active) {
              flowToExecute = welcomeFlow;
              shouldUseFallback = false; // Don't use fallback when we have a configured flow
              flowSelectionReason = "welcome_flow_configured";
              logger.debug({
                ticketId: ticket.id,
                whatsappId,
                flowId: welcomeFlow.id,
                flowName: welcomeFlow.name,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Using welcome flow ${welcomeFlow.id} (${welcomeFlow.name}) from connection ${whatsappId}`);
            } else if (welcomeFlow && !welcomeFlow.active) {
              // Flow is configured but inactive - don't execute any flow
              flowSelectionReason = "welcome_flow_inactive";
              logger.debug({
                ticketId: ticket.id,
                whatsappId,
                flowId: welcomeFlow.id,
                flowName: welcomeFlow.name,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Welcome flow ${welcomeFlow.id} (${welcomeFlow.name}) is configured but inactive - not executing any flow`);
              shouldUseFallback = false; // Don't use fallback when flow is explicitly configured but inactive
              return false;
            } else {
              // Flow ID configured but flow doesn't exist
              flowSelectionReason = "welcome_flow_not_found";
              logger.warn({
                ticketId: ticket.id,
                whatsappId,
                flowIdWelcome: whatsapp.flowIdWelcome,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Welcome flow ID ${whatsapp.flowIdWelcome} configured but flow not found`);
              shouldUseFallback = false; // Don't use fallback when flow ID is invalid
              return false;
            }
          } else {
            // flowIdWelcome é undefined, 0, ou falsy - nunca foi configurado, pode usar fallback
            shouldUseFallback = true;
            flowSelectionReason = "no_welcome_flow_configured";
            logger.debug({
              ticketId: ticket.id,
              whatsappId,
              reason: flowSelectionReason
            }, `[handleFlowExecution] No welcome flow configured for connection ${whatsappId} - fallback allowed`);
          }
        } else {
          // Not first message - check returning flow configuration
          // Verificar se flowIdReturning foi explicitamente desmarcado (null)
          if (whatsapp.flowIdReturning === null) {
            // Usuário desmarcou explicitamente o fluxo - NÃO usar fallback
            shouldUseFallback = false;
            flowSelectionReason = "returning_flow_explicitly_disabled";
            logger.debug({
              ticketId: ticket.id,
              whatsappId,
              reason: flowSelectionReason
            }, `[handleFlowExecution] Returning flow explicitly disabled (null) for connection ${whatsappId} - not using fallback`);
            return false;
          }
          
          // Se flowIdReturning existe e não é null, tentar usar o fluxo configurado
          if (whatsapp.flowIdReturning) {
            const returningFlow = await FlowBuilder.findByPk(whatsapp.flowIdReturning);
            if (returningFlow && returningFlow.active) {
              flowToExecute = returningFlow;
              shouldUseFallback = false; // Don't use fallback when we have a configured flow
              flowSelectionReason = "returning_flow_configured";
              logger.debug({
                ticketId: ticket.id,
                whatsappId,
                flowId: returningFlow.id,
                flowName: returningFlow.name,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Using returning flow ${returningFlow.id} (${returningFlow.name}) from connection ${whatsappId}`);
            } else if (returningFlow && !returningFlow.active) {
              // Flow is configured but inactive - don't execute any flow
              flowSelectionReason = "returning_flow_inactive";
              logger.debug({
                ticketId: ticket.id,
                whatsappId,
                flowId: returningFlow.id,
                flowName: returningFlow.name,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Returning flow ${returningFlow.id} (${returningFlow.name}) is configured but inactive - not executing any flow`);
              shouldUseFallback = false; // Don't use fallback when flow is explicitly configured but inactive
              return false;
            } else {
              // Flow ID configured but flow doesn't exist
              flowSelectionReason = "returning_flow_not_found";
              logger.warn({
                ticketId: ticket.id,
                whatsappId,
                flowIdReturning: whatsapp.flowIdReturning,
                reason: flowSelectionReason
              }, `[handleFlowExecution] Returning flow ID ${whatsapp.flowIdReturning} configured but flow not found`);
              shouldUseFallback = false; // Don't use fallback when flow ID is invalid
              return false;
            }
          } else {
            // flowIdReturning é undefined, 0, ou falsy - nunca foi configurado, pode usar fallback
            shouldUseFallback = true;
            flowSelectionReason = "no_returning_flow_configured";
            logger.debug({
              ticketId: ticket.id,
              whatsappId,
              reason: flowSelectionReason
            }, `[handleFlowExecution] No returning flow configured for connection ${whatsappId} - fallback allowed`);
          }
        }
      } else {
        logger.warn({
          ticketId: ticket.id,
          whatsappId,
          reason: "whatsapp_not_found"
        }, `[handleFlowExecution] WhatsApp connection ${whatsappId} not found`);
      }
    }

    // Priority 2: If no connection flow configured, try to get active flow by triggers
    if (!flowToExecute && shouldUseFallback) {
      logger.debug({
        ticketId: ticket.id,
        companyId,
        queueId: ticket.queueId,
        reason: "trying_fallback_getActiveFlow"
      }, `[handleFlowExecution] Trying to get active flow by triggers (fallback)`);
      
      flowToExecute = await GetActiveFlowService({
        companyId,
        queueId: ticket.queueId,
        ticket,
        message
      });

      if (flowToExecute) {
        flowSelectionReason = "fallback_trigger_match";
        logger.debug({
          ticketId: ticket.id,
          companyId,
          flowId: flowToExecute.id,
          flowName: flowToExecute.name,
          reason: flowSelectionReason
        }, `[handleFlowExecution] Found flow ${flowToExecute.id} (${flowToExecute.name}) via GetActiveFlowService`);
      } else {
        logger.debug({
          ticketId: ticket.id,
          companyId,
          reason: "no_flow_found"
        }, `[handleFlowExecution] No active flow found via GetActiveFlowService`);
      }
    }

    if (!flowToExecute) {
      logger.debug({
        ticketId: ticket.id,
        companyId,
        whatsappId,
        isFirstMessage,
        reason: "no_flow_to_execute"
      }, `[handleFlowExecution] No active flow found for company ${companyId}, ticket ${ticket.id}`);
      return false;
    }

    // Execute flow
    logger.debug({
      ticketId: ticket.id,
      companyId,
      flowId: flowToExecute.id,
      flowName: flowToExecute.name,
      reason: flowSelectionReason
    }, `[handleFlowExecution] Executing flow ${flowToExecute.id} (${flowToExecute.name}) for ticket ${ticket.id}`);
    
    console.log(`\n🟡🟡🟡 [handleFlowExecution] Executando flow ${flowToExecute.id} (${flowToExecute.name}) para ticket ${ticket.id}. Razão: ${flowSelectionReason}`);
    
    const executor = new ExecuteFlowBuilderService();
    await executor.execute({
      flowId: flowToExecute.id,
      ticketId: ticket.id,
      contactId: contact.id,
      message,
      companyId
    });

    logger.debug({
      ticketId: ticket.id,
      flowId: flowToExecute.id,
      success: true
    }, `[handleFlowExecution] Flow ${flowToExecute.id} executed successfully for ticket ${ticket.id}`);

    return true;

  } catch (error: any) {
    console.log(`\n🔴🔴🔴 [handleFlowExecution] ERRO ao executar flow para ticket ${ticket.id}:`, error?.message || String(error));
    logger.error({
      ticketId: ticket.id,
      companyId,
      whatsappId,
      error: error?.message || String(error),
      stack: error?.stack
    }, `[handleFlowExecution] Error in handleFlowExecution for ticket ${ticket.id}`);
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
  
  const ticketData = {
    ticketId: ticket.id,
    ticketStatus: ticket.status,
    flowStopped: ticket.flowStopped,
    userId: ticket.userId,
    channel: ticket.channel,
    queueId: ticket.queueId
  };
  
  logger.debug(ticketData, `[shouldExecuteFlow] Verificando elegibilidade do ticket`);
  
  if (ticket.status === "closed") {
    logger.debug({
      ...ticketData,
      decision: "blocked",
      reason: "status_closed"
    }, `[shouldExecuteFlow] Ticket ${ticket.id} está fechado - não executar flow`);
    return false;
  }

  // Check if flow was permanently stopped for this ticket
  if (ticket.flowStopped) {
    logger.debug({
      ...ticketData,
      decision: "blocked",
      reason: "flow_stopped"
    }, `[shouldExecuteFlow] Flow is permanently stopped for ticket ${ticket.id}`);
    return false;
  }

  // Execute for pending tickets
  if (ticket.status === "pending") {
    logger.debug({
      ...ticketData,
      decision: "allowed",
      reason: "status_pending"
    }, `[shouldExecuteFlow] Ticket ${ticket.id} está pending - executar flow`);
    return true;
  }

  // Para canal website: também executar se ticket está "open" mas sem atendente
  if (ticket.channel === "website" && ticket.status === "open" && !ticket.userId) {
    logger.debug({
      ...ticketData,
      decision: "allowed",
      reason: "website_open_no_user"
    }, `[shouldExecuteFlow] Ticket ${ticket.id} website está open sem atendente - executar flow`);
    return true;
  }

  logger.debug({
    ...ticketData,
    decision: "blocked",
    reason: `status_${ticket.status}_not_eligible`
  }, `[shouldExecuteFlow] Ticket ${ticket.id} status=${ticket.status} - não executar flow`);
  return false;
};

/**
 * Helper to resume flow execution when user responds
 * Uses distributed lock to prevent race conditions
 */
export const resumeFlowExecution = async ({
  ticket,
  contact,
  message,
  companyId
}: HandleFlowRequest): Promise<boolean> => {
  // Use distributed lock to prevent race conditions
  return await FlowExecutionLock.withLock(
    ticket.id,
    async () => {
      try {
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
          logger.debug({
            ticketId: ticket.id,
            companyId
          }, `[resumeFlowExecution] No paused execution found for ticket ${ticket.id}`);
          return false;
        }

        // Recarregar ticket para garantir que flowStopped está atualizado
        await ticket.reload({ attributes: ['id', 'status', 'flowStopped', 'userId', 'queueId', 'channel'] });

        // Verificar se o fluxo foi permanentemente parado para este ticket
        if (ticket.flowStopped) {
          logger.debug({
            ticketId: ticket.id,
            executionId: pausedExecution.id
          }, `[resumeFlowExecution] Flow is permanently stopped for ticket ${ticket.id}. Cancelling resume.`);
          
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
          logger.debug({
            ticketId: ticket.id,
            ticketStatus: ticket.status,
            executionId: pausedExecution.id
          }, `[resumeFlowExecution] Ticket ${ticket.id} não está mais em status "pending" (status atual: ${ticket.status}). Cancelando retomada do fluxo.`);
          
          // Limpar timer do Message Buffer se existir
          const { MessageBufferScheduler } = await import("../services/FlowBuilderService/MessageBufferScheduler");
          MessageBufferScheduler.clear(ticket.id);
          
          // Atualizar status da execução para "cancelled"
          pausedExecution.status = "cancelled";
          await pausedExecution.save();
          
          return false;
        }

        logger.debug({
          ticketId: ticket.id,
          executionId: pausedExecution.id,
          companyId
        }, `[resumeFlowExecution] Found paused execution ${pausedExecution.id} for ticket ${ticket.id}, resuming...`);
        
        // Resume execution with user input
        const executor = new ExecuteFlowBuilderService();
        await executor.resume(pausedExecution.id, message || "");

        logger.debug({
          ticketId: ticket.id,
          executionId: pausedExecution.id,
          success: true
        }, `[resumeFlowExecution] Successfully resumed execution ${pausedExecution.id} for ticket ${ticket.id}`);

        return true;

      } catch (error: any) {
        logger.error({
          ticketId: ticket.id,
          companyId,
          error: error?.message || String(error),
          stack: error?.stack
        }, `[resumeFlowExecution] Error in resumeFlowExecution for ticket ${ticket.id}`);
        return false;
      }
    },
    5000 // 5 second timeout for lock acquisition
  ) || false;
};

/**
 * Helper to execute "returning" flow when system doesn't understand message
 * This should be called when chatbot doesn't find a response
 * NOTE: This function is kept for backward compatibility but now uses flowIdReturning
 * @deprecated Consider using handleFlowExecution instead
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
    
    if (!whatsapp || !whatsapp.flowIdReturning) {
      logger.debug(`No "returning" flow configured for connection ${whatsappId}`);
      return false;
    }

    const returningFlow = await FlowBuilder.findByPk(whatsapp.flowIdReturning);
    
    if (!returningFlow || !returningFlow.active) {
      logger.debug(`"Returning" flow ${whatsapp.flowIdReturning} not found or inactive`);
      return false;
    }

    logger.debug(`Executing "returning" flow ${returningFlow.id} (${returningFlow.name}) for ticket ${ticket.id}`);
    
    const executor = new ExecuteFlowBuilderService();
    await executor.execute({
      flowId: returningFlow.id,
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

