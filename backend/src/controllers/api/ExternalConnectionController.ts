import { Request, Response } from "express";
import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Whatsapp from "../../models/Whatsapp";
import Company from "../../models/Company";
import Plan from "../../models/Plan";
import { v4 as uuidv4 } from "uuid";
import { getIO } from "../../libs/socket";
import { StartWhatsAppSession } from "../../services/WbotServices/StartWhatsAppSession";
import { removeWbot, getWbot } from "../../libs/wbot";
import DeleteBaileysService from "../../services/BaileysServices/DeleteBaileysService";
import logger from "../../utils/logger";

const MASTER_CONNECTION_NAME = "masterintelicompra";

const getWhatsAppFromToken = async (req: Request) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authorization header not provided", 401);
  }
  const [, token] = authHeader.split(" ");
  if (!token) {
    throw new AppError("Token not found in Authorization header", 401);
  }

  const whatsapp = await Whatsapp.findOne({ where: { token } });
  if (!whatsapp) {
    throw new AppError("Invalid token: WhatsApp connection not found", 401);
  }

  return { whatsapp, companyId: whatsapp.companyId, token };
};

const generateUniqueToken = async (): Promise<string> => {
  let token: string = uuidv4();
  let exists = true;
  
  while (exists) {
    token = uuidv4();
    const existing = await Whatsapp.findOne({ where: { token } });
    exists = !!existing;
  }
  
  return token;
};

export const createConnection = async (req: Request, res: Response): Promise<Response> => {
  const { name, provider = "baileys" } = req.body;

  const { whatsapp: masterWhatsapp, companyId } = await getWhatsAppFromToken(req);
  
  if (masterWhatsapp.name.toLowerCase() !== MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError(
      `Only master connection can create new connections. Master connection must be named '${MASTER_CONNECTION_NAME}'`,
      403
    );
  }


  const schema = Yup.object().shape({
    name: Yup.string()
      .required("Connection name is required")
      .min(2, "Name must have at least 2 characters")
      .max(255, "Name must have at most 255 characters"),
    provider: Yup.string()
      .oneOf(["baileys", "whatsmeow"], "Provider must be 'baileys' or 'whatsmeow'")
  });

  try {
    await schema.validate({ name, provider });
  } catch (err: any) {
    throw new AppError(err.message, 400);
  }

  const existingConnection = await Whatsapp.findOne({
    where: { name, companyId, channel: "whatsapp" }
  });

  if (existingConnection) {
    throw new AppError(`Connection with name '${name}' already exists`, 400);
  }

  const company = await Company.findOne({
    where: { id: companyId },
    include: [{ model: Plan, as: "plan" }]
  });

  if (company) {
    const whatsappCount = await Whatsapp.count({
      where: { companyId, channel: "whatsapp" }
    });

    if (company.plan && whatsappCount >= company.plan.connections) {
      throw new AppError(
        `Maximum number of connections reached: ${whatsappCount}/${company.plan.connections}`,
        400
      );
    }
  }

  const newToken = await generateUniqueToken();

  const newWhatsapp = await Whatsapp.create({
    name,
    companyId,
    token: newToken,
    provider: provider || "baileys",
    channel: "whatsapp",
    status: "DISCONNECTED",
    isDefault: false,
    allowGroup: false,
    greetingMessage: "",
    complationMessage: "",
    outOfHoursMessage: "",
    ratingMessage: "",
    maxUseBotQueues: 3,
    timeUseBotQueues: "0",
    expiresTicket: "0",
    timeSendQueue: 0,
    timeInactiveMessage: "",
    inactiveMessage: "",
    maxUseBotQueuesNPS: 0,
    expiresTicketNPS: 0,
    whenExpiresTicket: "",
    expiresInactiveMessage: "",
    groupAsTicket: "disabled",
    timeCreateNewTicket: 0
  });

  logger.info(`External API: New connection created - ${name} (ID: ${newWhatsapp.id})`);

  return res.status(201).json({
    success: true,
    message: "Connection created successfully",
    data: {
      id: newWhatsapp.id,
      name: newWhatsapp.name,
      token: newWhatsapp.token,
      status: newWhatsapp.status,
      provider: newWhatsapp.provider,
      channel: newWhatsapp.channel,
      createdAt: newWhatsapp.createdAt
    }
  });
};

export const startSession = async (req: Request, res: Response): Promise<Response> => {
  const { whatsapp, companyId } = await getWhatsAppFromToken(req);

  if (whatsapp.name.toLowerCase() === MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Cannot start session for master connection", 400);
  }

  if (whatsapp.status === "CONNECTED") {
    return res.status(200).json({
      success: true,
      data: { status: "CONNECTED", message: "Connection is already active" }
    });
  }

  // Executar em background para não bloquear a resposta HTTP
  // Isso evita timeout na API externa
  StartWhatsAppSession(whatsapp, companyId).catch(err => {
    logger.error({ error: err.message, whatsappId: whatsapp.id }, "External API: Error starting session in background");
  });

  logger.info(`External API: Session start requested - ${whatsapp.name} (ID: ${whatsapp.id})`);

  return res.status(200).json({
    success: true,
    data: { status: "OPENING", message: "Session starting. Use GET /qrcode to obtain the QR Code" }
  });
};


export const getQrCode = async (req: Request, res: Response): Promise<Response> => {
  const { whatsapp } = await getWhatsAppFromToken(req);

  if (whatsapp.name.toLowerCase() === MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Cannot get QR code for master connection", 400);
  }

  await whatsapp.reload();

  if (whatsapp.status === "CONNECTED") {
    return res.status(200).json({
      success: false,
      error: "ALREADY_CONNECTED",
      message: "Connection is already active. No QR Code needed.",
      data: { status: whatsapp.status }
    });
  }

  if (!whatsapp.qrcode || whatsapp.qrcode === "") {
    return res.status(200).json({
      success: false,
      error: "NO_QRCODE",
      message: `QR Code not available. Current status: ${whatsapp.status}. Use POST /start to initiate the session first.`,
      data: { status: whatsapp.status }
    });
  }

  let qrcodeBase64 = whatsapp.qrcode;
  
  try {
    const QRCode = require("qrcode");
    qrcodeBase64 = await QRCode.toDataURL(whatsapp.qrcode, {
      type: 'image/png',
      width: 300,
      margin: 2
    });
  } catch (error) {
    // Se falhar, retorna a string raw
  }

  return res.status(200).json({
    success: true,
    data: {
      qrcode: qrcodeBase64,
      qrcodeRaw: whatsapp.qrcode,
      status: whatsapp.status,
      expiresIn: 40
    }
  });
};

export const getStatus = async (req: Request, res: Response): Promise<Response> => {
  const { whatsapp } = await getWhatsAppFromToken(req);

  await whatsapp.reload();

  const isConnected = whatsapp.status === "CONNECTED";

  return res.status(200).json({
    success: true,
    data: {
      id: whatsapp.id,
      name: whatsapp.name,
      status: whatsapp.status,
      isConnected,
      phone: isConnected ? whatsapp.number : null,
      provider: whatsapp.provider,
      updatedAt: whatsapp.updatedAt
    }
  });
};

export const disconnectSession = async (req: Request, res: Response): Promise<Response> => {
  const { whatsapp, companyId } = await getWhatsAppFromToken(req);

  if (whatsapp.name.toLowerCase() === MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Cannot disconnect master connection", 400);
  }

  if (whatsapp.status === "DISCONNECTED") {
    return res.status(200).json({
      success: true,
      data: { status: "DISCONNECTED", message: "Connection is already disconnected" }
    });
  }

  const io = getIO();

  try {
    await DeleteBaileysService(String(whatsapp.id));
    const wbot = getWbot(whatsapp.id);
    if (wbot) {
      wbot.logout();
      wbot.ws.close();
    }
  } catch (error) {
    // Ignorar erros se já desconectado
  }

  await whatsapp.update({
    status: "DISCONNECTED",
    session: "",
    qrcode: ""
  });

  io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
    action: "update",
    whatsapp
  });

  logger.info(`External API: Session disconnected - ${whatsapp.name} (ID: ${whatsapp.id})`);

  return res.status(200).json({
    success: true,
    data: { status: "DISCONNECTED", message: "Connection disconnected successfully" }
  });
};


export const listConnections = async (req: Request, res: Response): Promise<Response> => {
  const { whatsapp: masterWhatsapp, companyId } = await getWhatsAppFromToken(req);
  
  if (masterWhatsapp.name.toLowerCase() !== MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Only master connection can list all connections", 403);
  }

  const connections = await Whatsapp.findAll({
    where: { companyId, channel: "whatsapp" },
    attributes: ["id", "name", "status", "token", "provider", "number", "createdAt", "updatedAt"],
    order: [["createdAt", "DESC"]]
  });

  const filteredConnections = connections
    .filter(conn => conn.name.toLowerCase() !== MASTER_CONNECTION_NAME.toLowerCase())
    .map(conn => ({
      id: conn.id,
      name: conn.name,
      status: conn.status,
      token: conn.token,
      provider: conn.provider,
      phone: conn.number,
      isConnected: conn.status === "CONNECTED",
      createdAt: conn.createdAt,
      updatedAt: conn.updatedAt
    }));

  return res.status(200).json({
    success: true,
    data: filteredConnections,
    total: filteredConnections.length
  });
};

export const deleteConnection = async (req: Request, res: Response): Promise<Response> => {
  const { connectionId } = req.params;
  const { whatsapp: masterWhatsapp, companyId } = await getWhatsAppFromToken(req);
  
  if (masterWhatsapp.name.toLowerCase() !== MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Only master connection can delete connections", 403);
  }

  const connectionToDelete = await Whatsapp.findOne({
    where: { id: connectionId, companyId, channel: "whatsapp" }
  });

  if (!connectionToDelete) {
    throw new AppError("Connection not found", 404);
  }

  if (connectionToDelete.name.toLowerCase() === MASTER_CONNECTION_NAME.toLowerCase()) {
    throw new AppError("Cannot delete master connection", 400);
  }

  const io = getIO();

  if (connectionToDelete.status !== "DISCONNECTED") {
    try {
      await DeleteBaileysService(String(connectionToDelete.id));
      removeWbot(connectionToDelete.id);
    } catch (error) {
      // Ignorar erros
    }
  }

  await connectionToDelete.destroy();

  io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
    action: "delete",
    whatsappId: connectionToDelete.id
  });

  logger.info(`External API: Connection deleted - ${connectionToDelete.name} (ID: ${connectionToDelete.id})`);

  return res.status(200).json({
    success: true,
    message: "Connection deleted successfully"
  });
};
