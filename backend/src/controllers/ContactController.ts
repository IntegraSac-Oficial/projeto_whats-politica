import * as Yup from "yup";
import { Request, Response } from "express";
import { getIO } from "../libs/socket";
import { head } from "lodash";
import ListContactsService from "../services/ContactServices/ListContactsService";
import CreateContactService from "../services/ContactServices/CreateContactService";
import ShowContactService from "../services/ContactServices/ShowContactService";
import UpdateContactService from "../services/ContactServices/UpdateContactService";
import DeleteContactService from "../services/ContactServices/DeleteContactService";
import GetContactService from "../services/ContactServices/GetContactService";
import CheckContactNumber, { normalizeNumber } from "../services/WbotServices/CheckNumber";
import GetProfilePicUrl from "../services/WbotServices/GetProfilePicUrl";
import AppError from "../errors/AppError";
import SimpleListService, {
  SearchContactParams
} from "../services/ContactServices/SimpleListService";
import ToggleAcceptAudioContactService from "../services/ContactServices/ToggleAcceptAudioContactService";
import BlockUnblockContactService from "../services/ContactServices/BlockUnblockContactService";
import { ImportContactsService } from "../services/ContactServices/ImportContactsService";
import NumberSimpleListService from "../services/ContactServices/NumberSimpleListService";
import CreateOrUpdateContactServiceForImport from "../services/ContactServices/CreateOrUpdateContactServiceForImport";
import UpdateContactWalletsService from "../services/ContactServices/UpdateContactWalletsService";
import FindContactTags from "../services/ContactServices/FindContactTags";
import ToggleDisableBotContactService from "../services/ContactServices/ToggleDisableBotContactService";
import GetDefaultWhatsApp from "../helpers/GetDefaultWhatsApp";
import Contact from "../models/Contact";
import Tag from "../models/Tag";
import ContactTag from "../models/ContactTag";
import logger from "../utils/logger";
import * as Sentry from "@sentry/node";
import { publishMessage } from "../rabbitmq";
import { ImportContactsBulkService } from "../services/ContactServices/ImportContactsBulkService";
import AssignTagsBulkService from "../services/ContactServices/AssignTagsBulkService";
import DispatchBaileysWebhookService from "../services/WebhookService/DispatchBaileysWebhookService";
import BirthdayService from "../services/BirthdayService";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  contactTag: string;
  isGroup?: string;
};

type IndexGetContactQuery = {
  name: string;
  number: string;
};

interface ExtraInfo {
  name: string;
  value: string;
}

interface ContactData {
  name: string;
  number: string;
  email?: string;
  extraInfo?: ExtraInfo[];
  disableBot?: boolean;
  remoteJid?: string;
  // IntegraSac fields — Essenciais
  cpf?: string;
  rg?: string;
  birthDate?: Date | null;
  gender?: string;
  // Endereço
  street?: string;
  addressNumber?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  cep?: string;
  // Geoespacial
  latitude?: number | null;
  longitude?: number | null;
  // Eleitoral
  zonaEleitoral?: string;
  secaoEleitoral?: string;
  tituloEleitor?: string;
  // Profissional
  profession?: string;
  workplace?: string;
  worksForPolitician?: boolean;
  functionRole?: string;
  // Perfil Político
  politicalParty?: string;
  socialMedia?: object | null;
  observations?: string;
  sourceOrigin?: string;
  voto?: string;
  sobrenome?: string;
  nomeTratamento?: string;
  pessoaRelacionada?: string;
  unidadeVinculada?: string;
  orgaoEmissor?: string;
  estadoCivil?: string;
  escolaridade?: string;
  tratamento?: string;
  telefoneResidencial?: string;
  telefoneComercial?: string;
  naturalidadePais?: string;
  naturalidadeUF?: string;
  naturalidadeCidade?: string;
  filiacaoPai?: string;
  filiacaoMae?: string;
  familiares?: object;
  cepComercial?: string;
  streetComercial?: string;
  addressNumberComercial?: string;
  complementComercial?: string;
  neighborhoodComercial?: string;
  cityComercial?: string;
  stateComercial?: string;
}

export const importXls = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { number, name, email, validateContact, tags } = req.body;
  const simpleNumber = String(number).replace(/[^\d.-]+/g, "");
  let validNumber = simpleNumber;

  if (validateContact === "true") {
    validNumber = await CheckContactNumber(simpleNumber, companyId);
  }

  const profilePicPromise = GetProfilePicUrl(validNumber, companyId);
  const whatsappPromise = GetDefaultWhatsApp(companyId);

  let profilePicUrl = "";
  let whatsappId = null;

  try {
    const [profilePicUrlResult, defaultWhatsapp] = await Promise.all([
      profilePicPromise,
      whatsappPromise
    ]);
    profilePicUrl = profilePicUrlResult;
    whatsappId = defaultWhatsapp.id;
  } catch (error) {
    logger.error("Erro ao obter a foto do perfil ou WhatsApp padrão:", error);
  }

  const contactData = {
    name: `${name}`,
    number: validNumber,
    profilePicUrl,
    isGroup: false,
    email,
    companyId,
    whatsappId
  };

  const contact = await CreateOrUpdateContactServiceForImport(contactData);

  if (tags) {
    const tagList = tags.split(",").map(tag => tag.trim());

    for (const tagName of tagList) {
      try {
        let [tag, created] = await Tag.findOrCreate({
          where: { name: tagName, companyId, color: "#A4CCCC", kanban: 0 }
        });

        await ContactTag.findOrCreate({
          where: {
            contactId: contact.id,
            tagId: tag.id
          }
        });
      } catch (error) {
        logger.info("Erro ao criar Tags", error);
      }
    }
  }
  const io = getIO();

  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "create",
    contact
  });

  return res.status(200).json(contact);
};

/**
 * Importação em lote de contatos
 * Recebe um array de contatos e processa de forma otimizada
 */
export const importBulk = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { contacts, validateContact } = req.body;

  if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
    throw new AppError("Nenhum contato fornecido para importação", 400);
  }

  const io = getIO();

  // Emitir evento de início
  io.of(String(companyId)).emit(`company-${companyId}-contact-import`, {
    action: "started",
    total: contacts.length,
    timestamp: new Date().getTime()
  });

  logger.info(
    `📤 Iniciando importação em lote: ${contacts.length} contatos, companyId=${companyId}`
  );

  try {
    const result = await ImportContactsBulkService(
      contacts,
      companyId,
      { validateContact: validateContact === true || validateContact === "true" }
    );

    return res.status(200).json({
      status: "completed",
      message: `Importação concluída: ${result.created} criados, ${result.updated} atualizados, ${result.failed} falhas`,
      ...result
    });
  } catch (error) {
    logger.error("Erro na importação em lote:", error);

    io.of(String(companyId)).emit(`company-${companyId}-contact-import`, {
      action: "error",
      error: error.message,
      timestamp: new Date().getTime()
    });

    throw error;
  }
};

export const index = async (req: Request, res: Response): Promise<Response> => {
  const {
    searchParam,
    pageNumber,
    contactTag: tagIdsStringified,
    isGroup
  } = req.query as IndexQuery;
  const { id: userId, companyId } = req.user;

  let tagsIds: number[] = [];

  if (tagIdsStringified) {
    tagsIds = JSON.parse(tagIdsStringified);
  }

  const { contacts, count, hasMore } = await ListContactsService({
    searchParam,
    pageNumber,
    companyId,
    tagsIds,
    isGroup,
    userId: Number(userId)
  });

  return res.json({ contacts, count, hasMore });
};

export const getContact = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { name, number } = req.body as IndexGetContactQuery;
  const { companyId } = req.user;

  const contact = await GetContactService({
    name,
    number,
    companyId
  });

  return res.status(200).json(contact);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const newContact: ContactData = req.body;

  const findContact = await Contact.findOne({
    where: {
      number: newContact.number.replace("-", "").replace(" ", ""),
      companyId
    }
  });
  if (findContact) {
    throw new AppError("Contact already exists");
  }

  newContact.number = newContact.number.replace("-", "").replace(" ", "");

  const schema = Yup.object().shape({
    name: Yup.string().required(),
    number: Yup.string()
      .required()
      .matches(/^\d+$/, "Invalid number format. Only numbers are allowed."),
    extraInfo: Yup.array().of(
      Yup.object().shape({
        name: Yup.string().required(),
        value: Yup.string().required()
      })
    ),
    // IntegraSac fields — Essenciais
    cpf: Yup.string().optional(),
    rg: Yup.string().optional(),
    birthDate: Yup.date().nullable().optional(),
    gender: Yup.string().optional(),
    // Endereço
    street: Yup.string().optional(),
    addressNumber: Yup.string().optional(),
    complement: Yup.string().optional(),
    neighborhood: Yup.string().optional(),
    city: Yup.string().optional(),
    state: Yup.string().optional(),
    cep: Yup.string().optional(),
    // Geoespacial
    latitude: Yup.number().nullable().optional(),
    longitude: Yup.number().nullable().optional(),
    // Eleitoral
    zonaEleitoral: Yup.string().optional(),
    secaoEleitoral: Yup.string().optional(),
    tituloEleitor: Yup.string().optional(),
    // Profissional
    profession: Yup.string().optional(),
    workplace: Yup.string().optional(),
    worksForPolitician: Yup.boolean().optional(),
    functionRole: Yup.string().optional(),
    // Perfil Político
    politicalParty: Yup.string().optional(),
    socialMedia: Yup.object().nullable().optional(),
    observations: Yup.string().optional(),
    sourceOrigin: Yup.string().optional(),
    voto: Yup.string().optional(),
    sobrenome: Yup.string().optional(),
    nomeTratamento: Yup.string().optional(),
    pessoaRelacionada: Yup.string().optional(),
    unidadeVinculada: Yup.string().optional(),
    orgaoEmissor: Yup.string().optional(),
    estadoCivil: Yup.string().optional(),
    escolaridade: Yup.string().optional(),
    tratamento: Yup.string().optional(),
    telefoneResidencial: Yup.string().optional(),
    telefoneComercial: Yup.string().optional(),
    naturalidadePais: Yup.string().optional(),
    naturalidadeUF: Yup.string().optional(),
    naturalidadeCidade: Yup.string().optional(),
    filiacaoPai: Yup.string().optional(),
    filiacaoMae: Yup.string().optional(),
    familiares: Yup.mixed().optional(),
    cepComercial: Yup.string().optional(),
    streetComercial: Yup.string().optional(),
    addressNumberComercial: Yup.string().optional(),
    complementComercial: Yup.string().optional(),
    neighborhoodComercial: Yup.string().optional(),
    cityComercial: Yup.string().optional(),
    stateComercial: Yup.string().optional()
  });

  try {
    await schema.validate(newContact);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  let validNumber = newContact.number;
  let isWhatsappValid = false;
  let whatsappValidated = true;

  try {
    validNumber = await CheckContactNumber(newContact.number, companyId);
    isWhatsappValid = true;
  } catch (err: any) {
    const isWbotUnavailable =
      err.message?.includes("ERR_WAPP_NOT_INITIALIZED") ||
      err.message?.includes("ERR_NO_DEF_WAPP_FOUND") ||
      err.message?.includes("não foi possível verificar");

    if (isWbotUnavailable) {
      // Wbot indisponível — salvar com fallback
      isWhatsappValid = false;
      whatsappValidated = false;
      validNumber = normalizeNumber(newContact.number);
    } else if (
      err.message?.includes("timeout") ||
      err.message?.includes("ETIMEDOUT") ||
      err.message?.includes("ECONNREFUSED") ||
      err.message?.includes("ENOTFOUND") ||
      err.message?.includes("network") ||
      err.message?.includes("rate")
    ) {
      // Erro de rede/timeout — não salvar contato
      return res.status(503).json({
        error: "ERR_NETWORK_TIMEOUT",
        message:
          "Não foi possível verificar o número devido a um erro de rede ou timeout. Tente novamente mais tarde."
      });
    } else {
      // Número realmente inválido no WhatsApp — manter comportamento atual
      throw err;
    }
  }

  const contact = await CreateContactService({
    ...newContact,
    number: validNumber,
    isWhatsappValid,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "create",
    contact
  });

  // Dispatch webhook for contact.created
  try {
    DispatchBaileysWebhookService({
      eventType: "contact.created",
      companyId,
      whatsappId: contact.whatsappId || undefined,
      data: contact.toJSON()
    }).catch(() => {});
  } catch (e) {}

  return res.status(200).json({ ...contact.toJSON(), whatsappValidated });
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;

  const contact = await ShowContactService(contactId, companyId);

  return res.status(200).json(contact);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const contactData: ContactData = req.body;
  const { companyId } = req.user;
  const { contactId } = req.params;

  const schema = Yup.object().shape({
    name: Yup.string(),
    number: Yup.string().matches(
      /^\d+$/,
      "Invalid number format. Only numbers are allowed."
    ),
    extraInfo: Yup.array().of(
      Yup.object().shape({
        name: Yup.string().required(),
        value: Yup.string().required()
      })
    ),
    // IntegraSac fields — Essenciais
    cpf: Yup.string().optional(),
    rg: Yup.string().optional(),
    birthDate: Yup.date().nullable().optional(),
    gender: Yup.string().optional(),
    // Endereço
    street: Yup.string().optional(),
    addressNumber: Yup.string().optional(),
    complement: Yup.string().optional(),
    neighborhood: Yup.string().optional(),
    city: Yup.string().optional(),
    state: Yup.string().optional(),
    cep: Yup.string().optional(),
    // Geoespacial
    latitude: Yup.number().nullable().optional(),
    longitude: Yup.number().nullable().optional(),
    // Eleitoral
    zonaEleitoral: Yup.string().optional(),
    secaoEleitoral: Yup.string().optional(),
    tituloEleitor: Yup.string().optional(),
    // Profissional
    profession: Yup.string().optional(),
    workplace: Yup.string().optional(),
    worksForPolitician: Yup.boolean().optional(),
    functionRole: Yup.string().optional(),
    // Perfil Político
    politicalParty: Yup.string().optional(),
    socialMedia: Yup.object().nullable().optional(),
    observations: Yup.string().optional(),
    sourceOrigin: Yup.string().optional(),
    voto: Yup.string().optional(),
    sobrenome: Yup.string().optional(),
    nomeTratamento: Yup.string().optional(),
    pessoaRelacionada: Yup.string().optional(),
    unidadeVinculada: Yup.string().optional(),
    orgaoEmissor: Yup.string().optional(),
    estadoCivil: Yup.string().optional(),
    escolaridade: Yup.string().optional(),
    tratamento: Yup.string().optional(),
    telefoneResidencial: Yup.string().optional(),
    telefoneComercial: Yup.string().optional(),
    naturalidadePais: Yup.string().optional(),
    naturalidadeUF: Yup.string().optional(),
    naturalidadeCidade: Yup.string().optional(),
    filiacaoPai: Yup.string().optional(),
    filiacaoMae: Yup.string().optional(),
    familiares: Yup.mixed().optional(),
    cepComercial: Yup.string().optional(),
    streetComercial: Yup.string().optional(),
    addressNumberComercial: Yup.string().optional(),
    complementComercial: Yup.string().optional(),
    neighborhoodComercial: Yup.string().optional(),
    cityComercial: Yup.string().optional(),
    stateComercial: Yup.string().optional()
  });

  try {
    await schema.validate(contactData);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const oldContact = await ShowContactService(contactId, companyId);

  if (
    contactData.number &&
    oldContact.number != contactData.number &&
    oldContact.channel == "whatsapp"
  ) {
    const isGroup =
      oldContact && oldContact.remoteJid
        ? oldContact.remoteJid.endsWith("@g.us")
        : oldContact.isGroup;
    const validNumber = await CheckContactNumber(
      contactData.number,
      companyId,
      isGroup
    );
    const number = validNumber;
    contactData.number = number;
  }

  const contact = await UpdateContactService({
    contactData,
    contactId,
    companyId
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "update",
    contact
  });

  // Dispatch webhook for contact.updated
  try {
    DispatchBaileysWebhookService({
      eventType: "contact.updated",
      companyId,
      whatsappId: contact.whatsappId || undefined,
      data: contact.toJSON()
    }).catch(() => {});
  } catch (e) {}

  return res.status(200).json(contact);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;

  await ShowContactService(contactId, companyId);

  await DeleteContactService(contactId);

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "delete",
    contactId
  });

  return res.status(200).json({ message: "Contact deleted" });
};

export const list = async (req: Request, res: Response): Promise<Response> => {
  const { name } = req.query as unknown as SearchContactParams;
  const { companyId } = req.user;

  const contacts = await SimpleListService({ name, companyId });

  return res.json(contacts);
};

export const assignTagsBulk = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { contactIds, tagIds, skipExisting } = req.body;

  if (!contactIds || !Array.isArray(contactIds) || contactIds.length === 0) {
    throw new AppError("IDs dos contatos são obrigatórios");
  }

  if (!tagIds || !Array.isArray(tagIds) || tagIds.length === 0) {
    throw new AppError("IDs das tags são obrigatórios");
  }

  const result = await AssignTagsBulkService({
    contactIds,
    tagIds,
    companyId,
    skipExisting: skipExisting !== false
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "refresh"
  });

  return res.json(result);
};

export const toggleAcceptAudio = async (
  req: Request,
  res: Response
): Promise<Response> => {
  var { contactId } = req.params;
  const { companyId } = req.user;
  const contact = await ToggleAcceptAudioContactService({ contactId });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "update",
    contact
  });

  return res.status(200).json(contact);
};

export const blockUnblock = async (
  req: Request,
  res: Response
): Promise<Response> => {
  var { contactId } = req.params;
  const { companyId } = req.user;
  const { active } = req.body;

  const contact = await BlockUnblockContactService({
    contactId,
    companyId,
    active
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "update",
    contact
  });

  return res.status(200).json(contact);
};

export const upload = async (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  const file: Express.Multer.File = head(files) as Express.Multer.File;
  const { companyId } = req.user;

  const response = await ImportContactsService(companyId, file);

  const io = getIO();

  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "reload",
    records: response
  });

  return res.status(200).json(response);
};

export const getContactProfileURL = async (req: Request, res: Response) => {
  const { number: rawNumber } = req.params;
  const { companyId } = req.user;

  let profilePicUrl = "";
  let contactId = 0;
  let isWhatsappValid = false;
  let numberForPicCheck = rawNumber.replace(/\\D/g, "");

  try {
    try {
      const checkedNumberResult = await CheckContactNumber(rawNumber, companyId, false);
      isWhatsappValid = true;
      numberForPicCheck = checkedNumberResult.includes("@") ? checkedNumberResult.split("@")[0] : checkedNumberResult;
    } catch (checkError) {
    }

    try {
      profilePicUrl = await GetProfilePicUrl(numberForPicCheck, companyId);

      if (!isWhatsappValid && profilePicUrl && !profilePicUrl.includes("nopicture.png") && !profilePicUrl.endsWith("/nopicture.png")) {
        isWhatsappValid = true;
      }

    } catch (picError) {
      logger.error(`GetProfilePicUrl falhou para ${numberForPicCheck} (company: ${companyId}): ${picError.message}`);
      profilePicUrl = `${process.env.FRONTEND_URL}/nopicture.png`;
    }

    const finalNumberToSearchInDb = numberForPicCheck;

    const contactInstance = await NumberSimpleListService({
      number: finalNumberToSearchInDb,
      companyId: companyId
    });

    if (contactInstance.length > 0) {
      contactId = contactInstance[0].id;
    }

    return res.status(200).json({
      contactId,
      profilePicUrl: profilePicUrl || `${process.env.FRONTEND_URL}/nopicture.png`,
      isWhatsappValid
    });

  } catch (err) {
    logger.error(`Erro geral em getContactProfileURL para ${rawNumber} (company: ${companyId}): ${err.message}`);
    Sentry.captureException(err);
    return res.status(200).json({
      contactId: 0,
      profilePicUrl: `${process.env.FRONTEND_URL}/nopicture.png`,
      isWhatsappValid: false,
      error: "Erro ao processar o perfil do contato."
    });
  }
};

export const getContactVcard = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { name, number } = req.query as IndexGetContactQuery;
  const { companyId } = req.user;

  let vNumber = number;
  const numberDDI = vNumber.toString().substr(0, 2);
  const numberDDD = vNumber.toString().substr(2, 2);
  const numberUser = vNumber.toString().substr(-8, 8);

  if (numberDDD <= "30" && numberDDI === "55") {
    vNumber = `${numberDDI + numberDDD + 9 + numberUser}@s.whatsapp.net`;
  } else if (numberDDD > "30" && numberDDI === "55") {
    vNumber = `${numberDDI + numberDDD + numberUser}@s.whatsapp.net`;
  } else {
    vNumber = `${number}@s.whatsapp.net`;
  }

  const contact = await GetContactService({
    name,
    number,
    companyId
  });

  return res.status(200).json(contact);
};

export const getContactTags = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;

  try {
    const contact = await Contact.findOne({
      where: { id: contactId, companyId },
      include: [
        {
          model: Tag,
          as: "tags",
          through: { attributes: [] },
          where: { kanban: 0 },
          required: false
        }
      ]
    });

    const tags = contact?.tags || [];
    return res.status(200).json({ tags });
  } catch (error) {
    // Fallback: return empty array
    return res.status(200).json({ tags: [] });
  }
};

export const toggleDisableBot = async (
  req: Request,
  res: Response
): Promise<Response> => {
  var { contactId } = req.params;
  const { companyId } = req.user;
  const contact = await ToggleDisableBotContactService({ contactId });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "update",
    contact
  });

  return res.status(200).json(contact);
};

export const updateContactWallet = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { wallets } = req.body;
  const { contactId } = req.params;
  const { companyId } = req.user;

  const contact = await UpdateContactWalletsService({
    wallets,
    contactId,
    companyId
  });

  return res.status(200).json(contact);
};

export const listWhatsapp = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { name } = req.query as unknown as SearchContactParams;
  const { companyId } = req.user;

  const contactsAll = await SimpleListService({ name, companyId });

  const contacts = contactsAll.filter(contact => contact.channel == "whatsapp");

  return res.json(contacts);
};

export const removeAll = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId, id: userId, profile } = req.user;

  if (profile !== "admin") {
    throw new AppError(
      "Apenas administradores podem excluir todos os contatos.",
      403
    );
  }

  try {
    logger.info(`Solicitação de exclusão em massa de contatos: companyId=${companyId}, userId=${userId}`);

    const published = await publishMessage('maintenance', {
      companyId,
      maintenanceType: "deleteAllContacts",
      whatsappId: 0,
      body: "Solicitação de exclusão de todos os contatos",
      timestamp: new Date(),
      type: "maintenance",
      userId: Number(userId)
    });
    
    if (!published) {
      logger.error(
        `❌ Falha ao publicar mensagem de manutenção (deleteAllContacts) no RabbitMQ. CompanyId: ${companyId}, UserId: ${userId}`
      );
      Sentry.captureMessage("Falha ao publicar mensagem de manutenção no RabbitMQ", {
        level: "error" as any,
        extra: { companyId, userId, maintenanceType: "deleteAllContacts" }
      });
      // Não lançar erro - continuar com a operação mesmo se publicação falhar
    }

    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-maintenance`, {
      action: "deleteAllContacts",
      status: "queued",
      timestamp: new Date()
    });

    return res.status(200).json({ message: "Solicitação de exclusão em massa enviada para processamento em segundo plano." });

  } catch (error) {
    Sentry.captureException(error);
    logger.error(`Erro ao solicitar exclusão em massa de contatos para empresa ${companyId} pelo usuário ${userId}: ${error.message}`);
    throw new AppError(
      "Não foi possível iniciar a exclusão em massa de contatos. Tente novamente mais tarde.",
      500
    );
  }
};

/**
 * Registra opt-in de um contato
 */
export const registerOptIn = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { contactId } = req.params;
    const { companyId } = req.user;
    const { source, notes } = req.body;

    const ContactConsentService = (await import("../services/ContactServices/ContactConsentService")).default;
    const consent = await ContactConsentService.registerOptIn(
      parseInt(contactId),
      companyId,
      source || "manual",
      notes
    );

    return res.status(200).json(consent);
  } catch (error: any) {
    logger.error({ error }, "Erro ao registrar opt-in");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Registra opt-out de um contato
 */
export const registerOptOut = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { contactId } = req.params;
    const { companyId } = req.user;
    const { reason, notes } = req.body;

    const ContactConsentService = (await import("../services/ContactServices/ContactConsentService")).default;
    const consent = await ContactConsentService.registerOptOut(
      parseInt(contactId),
      companyId,
      reason,
      notes
    );

    return res.status(200).json(consent);
  } catch (error: any) {
    logger.error({ error }, "Erro ao registrar opt-out");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Obtém consentimento de um contato
 */
export const getConsent = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { contactId } = req.params;
    const { companyId } = req.user;

    const ContactConsentService = (await import("../services/ContactServices/ContactConsentService")).default;
    const consent = await ContactConsentService.getConsent(
      parseInt(contactId),
      companyId
    );

    return res.status(200).json(consent);
  } catch (error: any) {
    logger.error({ error }, "Erro ao obter consentimento");
    return res.status(400).json({ error: error.message });
  }
};

/**
 * Lista consentimentos de uma company
 */
export const listConsents = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const { optIn, contactId } = req.query;

    const ContactConsentService = (await import("../services/ContactServices/ContactConsentService")).default;
    const consents = await ContactConsentService.listConsents(companyId, {
      optIn: optIn === "true" ? true : optIn === "false" ? false : undefined,
      contactId: contactId ? parseInt(contactId as string) : undefined
    });

    return res.status(200).json(consents);
  } catch (error: any) {
    logger.error({ error }, "Erro ao listar consentimentos");
    return res.status(400).json({ error: error.message });
  }
};

export const revalidateWhatsapp = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;

  const contact = await Contact.findOne({
    where: { id: contactId, companyId }
  });

  if (!contact) {
    throw new AppError("Contact not found", 404);
  }

  const validNumber = await CheckContactNumber(contact.number, companyId);
  await contact.update({ number: validNumber, isWhatsappValid: true });

  return res.status(200).json(contact);
};

export const birthdaysToday = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { companyId } = req.user;
    const result = await BirthdayService.getBirthdaysToday(companyId);
    return res.status(200).json(result);
  } catch (error: any) {
    logger.error({ error }, "Erro ao buscar aniversariantes");
    return res.status(500).json({ error: "Erro ao buscar aniversariantes" });
  }
};


export const updateCoordinates = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { contactId } = req.params;
  const { companyId } = req.user;
  const { latitude, longitude } = req.body;

  if (latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: "latitude e longitude são obrigatórios" });
  }

  const contact = await Contact.findOne({ where: { id: contactId, companyId } });
  if (!contact) {
    return res.status(404).json({ error: "Contato não encontrado" });
  }

  await contact.update({ latitude: parseFloat(latitude), longitude: parseFloat(longitude) });
  return res.status(200).json({ id: contact.id, latitude: contact.latitude, longitude: contact.longitude });
};
