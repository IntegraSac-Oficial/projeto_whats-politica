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
          `Foto de perfil não disponível para ${contact.remoteJid}: ${errorMessage}. Usando imagem padrão.`
        );
      }
    } else {
      // Para outros erros, logar como warning (não error)
      logger.warn(
        `Erro ao buscar foto de perfil para ${contact.remoteJid}: ${errorMessage}. Usando imagem padrão.`
      );
    }
    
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
      // Para grupos, sempre tentar buscar foto (podem ser atualizadas a qualquer momento)
      const isGroup = contact.isGroup || contact.remoteJid?.includes("@g.us");
      
      if (!isGroup) {
        // Apenas para contatos individuais verificar lastProfilePictureAttempt
        const twentyFourHoursAgo = new Date();
        twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

        if (
          contact.lastProfilePictureAttempt &&
          contact.lastProfilePictureAttempt > twentyFourHoursAgo
        ) {
          return;
        }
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
              url: pictureInfo.url,
              isGroup: contact.isGroup
            }, '✅ Foto de perfil obtida via WhatsMeow em updateContactImage');
            
            // IMPORTANTE: A URL do WhatsApp pode expirar rapidamente
            // Para grupos, fazer download imediatamente e salvar localmente
            if (contact.isGroup && pictureInfo.url && !pictureInfo.url.includes("nopicture")) {
              try {
                // Fazer download imediatamente para grupos
                const filename = `${contact.id}${Date.now()}.jpeg`;
                const contactFolder = path.resolve(
                  getPublicFolder(),
                  `company${companyId}`,
                  "contacts"
                );
                createFolderIfNotExists(contactFolder);
                
                await downloadAndSaveProfilePicture(
                  pictureInfo.url,
                  filename,
                  contactFolder
                );
                
                // Usar URL local em vez da URL do WhatsApp (que pode expirar)
                newProfilePicUrl = `${process.env.FRONTEND_URL}/public/company${companyId}/contacts/${filename}`;
                
                logger.info({ 
                  whatsappId: whatsapp.id, 
                  jid: remoteJid,
                  filename,
                  localUrl: newProfilePicUrl
                }, '✅ Foto de perfil do grupo baixada e salva localmente');
              } catch (downloadError: any) {
                logger.warn({ 
                  whatsappId: whatsapp.id, 
                  jid: remoteJid,
                  error: downloadError?.message || downloadError
                }, '⚠️ Erro ao baixar foto de perfil do grupo, usando URL do WhatsApp (pode expirar)');
                // Se falhar o download, usar a URL do WhatsApp mesmo (pode expirar)
                newProfilePicUrl = pictureInfo.url;
              }
            } else {
              // Para contatos individuais, usar URL diretamente
              newProfilePicUrl = pictureInfo.url;
            }
          } else {
            logger.debug({ 
              whatsappId: whatsapp.id, 
              jid: remoteJid,
              exists: pictureInfo?.exists,
              hasUrl: !!pictureInfo?.url
            }, 'Foto de perfil não encontrada via WhatsMeow');
            newProfilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
          }
        } else if (wbot) {
          // Usar Baileys (comportamento original)
          newProfilePicUrl = await getProfilePicUrl(wbot, contact);
        } else {
          newProfilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
        }
      } catch (error: any) {
        Sentry.captureException(error);
        const errorMessage = error?.message || String(error);
        const isNotAuthorized = errorMessage.includes("not-authorized");
        const isItemNotFound = errorMessage.includes("item-not-found");
        const isGroup = remoteJid?.includes("@g.us");
        
        // Para grupos, "not-authorized" ou "item-not-found" pode ser normal
        if (isGroup && (isNotAuthorized || isItemNotFound)) {
          logger.debug({ 
            whatsappId: contact.whatsappId || wbot?.id,
            jid: remoteJid,
            error: errorMessage
          }, 'Foto de perfil do grupo não disponível - usando padrão');
        } else if (isNotAuthorized || isItemNotFound) {
          logger.debug({ 
            whatsappId: contact.whatsappId || wbot?.id,
            jid: remoteJid,
            error: errorMessage
          }, 'Foto de perfil não disponível');
        } else {
          logger.warn({ 
            error: errorMessage, 
            whatsappId: contact.whatsappId || wbot?.id,
            jid: remoteJid 
          }, 'Erro ao buscar foto de perfil');
        }
        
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

  // Para grupos, SEMPRE atualizar foto (podem ser alteradas a qualquer momento)
  // Não confiar em comparação de URLs porque URLs do WhatsApp podem ter parâmetros diferentes
  const isGroup = contact.isGroup || contact.remoteJid?.includes("@g.us");
  
  if (isDefaultProfilePic(newProfilePicUrl) && hasValidImage && !isGroup) {
    // Para contatos individuais, se já tem imagem válida e nova é padrão, não atualizar
    return;
  }

  // Para grupos, sempre atualizar mesmo se parece ser a mesma foto
  // Para contatos individuais, verificar se é a mesma foto
  if (!isGroup && hasValidImage && isSameProfilePic(contact.profilePicUrl, newProfilePicUrl)) {
    logger.debug({ 
      contactId: contact.id,
      isGroup: false,
      reason: "Mesma foto detectada (contato individual)"
    }, '⏭️ Pulando atualização de foto (mesma foto para contato individual)');
    return;
  }
  
  // Se chegou aqui, precisa atualizar
  logger.info({ 
    contactId: contact.id,
    isGroup,
    hasValidImage,
    oldUrl: contact.profilePicUrl?.substring(0, 50) + "...",
    newUrl: newProfilePicUrl?.substring(0, 50) + "...",
    reason: isGroup ? "Grupo - sempre atualizar" : "Foto diferente detectada"
  }, '🔄 Iniciando atualização de foto de perfil');

  createFolderIfNotExists(contactFolder);

  let filename;
  
  // Se a nova foto é padrão (nopicture.png), NÃO remover arquivo antigo e NÃO atualizar
  if (isDefaultProfilePic(newProfilePicUrl)) {
    // Se já tem imagem válida, manter ela (não atualizar para nopicture)
    if (hasValidImage) {
      logger.info({ 
        contactId: contact.id,
        isGroup: contact.isGroup,
        reason: "Nova foto é nopicture.png mas já existe imagem válida - mantendo imagem atual"
      }, '⏭️ Mantendo foto atual (nova é nopicture.png mas já tem imagem válida)');
      return; // Não atualizar, manter foto atual
    }
    
    // Se não tem imagem válida, usar nopicture
    filename = "nopicture.png";
    logger.info({ 
      contactId: contact.id,
      isGroup: contact.isGroup,
      reason: "Foto padrão (nopicture.png) e não tem imagem válida anterior"
    }, '📸 Usando foto padrão (nopicture.png)');
  } else {
    // Verificar se a URL já é local (não precisa baixar novamente)
    const isUrlLocal = newProfilePicUrl.includes("public/company") || newProfilePicUrl.includes("localhost");
    
    if (isUrlLocal) {
      // URL já é local - extrair filename e verificar se arquivo existe
      const urlParts = newProfilePicUrl.split("/");
      filename = urlParts[urlParts.length - 1];
      const filePath = path.join(contactFolder, filename);
      
      if (fs.existsSync(filePath)) {
        logger.info({ 
          contactId: contact.id,
          filename,
          isGroup: contact.isGroup,
          reason: "URL local - arquivo já existe, usando diretamente"
        }, '✅ Usando arquivo local existente');
      } else {
        logger.error({ 
          contactId: contact.id,
          filePath,
          url: newProfilePicUrl?.substring(0, 100) + "...",
          reason: "URL local mas arquivo não existe"
        }, '❌ Arquivo local não encontrado!');
        // Se arquivo não existe, manter arquivo antigo se houver
        if (hasValidImage) {
          filename = contact.getDataValue("urlPicture") || "nopicture.png";
          logger.warn({ 
            contactId: contact.id,
            reason: "Arquivo local não existe, mantendo arquivo antigo"
          }, '⚠️ Mantendo arquivo antigo (arquivo local não encontrado)');
        } else {
          filename = "nopicture.png";
        }
      }
    } else {
      // Nova foto é válida e é URL remota - remover arquivo antigo ANTES de baixar nova
      if (picturePath && fs.existsSync(picturePath) && !picturePath.includes("nopicture.png")) {
        try {
          fs.unlinkSync(picturePath);
          logger.info({ 
            contactId: contact.id,
            oldFile: picturePath,
            isGroup: contact.isGroup
          }, '🗑️ Arquivo de foto antigo removido do sistema de arquivos');
        } catch (unlinkError) {
          logger.warn({ 
            error: unlinkError,
            oldFile: picturePath
          }, '⚠️ Erro ao remover arquivo antigo (não crítico)');
        }
      }
      
      // Tentar baixar nova foto (URL remota)
      filename = `${contact.id}${Date.now()}.jpeg`;
      try {
        await downloadAndSaveProfilePicture(
          newProfilePicUrl,
          filename,
          contactFolder
        );
        logger.info({ 
          contactId: contact.id,
          filename,
          isGroup: contact.isGroup
        }, '✅ Nova foto baixada e salva');
      } catch (error) {
        Sentry.captureException(error);
        logger.error({ 
          contactId: contact.id,
          error: error.message,
          url: newProfilePicUrl?.substring(0, 100) + "...",
          isGroup: contact.isGroup
        }, `❌ Erro ao baixar foto de perfil`);
        
        // Se erro no download mas já tem imagem válida, manter a antiga
        if (hasValidImage) {
          logger.warn({ 
            contactId: contact.id,
            reason: "Erro no download mas mantendo arquivo antigo"
          }, '⚠️ Erro ao baixar nova foto, mantendo arquivo antigo');
          // Manter arquivo antigo
          filename = contact.getDataValue("urlPicture") || "nopicture.png";
          // MAS atualizar profilePicUrl no banco com a nova URL (pode ter expirado)
          // Continuar para atualizar profilePicUrl
        } else {
          // Se não tem imagem válida, usar nopicture
          filename = "nopicture.png";
          logger.info({ 
            contactId: contact.id,
            reason: "Erro ao baixar foto e não tem imagem válida, usando nopicture.png"
          }, '⚠️ Erro ao baixar foto, usando padrão');
        }
      }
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

  // Validação inicial: garantir que rawNumber existe (exceto para website que usa email)
  if (!rawNumber || rawNumber === null || rawNumber === undefined || (typeof rawNumber === 'string' && rawNumber.trim() === "")) {
    // Para website, permitir se tiver email
    if (channel === "website" && email && email.trim() !== "") {
      // Número será gerado no websiteMessageListener, então está ok
    } else {
      logger.error({ 
        request: { 
          name: request.name,
          number: request.number,
          isGroup: request.isGroup,
          companyId: request.companyId,
          whatsappId: request.whatsappId,
          remoteJid: request.remoteJid,
          wbot: request.wbot ? 'present' : 'undefined' 
        },
        rawNumber,
        companyId,
        channel
      }, '❌ Erro: rawNumber está null, undefined ou vazio no CreateOrUpdateContactService');
      throw new Error(`Invalid number: rawNumber is required but received "${rawNumber}"`);
    }
  }

  // Para website, usar o número diretamente (já vem formatado como website_hash)
  // Para grupos, usar o número diretamente (já vem sem @g.us)
  // Para contatos individuais, remover caracteres não numéricos
  let number: string;
  if (channel === "website") {
    // Para website, o número já vem formatado (website_hash)
    number = String(rawNumber).trim();
  } else {
    number = isGroup ? String(rawNumber).trim() : String(rawNumber).replace(/[^0-9]/g, "");
  }
  
  // Validação: garantir que number não seja vazio ou null após processamento
  // Para website, permitir se tiver email válido
  if (!number || number === "" || number === null || number === undefined) {
    // Para website com email, permitir número vazio (será gerado)
    if (channel === "website" && email && email.trim() !== "") {
      // Número será gerado no websiteMessageListener
      number = `website_temp_${Date.now()}`;
    }
  }
  
  if ((!number || number === "" || number === null || number === undefined) && channel !== "website") {
    // Tentar extrair do remoteJid se disponível
    if (remoteJid && remoteJid !== "") {
      if (isGroup) {
        number = remoteJid.replace("@g.us", "").replace(/\D/g, "");
      } else {
        number = remoteJid.replace("@s.whatsapp.net", "").replace(/\D/g, "");
      }
    }
    
    // Se ainda estiver vazio, usar o name como fallback (pode conter números)
    if (!number || number === "") {
      const nameNumbers = (name || "").replace(/\D/g, "");
      const rawNumbers = String(rawNumber || "").replace(/\D/g, "");
      number = nameNumbers || rawNumbers;
    }
    
    // Último recurso: gerar um número baseado no timestamp
    if (!number || number === "" || number === null || number === undefined) {
      logger.error({ 
        rawNumber, 
        remoteJid, 
        name, 
        isGroup, 
        companyId,
        request: {
          name: request.name,
          number: request.number,
          isGroup: request.isGroup
        }
      }, '❌ Não foi possível extrair número válido para contato');
      throw new Error(`Invalid number: cannot extract number from rawNumber="${rawNumber}", remoteJid="${remoteJid}", name="${name}"`);
    }
  }

  // Garantir que number seja uma string válida e não null
  number = String(number).trim();
  if (!number || number === "" || number === null || number === undefined) {
    logger.error({ 
      rawNumber, 
      remoteJid, 
      name, 
      isGroup, 
      companyId,
      processedNumber: number
    }, '❌ Erro: number está inválido após todo o processamento');
    throw new Error(`Invalid number: final processed number is invalid. rawNumber="${rawNumber}", remoteJid="${remoteJid}", name="${name}"`);
  }
  
  const io = getIO();
  let shouldUpdateImage = false;

  // Validação final antes de criar whereClause e defaults
  if (!number || number === null || number === undefined || number === "") {
    logger.error({ 
      rawNumber, 
      remoteJid, 
      name, 
      isGroup, 
      companyId,
      processedNumber: number,
      request: {
        name: request.name,
        number: request.number,
        isGroup: request.isGroup
      }
    }, '❌ Erro CRÍTICO: number está inválido antes de criar whereClause');
    throw new Error(`Invalid number: number is required but received "${number}" after processing`);
  }

  const whereClause = { number, companyId };
  const defaults: any = {
    name: name || number, // Usar number como fallback se name não existir
    number: number, // Garantir que number está presente
    email,
    isGroup,
    companyId,
    channel,
    profilePicUrl,
    urlPicture: "",
    whatsappId,
    ...(request.lid ? { lid: request.lid } : {})
  };

  // Validação final dos defaults antes de criar contato
  if (!defaults.number || defaults.number === null || defaults.number === undefined || defaults.number === "") {
    logger.error({ 
      defaults,
      number,
      rawNumber,
      companyId
    }, '❌ Erro CRÍTICO: defaults.number está inválido antes de criar contato');
    throw new Error(`Invalid number in defaults: defaults.number is required but received "${defaults.number}"`);
  }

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
    } else if (channel === "website") {
      // Para website, usar email como identificador principal se disponível
      // Se email estiver disponível, buscar por email também
      let websiteWhereClause = whereClause;
      if (email && email.trim() !== "") {
        websiteWhereClause = { 
          number, 
          companyId,
          email: email.trim().toLowerCase()
        } as any;
      }
      
      [contact, created] = await Contact.findOrCreate({
        where: websiteWhereClause,
        defaults: {
          ...defaults,
          email: email || "",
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
    // Atualizar nome: se o nome atual é o número ou "Visitante", atualizar com o novo nome
    // Para website, sempre atualizar se o novo nome não for "Visitante"
    if (channel === "website") {
      if (name && name !== "Visitante") {
        // Se o nome atual é "Visitante" ou é igual ao número, atualizar
        if (contact.name === "Visitante" || contact.name === number || contact.name === contact.number) {
          contact.name = name;
        } else if (contact.name !== name) {
          // Se o nome mudou e não é "Visitante", atualizar
          contact.name = name;
        }
      }
    } else {
      // Para outros canais, manter lógica original
      contact.name = contact.name === number ? name : contact.name;
    }
    
    contact.email = email || contact.email;
    contact.isGroup = isGroup;
    contact.channel = channel;
    contact.remoteJid = remoteJid || contact.remoteJid;
    contact.profilePicUrl = profilePicUrl || contact.profilePicUrl;
    contact.whatsappId = contact.whatsappId || whatsappId;
    if (request.lid && contact.lid !== request.lid) {
      contact.lid = request.lid;
    }
    
    // Para website, atualizar email se fornecido
    if (channel === "website" && email && email.trim() !== "") {
      contact.email = email.trim().toLowerCase();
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

  // Para grupos via WhatsMeow, profilePicUrl já vem com URL local (baixada em setupProviderMessageListener)
  // NÃO chamar updateContactImage se URL já é local (evitar tentar baixar URL local novamente)
  const contactIsGroup = contact.isGroup || remoteJid?.includes("@g.us");
  const isUrlLocal = profilePicUrl && (profilePicUrl.includes("public/company") || profilePicUrl.includes("localhost"));
  
  // Se URL já é local (grupo via WhatsMeow), processar diretamente sem chamar updateContactImage
  if (contactIsGroup && isUrlLocal && profilePicUrl && !profilePicUrl.includes("nopicture") && shouldUpdateImage) {
    // Para grupos via WhatsMeow: profilePicUrl já é URL local, só precisa atualizar banco
    // Não precisa chamar updateContactImage (já foi baixado), só atualizar campos
    logger.info({ 
      contactId: contact.id,
      isGroup: true,
      profilePicUrl: profilePicUrl.substring(0, 100) + "...",
      reason: "Grupo via WhatsMeow - URL local já baixada, atualizando apenas banco"
    }, '💾 Atualizando foto do grupo (URL local já processada)');
    
    // Extrair filename da URL local se for URL local
    let filename = "nopicture.png";
    if (profilePicUrl.includes("public/company")) {
      // Extrair filename da URL: /public/company1/contacts/filename.jpeg
      const urlParts = profilePicUrl.split("/");
      filename = urlParts[urlParts.length - 1];
      
      // Verificar se arquivo existe
      const contactFolder = path.resolve(
        getPublicFolder(),
        `company${companyId}`,
        "contacts"
      );
      const filePath = path.join(contactFolder, filename);
      
      if (!fs.existsSync(filePath)) {
        logger.error({ 
          contactId: contact.id,
          filePath,
          profilePicUrl: profilePicUrl.substring(0, 100) + "...",
          reason: "Arquivo local não encontrado - pode ter sido removido ou não foi salvo corretamente"
        }, '❌ Arquivo local da foto do grupo não existe!');
        // Não atualizar se arquivo não existe
        return;
      }
      
      logger.info({ 
        contactId: contact.id,
        filename,
        filePath,
        fileExists: true
      }, '✅ Arquivo local da foto do grupo encontrado');
    }
    
    // Atualizar contato com profilePicUrl e urlPicture
    await contact.update({
      profilePicUrl: profilePicUrl,
      urlPicture: filename,
      pictureUpdated: true
    });
    await contact.reload();
    
    logger.info({ 
      contactId: contact.id,
      filename,
      profilePicUrl: profilePicUrl.substring(0, 100) + "..."
    }, '✅ Foto do grupo atualizada no banco (URL local)');
  } else if (
    shouldUpdateImage &&
    (wbot || ["instagram", "facebook"].includes(request.channel))
  ) {
    // Para outros casos (com wbot ou outros canais), chamar updateContactImage normalmente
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
