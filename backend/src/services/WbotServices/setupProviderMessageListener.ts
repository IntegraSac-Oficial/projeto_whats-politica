/**
 * Configura listeners de mensagens para providers (WhatsMeow, etc)
 * Converte mensagens do formato do provider para o formato esperado pelo sistema
 */

import { IWhatsAppProvider } from "../WhatsappService/interfaces/IWhatsAppProvider";
import { convertToWAMessage } from "../WhatsappService/helpers/messageConverter";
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

        // Ignorar mensagens de broadcast/newsletter/status
        // NOTA: Status enviados pelo celular NÃO geram eventos no provider
        // Respostas a status têm remoteJid do cliente e são processadas normalmente
        const remoteJid = message.key.remoteJid || "";
        if (
          remoteJid === "status@broadcast" ||
          remoteJid.endsWith("@newsletter") ||
          remoteJid.endsWith("@broadcast")
        ) {
          logger.debug({ 
            whatsappId, 
            messageId: message.key.id,
            remoteJid
          }, '⏭️ Ignoring broadcast/newsletter/status message');
          return;
        }

        // ✅ PROCESSAR mensagens fromMe: true (enviadas pelo celular)
        // Mensagens enviadas pelo sistema já são salvas em SendWhatsAppMessage,
        // mas mensagens enviadas pelo celular precisam ser processadas aqui
        // O handleMessage e a verificação de messageExists já lidam com duplicatas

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
        (waMessage as any)._fromQueue = true;
        
        // Verificar se há contextInfo na mensagem (importante para respostas a status)
        let hasContextInfo = false;
        let contextInfoStanzaId = null;
        let contextInfoParticipant = null;
        let contextInfoRemoteJid = null;
        const messageContent = waMessage.message ? Object.values(waMessage.message)[0] : null;
        if (messageContent && typeof messageContent === 'object' && (messageContent as any).contextInfo) {
          hasContextInfo = true;
          const contextInfo = (messageContent as any).contextInfo;
          contextInfoStanzaId = contextInfo?.stanzaId || null;
          contextInfoParticipant = contextInfo?.participant || null;
          // WhatsMeow usa "remoteJID" (maiúsculo), Baileys usa "remoteJid" (camelCase)
          contextInfoRemoteJid = contextInfo?.remoteJid || contextInfo?.remoteJID || null;
        }
        
        // Verificar se é resposta a status de múltiplas formas
        const isStatusReply = contextInfoStanzaId && (
          contextInfoParticipant === "status@broadcast" || 
          contextInfoRemoteJid === "status@broadcast" ||
          (contextInfoParticipant && contextInfoParticipant.includes("status")) ||
          (contextInfoRemoteJid && contextInfoRemoteJid.includes("status"))
        );
        
        logger.info({ 
          whatsappId, 
          messageId: waMessage.key.id,
          fromMe: waMessage.key.fromMe,
          remoteJid: waMessage.key.remoteJid,
          hasConversation: !!waMessage.message?.conversation,
          hasExtendedText: !!waMessage.message?.extendedTextMessage,
          messageType: Object.keys(waMessage.message || {}),
          hasContextInfo,
          contextInfoStanzaId,
          contextInfoParticipant,
          contextInfoRemoteJid,
          isStatusReply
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
          },
          // Implementar groupMetadata para buscar metadados de grupos via API WhatsMeow
          groupMetadata: async (jid: string) => {
            try {
              logger.debug({ jid, whatsappId }, 'groupMetadata chamado no mockWbot, buscando via API');
              const axios = (await import("axios")).default;
              const { WHATSMEOW_API_URL, WHATSMEOW_API_KEY } = await import(
                "../../config/whatsmeow"
              );

              const response = await axios.get(
                `${WHATSMEOW_API_URL}/api/v1/sessions/${whatsappId}/group-metadata`,
                {
                  params: { jid },
                  headers: {
                    "X-API-Key": WHATSMEOW_API_KEY
                  },
                  timeout: 30000 // 30 segundos
                }
              );

              // Converter resposta para formato Baileys GroupMetadata
              const metadata = response.data;
              return {
                id: metadata.id,
                subject: metadata.subject || metadata.name || jid.split("@")[0],
                size: metadata.size || (metadata.participants?.length || 0),
                participants: metadata.participants || [],
                creation: metadata.creation || 0,
                owner: metadata.owner || "",
                desc: metadata.desc || metadata.description || "",
                restrict: metadata.restrict || false,
                announce: metadata.announce || false
              };
            } catch (error: any) {
              logger.error(
                { error: error?.message || error, jid, whatsappId },
                "Erro ao buscar metadados de grupo via WhatsMeow API"
              );
              // Retornar metadados mínimos em caso de erro
              return {
                id: jid,
                subject: jid.split("@")[0],
                size: 0,
                participants: [],
                creation: 0,
                owner: "",
                desc: "",
                restrict: false,
                announce: false
              };
            }
          }
        } as any;
        
        // Para grupos, verificar se a foto precisa ser atualizada (com cache inteligente)
        const isGroup = message.key.remoteJid?.endsWith("@g.us");
        const hasGetContactPicture = !!provider.getContactPicture;
        
        logger.info({ 
          whatsappId, 
          companyId,
          remoteJid: message.key.remoteJid,
          messageId: message.key.id,
          isGroup,
          hasGetContactPicture,
          providerType: provider.constructor?.name,
          providerHasGetContactPicture: typeof provider.getContactPicture === 'function',
          willCheckPicture: isGroup && typeof provider.getContactPicture === 'function'
        }, '🔍 Verificando se deve buscar foto do grupo');
        
        if (isGroup && typeof provider.getContactPicture === 'function') {
          // Para grupos, SEMPRE verificar foto quando mensagens são recebidas
          // (fotos podem ser atualizadas a qualquer momento)
          logger.info({ 
            whatsappId, 
            companyId,
            groupId: message.key.remoteJid,
            messageId: message.key.id
          }, '🔄 Mensagem de grupo recebida - verificando foto do grupo');
          
          // Buscar foto do grupo em background (não bloquear processamento da mensagem)
          setImmediate(async () => {
            try {
              logger.info({ 
                whatsappId, 
                companyId,
                groupId: message.key.remoteJid,
                messageId: message.key.id
              }, '🚀 Iniciando busca de foto do grupo em background (setImmediate)');
              
              const Contact = (await import("../../models/Contact")).default;
              const GetProfilePicUrl = (await import("./GetProfilePicUrl")).default;
              const CreateOrUpdateContactService = (await import("../ContactServices/CreateOrUpdateContactService")).default;
              
              const existingGroup = await Contact.findOne({
                where: { remoteJid: message.key.remoteJid, companyId, isGroup: true }
              });
              
              // Extrair número do grupo: remover @g.us e usar o que sobrar
              // Para grupos, o número é a parte antes do @g.us
              let number = message.key.remoteJid.replace("@g.us", "").replace(/\D/g, "");
              
              // Se ainda estiver vazio, tentar extrair de outra forma
              if (!number || number === "") {
                const beforeAt = message.key.remoteJid.split("@")[0];
                number = beforeAt || message.key.remoteJid.replace(/[^0-9]/g, "");
              }
              
              // Garantir que number não seja vazio
              if (!number || number === "") {
                logger.error({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid
                }, '❌ Não foi possível extrair número do JID do grupo, abortando busca de foto');
                return;
              }
              
              logger.info({ 
                whatsappId, 
                companyId,
                groupId: message.key.remoteJid,
                number,
                hasExistingGroup: !!existingGroup,
                currentPicUrl: existingGroup?.profilePicUrl,
                existingGroupId: existingGroup?.id,
                existingGroupName: existingGroup?.name
              }, '🔍 Iniciando busca de foto do grupo');
              
              // Limpar lastProfilePictureAttempt antes de tentar buscar (para grupos, sempre tentar)
              if (existingGroup && existingGroup.lastProfilePictureAttempt) {
                try {
                  await existingGroup.update({ lastProfilePictureAttempt: null });
                  logger.debug({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid
                  }, '🧹 Limpando lastProfilePictureAttempt para tentar buscar foto novamente');
                } catch (clearError) {
                  logger.debug({ 
                    error: clearError,
                    groupId: message.key.remoteJid
                  }, '⚠️ Erro ao limpar lastProfilePictureAttempt (não crítico)');
                }
              }
              
              const groupContact = existingGroup || { 
                remoteJid: message.key.remoteJid,
                isGroup: true
              } as any;
              
              logger.info({ 
                whatsappId, 
                companyId,
                groupId: message.key.remoteJid,
                number,
                remoteJid: groupContact.remoteJid,
                hasGroupContact: !!groupContact,
                groupContactIsGroup: groupContact?.isGroup
              }, '📞 Buscando foto do grupo via WhatsMeow API diretamente');
              
              let profilePicUrl: string;
              try {
                // Usar o provider diretamente em vez de GetProfilePicUrl (que usa GetDefaultWhatsApp)
                // Já temos o whatsappId disponível
                const { WhatsMeowProvider } = await import("../WhatsappService/providers/WhatsMeowProvider");
                const provider = new WhatsMeowProvider();
                
                logger.info({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  jid: groupContact.remoteJid
                }, '🔍 Chamando provider.getContactPicture diretamente');
                
                const pictureInfo = await provider.getContactPicture(whatsappId, groupContact.remoteJid);
                
                logger.info({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  exists: pictureInfo?.exists,
                  hasUrl: !!pictureInfo?.url,
                  urlPreview: pictureInfo?.url ? pictureInfo.url.substring(0, 50) + "..." : "N/A"
                }, '📥 Resposta de getContactPicture recebida');
                
                if (pictureInfo && pictureInfo.exists && pictureInfo.url) {
                  profilePicUrl = pictureInfo.url;
                  logger.info({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    profilePicUrl: profilePicUrl.substring(0, 50) + "..."
                  }, '✅ Foto de perfil obtida via WhatsMeow');
                } else {
                  // Se foto não foi encontrada, usar foto atual do grupo (se existir) ou nopicture
                  profilePicUrl = existingGroup?.profilePicUrl || `${process.env.FRONTEND_URL}/nopicture.png`;
                  logger.debug({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    hasExistingPic: !!existingGroup?.profilePicUrl,
                    usingExisting: !!existingGroup?.profilePicUrl
                  }, '⚠️ Foto de perfil não encontrada via WhatsMeow - mantendo foto atual se existir');
                  
                  // Se não encontrou foto e já tem uma foto válida, NÃO atualizar
                  if (existingGroup?.profilePicUrl && !existingGroup.profilePicUrl.includes("nopicture")) {
                    logger.info({ 
                      whatsappId, 
                      companyId,
                      groupId: message.key.remoteJid
                    }, '⏭️ Mantendo foto atual do grupo (nova busca não encontrou foto)');
                    // Não atualizar - manter foto atual
                    return; // Sair sem atualizar
                  }
                }
              } catch (getPicError: any) {
                logger.error({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  error: getPicError?.message || getPicError,
                  stack: getPicError?.stack
                }, '❌ Erro ao buscar foto do grupo via WhatsMeow');
                
                // Se erro na busca mas já tem foto válida, manter a atual
                profilePicUrl = existingGroup?.profilePicUrl || `${process.env.FRONTEND_URL}/nopicture.png`;
                
                // Se já tem foto válida, não atualizar
                if (existingGroup?.profilePicUrl && !existingGroup.profilePicUrl.includes("nopicture")) {
                  logger.info({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid
                  }, '⏭️ Mantendo foto atual do grupo (erro na busca mas já tem foto válida)');
                  // Não atualizar - manter foto atual
                  return; // Sair sem atualizar
                }
              }
              
              logger.info({ 
                whatsappId, 
                companyId,
                groupId: message.key.remoteJid,
                profilePicUrl,
                hasUrl: !!profilePicUrl,
                isNopicture: profilePicUrl?.includes("nopicture")
              }, '📸 Resultado da busca de foto do grupo');
              
              // Para grupos, fazer download imediatamente se a URL for válida
              let finalProfilePicUrl = profilePicUrl;
              
              if (profilePicUrl && !profilePicUrl.includes("nopicture") && !profilePicUrl.includes("public/company")) {
                try {
                  logger.info({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    url: profilePicUrl.substring(0, 100) + "..."
                  }, '⬇️ Fazendo download da foto do grupo para salvar localmente');
                  
                  const path = (await import("path")).default;
                  const fs = (await import("fs")).default;
                  const axios = (await import("axios")).default;
                  
                  const getPublicFolder = () => path.resolve(__dirname, "..", "..", "..", "public");
                  const contactFolder = path.resolve(getPublicFolder(), `company${companyId}`, "contacts");
                  
                  // Criar pasta se não existir
                  if (!fs.existsSync(contactFolder)) {
                    fs.mkdirSync(contactFolder, { recursive: true });
                    fs.chmodSync(contactFolder, 0o777);
                  }
                  
                  // Fazer download da imagem
                  const filename = `group_${existingGroup?.id || number}_${Date.now()}.jpeg`;
                  const response = await axios.get(profilePicUrl, { responseType: "arraybuffer" });
                  const filePath = path.join(contactFolder, filename);
                  fs.writeFileSync(filePath, response.data);
                  
                  // Usar URL local em vez da URL do WhatsApp (que pode expirar)
                  finalProfilePicUrl = `${process.env.FRONTEND_URL}/public/company${companyId}/contacts/${filename}`;
                  
                  logger.info({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    filename,
                    localUrl: finalProfilePicUrl
                  }, '✅ Foto do grupo baixada e salva localmente');
                } catch (downloadError: any) {
                  logger.warn({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    error: downloadError?.message || downloadError
                  }, '⚠️ Erro ao fazer download da foto do grupo, usando URL original');
                  // Continuar com a URL original se o download falhar
                }
              }
              
              // Atualizar grupo com nova foto (sempre, mesmo se for nopicture, para garantir sincronização)
              if (finalProfilePicUrl) {
                const oldPicUrl = existingGroup?.profilePicUrl;
                const isDifferent = oldPicUrl !== finalProfilePicUrl;
                
                logger.info({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  oldPicUrl,
                  newPicUrl: finalProfilePicUrl,
                  isDifferent
                }, '🔄 Atualizando foto do grupo no banco de dados');
                
                // Validar number antes de chamar CreateOrUpdateContactService
                if (!number || number === "") {
                  logger.error({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid
                  }, '❌ Number está vazio, não é possível atualizar contato do grupo');
                  return;
                }
                
                logger.info({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  number,
                  name: existingGroup?.name || number,
                  profilePicUrl: finalProfilePicUrl
                }, '💾 Chamando CreateOrUpdateContactService para atualizar grupo');
                
                try {
                  const updatedContact = await CreateOrUpdateContactService({
                    name: existingGroup?.name || number,
                    number,
                    isGroup: true,
                    companyId,
                    remoteJid: message.key.remoteJid,
                    profilePicUrl: finalProfilePicUrl,
                    whatsappId
                  });
                  
                  logger.info({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    contactId: updatedContact?.id,
                    profilePicUrl: finalProfilePicUrl,
                    savedProfilePicUrl: updatedContact?.profilePicUrl
                  }, '💾 CreateOrUpdateContactService concluído');
                  
                  if (isDifferent && !finalProfilePicUrl.includes("nopicture")) {
                    logger.info({ 
                      whatsappId, 
                      companyId,
                      groupId: message.key.remoteJid,
                      profilePicUrl: finalProfilePicUrl,
                      contactId: updatedContact?.id
                    }, '✅ Foto do grupo atualizada com sucesso após receber mensagem');
                  } else if (finalProfilePicUrl.includes("nopicture")) {
                    logger.debug({ 
                      whatsappId, 
                      companyId,
                      groupId: message.key.remoteJid
                    }, 'ℹ️ Foto do grupo não disponível (retornou nopicture)');
                  } else {
                    logger.debug({ 
                      whatsappId, 
                      companyId,
                      groupId: message.key.remoteJid,
                      oldPicUrl,
                      newPicUrl: finalProfilePicUrl
                    }, 'ℹ️ Foto do grupo não mudou');
                  }
                } catch (updateError: any) {
                  logger.error({ 
                    whatsappId, 
                    companyId,
                    groupId: message.key.remoteJid,
                    error: updateError?.message || updateError,
                    stack: updateError?.stack,
                    number,
                    profilePicUrl: finalProfilePicUrl
                  }, '❌ Erro ao chamar CreateOrUpdateContactService para atualizar foto do grupo');
                }
              } else {
                logger.warn({ 
                  whatsappId, 
                  companyId,
                  groupId: message.key.remoteJid,
                  finalProfilePicUrl
                }, '⚠️ GetProfilePicUrl retornou URL vazia para o grupo');
              }
            } catch (picError: any) {
              logger.error({ 
                whatsappId, 
                companyId,
                groupId: message.key.remoteJid,
                messageId: message.key.id,
                error: picError?.message || picError,
                errorName: picError?.name,
                stack: picError?.stack,
                errorString: String(picError)
              }, '❌ Erro ao verificar/atualizar foto do grupo');
            }
          });
        } else {
          logger.debug({ 
            whatsappId, 
            companyId,
            remoteJid: message.key.remoteJid,
            isGroup,
            hasGetContactPicture
          }, '⏭️ Pulando verificação de foto (não é grupo ou provider não tem getContactPicture)');
        }
        
        // Processar mensagem usando a função existente handleMessage
        try {
          logger.info({ 
            whatsappId, 
            messageId: message.key.id,
            remoteJid: message.key.remoteJid,
            fromMe: message.key.fromMe,
            isGroup: message.key.remoteJid?.endsWith("@g.us"),
            hasMessage: !!waMessage.message,
            messageKeys: Object.keys(waMessage.message || {})
          }, '🔄 Calling handleMessage...');
          
          await handleMessage(waMessage, mockWbot, companyId);
          
          logger.info({ 
            whatsappId, 
            messageId: message.key.id,
            remoteJid: message.key.remoteJid
          }, '✅ Message processed successfully by handleMessage');
        } catch (handleError: any) {
          Sentry.captureException(handleError);
          logger.error({ 
            error: handleError?.message || handleError,
            stack: handleError?.stack,
            errorName: handleError?.name,
            errorCode: handleError?.code,
            whatsappId, 
            companyId,
            messageId: message.key.id,
            remoteJid: message.key.remoteJid,
            fromMe: message.key.fromMe,
            isGroup: message.key.remoteJid?.endsWith("@g.us"),
            waMessageKeys: Object.keys(waMessage?.key || {}),
            waMessageHasMessage: !!waMessage?.message
          }, '❌ Error in handleMessage - DETAILED');
          throw handleError; // Re-lançar para o catch externo também logar
        }
      } catch (error: any) {
        Sentry.captureException(error);
        logger.error({ 
          error: error?.message || error,
          stack: error?.stack,
          whatsappId, 
          companyId, 
          messageId: message?.key?.id,
          remoteJid: message?.key?.remoteJid,
          fromMe: message?.key?.fromMe,
          isGroup: message?.key?.remoteJid?.endsWith("@g.us"),
          errorName: error?.name,
          errorCode: error?.code,
          errorType: typeof error
        }, '❌ Error processing provider message (outer catch)');
        
        // Se for erro em grupo, logar informações adicionais para debug
        if (message?.key?.remoteJid?.endsWith("@g.us")) {
          logger.error({ 
            whatsappId, 
            companyId,
            messageId: message?.key?.id,
            remoteJid: message?.key?.remoteJid,
            participant: message?.key?.participant,
            hasMessage: !!message?.message,
            messageKeys: message?.message ? Object.keys(message.message) : []
          }, '❌ Erro específico ao processar mensagem de grupo');
        }
      }
    });

    // Listener para evento PushName (atualização de perfil)
    // Verificar se o provider tem suporte para eventos pushname
    if ('eventEmitter' in provider && (provider as any).eventEmitter) {
      const eventEmitter = (provider as any).eventEmitter;
      
      eventEmitter.on(`pushname:${whatsappId}`, async (pushNameData: { jid: string; pushName: string; setAt?: number }) => {
        try {
          logger.info({ 
            whatsappId, 
            companyId,
            jid: pushNameData.jid,
            pushName: pushNameData.pushName
          }, '📸 PushName event received - updating contact profile');
          
          // Buscar foto de perfil usando o endpoint do WhatsMeow
          if (provider.getContactPicture) {
            // IMPORTANTE: Se for @lid, não podemos buscar foto diretamente
            // Precisamos resolver para o JID real (@s.whatsapp.net) primeiro
            let jidForPicture = pushNameData.jid;
            const isLid = pushNameData.jid?.endsWith("@lid");
            
            if (isLid) {
              // Tentar encontrar o contato existente que pode ter o número real salvo
              const Contact = (await import("../../models/Contact")).default;
              const existingContact = await Contact.findOne({
                where: { 
                  remoteJid: pushNameData.jid, 
                  companyId 
                }
              });
              
              if (existingContact?.number && existingContact.number.length >= 8) {
                // Usar o número real do contato para buscar foto
                jidForPicture = `${existingContact.number}@s.whatsapp.net`;
                logger.info({ 
                  whatsappId, 
                  originalJid: pushNameData.jid,
                  resolvedJid: jidForPicture,
                  contactNumber: existingContact.number
                }, '🔄 LID detectado em PushName - usando número real para buscar foto');
              } else {
                // Se não temos o número real, não podemos buscar foto
                logger.debug({ 
                  whatsappId, 
                  jid: pushNameData.jid,
                  hasExistingContact: !!existingContact,
                  existingNumber: existingContact?.number
                }, '⏭️ LID sem número real salvo - pulando busca de foto');
                return;
              }
            }
            
            const pictureInfo = await provider.getContactPicture(whatsappId, jidForPicture);
            
            if (pictureInfo && pictureInfo.exists && pictureInfo.url) {
              logger.info({ 
                whatsappId, 
                jid: pushNameData.jid,
                url: pictureInfo.url 
              }, '✅ Foto de perfil obtida via PushName event');
              
              // Atualizar contato com a foto
              const CreateOrUpdateContactService = (await import("../ContactServices/CreateOrUpdateContactService")).default;
              
              // Extrair número do JID - tratar @lid e outros casos
              let number = pushNameData.jid.replace(/@.*$/, '').replace(/\D/g, '');
              
              // Se number ficou vazio (ex: @lid), usar parte do JID como fallback
              if (!number || number === '') {
                // Para @lid, usar a parte numérica antes do @lid
                const lidMatch = pushNameData.jid.match(/^(\d+)@lid$/);
                if (lidMatch) {
                  number = lidMatch[1];
                } else {
                  // Para outros casos, usar o que vier antes do @
                  const beforeAt = pushNameData.jid.split('@')[0];
                  number = beforeAt.replace(/\D/g, '') || pushNameData.jid.replace(/[^0-9]/g, '').substring(0, 15);
                }
              }
              
              // Garantir que number não seja vazio
              if (!number || number === '') {
                logger.warn({ 
                  whatsappId, 
                  companyId,
                  jid: pushNameData.jid
                }, '⚠️ Não foi possível extrair número do JID, pulando atualização');
                return;
              }
              
              await CreateOrUpdateContactService({
                name: pushNameData.pushName || number,
                number,
                profilePicUrl: pictureInfo.url,
                isGroup: pushNameData.jid.includes('@g.us'),
                companyId,
                remoteJid: pushNameData.jid,
                whatsappId
              });
              
              logger.info({ 
                whatsappId, 
                jid: pushNameData.jid,
                number 
              }, '✅ Contato atualizado com foto de perfil');
            } else {
              logger.debug({ 
                whatsappId, 
                jid: pushNameData.jid 
              }, 'Foto de perfil não encontrada para contato');
            }
          }
        } catch (error: any) {
          Sentry.captureException(error);
          logger.error({ 
            error: error?.message || error,
            stack: error?.stack,
            whatsappId, 
            companyId,
            jid: pushNameData?.jid
          }, '❌ Error processing PushName event');
        }
      });
      
      logger.info({ whatsappId, companyId }, 'PushName event listener configured');
      
      // Listener para eventos de groups.update (atualização de informações do grupo, incluindo foto)
      eventEmitter.on(`groups.update:${whatsappId}`, async (groupsUpdate: any[]) => {
        try {
          logger.info({ 
            whatsappId, 
            companyId,
            groupsCount: groupsUpdate?.length || 0
          }, '👥 groups.update event received - updating group information');
          
          if (!Array.isArray(groupsUpdate) || groupsUpdate.length === 0) {
            logger.warn({ whatsappId, companyId }, 'groups.update event received with empty or invalid data');
            return;
          }
          
          const CreateOrUpdateContactService = (await import("../ContactServices/CreateOrUpdateContactService")).default;
          const GetProfilePicUrl = (await import("./GetProfilePicUrl")).default;
          
          // Processar cada grupo atualizado
          for (const group of groupsUpdate) {
            if (!group?.id) {
              logger.warn({ whatsappId, companyId, group }, 'groups.update event received with invalid group data');
              continue;
            }
            
            const number = group.id.replace(/\D/g, "");
            const nameGroup = group.subject || group.name || number;
            
            // Buscar foto de perfil do grupo usando GetProfilePicUrl
            let profilePicUrl: string = "";
            try {
              // GetProfilePicUrl agora suporta grupos com WhatsMeow
              const tempContact = { 
                remoteJid: group.id,
                isGroup: true
              } as any;
              
              profilePicUrl = await GetProfilePicUrl(number, companyId, tempContact);
              
              // Se obteve URL do WhatsApp (não nopicture), fazer download imediatamente
              // pois URLs do WhatsApp expiram rapidamente
              if (profilePicUrl && 
                  !profilePicUrl.includes("nopicture") && 
                  !profilePicUrl.startsWith(process.env.FRONTEND_URL || "")) {
                try {
                  const path = (await import("path")).default;
                  const fs = (await import("fs")).default;
                  const axios = (await import("axios")).default;
                  
                  // Buscar contato existente para obter ID
                  const Contact = (await import("../../models/Contact")).default;
                  const existingContact = await Contact.findOne({
                    where: { remoteJid: group.id, companyId }
                  });
                  
                  if (existingContact) {
                    const getPublicFolder = () => 
                      path.resolve(__dirname, "..", "..", "..", "public");
                    const contactFolder = path.resolve(
                      getPublicFolder(),
                      `company${companyId}`,
                      "contacts"
                    );
                    
                    // Criar pasta se não existir
                    if (!fs.existsSync(contactFolder)) {
                      fs.mkdirSync(contactFolder, { recursive: true });
                      fs.chmodSync(contactFolder, 0o777);
                    }
                    
                    const filename = `${existingContact.id}${Date.now()}.jpeg`;
                    
                    // Fazer download imediatamente
                    const response = await axios.get(profilePicUrl, { responseType: "arraybuffer" });
                    fs.writeFileSync(path.join(contactFolder, filename), response.data);
                    
                    // Usar URL local
                    profilePicUrl = `${process.env.FRONTEND_URL}/public/company${companyId}/contacts/${filename}`;
                    
                    logger.info({ 
                      whatsappId, 
                      companyId,
                      groupId: group.id,
                      filename,
                      localUrl: profilePicUrl
                    }, '✅ Foto de perfil do grupo baixada e salva localmente via groups.update');
                  }
                } catch (downloadError: any) {
                  logger.warn({ 
                    whatsappId, 
                    companyId,
                    groupId: group.id,
                    error: downloadError?.message || downloadError
                  }, '⚠️ Erro ao baixar foto de perfil do grupo, usando URL do WhatsApp (pode expirar)');
                  // Continuar com URL do WhatsApp mesmo (pode expirar)
                }
              }
              
              logger.info({ 
                whatsappId, 
                companyId,
                groupId: group.id,
                profilePicUrl 
              }, '✅ Foto de perfil do grupo obtida via groups.update');
            } catch (e: any) {
              Sentry.captureException(e);
              logger.warn({ 
                whatsappId, 
                companyId,
                groupId: group.id,
                error: e?.message || e
              }, '⚠️ Erro ao buscar foto de perfil do grupo, usando padrão');
              profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
            }
            
            // Atualizar contato do grupo
            await CreateOrUpdateContactService({
              name: nameGroup,
              number,
              isGroup: true,
              companyId,
              remoteJid: group.id,
              profilePicUrl,
              whatsappId
            });
            
            logger.info({ 
              whatsappId, 
              companyId,
              groupId: group.id,
              name: nameGroup
            }, '✅ Grupo atualizado com sucesso via groups.update');
          }
        } catch (error: any) {
          Sentry.captureException(error);
          logger.error({ 
            error: error?.message || error,
            stack: error?.stack,
            whatsappId, 
            companyId
          }, '❌ Error processing groups.update event');
        }
      });
      
      logger.info({ whatsappId, companyId }, 'groups.update event listener configured');
      
      // Listener para eventos de Receipt (confirmações de entrega/leitura)
      eventEmitter.on(`receipt:${whatsappId}`, async (receiptData: { 
        messageId: string; 
        remoteJid: string; 
        ack: number; 
        receiptType: string; 
        timestamp?: number 
      }) => {
        try {
          // Validar se messageId não está vazio antes de processar
          const messageIdTrimmed = receiptData.messageId?.trim() || "";
          if (!messageIdTrimmed) {
            logger.warn({ 
              whatsappId, 
              companyId,
              remoteJid: receiptData.remoteJid,
              ack: receiptData.ack,
              receiptType: receiptData.receiptType,
              originalMessageId: receiptData.messageId
            }, '⚠️ Ignorando Receipt com messageId vazio - não é possível atualizar mensagem');
            return;
          }
          
          logger.info({ 
            whatsappId, 
            companyId,
            messageId: messageIdTrimmed,
            messageIdLength: messageIdTrimmed.length,
            ack: receiptData.ack,
            receiptType: receiptData.receiptType,
            remoteJid: receiptData.remoteJid,
            remoteJidType: typeof receiptData.remoteJid,
            remoteJidEndsWithGus: receiptData.remoteJid?.endsWith("@g.us"),
            remoteJidEndsWithLid: receiptData.remoteJid?.endsWith("@lid")
          }, '✅ Receipt event received - updating message ack - BUSCANDO MENSAGEM');
          
          // Buscar mensagem diretamente no banco para atualizar
          const Message = (await import("../../models/Message")).default;
          const io = (await import("../../libs/socket")).getIO();
          const { Op } = require("sequelize");
          
          // Função auxiliar para buscar mensagem com retry
          // messageIdTrimmed já foi validado acima, então não precisa validar novamente aqui
          const findMessageWithRetry = async (maxRetries = 8, delayMs = 1500): Promise<any> => {
            // Usar messageIdTrimmed já validado do escopo externo
            const remoteJid = receiptData.remoteJid || "";
            const remoteIsLid = remoteJid.includes("@lid");
            const isGroup =
              receiptData.remoteJid?.endsWith("@g.us") ||
              receiptData.remoteJid?.includes("@lid");
            
            // Ajustar retries e delay baseado no tipo (grupos precisam de mais tempo)
            const finalMaxRetries = isGroup ? 10 : maxRetries;
            const finalDelayMs = isGroup ? 2000 : delayMs;
            
            for (let attempt = 0; attempt < finalMaxRetries; attempt++) {
              if (attempt > 0) {
                logger.debug({ 
                  whatsappId, 
                  messageId: messageIdTrimmed,
                  attempt,
                  maxRetries: finalMaxRetries,
                  delay: finalDelayMs * attempt
                }, `🔄 Retrying message search (attempt ${attempt + 1}/${finalMaxRetries})`);
                await new Promise(resolve => setTimeout(resolve, finalDelayMs * attempt));
              }
              
              // Log para debug: buscar todas as mensagens recentes deste remoteJid
              // Aumentar limite para grupos e buscar também mensagens não fromMe (caso seja grupo)
              const remoteFilter = remoteIsLid
                ? {}
                : { remoteJid: receiptData.remoteJid };

              // Aumentar limite de busca para mensagens antigas (receipts podem chegar muito depois)
              const searchLimit = isGroup ? 100 : 50;
              
              const recentMessages = await Message.findAll({
                where: {
                  ...remoteFilter,
                  companyId: companyId,
                  // Para grupos, buscar tanto fromMe quanto não fromMe
                  ...(isGroup ? {} : { fromMe: true })
                },
                order: [["createdAt", "DESC"]],
                limit: searchLimit,
                attributes: ["id", "wid", "ack", "body", "createdAt", "fromMe", "remoteJid"]
              });
              
              // Verificar se o messageId está na lista de wids recentes (com diferentes comparações)
              const exactMatch = recentMessages.find(m => m.wid === messageIdTrimmed);
              const trimmedMatch = recentMessages.find(m => m.wid?.trim() === messageIdTrimmed);
              const caseInsensitiveMatch = recentMessages.find(m => 
                m.wid?.toLowerCase() === messageIdTrimmed?.toLowerCase()
              );
              
              const matchingMessage = exactMatch || trimmedMatch || caseInsensitiveMatch;
              
              logger.info({ 
                whatsappId, 
                attempt: attempt + 1,
                receiptMessageId: messageIdTrimmed,
                receiptMessageIdTrimmed: messageIdTrimmed,
                receiptMessageIdType: typeof messageIdTrimmed,
                remoteJid: receiptData.remoteJid,
                recentMessagesCount: recentMessages.length,
                recentWids: recentMessages.map(m => m.wid),
                foundExactMatch: !!exactMatch,
                foundTrimmedMatch: !!trimmedMatch,
                foundCaseInsensitiveMatch: !!caseInsensitiveMatch,
                foundMatching: !!matchingMessage,
                matchingMessageId: matchingMessage?.id,
                matchingMessageWid: matchingMessage?.wid,
                matchingMessageAck: matchingMessage?.ack
              }, '🔍 Debug: Comparing receipt messageId with saved wids');
              
              // Tentar encontrar a mensagem pelo wid (messageId do WhatsApp)
              // Primeiro tentar buscar exatamente pelo messageId
              // Para grupos, não filtrar por fromMe inicialmente (pode ser mensagem de grupo)
              
              // Busca 1: Busca exata por wid (usar messageIdTrimmed validado)
              let messageToUpdate = await Message.findOne({
                where: {
                  [Op.or]: [
                    { wid: messageIdTrimmed },
                    { wid: receiptData.messageId } // Fallback caso messageIdTrimmed seja diferente
                  ],
                  companyId: companyId,
                  ...remoteFilter,
                  // Para grupos, buscar tanto fromMe quanto não fromMe (receipts podem vir para mensagens de grupo)
                  ...(isGroup ? {} : { fromMe: true }) // Receipts são sempre de mensagens enviadas por nós em chats individuais
                },
                include: [
                  "contact",
                  {
                    model: (await import("../../models/Ticket")).default,
                    as: "ticket",
                    include: [
                      {
                        model: (await import("../../models/Contact")).default,
                        attributes: [
                          "id",
                          "name",
                          "number",
                          "email",
                          "profilePicUrl",
                          "acceptAudioMessage",
                          "active",
                          "urlPicture",
                          "companyId"
                        ],
                        include: ["extraInfo", "tags"]
                      },
                      {
                        model: (await import("../../models/Queue")).default,
                        attributes: ["id", "name", "color"]
                      },
                      {
                        model: (await import("../../models/Whatsapp")).default,
                        attributes: ["id", "name", "groupAsTicket", "tagColor"]
                      },
                      {
                        model: (await import("../../models/User")).default,
                        attributes: ["id", "name"]
                      },
                      {
                        model: (await import("../../models/Tag")).default,
                        as: "tags",
                        attributes: ["id", "name", "color"]
                      }
                    ]
                  },
                  {
                    model: Message,
                    as: "quotedMsg",
                    include: ["contact"]
                  }
                ]
              });
              
              // Se encontrou, retornar
              if (messageToUpdate) {
                return messageToUpdate;
              }
              
              // Se não encontrou pelo wid exato, tentar usar a mensagem encontrada na comparação manual
              if (matchingMessage) {
                logger.info({ 
                  whatsappId, 
                  messageId: messageIdTrimmed,
                  foundByManualComparison: true,
                  messageDbId: matchingMessage.id,
                  messageWid: matchingMessage.wid
                }, '✅ Message found by manual comparison, loading full details');
                
                const fullMessage = await Message.findOne({
                  where: { id: matchingMessage.id },
                  include: [
                    "contact",
                    {
                      model: (await import("../../models/Ticket")).default,
                      as: "ticket",
                      include: [
                        {
                          model: (await import("../../models/Contact")).default,
                          attributes: [
                            "id",
                            "name",
                            "number",
                            "email",
                            "profilePicUrl",
                            "acceptAudioMessage",
                            "active",
                            "urlPicture",
                            "companyId"
                          ],
                          include: ["extraInfo", "tags"]
                        },
                        {
                          model: (await import("../../models/Queue")).default,
                          attributes: ["id", "name", "color"]
                        },
                        {
                          model: (await import("../../models/Whatsapp")).default,
                          attributes: ["id", "name", "groupAsTicket"]
                        },
                        {
                          model: (await import("../../models/User")).default,
                          attributes: ["id", "name"]
                        },
                        {
                          model: (await import("../../models/Tag")).default,
                          as: "tags",
                          attributes: ["id", "name", "color"]
                        }
                      ]
                    },
                    {
                      model: Message,
                      as: "quotedMsg",
                      include: ["contact"]
                    }
                  ]
                });
                
                if (fullMessage) {
                  return fullMessage;
                }
              }
              
              // Se não encontrou, tentar buscar sem o filtro fromMe (pode ser que a mensagem não tenha sido salva com fromMe=true)
              logger.debug({ 
                whatsappId, 
                messageId: messageIdTrimmed,
                companyId,
                attempt: attempt + 1
              }, '⚠️ Message not found with fromMe=true, trying without filter');
              
              messageToUpdate = await Message.findOne({
                where: {
                  [Op.or]: [
                    { wid: messageIdTrimmed },
                    { wid: receiptData.messageId } // Fallback
                  ],
                  companyId: companyId
                },
                include: [
                  "contact",
                  {
                    model: (await import("../../models/Ticket")).default,
                    as: "ticket",
                    include: [
                      {
                        model: (await import("../../models/Contact")).default,
                        attributes: [
                          "id",
                          "name",
                          "number",
                          "email",
                          "profilePicUrl",
                          "acceptAudioMessage",
                          "active",
                          "urlPicture",
                          "companyId"
                        ],
                        include: ["extraInfo", "tags"]
                      },
                      {
                        model: (await import("../../models/Queue")).default,
                        attributes: ["id", "name", "color"]
                      },
                      {
                        model: (await import("../../models/Whatsapp")).default,
                        attributes: ["id", "name", "groupAsTicket", "tagColor"]
                      },
                      {
                        model: (await import("../../models/User")).default,
                        attributes: ["id", "name"]
                      },
                      {
                        model: (await import("../../models/Tag")).default,
                        as: "tags",
                        attributes: ["id", "name", "color"]
                      }
                    ]
                  },
                  {
                    model: Message,
                    as: "quotedMsg",
                    include: ["contact"]
                  }
                ]
              });
              
              // Se encontrou, retornar
              if (messageToUpdate) {
                return messageToUpdate;
              }
              
              // Tentar buscar por remoteJid e timestamp aproximado como último recurso
              if (receiptData.timestamp) {
                const timestampDate = new Date(receiptData.timestamp * 1000);
                const fiveMinutesAgo = new Date(timestampDate.getTime() - 5 * 60 * 1000);
                const fiveMinutesLater = new Date(timestampDate.getTime() + 5 * 60 * 1000);
                
                const recentMessagesByTime = await Message.findAll({
                  where: {
                    remoteJid: receiptData.remoteJid,
                    companyId: companyId,
                    fromMe: true,
                    createdAt: {
                      [Op.between]: [fiveMinutesAgo, fiveMinutesLater]
                    }
                  },
                  order: [["createdAt", "DESC"]],
                  limit: 10
                });
                
                logger.debug({ 
                  whatsappId, 
                  messageId: receiptData.messageId,
                  attempt: attempt + 1,
                  foundRecentMessages: recentMessagesByTime.length,
                  recentWids: recentMessagesByTime.map(m => m.wid)
                }, '🔍 Searched for recent messages by timestamp as fallback');
                
                // Se encontrou apenas uma mensagem no intervalo de tempo, usar ela
                if (recentMessagesByTime.length === 1) {
                  const singleMessage = await Message.findOne({
                    where: { id: recentMessagesByTime[0].id },
                    include: [
                      "contact",
                      {
                        model: (await import("../../models/Ticket")).default,
                        as: "ticket",
                        include: [
                          {
                            model: (await import("../../models/Contact")).default,
                            attributes: [
                              "id",
                              "name",
                              "number",
                              "email",
                              "profilePicUrl",
                              "acceptAudioMessage",
                              "active",
                              "urlPicture",
                              "companyId"
                            ],
                            include: ["extraInfo", "tags"]
                          },
                          {
                            model: (await import("../../models/Queue")).default,
                            attributes: ["id", "name", "color"]
                          },
                          {
                            model: (await import("../../models/Whatsapp")).default,
                            attributes: ["id", "name", "groupAsTicket", "tagColor"]
                          },
                          {
                            model: (await import("../../models/User")).default,
                            attributes: ["id", "name"]
                          },
                          {
                            model: (await import("../../models/Tag")).default,
                            as: "tags",
                            attributes: ["id", "name", "color"]
                          }
                        ]
                      },
                      {
                        model: Message,
                        as: "quotedMsg",
                        include: ["contact"]
                      }
                    ]
                  });
                  
                  if (singleMessage) {
                    logger.info({ 
                      whatsappId, 
                      messageId: receiptData.messageId,
                      foundByTimestamp: true,
                      messageDbId: singleMessage.id,
                      messageWid: singleMessage.wid
                    }, '✅ Message found by timestamp fallback');
                    return singleMessage;
                  }
                }
              }
            }
            
            return null;
          };
          
          // Tentar encontrar a mensagem com retry
          // Aumentar retries e delay para grupos (processamento pode demorar mais)
          const isGroup = receiptData.remoteJid?.endsWith("@g.us") || receiptData.remoteJid?.includes("@lid");
          const remoteIsLid = receiptData.remoteJid?.includes("@lid");
          
          // Para mensagens antigas, usar busca mais ampla mas com menos retries
          const receiptTimestamp = receiptData.timestamp ? new Date(receiptData.timestamp * 1000) : new Date();
          const now = new Date();
          const hoursSinceReceipt = (now.getTime() - receiptTimestamp.getTime()) / (1000 * 60 * 60);
          const isOldMessage = hoursSinceReceipt > 24;
          
          const maxRetries = isOldMessage ? 3 : (isGroup ? 10 : 8);
          const delayMs = isOldMessage ? 500 : (isGroup ? 2000 : 1500);
          
          let messageToUpdate = await findMessageWithRetry(maxRetries, delayMs);
          
          // Se não encontrou e é mensagem antiga com @lid, tentar busca mais ampla (sem filtro de remoteJid)
          if (!messageToUpdate && isOldMessage && remoteIsLid) {
            logger.info({
              whatsappId,
              messageId: messageIdTrimmed,
              hoursSinceReceipt
            }, '🔍 Mensagem antiga não encontrada, tentando busca ampla (sem filtro de remoteJid)');
            
            // messageIdTrimmed já foi validado no início, reutilizar
            messageToUpdate = await Message.findOne({
              where: {
                [Op.or]: [
                  { wid: messageIdTrimmed },
                  { wid: receiptData.messageId } // Fallback
                ],
                companyId: companyId
                // Sem filtro de remoteJid para mensagens antigas com @lid
              },
              order: [["createdAt", "DESC"]],
              include: [
                "contact",
                {
                  model: (await import("../../models/Ticket")).default,
                  as: "ticket",
                  include: [
                    {
                      model: (await import("../../models/Contact")).default,
                      attributes: [
                        "id", "name", "number", "email", "profilePicUrl", "acceptAudioMessage", "active", "urlPicture", "companyId"
                      ],
                      include: ["extraInfo", "tags"]
                    },
                    { model: (await import("../../models/Queue")).default, attributes: ["id", "name", "color"] },
                    { model: (await import("../../models/Whatsapp")).default, attributes: ["id", "name", "groupAsTicket", "tagColor"] },
                    { model: (await import("../../models/User")).default, attributes: ["id", "name"] },
                    { model: (await import("../../models/Tag")).default, as: "tags", attributes: ["id", "name", "color"] }
                  ]
                },
                { model: Message, as: "quotedMsg", include: ["contact"] }
              ]
            });
          }
          
          if (!messageToUpdate) {
            logger.warn({ 
              whatsappId, 
              messageId: messageIdTrimmed,
              companyId,
              remoteJid: receiptData.remoteJid,
              originalMessageId: receiptData.messageId
            }, '⚠️ Message not found for receipt update after all retries - message may not be saved yet or messageId mismatch');
            return;
          }
          
          // Só atualizar se o novo ack for maior que o atual
          if (messageToUpdate.ack >= receiptData.ack) {
            logger.debug({ 
              whatsappId, 
              messageId: receiptData.messageId,
              currentAck: messageToUpdate.ack,
              newAck: receiptData.ack 
            }, '⚠️ Message ack already equal or higher, skipping update');
            return;
          }
          
          // Atualizar o ack da mensagem
          const oldAck = messageToUpdate.ack;
          await messageToUpdate.update({ ack: receiptData.ack });
          
          // Recarregar a mensagem com todos os relacionamentos para enviar ao frontend
          await messageToUpdate.reload({
            include: [
              "contact",
              {
                model: (await import("../../models/Ticket")).default,
                as: "ticket",
                include: [
                  {
                    model: (await import("../../models/Contact")).default,
                    attributes: [
                      "id",
                      "name",
                      "number",
                      "email",
                      "profilePicUrl",
                      "acceptAudioMessage",
                      "active",
                      "urlPicture",
                      "companyId"
                    ],
                    include: ["extraInfo", "tags"]
                  },
                  {
                    model: (await import("../../models/Queue")).default,
                    attributes: ["id", "name", "color"]
                  },
                  {
                    model: (await import("../../models/Whatsapp")).default,
                    attributes: ["id", "name", "groupAsTicket", "tagColor"]
                  },
                  {
                    model: (await import("../../models/User")).default,
                    attributes: ["id", "name"]
                  },
                  {
                    model: (await import("../../models/Tag")).default,
                    as: "tags",
                    attributes: ["id", "name", "color"]
                  }
                ]
              },
              {
                model: Message,
                as: "quotedMsg",
                include: ["contact"]
              }
            ]
          });
          
          logger.info({ 
            whatsappId, 
            messageId: messageIdTrimmed,
            messageDbId: messageToUpdate.id,
            oldAck: oldAck,
            newAck: receiptData.ack,
            ticketId: messageToUpdate.ticketId
          }, '✅ Message ack updated successfully');
          
          // Emitir evento Socket.IO para atualizar o frontend
          io.of(String(companyId)).emit(`company-${companyId}-appMessage`, {
            action: "update",
            message: messageToUpdate
          });
          
          logger.debug({ 
            whatsappId, 
            messageId: messageIdTrimmed,
            ticketId: messageToUpdate.ticketId,
            ack: receiptData.ack
          }, '📤 Socket.IO event emitted to frontend');
          
        } catch (error: any) {
          Sentry.captureException(error);
          logger.error({ 
            error: error?.message || error,
            stack: error?.stack,
            whatsappId, 
            companyId,
            messageId: receiptData?.messageId,
            messageIdTrimmed: receiptData?.messageId?.trim()
          }, '❌ Error processing Receipt event');
        }
      });
      
      logger.info({ whatsappId, companyId }, 'Receipt event listener configured');
    }

    logger.info({ whatsappId, companyId }, 'Provider message listener configured');
  } catch (error) {
    Sentry.captureException(error);
    logger.error({ error, whatsappId, companyId }, 'Failed to setup provider message listener');
    throw error;
  }
}

