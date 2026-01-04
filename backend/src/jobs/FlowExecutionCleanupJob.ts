import { Op } from "sequelize";
import FlowExecution from "../models/FlowExecution";
import logger from "../utils/logger";
import { MessageBufferScheduler } from "../services/FlowBuilderService/MessageBufferScheduler";

/**
 * Cleanup job for FlowExecution records
 * Runs periodically to clean up old/stuck executions
 */
export class FlowExecutionCleanupJob {
  // Cleanup configurations
  private static readonly PAUSED_EXECUTION_TTL_HOURS = 24; // Remove paused executions older than 24h
  private static readonly RUNNING_EXECUTION_TTL_HOURS = 1; // Remove running executions older than 1h (stuck)
  private static readonly FAILED_EXECUTION_TTL_DAYS = 7; // Keep failed executions for 7 days for debugging

  /**
   * Run cleanup job
   * Should be called periodically (e.g., every hour via cron)
   */
  static async run(): Promise<void> {
    const startTime = Date.now();
    logger.info(`[FlowExecutionCleanupJob] Starting cleanup job...`);

    try {
      const now = new Date();
      
      // Calculate thresholds
      const pausedThreshold = new Date(now.getTime() - this.PAUSED_EXECUTION_TTL_HOURS * 60 * 60 * 1000);
      const runningThreshold = new Date(now.getTime() - this.RUNNING_EXECUTION_TTL_HOURS * 60 * 60 * 1000);
      const failedThreshold = new Date(now.getTime() - this.FAILED_EXECUTION_TTL_DAYS * 24 * 60 * 60 * 1000);

      // 1. Clean up old paused executions
      const pausedCleaned = await this.cleanupPausedExecutions(pausedThreshold);
      
      // 2. Clean up stuck running executions
      const runningCleaned = await this.cleanupRunningExecutions(runningThreshold);
      
      // 3. Clean up old failed executions
      const failedCleaned = await this.cleanupFailedExecutions(failedThreshold);

      const totalCleaned = pausedCleaned + runningCleaned + failedCleaned;
      const duration = Date.now() - startTime;

      logger.info({
        pausedCleaned,
        runningCleaned,
        failedCleaned,
        totalCleaned,
        durationMs: duration
      }, `[FlowExecutionCleanupJob] Cleanup completed: ${totalCleaned} executions cleaned in ${duration}ms`);

    } catch (error: any) {
      logger.error({
        error: error?.message || String(error),
        stack: error?.stack
      }, `[FlowExecutionCleanupJob] Error during cleanup job`);
    }
  }

  /**
   * Clean up paused executions older than threshold
   */
  private static async cleanupPausedExecutions(threshold: Date): Promise<number> {
    try {
      const executions = await FlowExecution.findAll({
        where: {
          status: "paused",
          lastExecutedAt: {
            [Op.lt]: threshold
          }
        }
      });

      let cleaned = 0;
      for (const execution of executions) {
        try {
          // Clear MessageBuffer scheduler if exists
          MessageBufferScheduler.clear(execution.ticketId);
          
          // Update status to cancelled
          execution.status = "cancelled";
          await execution.save();
          
          cleaned++;
          
          logger.info({
            executionId: execution.id,
            ticketId: execution.ticketId,
            lastExecutedAt: execution.lastExecutedAt
          }, `[FlowExecutionCleanupJob] Cleaned up old paused execution ${execution.id}`);
        } catch (error: any) {
          logger.error({
            executionId: execution.id,
            error: error?.message || String(error)
          }, `[FlowExecutionCleanupJob] Error cleaning up paused execution ${execution.id}`);
        }
      }

      return cleaned;
    } catch (error: any) {
      logger.error({
        error: error?.message || String(error)
      }, `[FlowExecutionCleanupJob] Error in cleanupPausedExecutions`);
      return 0;
    }
  }

  /**
   * Clean up stuck running executions older than threshold
   */
  private static async cleanupRunningExecutions(threshold: Date): Promise<number> {
    try {
      const executions = await FlowExecution.findAll({
        where: {
          status: "running",
          lastExecutedAt: {
            [Op.lt]: threshold
          }
        }
      });

      let cleaned = 0;
      for (const execution of executions) {
        try {
          // Clear MessageBuffer scheduler if exists
          MessageBufferScheduler.clear(execution.ticketId);
          
          // Update status to failed (stuck execution)
          execution.status = "failed";
          execution.errorMessage = "Execution stuck - cleaned up by cleanup job";
          await execution.save();
          
          cleaned++;
          
          logger.warn({
            executionId: execution.id,
            ticketId: execution.ticketId,
            lastExecutedAt: execution.lastExecutedAt
          }, `[FlowExecutionCleanupJob] Cleaned up stuck running execution ${execution.id}`);
        } catch (error: any) {
          logger.error({
            executionId: execution.id,
            error: error?.message || String(error)
          }, `[FlowExecutionCleanupJob] Error cleaning up running execution ${execution.id}`);
        }
      }

      return cleaned;
    } catch (error: any) {
      logger.error({
        error: error?.message || String(error)
      }, `[FlowExecutionCleanupJob] Error in cleanupRunningExecutions`);
      return 0;
    }
  }

  /**
   * Clean up old failed executions
   */
  private static async cleanupFailedExecutions(threshold: Date): Promise<number> {
    try {
      const result = await FlowExecution.destroy({
        where: {
          status: "failed",
          updatedAt: {
            [Op.lt]: threshold
          }
        }
      });

      if (result > 0) {
        logger.info({
          deletedCount: result
        }, `[FlowExecutionCleanupJob] Deleted ${result} old failed executions`);
      }

      return result;
    } catch (error: any) {
      logger.error({
        error: error?.message || String(error)
      }, `[FlowExecutionCleanupJob] Error in cleanupFailedExecutions`);
      return 0;
    }
  }
}

