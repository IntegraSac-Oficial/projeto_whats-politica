/**
 * Configura listeners de mensagens para providers (WhatsMeow, etc)
 * Converte mensagens do formato do provider para o formato esperado pelo sistema
 */

import { IWhatsAppProvider } from "../WhatsAppService/interfaces/IWhatsAppProvider";
import { convertToWAMessage } from "../WhatsAppService/helpers/messageConverter";
import { handleMessage } from "./wbotMessageListener";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";
import { proto } from "baileys";
import Message from "../../models/Message";

/**
 * Configura listeners de mensagens para um provider
 */
export async function setupProviderMessageListener(
  provider: IWhatsAppProvider,
  whatsappId: number,
  companyId: number
): Promise<void> {
  try {
    // Buscar informações do WhatsApp para o mockWbot
    const Whatsapp = (await import("../../models/Whatsapp")).default;
    const whatsappData = await Whatsapp.findByPk(whatsappId);
    
    // Listener de mensagens recebidas
    provider.onMessage(whatsappId, async (message) => {
      try {
        logger.info({ 
          whatsappId, 
          companyId,
          messageId: message?.key?.id,
          remoteJid: message?.key?.remoteJid,
          fromMe: message?.key?.fromMe,
          hasMessage: !!message?.message
        }, '📥 Received message from provider');

        // Verificar se mensagem está válida
        if (!message || !message.key || !message.key.id) {
          logger.warn({ whatsappId, companyId, message }, 'Invalid message received from provider');
          return;
        }

        // 🔴 IGNORAR mensagens enviadas pelo próprio número (fromMe: true) durante sincronização inicial
        // Essas são mensagens que o usuário enviou, não mensagens recebidas
        if (message.key.fromMe === true) {
          logger.debug({ 
            whatsappId, 
            messageId: message.key.id,
            remoteJid: message.key.remoteJid
          }, '⏭️ Ignoring message from self (fromMe: true)');
          return;
        }

        // Verificar se mensagem já existe
        const messageExists = await Message.count({
          where: { wid: message.key.id, companyId }
        });

        if (messageExists) {
          logger.debug({ whatsappId, messageId: message.key.id }, 'Message already processed, skipping');
          return; // Mensagem já processada
        }

        // Converter mensagem do provider para formato Baileys (proto.IWebMessageInfo)
        const waMessage = convertToWAMessage(message);
        
        logger.info({ 
          whatsappId, 
          messageId: waMessage.key.id,
          fromMe: waMessage.key.fromMe,
          remoteJid: waMessage.key.remoteJid,
          hasConversation: !!waMessage.message?.conversation,
          hasExtendedText: !!waMessage.message?.extendedTextMessage,
          messageType: Object.keys(waMessage.message || {})
        }, '🔄 Converted message to Baileys format - PROCESSING NOW');
        
        const downloadMediaFromWhatsMeow = async (
          msgToDownload: proto.IWebMessageInfo
        ) => {
          try {
            logger.debug(
              { whatsappId, messageId: msgToDownload.key?.id },
              "downloadMediaFromWhatsMeow chamado"
            );

            const axios = (await import("axios")).default;
            const { WHATSMEOW_API_URL, WHATSMEOW_API_KEY } = await import(
              "../../config/whatsmeow"
            );

            const response = await axios.post(
              `${WHATSMEOW_API_URL}/api/v1/sessions/${whatsappId}/download-media`,
              {
                message: msgToDownload.message
              },
              {
                headers: {
                  "X-API-Key": WHATSMEOW_API_KEY
                }
              }
            );

            const BufferModule = await import("buffer");
            return BufferModule.Buffer.from(response.data.data, "base64");
          } catch (error) {
            logger.error(
              { error, whatsappId, messageId: msgToDownload.key?.id },
              "Erro ao baixar mídia via WhatsMeow"
            );
            throw error;
          }
        };

        // Criar um objeto wbot mock para compatibilidade
        // handleMessage precisa do wbot para algumas operações, mas podemos passar um objeto mínimo
        const mockWbot = {
          id: whatsappId,
          whatsappId,
          provider: "whatsmeow",
          user: {
            id: `${whatsappData?.number || whatsappId}@s.whatsapp.net`,
            name: whatsappData?.name || "WhatsMeow"
          },
          ev: {
            on: () => {} // No-op para eventos
          },
          // Adicionar profilePictureUrl como fallback
          profilePictureUrl: async (jid: string) => {
            logger.debug({ jid, whatsappId }, 'profilePictureUrl chamado no mockWbot, retornando default');
            return `${process.env.FRONTEND_URL}/nopicture.png`;
          },
          downloadMediaFromProvider: downloadMediaFromWhatsMeow,
          // Adicionar updateMediaMessage para manter compatibilidade com fluxos existentes
          updateMediaMessage: async (msg: any) => {
            return downloadMediaFromWhatsMeow(msg);
          }
        } as any;
        
        // Processar mensagem usando a função existente handleMessage
        try {
          logger.info({ whatsappId, messageId: message.key.id }, '🔄 Calling handleMessage...');
          await handleMessage(waMessage, mockWbot, companyId);
          logger.info({ whatsappId, messageId: message.key.id }, '✅ Message processed successfully by handleMessage');
        } catch (handleError: any) {
          Sentry.captureException(handleError);
          logger.error({ 
            error: handleError?.message || handleError,
            stack: handleError?.stack,
            whatsappId, 
            companyId,
            messageId: message.key.id,
            remoteJid: message.key.remoteJid
          }, '❌ Error in handleMessage');
          throw handleError; // Re-lançar para o catch externo também logar
        }
      } catch (error: any) {
        Sentry.captureException(error);
        logger.error({ 
          error: error?.message || error,
          stack: error?.stack,
          whatsappId, 
          companyId, 
          messageData: message 
        }, '❌ Error processing provider message (outer catch)');
      }
    });

    logger.info({ whatsappId, companyId }, 'Provider message listener configured');
  } catch (error) {
    Sentry.captureException(error);
    logger.error({ error, whatsappId, companyId }, 'Failed to setup provider message listener');
    throw error;
  }
}

