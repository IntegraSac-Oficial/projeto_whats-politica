import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import { getWbot } from "../../libs/wbot";
import Contact from "../../models/Contact";
import logger from "../../utils/logger";
import { delay } from "baileys";

const profilePicCache = new Map<
  string,
  {
    url: string;
    timestamp: number;
  }
>();

const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000;

/**
 * @param wbot
 * @param jid
 * @returns
 */
const getProfilePicUrlWithRetry = async (
  wbot: any,
  contact: Contact
): Promise<string> => {
  const defaultPicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;

  // Para grupos, SEMPRE tentar buscar foto (podem ser atualizadas a qualquer momento)
  const isGroup = contact.remoteJid?.includes("@g.us");
  
  if (!isGroup) {
    // Apenas para contatos individuais verificar lastProfilePictureAttempt
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    if (
      contact.lastProfilePictureAttempt &&
      contact.lastProfilePictureAttempt > twentyFourHoursAgo
    ) {
      logger.warn(
        `Tentativa de buscar foto para ${contact.remoteJid} pulada devido a falha recente.`
      );
      return defaultPicUrl;
    }
  }

  try {
    const profileUrl = await wbot.profilePictureUrl(contact.remoteJid, "image");
    return profileUrl;
  } catch (error: any) {
    const errorMessage = error?.message || String(error);
    const isNotAuthorized = errorMessage.includes("not-authorized");
    const isItemNotFound = errorMessage.includes("item-not-found");
    const isGroup = contact.remoteJid?.includes("@g.us");
    
    if (isNotAuthorized || isItemNotFound) {
      // Só marcar falha para contatos individuais, não para grupos
      if (!isGroup) {
        await contact.update({ lastProfilePictureAttempt: new Date() });
      }
      
      // Para grupos, "not-authorized" ou "item-not-found" pode ser normal
      if (isGroup) {
        logger.debug(
          `Foto de perfil do grupo ${contact.remoteJid} não disponível (${errorMessage}) - usando padrão`
        );
      } else {
        // Para contatos individuais, reduzir log level para debug (é comportamento normal do WhatsApp)
        logger.debug(
          `Foto de perfil não disponível para ${contact.remoteJid}: ${errorMessage}`
        );
      }
    } else {
      // Para outros erros, logar como warning
      logger.warn(
        `Erro ao buscar foto de perfil para ${contact.remoteJid}: ${errorMessage}`
      );
    }
    
    return defaultPicUrl;
  }
};

const GetProfilePicUrl = async (
  number: string,
  companyId: number,
  contact?: Contact
): Promise<string> => {
  const defaultWhatsapp = await GetDefaultWhatsApp(companyId);

  if (!defaultWhatsapp) {
    throw new Error(`Default WhatsApp not found for company ${companyId}`);
  }

  // Verificar se usa provider (WhatsMeow)
  const useProvider = defaultWhatsapp?.channel === "whatsapp" && 
                     (defaultWhatsapp?.provider === "whatsmeow");
  
  if (useProvider) {
    // Usar endpoint do WhatsMeow para buscar foto de perfil
    try {
      const { WhatsMeowProvider } = await import("../WhatsappService/providers/WhatsMeowProvider");
      const provider = new WhatsMeowProvider();
      
      // Determinar JID correto: usar remoteJid do contato se disponível, ou construir baseado no tipo
      let jid: string;
      
      // IMPORTANTE: Se o remoteJid for um @lid (Link ID), NÃO usar para buscar foto
      // LIDs não são números de telefone reais e a busca de foto falhará
      // Neste caso, usar o número real do contato para construir o JID correto
      const isLid = contact?.remoteJid?.endsWith("@lid");
      
      if (contact?.isGroup) {
        // Se for grupo, usar remoteJid diretamente ou construir com @g.us
        jid = contact.remoteJid || `${number}@g.us`;
      } else if (isLid) {
        // Se for LID, usar o número real do contato para buscar foto
        // O número real deve estar salvo em contact.number (resolvido de senderPn/participantPn)
        const realNumber = contact?.number || number;
        jid = `${realNumber}@s.whatsapp.net`;
        logger.info({ 
          originalRemoteJid: contact?.remoteJid,
          resolvedJid: jid,
          contactNumber: contact?.number,
          paramNumber: number
        }, '🔄 LID detectado - usando número real para buscar foto');
      } else if (contact?.remoteJid) {
        jid = contact.remoteJid;
      } else {
        // Contato individual padrão
        jid = `${number}@s.whatsapp.net`;
      }
      
      // Para grupos, ignorar lastProfilePictureAttempt e sempre tentar buscar
      // (fotos de grupo podem ser atualizadas a qualquer momento)
      const isGroup = contact?.isGroup || jid.includes("@g.us");
      const shouldSkip = !isGroup && contact?.lastProfilePictureAttempt;
      
      if (shouldSkip) {
        const twentyFourHoursAgo = new Date();
        twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
        if (contact.lastProfilePictureAttempt > twentyFourHoursAgo) {
          logger.debug({ 
            number, 
            companyId, 
            jid,
            lastAttempt: contact.lastProfilePictureAttempt
          }, '⏭️ Pulando busca de foto (tentativa recente para contato individual)');
          return contact.profilePicUrl || `${process.env.FRONTEND_URL}/nopicture.png`;
        }
      }
      
      logger.info({ 
        number, 
        companyId, 
        jid, 
        isGroup,
        hasLastAttempt: !!contact?.lastProfilePictureAttempt,
        whatsappId: defaultWhatsapp.id
      }, '🔍 Buscando foto de perfil via WhatsMeow');
      
      const pictureInfo = await provider.getContactPicture(defaultWhatsapp.id, jid);
      
      logger.info({ 
        number, 
        companyId, 
        jid, 
        isGroup,
        exists: pictureInfo?.exists,
        hasUrl: !!pictureInfo?.url,
        urlPreview: pictureInfo?.url ? pictureInfo.url.substring(0, 50) + "..." : "N/A"
      }, '📥 Resposta de getContactPicture recebida');
      
      if (pictureInfo && pictureInfo.exists && pictureInfo.url) {
        logger.info({ 
          number, 
          companyId, 
          jid, 
          url: pictureInfo.url, 
          isGroup 
        }, '✅ Foto de perfil obtida via WhatsMeow');
        
        // Limpar lastProfilePictureAttempt quando conseguimos buscar com sucesso
        if (contact) {
          try {
            await contact.update({ 
              lastProfilePictureAttempt: null,
              profilePicUrl: pictureInfo.url
            });
          } catch (updateError) {
            logger.debug({ 
              error: updateError,
              contactId: contact.id 
            }, '⚠️ Erro ao atualizar lastProfilePictureAttempt (não crítico)');
          }
        }
        
        return pictureInfo.url;
      } else {
        logger.debug({ 
          number, 
          companyId, 
          jid, 
          isGroup,
          exists: pictureInfo?.exists 
        }, 'Foto de perfil não encontrada via WhatsMeow');
        
        // Para grupos, não marcar como falha (pode ser que a foto não esteja disponível ainda)
        // Apenas marcar para contatos individuais
        if (contact && !isGroup) {
          try {
            await contact.update({ lastProfilePictureAttempt: new Date() });
          } catch (updateError) {
            // Silenciar erro
          }
        }
        
        return `${process.env.FRONTEND_URL}/nopicture.png`;
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || error?.message || String(error);
      const isNotAuthorized = errorMessage?.includes("not-authorized") || errorMessage?.includes("401");
      const isItemNotFound = errorMessage?.includes("item-not-found") || errorMessage?.includes("404");
      const isGroup = contact?.isGroup || (contact?.remoteJid?.includes("@g.us") ?? false);
      
      // Para grupos, "not-authorized" ou "item-not-found" pode ser normal
      if ((isNotAuthorized || isItemNotFound) && isGroup) {
        logger.debug({ 
          number, 
          companyId,
          jid: contact?.remoteJid,
          error: errorMessage
        }, '⚠️ Foto de perfil do grupo não disponível (pode ser normal)');
        // Não marcar como falha para grupos
        return `${process.env.FRONTEND_URL}/nopicture.png`;
      }
      
      // Para contatos individuais, marcar como tentativa falhada
      if (contact && !isGroup) {
        try {
          await contact.update({ lastProfilePictureAttempt: new Date() });
        } catch (updateError) {
          // Silenciar erro
        }
      }
      
      // Para contatos individuais ou outros erros, reduzir log level para debug quando for not-authorized ou item-not-found
      if (isNotAuthorized || isItemNotFound) {
        logger.debug({ 
          number, 
          companyId,
          whatsappId: defaultWhatsapp.id,
          jid: contact?.remoteJid,
          error: errorMessage,
          isGroup
        }, '⚠️ Foto de perfil não disponível via WhatsMeow (comportamento normal)');
      } else {
        logger.warn({ 
          error: errorMessage, 
          number, 
          companyId,
          whatsappId: defaultWhatsapp.id,
          isGroup,
          jid: contact?.remoteJid
        }, '⚠️ Erro ao buscar foto de perfil via WhatsMeow');
      }
      
      return `${process.env.FRONTEND_URL}/nopicture.png`;
    }
  }

  let wbot: any;
  try {
    wbot = getWbot(defaultWhatsapp.id);
  } catch (error) {
    logger.warn({ error, whatsappId: defaultWhatsapp.id }, 'Failed to get wbot for profile picture');
    return `${process.env.FRONTEND_URL}/nopicture.png`;
  }

  if (!contact) {
    const jid = `${number}@s.whatsapp.net`;
    const foundContact = await Contact.findOne({
      where: { remoteJid: jid, companyId }
    });
    if (!foundContact) {
      try {
        const profileUrl = await wbot.profilePictureUrl(jid, "image");
        return profileUrl;
      } catch (error: any) {
        const errorMessage = error?.message || String(error);
        const isNotAuthorized = errorMessage.includes("not-authorized");
        const isItemNotFound = errorMessage.includes("item-not-found");
        const isGroup = jid.includes("@g.us");
        
        // Para grupos, "not-authorized" ou "item-not-found" pode ser normal
        if (isGroup && (isNotAuthorized || isItemNotFound)) {
          logger.debug(
            `Foto de perfil do grupo ${jid} não disponível (${errorMessage}) - usando padrão`
          );
        } else if (isNotAuthorized || isItemNotFound) {
          // Para contatos individuais, logar como warning
          logger.warn(
            `Foto de perfil não disponível para novo contato ${jid}: ${errorMessage}`
          );
        } else {
          // Para outros erros, logar como warning
          logger.warn(
            `Erro ao buscar foto para novo contato ${jid}: ${errorMessage}`
          );
        }
        
        return `${process.env.FRONTEND_URL}/nopicture.png`;
      }
    }
    contact = foundContact;
  }

  try {
    return await getProfilePicUrlWithRetry(wbot, contact);
  } catch (error) {
    logger.error(
      `Failed to fetch profile picture for number ${number} in company ${companyId}: ${error.message}`
    );
    return `${process.env.FRONTEND_URL}/nopicture.png`;
  }
};

export default GetProfilePicUrl;
