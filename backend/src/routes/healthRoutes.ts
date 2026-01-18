import { Router, Request, Response } from "express";
import { getRabbitMQHealth, isRabbitMQConnected } from "../rabbitmq";
import redisClient from "../libs/redisClient";
import sequelize from "../database";
import logger from "../utils/logger";

const healthRoutes = Router();

/**
 * Health check básico - apenas retorna OK
 * Usado para verificações de liveness do container
 */
healthRoutes.get("/health", async (req: Request, res: Response) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * Health check do RabbitMQ
 * Retorna status detalhado da conexão e métricas
 */
healthRoutes.get("/health/rabbitmq", async (req: Request, res: Response) => {
  try {
    const health = getRabbitMQHealth();
    const statusCode = health.status === "healthy" ? 200 : 503;
    
    res.status(statusCode).json(health);
  } catch (error) {
    logger.error(`Erro no health check do RabbitMQ: ${(error as Error).message}`);
    res.status(503).json({
      status: "error",
      error: (error as Error).message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Health check do Redis/Dragonfly
 */
healthRoutes.get("/health/redis", async (req: Request, res: Response) => {
  try {
    const startTime = Date.now();
    const pong = await redisClient.ping();
    const latency = Date.now() - startTime;

    if (pong === "PONG") {
      res.status(200).json({
        status: "healthy",
        latency: `${latency}ms`,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(503).json({
        status: "unhealthy",
        response: pong,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    logger.error(`Erro no health check do Redis: ${(error as Error).message}`);
    res.status(503).json({
      status: "error",
      error: (error as Error).message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Health check do PostgreSQL
 */
healthRoutes.get("/health/database", async (req: Request, res: Response) => {
  try {
    const startTime = Date.now();
    await sequelize.authenticate();
    const latency = Date.now() - startTime;

    res.status(200).json({
      status: "healthy",
      latency: `${latency}ms`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error(`Erro no health check do Database: ${(error as Error).message}`);
    res.status(503).json({
      status: "error",
      error: (error as Error).message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Health check completo de todos os serviços
 * Usado para verificações de readiness
 */
healthRoutes.get("/health/all", async (req: Request, res: Response) => {
  const checks: Record<string, { status: string; latency?: string; error?: string }> = {};
  let allHealthy = true;

  // RabbitMQ
  try {
    const rabbitHealth = getRabbitMQHealth();
    checks.rabbitmq = {
      status: rabbitHealth.status,
      ...(rabbitHealth.connection.uptime && { 
        uptime: `${Math.round(rabbitHealth.connection.uptime / 1000)}s` 
      })
    };
    if (rabbitHealth.status !== "healthy") allHealthy = false;
  } catch (error) {
    checks.rabbitmq = { status: "error", error: (error as Error).message };
    allHealthy = false;
  }

  // Redis
  try {
    const startTime = Date.now();
    const pong = await redisClient.ping();
    checks.redis = {
      status: pong === "PONG" ? "healthy" : "unhealthy",
      latency: `${Date.now() - startTime}ms`
    };
    if (pong !== "PONG") allHealthy = false;
  } catch (error) {
    checks.redis = { status: "error", error: (error as Error).message };
    allHealthy = false;
  }

  // Database
  try {
    const startTime = Date.now();
    await sequelize.authenticate();
    checks.database = {
      status: "healthy",
      latency: `${Date.now() - startTime}ms`
    };
  } catch (error) {
    checks.database = { status: "error", error: (error as Error).message };
    allHealthy = false;
  }

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? "healthy" : "degraded",
    services: checks,
    timestamp: new Date().toISOString()
  });
});

/**
 * Métricas do sistema (para monitoramento/Prometheus)
 */
healthRoutes.get("/metrics", async (req: Request, res: Response) => {
  try {
    const rabbitHealth = getRabbitMQHealth();
    
    // Formato simples de métricas
    const metrics = [
      `# HELP rabbitmq_connected Status da conexão RabbitMQ (1=conectado, 0=desconectado)`,
      `# TYPE rabbitmq_connected gauge`,
      `rabbitmq_connected ${rabbitHealth.status === "healthy" ? 1 : 0}`,
      ``,
      `# HELP rabbitmq_reconnect_attempts Total de tentativas de reconexão`,
      `# TYPE rabbitmq_reconnect_attempts counter`,
      `rabbitmq_reconnect_attempts ${rabbitHealth.connection.reconnectAttempts || 0}`,
      ``,
      `# HELP rabbitmq_total_reconnections Total de reconexões bem-sucedidas`,
      `# TYPE rabbitmq_total_reconnections counter`,
      `rabbitmq_total_reconnections ${rabbitHealth.connection.totalReconnections || 0}`,
    ];

    // Métricas de filas
    if (rabbitHealth.queues) {
      metrics.push(``);
      metrics.push(`# HELP rabbitmq_queue_processed Total de mensagens processadas por fila`);
      metrics.push(`# TYPE rabbitmq_queue_processed counter`);
      
      for (const [queueName, queueData] of Object.entries(rabbitHealth.queues)) {
        if (queueData && typeof queueData === "object") {
          metrics.push(`rabbitmq_queue_processed{queue="${queueName}"} ${(queueData as any).processed || 0}`);
        }
      }

      metrics.push(``);
      metrics.push(`# HELP rabbitmq_queue_errors Total de erros por fila`);
      metrics.push(`# TYPE rabbitmq_queue_errors counter`);
      
      for (const [queueName, queueData] of Object.entries(rabbitHealth.queues)) {
        if (queueData && typeof queueData === "object") {
          metrics.push(`rabbitmq_queue_errors{queue="${queueName}"} ${(queueData as any).errors || 0}`);
        }
      }

      metrics.push(``);
      metrics.push(`# HELP rabbitmq_queue_dead_lettered Total de mensagens enviadas para DLQ por fila`);
      metrics.push(`# TYPE rabbitmq_queue_dead_lettered counter`);
      
      for (const [queueName, queueData] of Object.entries(rabbitHealth.queues)) {
        if (queueData && typeof queueData === "object") {
          metrics.push(`rabbitmq_queue_dead_lettered{queue="${queueName}"} ${(queueData as any).deadLettered || 0}`);
        }
      }
    }

    res.set("Content-Type", "text/plain");
    res.send(metrics.join("\n"));
  } catch (error) {
    logger.error(`Erro ao gerar métricas: ${(error as Error).message}`);
    res.status(500).send(`# Error generating metrics: ${(error as Error).message}`);
  }
});

export default healthRoutes;

