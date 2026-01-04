import { Request, Response } from "express";
import * as Yup from "yup";
import { Op } from "sequelize";
import AppError from "../errors/AppError";
import Whatsapp from "../models/Whatsapp";
import Message from "../models/Message";
import Ticket from "../models/Ticket";
import { handleWebsiteMessage } from "../services/WebsiteServices/websiteMessageListener";
import logger from "../utils/logger";
import path from "path";
import fs from "fs";
import uploadConfig from "../config/upload";
import { getIO } from "../libs/socket";

interface WebsiteMessageRequest {
  name: string;
  email: string;
  message: string;
  phone?: string;
  apiKey?: string;
  sessionId?: string;
}

/**
 * Recebe mensagem do widget do website (suporta texto e mídias)
 * POST /api/website/message
 */
export const receiveMessage = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const medias = req.files as Express.Multer.File[];
    const hasMedia = medias && medias.length > 0;
    
    // Validar campos obrigatórios (mensagem é obrigatória apenas se não houver mídia)
    const schema = Yup.object().shape({
      name: Yup.string().required("Nome é obrigatório"),
      email: Yup.string()
        .email("Email inválido")
        .required("Email é obrigatório"),
      message: hasMedia 
        ? Yup.string().nullable() 
        : Yup.string().required("Mensagem é obrigatória quando não há mídia"),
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

    // Buscar conexão website pela apiKey (token) - incluindo flowIdWelcome para FlowBuilder
    const whatsapp = await Whatsapp.findOne({
      where: {
        token: key,
        channel: "website"
      },
      attributes: ['id', 'name', 'token', 'channel', 'status', 'companyId', 'flowIdWelcome', 'flowIdReturning', 'websiteUrl']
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

    // Processar mensagem (com ou sem mídia)
    const ticketId = await handleWebsiteMessage({
      whatsapp,
      name,
      email,
      message: message || (medias && medias.length > 0 ? "📎 Arquivo" : ""),
      phone,
      sessionId,
      medias: medias || []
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
    // Retornar mensagens novas (id > lastMessageId) OU mensagens atualizadas recentemente (para sincronizar reações)
    const whereClause: any = {
      ticketId: ticket.id,
      companyId: whatsapp.companyId
    };

    if (lastMessageId) {
      // Buscar mensagens novas OU mensagens atualizadas nos últimos 30 segundos (para pegar reações)
      const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
      whereClause[Op.or] = [
        { id: { [Op.gt]: lastMessageId } }, // Mensagens novas
        { 
          id: { [Op.lte]: lastMessageId }, // Mensagens antigas
          updatedAt: { [Op.gte]: thirtySecondsAgo } // Mas atualizadas recentemente
        }
      ];
    }

    const messages = await Message.findAll({
      where: whereClause,
      order: [["createdAt", "ASC"]],
      limit: 100 // Aumentar limite para incluir mensagens atualizadas
    });

    // Log apenas quando há mensagens novas (evita spam no log)
    if (messages.length > 0 && lastMessageId) {
      logger.info({ ticketId: ticket.id, count: messages.length }, "📥 Website: Novas mensagens");
    }

    // Construir URL base para mídias
    const baseUrl = process.env.BACKEND_URL || process.env.FRONTEND_URL || "http://localhost:8080";
    
    return res.status(200).json({
      messages: messages.map(msg => {
        let mediaUrl = null;
        let mediaType = msg.mediaType || null;
        
        // Pegar o valor bruto do mediaUrl (filename apenas, não a URL completa do getter)
        const rawMediaUrl = msg.getDataValue("mediaUrl");
        
        if (rawMediaUrl) {
          // Construir URL completa
          // A rota estática está em /public e aponta para uploadConfig.directory (pasta public/)
          // Os arquivos são salvos em public/company{companyId}/filename
          // Então a URL deve ser /public/company{companyId}/filename
          
          // Construir caminho do arquivo físico para verificação
          const filePath = path.resolve(
            uploadConfig.directory,
            `company${whatsapp.companyId}`,
            rawMediaUrl
          );
          
          // Verificar se o arquivo existe
          const fileExists = fs.existsSync(filePath);
          
          // Construir URL (sempre usar apenas o filename, sem caminho relativo)
          // A rota estática /public já aponta para uploadConfig.directory
          // Então /public/company1/filename busca em public/company1/filename
          mediaUrl = `${baseUrl}/public/company${whatsapp.companyId}/${rawMediaUrl}`;
          
          // Debug: log da URL construída e verificação de arquivo
          if (!fileExists) {
            logger.warn(
              {
                messageId: msg.id,
                rawMediaUrl: rawMediaUrl,
                constructedUrl: mediaUrl,
                filePath: filePath,
                companyId: whatsapp.companyId,
                uploadDirectory: uploadConfig.directory,
                fileExists: false
              },
              "⚠️ Website: Arquivo de mídia não encontrado no sistema de arquivos"
            );
          } else {
            logger.info(
              {
                messageId: msg.id,
                rawMediaUrl: rawMediaUrl,
                constructedUrl: mediaUrl,
                companyId: whatsapp.companyId,
                fileExists: true
              },
              "🔗 Website: URL de mídia construída"
            );
          }
        }
        
        // Tentar extrair informações do dataJson se disponível
        let dataJsonParsed = null;
        if (msg.dataJson) {
          try {
            dataJsonParsed = typeof msg.dataJson === 'string' ? JSON.parse(msg.dataJson) : msg.dataJson;
            // Se mediaType não estiver definido, tentar pegar do dataJson ou mimetype
            if (!mediaType && dataJsonParsed.mimetype) {
              mediaType = dataJsonParsed.mimetype.split("/")[0];
            }
          } catch (e) {
            // Se falhar o parse, usar o dataJson como string
            dataJsonParsed = msg.dataJson;
          }
        }
        
        return {
          id: msg.id,
          body: msg.body,
          fromMe: msg.fromMe,
          createdAt: msg.createdAt,
          mediaUrl: mediaUrl,
          mediaType: mediaType,
          dataJson: dataJsonParsed,
          reaction: msg.reaction || null
        };
      })
    });
  } catch (error) {
    logger.error("Erro ao buscar mensagens do website", error);
    return res.status(500).json({
      error: "Erro ao buscar mensagens"
    });
  }
};

/**
 * Adiciona/remove reação em uma mensagem
 * POST /api/website/messages/:messageId/reaction
 */
export const addReaction = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { messageId } = req.params;
    const { reaction, sessionId } = req.body;
    const apiKey =
      req.headers["x-api-key"] || req.query.apiKey || req.body.apiKey;

    if (!apiKey) {
      return res.status(401).json({
        error: "API Key é obrigatória"
      });
    }

    // Validar reação (deve ser um emoji ou string vazia para remover)
    if (reaction && typeof reaction !== "string") {
      return res.status(400).json({
        error: "Reação inválida"
      });
    }

    // Limitar tamanho do emoji (máx 2 caracteres)
    if (reaction && reaction.length > 2) {
      return res.status(400).json({
        error: "Reação deve ser um único emoji"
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

    // Buscar mensagem
    const message = await Message.findOne({
      where: {
        id: messageId,
        companyId: whatsapp.companyId
      },
      include: [
        {
          model: Ticket,
          as: "ticket",
          where: {
            whatsappId: whatsapp.id
          }
        }
      ]
    });

    if (!message) {
      return res.status(404).json({
        error: "Mensagem não encontrada"
      });
    }

    // Cliente só pode reagir a mensagens do agente (fromMe: true no backend = mensagem do agente)
    if (!message.fromMe) {
      return res.status(403).json({
        error: "Você só pode reagir a mensagens do atendente"
      });
    }

    // Atualizar reação
    await message.update({
      reaction: reaction || null
    });

    // Recarregar mensagem com associações para emitir evento completo
    await message.reload();

    // Emitir evento Socket.IO para atualizar o app em tempo real
    const io = getIO();
    io.of(String(whatsapp.companyId)).emit(`company-${whatsapp.companyId}-appMessage`, {
      action: "update",
      message
    });

    logger.info(
      {
        messageId: message.id,
        reaction: reaction || "removed",
        sessionId
      },
      "👍 Website: Reação atualizada"
    );

    return res.status(200).json({
      message: "Reação atualizada com sucesso",
      messageId: message.id,
      reaction: reaction || null
    });
  } catch (error) {
    logger.error("Erro ao adicionar reação no website", error);
    return res.status(500).json({
      error: "Erro ao adicionar reação"
    });
  }
};

