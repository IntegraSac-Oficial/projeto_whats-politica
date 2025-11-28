import { getIO } from "../../libs/socket";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";
import fs from "fs";
import path from "path";
import logger from "../../utils/logger";
import * as Sentry from "@sentry/node";
import axios from "axios";

interface ExtraInfo extends ContactCustomField {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  isGroup: boolean;
  email?: string;
  profilePicUrl?: string;
  companyId: number;
  channel?: string;
  extraInfo?: ExtraInfo[];
  remoteJid?: string;
  whatsappId?: number;
  wbot?: any;
  lid?: string;
}

const getProfilePicUrl = async (
  wbot: any,
  contact: Contact
): Promise<string> => {
  const defaultPicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;

  try {
    const profileUrl = await wbot.profilePictureUrl(contact.remoteJid, "image");
    return profileUrl;
  } catch (error) {
    if (error.message && error.message.includes("not-authorized")) {
      await contact.update({ lastProfilePictureAttempt: new Date() });
    }
    logger.error(
      `Erro ao buscar foto de perfil para ${contact.remoteJid}: ${error.message}. Usando imagem padrão.`
    );
    return defaultPicUrl;
  }
};

const getPublicFolder = () =>
  path.resolve(__dirname, "..", "..", "..", "public");

const createFolderIfNotExists = (folder: string) => {
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
    fs.chmodSync(folder, 0o777);
  }
};

const downloadAndSaveProfilePicture = async (
  url: string,
  filename: string,
  folder: string
) => {
  const response = await axios.get(url, { responseType: "arraybuffer" });
  fs.writeFileSync(path.join(folder, filename), response.data);
};

const isDefaultProfilePic = (url: string) => {
  return !url || url.includes("nopicture");
};

const isSameProfilePic = (url1: string, url2: string) => {
  if (isDefaultProfilePic(url1) && isDefaultProfilePic(url2)) return true;

  const cleanUrl1 = url1?.split("?")[0];
  const cleanUrl2 = url2?.split("?")[0];

  return cleanUrl1 === cleanUrl2;
};

const updateContactImage = async (
  contact: Contact,
  profilePicUrl: string,
  remoteJid: string,
  wbot: any,
  companyId: number,
  channel: string
) => {
  let newProfilePicUrl = profilePicUrl;

  const urlPictureRaw = contact.getDataValue("urlPicture");
  const contactFolder = path.resolve(
    getPublicFolder(),
    `company${companyId}`,
    "contacts"
  );
  const picturePath = urlPictureRaw
    ? path.join(contactFolder, urlPictureRaw)
    : null;

  const hasValidImage =
    picturePath &&
    !picturePath.includes("nopicture.png") &&
    fs.existsSync(picturePath);

  if (channel === "whatsapp") {
    if (!hasValidImage || !profilePicUrl) {
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

      if (
        contact.lastProfilePictureAttempt &&
        contact.lastProfilePictureAttempt > twentyFourHoursAgo
      ) {
        return;
      }

      try {
        // Verificar se usa WhatsMeow provider
        const Whatsapp = (await import("../../models/Whatsapp")).default;
        const whatsapp = await Whatsapp.findOne({
          where: { id: contact.whatsappId || wbot?.id, companyId }
        });
        
        const useProvider = whatsapp?.channel === "whatsapp" && 
                           (whatsapp?.provider === "whatsmeow");
        
        if (useProvider && whatsapp?.id) {
          // Usar endpoint do WhatsMeow
          const { WhatsMeowProvider } = await import("../WhatsappService/providers/WhatsMeowProvider");
          const provider = new WhatsMeowProvider();
          
          const pictureInfo = await provider.getContactPicture(whatsapp.id, remoteJid);
          
          if (pictureInfo && pictureInfo.exists && pictureInfo.url) {
            logger.info({ 
              whatsappId: whatsapp.id, 
              jid: remoteJid,
              url: pictureInfo.url 
            }, '✅ Foto de perfil obtida via WhatsMeow em updateContactImage');
            newProfilePicUrl = pictureInfo.url;
          } else {
            newProfilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
          }
        } else if (wbot) {
          // Usar Baileys (comportamento original)
          newProfilePicUrl = await getProfilePicUrl(wbot, contact);
        } else {
          newProfilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
        }
      } catch (error) {
        Sentry.captureException(error);
        logger.error({ 
          error, 
          whatsappId: contact.whatsappId || wbot?.id,
          jid: remoteJid 
        }, 'Erro ao buscar foto de perfil');
        if (hasValidImage) {
          return;
        }
        newProfilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
      }
    }
  } else if (["instagram", "facebook"].includes(channel)) {
    if (hasValidImage && !profilePicUrl) {
      return;
    }
    newProfilePicUrl =
      profilePicUrl || `${process.env.FRONTEND_URL}/nopicture.png`;
  }

  if (isDefaultProfilePic(newProfilePicUrl) && hasValidImage) {
    return;
  }

  if (
    hasValidImage &&
    isSameProfilePic(contact.profilePicUrl, newProfilePicUrl)
  ) {
    return;
  }

  createFolderIfNotExists(contactFolder);

  let filename;
  if (isDefaultProfilePic(newProfilePicUrl)) {
    filename = "nopicture.png";
  } else {
    const oldPath = picturePath;
    if (oldPath && fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }

    filename = `${contact.id}${Date.now()}.jpeg`;
    try {
      await downloadAndSaveProfilePicture(
        newProfilePicUrl,
        filename,
        contactFolder
      );
    } catch (error) {
      Sentry.captureException(error);
      logger.error(`Error downloading profile picture: ${error.message}`);
      if (hasValidImage) {
        return;
      }
      filename = "nopicture.png";
    }
  }

  await contact.update({
    urlPicture: filename,
    pictureUpdated: true,
    profilePicUrl: newProfilePicUrl
  });
  await contact.reload();
};

const findOrCreateContact = async (request: Request): Promise<Contact> => {
  const {
    name,
    number: rawNumber,
    profilePicUrl,
    isGroup,
    email = "",
    channel = "whatsapp",
    companyId,
    remoteJid = "",
    whatsappId,
    wbot
  } = request;

  const number = isGroup ? rawNumber : rawNumber.replace(/[^0-9]/g, "");
  const io = getIO();
  let shouldUpdateImage = false;

  const whereClause = { number, companyId };
  const defaults: any = {
    name,
    email,
    isGroup,
    companyId,
    channel,
    profilePicUrl,
    urlPicture: "",
    whatsappId,
    ...(request.lid ? { lid: request.lid } : {})
  };

  let contact: Contact;
  let created: boolean;

  try {
    if (wbot && channel === "whatsapp") {
      const settings = await CompaniesSettings.findOne({
        where: { companyId }
      });
      const { acceptAudioMessageContact } = settings;
      const newRemoteJid =
        remoteJid ||
        (isGroup ? `${rawNumber}@g.us` : `${rawNumber}@s.whatsapp.net`);

      defaults.acceptAudioMessage = acceptAudioMessageContact === "enabled";
      defaults.remoteJid = newRemoteJid;

      [contact, created] = await Contact.findOrCreate({
        where: whereClause,
        defaults
      });
    } else if (["facebook", "instagram"].includes(channel)) {
      [contact, created] = await Contact.findOrCreate({
        where: whereClause,
        defaults: {
          ...defaults,
          profilePicUrl: profilePicUrl || ""
        }
      });
    } else {
      contact = await Contact.findOne({ where: whereClause });
      created = false;
    }
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      contact = await Contact.findOne({ where: whereClause });
      created = false;
    } else {
      throw error;
    }
  }

  // Se o contato não foi encontrado, criar um novo
  if (!contact) {
    contact = await Contact.create(defaults);
    created = true;
  }

  if (!created) {
    contact.name = contact.name === number ? name : contact.name;
    contact.email = email;
    contact.isGroup = isGroup;
    contact.channel = channel;
    contact.remoteJid = remoteJid || contact.remoteJid;
    contact.profilePicUrl = profilePicUrl || contact.profilePicUrl;
    contact.whatsappId = contact.whatsappId || whatsappId;
    if (request.lid && contact.lid !== request.lid) {
      contact.lid = request.lid;
    }

    if (wbot && channel === "whatsapp") {
      const settings = await CompaniesSettings.findOne({
        where: { companyId }
      });
      const { acceptAudioMessageContact } = settings;
      contact.acceptAudioMessage = acceptAudioMessageContact === "enabled";
    }

    await contact.save();
    shouldUpdateImage = true;
  } else {
    shouldUpdateImage = true;
  }

  if (
    shouldUpdateImage &&
    (wbot || ["instagram", "facebook"].includes(request.channel))
  ) {
    await updateContactImage(
      contact,
      profilePicUrl,
      remoteJid,
      wbot,
      companyId,
      request.channel
    );
  }

  const action = created ? "create" : "update";
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action,
    contact
  });

  return contact;
};

const CreateOrUpdateContactService = async (
  request: Request
): Promise<Contact> => {
  try {
    return await findOrCreateContact(request);
  } catch (error) {
    logger.error("Failed to create or update contact", error);
    throw error;
  }
};

export default CreateOrUpdateContactService;
