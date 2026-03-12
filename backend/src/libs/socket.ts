import { Server as SocketIO } from "socket.io";
import { Server } from "http";
import AppError from "../errors/AppError";
import logger from "../utils/logger";
import { instrument } from "@socket.io/admin-ui";
import User from "../models/User";
import { verify, JwtPayload } from "jsonwebtoken";
import authConfig from "../config/auth";

let io: SocketIO;
const userConnectionCounts = new Map<number, number>();

/**
 * Fase 6: Configura Redis adapter para Socket.io (escalabilidade horizontal).
 * Requer: npm install @socket.io/redis-adapter
 * Se o pacote não estiver instalado, funciona sem adapter (single-instance).
 */
async function setupRedisAdapter(socketServer: SocketIO): Promise<void> {
  try {
    // Dynamic require — não quebra se o pacote não estiver instalado
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createAdapter } = require("@socket.io/redis-adapter");
    const Redis = require("ioredis");

    const redisUri = process.env.REDIS_URI || "redis://localhost:6379";
    const pubClient = new Redis(redisUri);
    const subClient = pubClient.duplicate();

    await Promise.all([
      new Promise<void>((resolve, reject) => {
        pubClient.on("ready", resolve);
        pubClient.on("error", reject);
      }),
      new Promise<void>((resolve, reject) => {
        subClient.on("ready", resolve);
        subClient.on("error", reject);
      })
    ]);

    socketServer.adapter(createAdapter(pubClient, subClient));
    logger.info("✅ Socket.io Redis adapter configurado (horizontal scaling habilitado)");
  } catch (err: any) {
    if (err.code === "ERR_MODULE_NOT_FOUND" || err.code === "MODULE_NOT_FOUND") {
      logger.info("ℹ️ @socket.io/redis-adapter não instalado — Socket.io rodando em modo single-instance");
    } else {
      logger.warn(`⚠️ Falha ao configurar Redis adapter para Socket.io: ${err.message}. Continuando sem adapter.`);
    }
  }
}

export const initIO = (httpServer: Server): SocketIO => {
  // Configurar origens permitidas para Socket.IO
  const allowedOrigins: string[] = [];
  
  if (process.env.FRONTEND_URL) {
    allowedOrigins.push(process.env.FRONTEND_URL);
  }
  
  // Adicionar BACKEND_URL (necessário para Swagger UI / admin tools no domínio do backend)
  if (process.env.BACKEND_URL) {
    allowedOrigins.push(process.env.BACKEND_URL);
  }
  
  // Em desenvolvimento, permitir localhost em diferentes portas
  if (process.env.NODE_ENV === "development" || !process.env.NODE_ENV) {
    allowedOrigins.push("http://localhost:3000");
    allowedOrigins.push("http://localhost:3001");
    allowedOrigins.push("http://localhost:3002");
    allowedOrigins.push("http://localhost:8080");
  }

  io = new SocketIO(httpServer, {
    cors: {
      origin: (origin, callback) => {
        // Permitir requisições sem origin
        if (!origin) {
          return callback(null, true);
        }
        
        // Verificar se a origin está na lista de permitidas
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        
        // Em desenvolvimento, permitir qualquer localhost
        if ((process.env.NODE_ENV === "development" || !process.env.NODE_ENV) && origin.includes("localhost")) {
          return callback(null, true);
        }
        
        callback(new Error("Not allowed by CORS"));
      },
      credentials: true
    }
  });

  if (process.env.SOCKET_ADMIN && JSON.parse(process.env.SOCKET_ADMIN)) {
    User.findByPk(1).then(adminUser => {
      instrument(io, {
        auth: {
          type: "basic",
          username: adminUser.email,
          password: adminUser.passwordHash
        },
        mode: "development"
      });
    });
  }

  // Fase 6: Configurar Redis adapter para horizontal scaling
  setupRedisAdapter(io).catch(err => {
    logger.warn(`⚠️ Redis adapter setup falhou: ${err.message}`);
  });

  const workspaces = io.of(/^\/\w+$/);
  workspaces.on("connection", socket => {
    const token = socket?.handshake?.query?.token;
    const tokenValue = Array.isArray(token)
      ? token[0]?.split(" ")[1]
      : token?.split(" ")[1];

    let userId: number | null = null;
    try {
      const decoded = verify(tokenValue as string, authConfig.secret) as
        | JwtPayload
        | string;
      const payload: any = typeof decoded === "string" ? {} : decoded;
      userId = Number(payload?.id || payload?.sub || null) || null;
      if (!userId) throw new Error("Token sem user id");
    } catch (error) {
      socket.disconnect();
      return;
    }

    const current = userConnectionCounts.get(userId) || 0;
    userConnectionCounts.set(userId, current + 1);

    (async () => {
      try {
        const user = await User.findByPk(userId!);
        if (user) {
          if (!user.online) {
            user.online = true;
          }
          await user.save();
        }
      } catch (err) {
        logger.error(
          `Falha ao marcar usuário ${userId} online: ${String(err)}`
        );
      }
    })();

    const keepAlive = setInterval(async () => {
      try {
        const user = await User.findByPk(userId!);
        if (user && user.online) {
          await user.update({ online: true });
        }
      } catch (err) {
        // ignora erros
      }
    }, 60000); // a cada 1 minuto

    socket.on("joinChatBox", (ticketId: string) => {
      socket.join(ticketId);
    });

    socket.on("joinNotification", () => {
      socket.join("notification");
    });

    socket.on("joinVersion", () => {
      logger.info(
        `A client joined version channel namespace ${socket.nsp.name}`
      );
      socket.join("version");
    });

    socket.on("joinTickets", (status: string) => {
      socket.join(status);
    });

    socket.on("joinTicketsLeave", (status: string) => {
      socket.leave(status);
    });

    socket.on("joinChatBoxLeave", (ticketId: string) => {
      socket.leave(ticketId);
    });

    socket.on("disconnect", async () => {
      clearInterval(keepAlive);
      const current = userConnectionCounts.get(userId!) || 0;
      const next = Math.max(0, current - 1);
      if (next === 0) {
        userConnectionCounts.delete(userId!);
        try {
          const user = await User.findByPk(userId!);
          if (user) {
            user.online = false;
            await user.save();
          }
        } catch (err) {
          logger.error(
            `Falha ao marcar usuário ${userId} offline: ${String(err)}`
          );
        }
      } else {
        userConnectionCounts.set(userId!, next);
      }
    });
  });
  return io;
};

export const getIO = (): SocketIO => {
  if (!io) {
    throw new AppError("Socket IO not initialized");
  }
  return io;
};
