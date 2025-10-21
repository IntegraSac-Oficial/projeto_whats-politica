import logger from "../utils/logger";
import Ticket from "../models/Ticket";
import Contact from "../models/Contact";
import GetActiveFlowService from "../services/FlowBuilderService/GetActiveFlowService";
import ExecuteFlowBuilderService from "../services/FlowBuilderService/ExecuteFlowBuilderService";

interface HandleFlowRequest {
  ticket: Ticket;
  contact: Contact;
  message?: string;
  companyId: number;
}

/**
 * Helper to check and execute flows for incoming messages
 * This should be called from wbotMessageListener
 */
export const handleFlowExecution = async ({
  ticket,
  contact,
  message,
  companyId
}: HandleFlowRequest): Promise<boolean> => {
  try {
    // First, try to resume any paused execution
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

    // Get active flow for this company/queue
    const activeFlow = await GetActiveFlowService({
      companyId,
      queueId: ticket.queueId,
      ticket,
      message
    });

    if (!activeFlow) {
      logger.info(`No active flow found for company ${companyId}`);
      return false;
    }

    // Execute flow
    logger.info(`Executing flow ${activeFlow.id} for ticket ${ticket.id}`);
    
    const executor = new ExecuteFlowBuilderService();
    await executor.execute({
      flowId: activeFlow.id,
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
  // - Ticket has a user assigned (being attended)
  // - Ticket is already in a flow (TODO: add flow state tracking)
  
  if (ticket.status === "closed") {
    return false;
  }

  // Only execute for pending tickets or first message
  if (ticket.status === "pending") {
    return true;
  }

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

    logger.info(`Found paused execution ${pausedExecution.id} for ticket ${ticket.id}, resuming...`);
    
    // Resume execution with user input
    const executor = new ExecuteFlowBuilderService();
    await executor.resume(pausedExecution.id, message || "");

    return true;

  } catch (error) {
    logger.error(`Error in resumeFlowExecution: ${error}`);
    return false;
  }
};

export default {
  handleFlowExecution,
  resumeFlowExecution
};

