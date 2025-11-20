import { initWASocket } from "../../libs/wbot";
import Whatsapp from "../../models/Whatsapp";
import { wbotMessageListener } from "./wbotMessageListener";
import { getIO } from "../../libs/socket";
import wbotMonitor from "./wbotMonitor";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";
import { WhatsAppServiceFactory } from "../WhatsAppService/WhatsAppServiceFactory";

export const StartWhatsAppSession = async (
  whatsapp: Whatsapp,
  companyId: number
): Promise<void> => {
  await whatsapp.update({ status: "OPENING" });

  const io = getIO();
  io.of(String(companyId))
    .emit(`company-${companyId}-whatsappSession`, {
      action: "update",
      session: whatsapp
    });

  try {
    // Log para debug - verificar provider atual
    logger.info({ 
      whatsappId: whatsapp.id, 
      channel: whatsapp.channel, 
      provider: whatsapp.provider 
    }, '🔍 StartWhatsAppSession: Verificando provider');
    
    // Verificar se deve usar WhatsMeow provider
    // Normalizar provider: 'beta' ou null/undefined -> 'baileys'
    const normalizedProvider = (!whatsapp.provider || whatsapp.provider === 'beta' || whatsapp.provider === 'stable') 
      ? 'baileys' 
      : whatsapp.provider.toLowerCase();
    
    const useWhatsMeow = whatsapp.channel === "whatsapp" && normalizedProvider === 'whatsmeow';
    
    logger.info({ 
      whatsappId: whatsapp.id, 
      useWhatsMeow, 
      channel: whatsapp.channel, 
      provider: whatsapp.provider,
      normalizedProvider
    }, '🔍 StartWhatsAppSession: useWhatsMeow = ' + useWhatsMeow);
    
    if (useWhatsMeow) {
      // Para WhatsMeow, usar provider
      const provider = WhatsAppServiceFactory.getProvider(whatsapp);
      
      // Iniciar sessão via provider
      await provider.startSession(whatsapp.id, companyId);
      
      // Configurar listeners de eventos
      const { setupProviderMessageListener } = await import("./setupProviderMessageListener");
      await setupProviderMessageListener(provider, whatsapp.id, companyId);
      
      // Configurar monitoramento (funcionalidades limitadas para WhatsMeow)
      const { setupProviderMonitor } = await import("./setupProviderMonitor");
      await setupProviderMonitor(provider, whatsapp.id, companyId);
      
      // Listener de atualizações de conexão para WhatsMeow
      logger.info({ whatsappId: whatsapp.id, companyId }, '🔧 WhatsMeow: Registrando listener de conexão');
      provider.onConnectionUpdate(whatsapp.id, async (update) => {
        logger.info({ 
          whatsappId: whatsapp.id,
          companyId,
          update,
          updateConnection: update?.connection,
          updateQr: !!update?.qr
        }, '📡 WhatsMeow: Connection update received - DETAILED');
        
        // Atualizar status no banco
        if (update.connection === 'open') {
          logger.info({ whatsappId: whatsapp.id, statusBefore: whatsapp.status }, '✅ WhatsMeow: Updating status to CONNECTED');
          
          // Buscar informações da sessão para obter o número conectado
          try {
            const sessionInfo = await provider.getSessionInfo(whatsapp.id);
            if (sessionInfo?.number) {
              logger.info({ whatsappId: whatsapp.id, number: sessionInfo.number }, '📱 WhatsMeow: Atualizando número do telefone conectado');
              await whatsapp.update({ 
                status: 'CONNECTED',
                number: sessionInfo.number
              });
            } else {
              await whatsapp.update({ status: 'CONNECTED' });
            }
          } catch (error) {
            logger.error({ error, whatsappId: whatsapp.id }, '❌ Erro ao buscar informações da sessão');
            await whatsapp.update({ status: 'CONNECTED' });
          }
          
          await whatsapp.reload(); // Garantir que o status foi salvo
          logger.info({ whatsappId: whatsapp.id, statusAfter: whatsapp.status, number: whatsapp.number }, '✅ WhatsMeow: Status e número atualizados successfully');
        } else if (update.connection === 'close') {
          logger.info({ whatsappId: whatsapp.id }, '❌ WhatsMeow: Updating status to DISCONNECTED');
          await whatsapp.update({ status: 'DISCONNECTED' });
        } else if (update.qr) {
          logger.info({ whatsappId: whatsapp.id }, '📷 WhatsMeow: Updating status to qrcode');
          await whatsapp.update({ status: 'qrcode', qrcode: update.qr });
        } else {
          logger.warn({ whatsappId: whatsapp.id, update }, '⚠️ WhatsMeow: Unknown connection update');
        }
        
        // Emitir evento via Socket.IO
        io.of(String(companyId))
          .emit(`company-${companyId}-whatsappSession`, {
            action: "update",
            session: whatsapp
          });
      });
    } else {
      // Para Baileys e outros canais, usar comportamento original
      const wbot = await initWASocket(whatsapp);
      if (wbot.id) {
        wbotMessageListener(wbot, companyId);
        wbotMonitor(wbot, whatsapp, companyId);
      }
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(err);
  }
};
