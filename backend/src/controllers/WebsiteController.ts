import { Request, Response } from "express";
import * as Yup from "yup";
import { Op } from "sequelize";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";
import Message from "../models/Message";
import Ticket from "../models/Ticket";
import { handleWebsiteMessage } from "../services/WebsiteServices/websiteMessageListener";
import logger from "../utils/logger";

interface WebsiteMessageRequest {
  name: string;
  email: string;
  message: string;
  phone?: string;
  apiKey?: string;
  sessionId?: string;
}

/**
 * Recebe mensagem do widget do website
 * POST /api/website/message
 */
export const receiveMessage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const schema = Yup.object().shape({
      name: Yup.string().required("Nome é obrigatório"),
      email: Yup.string()
        .email("Email inválido")
        .required("Email é obrigatório"),
      message: Yup.string().required("Mensagem é obrigatória"),
      phone: Yup.string().nullable().transform((value, originalValue) => {
        // Se for null, undefined ou string vazia, retornar null
        if (originalValue === null || originalValue === undefined || originalValue === '') {
          return null;
        }
        return String(originalValue);
      }),
      apiKey: Yup.string().nullable(),
      sessionId: Yup.string().nullable()
    });

    await schema.validate(req.body);

    const { name, email, message, phone, apiKey, sessionId } =
      req.body as WebsiteMessageRequest;

    // Buscar apiKey do header ou do body
    const key = apiKey || req.headers["x-api-key"] || req.query.apiKey;

    if (!key) {
      return res.status(401).json({
        error: "API Key é obrigatória"
      });
    }

    // Buscar conexão website pela apiKey (token)
    const whatsapp = await Whatsapp.findOne({
      where: {
        token: key,
        channel: "website"
      }
    });

    if (!whatsapp) {
      logger.warn(
        { apiKey: key },
        "Tentativa de acesso com API Key inválida"
      );
      return res.status(401).json({
        error: "API Key inválida"
      });
    }

    // Processar mensagem
    const ticketId = await handleWebsiteMessage({
      whatsapp,
      name,
      email,
      message,
      phone,
      sessionId
    });

    return res.status(200).json({
      message: "Mensagem recebida com sucesso",
      ticketId: ticketId
    });
  } catch (error) {
    if (error instanceof Yup.ValidationError) {
      return res.status(400).json({
        error: error.message
      });
    }

    logger.error("Erro ao processar mensagem do website", error);
    return res.status(500).json({
      error: "Erro ao processar mensagem"
    });
  }
};

/**
 * Verifica status da conexão website
 * GET /api/website/status
 */
export const getStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const apiKey =
      req.headers["x-api-key"] || req.query.apiKey || req.body.apiKey;

    if (!apiKey) {
      return res.status(401).json({
        error: "API Key é obrigatória"
      });
    }

    const whatsapp = await Whatsapp.findOne({
      where: {
        token: apiKey,
        channel: "website"
      }
    });

    if (!whatsapp) {
      return res.status(401).json({
        error: "API Key inválida"
      });
    }

    return res.status(200).json({
      status: whatsapp.status,
      name: whatsapp.name,
      companyId: whatsapp.companyId
    });
  } catch (error) {
    logger.error("Erro ao verificar status do website", error);
    return res.status(500).json({
      error: "Erro ao verificar status"
    });
  }
};

/**
 * Busca mensagens do ticket (para polling do widget)
 * GET /api/website/messages/:ticketId
 */
export const getMessages = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { ticketId } = req.params;
    const apiKey =
      req.headers["x-api-key"] || req.query.apiKey || req.body.apiKey;
    const lastMessageId = req.query.lastMessageId as string;

    if (!apiKey) {
      return res.status(401).json({
        error: "API Key é obrigatória"
      });
    }

    const whatsapp = await Whatsapp.findOne({
      where: {
        token: apiKey,
        channel: "website"
      }
    });

    if (!whatsapp) {
      return res.status(401).json({
        error: "API Key inválida"
      });
    }

    // Verificar se o ticket pertence à empresa
    const ticket = await Ticket.findOne({
      where: {
        id: ticketId,
        companyId: whatsapp.companyId,
        whatsappId: whatsapp.id
      }
    });

    if (!ticket) {
      return res.status(404).json({
        error: "Ticket não encontrado"
      });
    }

    // Buscar mensagens
    const whereClause: any = {
      ticketId: ticket.id,
      companyId: whatsapp.companyId
    };

    if (lastMessageId) {
      whereClause.id = { [Op.gt]: lastMessageId };
    }

    const messages = await Message.findAll({
      where: whereClause,
      order: [["createdAt", "ASC"]],
      limit: 50
    });

    return res.status(200).json({
      messages: messages.map(msg => ({
        id: msg.id,
        body: msg.body,
        fromMe: msg.fromMe,
        createdAt: msg.createdAt,
        mediaUrl: msg.mediaUrl,
        mediaType: msg.mediaType
      }))
    });
  } catch (error) {
    logger.error("Erro ao buscar mensagens do website", error);
    return res.status(500).json({
      error: "Erro ao buscar mensagens"
    });
  }
};

