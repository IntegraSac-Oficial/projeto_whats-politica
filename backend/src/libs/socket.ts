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

export const initIO = (httpServer: Server): SocketIO => {
  io = new SocketIO(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL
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
