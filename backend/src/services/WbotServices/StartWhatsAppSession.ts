import { initWASocket } from "../../libs/wbot";
import Whatsapp from "../../models/Whatsapp";
import { wbotMessageListener } from "./wbotMessageListener";
import { getIO } from "../../libs/socket";
import wbotMonitor from "./wbotMonitor";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";
import { WhatsAppServiceFactory } from "../WhatsappService/WhatsAppServiceFactory";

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
    logger.debug({ 
      whatsappId: whatsapp.id, 
      channel: whatsapp.channel, 
      provider: whatsapp.provider 
    }, '🔍 StartWhatsAppSession: Verificando provider');
    
    // Verificar se deve usar provider (WhatsMeow ou Meta)
    // Normalizar provider: 'beta' ou null/undefined -> 'baileys'
    const normalizedProvider = (!whatsapp.provider || whatsapp.provider === 'beta' || whatsapp.provider === 'stable') 
      ? 'baileys' 
      : whatsapp.provider.toLowerCase();
    
    const useProvider = whatsapp.channel === "whatsapp" && 
                       (normalizedProvider === 'whatsmeow' || normalizedProvider === 'meta' || normalizedProvider === 'metaapi' || normalizedProvider === 'cloudapi');
    
    logger.debug({ 
      whatsappId: whatsapp.id, 
      useProvider, 
      channel: whatsapp.channel, 
      provider: whatsapp.provider,
      normalizedProvider
    }, '🔍 StartWhatsAppSession: useProvider = ' + useProvider);
    
    if (useProvider) {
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
      
      // Listener de atualizações de conexão para Provider
      logger.info({ whatsappId: whatsapp.id, companyId, provider: normalizedProvider }, '🔧 Provider: Registrando listener de conexão');
      
      // Função para atualizar status e emitir evento
      const updateStatusAndEmit = async (newStatus: string, qrcode?: string, clearQrcode: boolean = false, phoneNumber?: string) => {
        const updateData: any = { status: newStatus };
        if (clearQrcode) {
          updateData.qrcode = "";
        } else if (qrcode !== undefined) {
          updateData.qrcode = qrcode;
        }
        // Atualizar número do telefone se fornecido
        if (phoneNumber !== undefined && phoneNumber !== "") {
          updateData.number = phoneNumber;
          logger.info({ whatsappId: whatsapp.id, phoneNumber }, `📱 ${normalizedProvider.toUpperCase()}: Updating phone number`);
        }
        await whatsapp.update(updateData);
        await whatsapp.reload();
        
        io.of(String(companyId))
          .emit(`company-${companyId}-whatsappSession`, {
            action: "update",
            session: whatsapp
          });
      };
      
      provider.onConnectionUpdate(whatsapp.id, async (update) => {
        logger.info({ 
          whatsappId: whatsapp.id,
          companyId,
          update,
          updateConnection: update?.connection,
          updateQr: !!update?.qr,
          updateNumber: update?.number
        }, `📡 ${normalizedProvider.toUpperCase()}: Connection update received - DETAILED`);
        
        // Atualizar status no banco
        if (update.connection === 'open') {
          logger.info({ whatsappId: whatsapp.id, statusBefore: whatsapp.status, number: update.number }, `✅ ${normalizedProvider.toUpperCase()}: Updating status to CONNECTED`);
          
          // Obter número do telefone - tentar do evento primeiro, depois via getSessionInfo
          let phoneNumber = update.number;
          
          // Se o número não veio no evento, tentar obter via getSessionInfo
          if (!phoneNumber || phoneNumber === "") {
            try {
              logger.info({ whatsappId: whatsapp.id }, `📱 ${normalizedProvider.toUpperCase()}: Número não veio no evento, buscando via getSessionInfo`);
              const sessionInfo = await provider.getSessionInfo(whatsapp.id);
              if (sessionInfo.number) {
                phoneNumber = sessionInfo.number;
                logger.info({ whatsappId: whatsapp.id, number: phoneNumber }, `📱 ${normalizedProvider.toUpperCase()}: Número obtido via getSessionInfo`);
              }
            } catch (error) {
              logger.warn({ error, whatsappId: whatsapp.id }, `⚠️ ${normalizedProvider.toUpperCase()}: Erro ao obter número via getSessionInfo`);
            }
          }
          
          // Limpar qrcode quando conectar para fechar o modal automaticamente
          // Incluir número do telefone se disponível
          await updateStatusAndEmit('CONNECTED', undefined, true, phoneNumber);
          logger.info({ whatsappId: whatsapp.id, statusAfter: whatsapp.status, number: whatsapp.number }, `✅ ${normalizedProvider.toUpperCase()}: Status updated successfully`);
        } else if (update.connection === 'close') {
          logger.info({ whatsappId: whatsapp.id }, `❌ ${normalizedProvider.toUpperCase()}: Updating status to DISCONNECTED`);
          await updateStatusAndEmit('DISCONNECTED');
        } else if (update.qr) {
          logger.info({ whatsappId: whatsapp.id }, `📷 ${normalizedProvider.toUpperCase()}: Updating status to qrcode`);
          await updateStatusAndEmit('qrcode', update.qr);
        } else if (update.connection === 'connecting') {
          // Manter OPENING se ainda estiver conectando
          logger.debug({ whatsappId: whatsapp.id }, `🔄 ${normalizedProvider.toUpperCase()}: Still connecting, keeping OPENING status`);
        } else {
          logger.warn({ whatsappId: whatsapp.id, update }, `⚠️ ${normalizedProvider.toUpperCase()}: Unknown connection update`);
        }
      });
      
      // Verificação periódica de status como fallback (caso eventos não cheguem)
      const statusCheckInterval = setInterval(async () => {
        try {
          const currentStatus = await provider.getStatus(whatsapp.id);
          const dbWhatsapp = await Whatsapp.findByPk(whatsapp.id);
          
          if (dbWhatsapp && dbWhatsapp.status === 'OPENING') {
            if (currentStatus === 'CONNECTED') {
              logger.info({ whatsappId: whatsapp.id }, `🔄 ${normalizedProvider.toUpperCase()}: Status check fallback - updating to CONNECTED`);
              
              // Tentar obter número via getSessionInfo se ainda não tiver
              let phoneNumber: string | undefined = undefined;
              if (!dbWhatsapp.number || dbWhatsapp.number === "") {
                try {
                  const sessionInfo = await provider.getSessionInfo(whatsapp.id);
                  if (sessionInfo.number) {
                    phoneNumber = sessionInfo.number;
                    logger.info({ whatsappId: whatsapp.id, number: phoneNumber }, `📱 ${normalizedProvider.toUpperCase()}: Número obtido via getSessionInfo no fallback`);
                  }
                } catch (error) {
                  logger.warn({ error, whatsappId: whatsapp.id }, `⚠️ ${normalizedProvider.toUpperCase()}: Erro ao obter número no fallback`);
                }
              }
              
              // Limpar qrcode quando conectar para fechar o modal automaticamente
              await updateStatusAndEmit('CONNECTED', undefined, true, phoneNumber);
              clearInterval(statusCheckInterval);
            } else if (currentStatus === 'DISCONNECTED' || currentStatus === 'PENDING') {
              logger.info({ whatsappId: whatsapp.id }, `🔄 ${normalizedProvider.toUpperCase()}: Status check fallback - updating to DISCONNECTED`);
              await updateStatusAndEmit('DISCONNECTED');
              clearInterval(statusCheckInterval);
            } else if (currentStatus === 'qrcode') {
              logger.info({ whatsappId: whatsapp.id }, `🔄 ${normalizedProvider.toUpperCase()}: Status check fallback - updating to qrcode`);
              await updateStatusAndEmit('qrcode');
            }
          } else if (dbWhatsapp && dbWhatsapp.status !== 'OPENING') {
            // Se já mudou de status, parar verificação
            clearInterval(statusCheckInterval);
          }
        } catch (error) {
          logger.error({ error, whatsappId: whatsapp.id }, 'Erro ao verificar status no fallback');
        }
      }, 5000); // Verificar a cada 5 segundos
      
      // Limpar intervalo após 2 minutos (timeout de conexão)
      setTimeout(() => {
        clearInterval(statusCheckInterval);
      }, 120000);
    } else {
      // Para Baileys e outros canais, usar comportamento original
      const wbot = await initWASocket(whatsapp);
      if (wbot && wbot.id) {
        // Aguardar conexão estar realmente aberta antes de configurar listeners
        // O initWASocket resolve quando connection === "open"
        wbotMessageListener(wbot, companyId);
        wbotMonitor(wbot, whatsapp, companyId);
      }
    }
  } catch (err) {
    Sentry.captureException(err);
    logger.error(err);
  }
};
