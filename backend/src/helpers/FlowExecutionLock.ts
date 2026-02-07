import redisClient from "../libs/redisClient";
import logger from "../utils/logger";

/**
 * Distributed lock for FlowExecution resume operations
 * Prevents race conditions when multiple messages arrive simultaneously
 */
export class FlowExecutionLock {
  private static readonly LOCK_PREFIX = "flow_execution_lock:";
  private static readonly LOCK_TTL = 30; // 30 seconds

  /**
   * Acquire a lock for a ticket's flow execution resume
   * @param ticketId Ticket ID
   * @param timeoutMs Maximum time to wait for lock (default: 5000ms)
   * @returns Lock key if acquired, null if failed
   */
  static async acquire(ticketId: number, timeoutMs: number = 5000): Promise<string | null> {
    const lockKey = `${this.LOCK_PREFIX}${ticketId}`;
    const lockValue = `${Date.now()}-${Math.random()}`;
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      try {
        // Try to acquire lock using SET NX (set if not exists) with expiration
        const result = await redisClient.set(
          lockKey,
          lockValue,
          "EX",
          this.LOCK_TTL,
          "NX"
        );

        if (result === "OK") {
          logger.debug({
            ticketId,
            lockKey,
            timeoutMs: Date.now() - startTime
          }, `[FlowExecutionLock] Lock acquired for ticket ${ticketId}`);
          return lockKey;
        }

        // Lock is held by another process, wait a bit and retry
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error: any) {
        logger.error({
          ticketId,
          error: error?.message || String(error)
        }, `[FlowExecutionLock] Error acquiring lock for ticket ${ticketId}`);
        return null;
      }
    }

    logger.warn({
      ticketId,
      timeoutMs
    }, `[FlowExecutionLock] Failed to acquire lock for ticket ${ticketId} within timeout`);
    return null;
  }

  /**
   * Release a lock
   * @param lockKey Lock key returned by acquire()
   */
  static async release(lockKey: string): Promise<void> {
    try {
      await redisClient.del(lockKey);
      logger.debug({
        lockKey
      }, `[FlowExecutionLock] Lock released: ${lockKey}`);
    } catch (error: any) {
      logger.error({
        lockKey,
        error: error?.message || String(error)
      }, `[FlowExecutionLock] Error releasing lock: ${lockKey}`);
    }
  }

  /**
   * Execute a function with a lock
   * Automatically acquires and releases the lock
   * @param ticketId Ticket ID
   * @param fn Function to execute
   * @param timeoutMs Maximum time to wait for lock
   * @returns Result of the function or null if lock failed
   */
  static async withLock<T>(
    ticketId: number,
    fn: () => Promise<T>,
    timeoutMs: number = 5000
  ): Promise<T | null> {
    const lockKey = await this.acquire(ticketId, timeoutMs);
    
    if (!lockKey) {
      logger.warn({
        ticketId
      }, `[FlowExecutionLock] Could not acquire lock for ticket ${ticketId}, skipping execution`);
      return null;
    }

    try {
      const result = await fn();
      return result;
    } finally {
      await this.release(lockKey);
    }
  }

  /**
   * Check if a lock exists (for debugging)
   * @param ticketId Ticket ID
   * @returns true if lock exists
   */
  static async exists(ticketId: number): Promise<boolean> {
    const lockKey = `${this.LOCK_PREFIX}${ticketId}`;
    const exists = await redisClient.exists(lockKey);
    return exists === 1;
  }
}

