import FlowBuilder from "../../models/FlowBuilder";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import TicketTag from "../../models/TicketTag";
import { Op } from "sequelize";
import logger from "../../utils/logger";

interface Request {
  companyId: number;
  queueId?: number;
  ticket?: Ticket;
  message?: string;
}

/**
 * Get active flow for a company based on triggers
 * Priority order:
 * 1. Keyword match (highest priority)
 * 2. Tag match
 * 3. Queue match
 * 4. Schedule match
 * 5. "all" type (catch-all)
 */
const GetActiveFlowService = async ({
  companyId,
  queueId,
  ticket,
  message
}: Request): Promise<FlowBuilder | null> => {
  try {
    // Get all active flows for this company, ordered by priority
    const activeFlows = await FlowBuilder.findAll({
      where: {
        companyId,
        active: true
      },
      order: [["priority", "DESC"], ["createdAt", "DESC"]]
    });

    if (activeFlows.length === 0) {
      logger.info(`No active flows found for company ${companyId}`);
      return null;
    }

    // Try to find a flow by keyword match (highest priority)
    if (message) {
      const keywordFlow = await findFlowByKeyword(activeFlows, message);
      if (keywordFlow) {
        logger.info(`Flow ${keywordFlow.id} selected by keyword match`);
        return keywordFlow;
      }
    }

    // Try to find a flow by tag match
    if (ticket) {
      const tagFlow = await findFlowByTag(activeFlows, ticket);
      if (tagFlow) {
        logger.info(`Flow ${tagFlow.id} selected by tag match`);
        return tagFlow;
      }
    }

    // Try to find a flow by queue match
    if (queueId) {
      const queueFlow = findFlowByQueue(activeFlows, queueId);
      if (queueFlow) {
        logger.info(`Flow ${queueFlow.id} selected by queue match`);
        return queueFlow;
      }
    }

    // Try to find a flow by schedule match
    const scheduleFlow = findFlowBySchedule(activeFlows);
    if (scheduleFlow) {
      logger.info(`Flow ${scheduleFlow.id} selected by schedule match`);
      return scheduleFlow;
    }

    // Return the first "all" type flow (catch-all)
    const allFlow = activeFlows.find(
      flow => !flow.triggerType || flow.triggerType === "all"
    );
    
    if (allFlow) {
      logger.info(`Flow ${allFlow.id} selected as catch-all`);
    }

    return allFlow || null;

  } catch (error) {
    logger.error(`Error in GetActiveFlowService: ${error}`);
    return null;
  }
};

/**
 * Find flow by keyword match
 */
async function findFlowByKeyword(
  flows: FlowBuilder[],
  message: string
): Promise<FlowBuilder | null> {
  const normalizedMessage = message.toLowerCase().trim();

  for (const flow of flows) {
    if (flow.triggerType === "keyword" && flow.triggerKeywords) {
      try {
        const keywords = JSON.parse(flow.triggerKeywords);
        if (Array.isArray(keywords)) {
          for (const keyword of keywords) {
            if (normalizedMessage.includes(keyword.toLowerCase())) {
              return flow;
            }
          }
        }
      } catch (error) {
        logger.error(`Error parsing keywords for flow ${flow.id}: ${error}`);
      }
    }
  }

  return null;
}

/**
 * Find flow by tag match
 */
async function findFlowByTag(
  flows: FlowBuilder[],
  ticket: Ticket
): Promise<FlowBuilder | null> {
  try {
    // Get ticket tags
    const ticketTags = await TicketTag.findAll({
      where: { ticketId: ticket.id }
    });

    const ticketTagIds = ticketTags.map(tt => tt.tagId);

    if (ticketTagIds.length === 0) {
      return null;
    }

    // Find flow with matching tags
    for (const flow of flows) {
      if (flow.triggerType === "tag" && flow.triggerTags) {
        try {
          const flowTags = JSON.parse(flow.triggerTags);
          if (Array.isArray(flowTags)) {
            const hasMatch = flowTags.some(tagId =>
              ticketTagIds.includes(Number(tagId))
            );
            if (hasMatch) {
              return flow;
            }
          }
        } catch (error) {
          logger.error(`Error parsing tags for flow ${flow.id}: ${error}`);
        }
      }
    }
  } catch (error) {
    logger.error(`Error in findFlowByTag: ${error}`);
  }

  return null;
}

/**
 * Find flow by queue match
 */
function findFlowByQueue(
  flows: FlowBuilder[],
  queueId: number
): FlowBuilder | null {
  for (const flow of flows) {
    if (flow.triggerType === "queue" && flow.triggerQueues) {
      try {
        const queues = JSON.parse(flow.triggerQueues);
        if (Array.isArray(queues)) {
          if (queues.includes(Number(queueId))) {
            return flow;
          }
        }
      } catch (error) {
        logger.error(`Error parsing queues for flow ${flow.id}: ${error}`);
      }
    }
  }

  return null;
}

/**
 * Find flow by schedule match
 * Checks if current time matches the flow's schedule
 */
function findFlowBySchedule(flows: FlowBuilder[]): FlowBuilder | null {
  const now = new Date();
  const currentDay = now.getDay(); // 0 = Sunday, 6 = Saturday
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  for (const flow of flows) {
    if (flow.triggerType === "schedule" && flow.triggerSchedule) {
      try {
        const schedule = JSON.parse(flow.triggerSchedule);
        
        // Schedule format: { days: [0,1,2,3,4,5,6], startTime: "09:00", endTime: "18:00" }
        if (schedule.days && Array.isArray(schedule.days)) {
          if (!schedule.days.includes(currentDay)) {
            continue;
          }

          if (schedule.startTime && schedule.endTime) {
            const [startHour, startMinute] = schedule.startTime.split(":").map(Number);
            const [endHour, endMinute] = schedule.endTime.split(":").map(Number);

            const currentTimeInMinutes = currentHour * 60 + currentMinute;
            const startTimeInMinutes = startHour * 60 + startMinute;
            const endTimeInMinutes = endHour * 60 + endMinute;

            if (
              currentTimeInMinutes >= startTimeInMinutes &&
              currentTimeInMinutes <= endTimeInMinutes
            ) {
              return flow;
            }
          }
        }
      } catch (error) {
        logger.error(`Error parsing schedule for flow ${flow.id}: ${error}`);
      }
    }
  }

  return null;
}

export default GetActiveFlowService;
