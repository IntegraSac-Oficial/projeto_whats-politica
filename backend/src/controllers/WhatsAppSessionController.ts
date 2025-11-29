import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import { getWbot } from "../libs/wbot";
import ShowWhatsAppService from "../services/WhatsappService/ShowWhatsAppService";
import { StartWhatsAppSession } from "../services/WbotServices/StartWhatsAppSession";
import DeleteBaileysService from "../services/BaileysServices/DeleteBaileysService";
import Whatsapp from "../models/Whatsapp";
import { unsubscribeApp } from "../services/FacebookServices/graphAPI";
import logger from "../utils/logger";
import { WhatsAppServiceFactory } from "../services/WhatsappService/WhatsAppServiceFactory";

const store = async (req: Request, res: Response): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;

  const whatsapp = await ShowWhatsAppService(whatsappId, companyId);
  await StartWhatsAppSession(whatsapp, companyId);

  return res.status(200).json({ message: "Starting session." });
};

const update = async (req: Request, res: Response): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;

  const whatsapp = await Whatsapp.findOne({
    where: { id: whatsappId, companyId }
  });

  await whatsapp.update({ session: "" });

  if (whatsapp.channel === "whatsapp") {
    await StartWhatsAppSession(whatsapp, companyId);
  }

  return res.status(200).json({ message: "Starting session." });
};

const remove = async (req: Request, res: Response): Promise<Response> => {
  const { whatsappId } = req.params;
  const { companyId } = req.user;
  logger.info("Conexão ID:", whatsappId, "Foi solicitada para desconexão.");
  const whatsapp = await ShowWhatsAppService(whatsappId, companyId);
  const io = getIO();

  const isMetaChannel =
    whatsapp.channel === "facebook" || whatsapp.channel === "instagram";

  if (isMetaChannel) {
    if (whatsapp.facebookPageUserId && whatsapp.facebookUserToken) {
      try {
        await unsubscribeApp(
          whatsapp.facebookPageUserId,
          whatsapp.facebookUserToken
        );
      } catch (error) {
        logger.warn(
          {
            error,
            whatsappId,
            channel: whatsapp.channel
          },
          "Falha ao cancelar inscrição do app Meta ao desconectar"
        );
      }
    }

    const updatedWhatsapp = await whatsapp.update({
      status: "DISCONNECTED",
      session: "",
      qrcode: "",
      facebookUserToken: null,
      tokenMeta: null
    });

    io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
      action: "update",
      whatsapp: updatedWhatsapp
    });

    return res.status(200).json({
      message: "Session disconnected.",
      whatsapp: updatedWhatsapp
    });
  }

  if (whatsapp.channel === "whatsapp") {
    // Verificar se é WhatsMeow ou Baileys
    const normalizedProvider = (!whatsapp.provider || whatsapp.provider === 'beta' || whatsapp.provider === 'stable') 
      ? 'baileys' 
      : whatsapp.provider.toLowerCase();
    
    const isWhatsMeow = normalizedProvider === 'whatsmeow';

    if (isWhatsMeow) {
      // Desconectar WhatsMeow usando o provider
      try {
        logger.info({ whatsappId, provider: 'whatsmeow' }, 'Desconectando sessão WhatsMeow');
        const provider = WhatsAppServiceFactory.getProvider(whatsapp);
        await provider.stopSession(whatsapp.id, true); // true = logout completo
        
        logger.info({ whatsappId }, 'Sessão WhatsMeow desconectada com sucesso');
      } catch (error) {
        logger.error(
          {
            error: error.message,
            whatsappId,
            provider: 'whatsmeow'
          },
          'Erro ao desconectar sessão WhatsMeow'
        );
        // Continuar mesmo se houver erro para atualizar o status
      }
    } else {
      // Desconectar Baileys (código original)
      await DeleteBaileysService(whatsappId);

      const wbot = getWbot(whatsapp.id);
      if (wbot) {
        wbot.logout();
        wbot.ws.close();
      }
    }

    // Atualizar status no banco de dados
    const updatedWhatsapp = await whatsapp.update({
      status: "DISCONNECTED",
      session: "",
      qrcode: ""
    });

    // Emitir evento Socket.IO para atualizar o frontend
    io.of(String(companyId)).emit(`company-${companyId}-whatsapp`, {
      action: "update",
      whatsapp: updatedWhatsapp
    });

    return res.status(200).json({
      message: "Session disconnected.",
      whatsapp: updatedWhatsapp
    });
  }

  return res.status(200).json({ message: "Session disconnected." });
};

export default { store, remove, update };
