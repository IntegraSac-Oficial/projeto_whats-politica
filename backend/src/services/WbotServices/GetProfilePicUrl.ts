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

  try {
    const profileUrl = await wbot.profilePictureUrl(contact.remoteJid, "image");
    return profileUrl;
  } catch (error) {
    if (error.message && error.message.includes("not-authorized")) {
      await contact.update({ lastProfilePictureAttempt: new Date() });
    }
    logger.error(
      `Erro ao buscar foto de perfil para ${contact.remoteJid}: ${error.message}`
    );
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

  // Verificar se usa provider (WhatsMeow não suporta profilePictureUrl ainda)
  const useProvider = defaultWhatsapp?.channel === "whatsapp" && 
                     (defaultWhatsapp?.provider === "whatsmeow");
  
  if (useProvider) {
    // WhatsMeow ainda não tem suporte para profilePictureUrl
    logger.debug({ number, companyId }, 'WhatsMeow não suporta profilePictureUrl, retornando default');
    return `${process.env.FRONTEND_URL}/nopicture.png`;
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
      } catch (error) {
        logger.error(
          `Erro ao buscar foto para novo contato ${jid}: ${error.message}`
        );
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
