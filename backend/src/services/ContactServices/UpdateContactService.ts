import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";
import { isValidCPF, stripCPF } from "../../utils/cpfValidator";
import { isValidCEP, stripCEP } from "../../utils/cepValidator";
import { triggerGeocodingForContact } from "../GeocodingService/GeocodingService";
import logger from "../../utils/logger";

interface ExtraInfo {
  id?: number;
  name: string;
  value: string;
}

interface ContactData {
  email?: string;
  number?: string;
  name?: string;
  acceptAudioMessage?: boolean;
  active?: boolean;
  extraInfo?: ExtraInfo[];
  disableBot?: boolean;
  remoteJid?: string;
  // IntegraSac fields — Essenciais
  cpf?: string;
  rg?: string;
  birthDate?: Date;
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
  latitude?: number;
  longitude?: number;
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
  socialMedia?: object;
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

interface Request {
  contactData: ContactData;
  contactId: string;
  companyId: number;
}

const updateCustomFields = async (
  contactId: number,
  extraInfo: ExtraInfo[]
) => {
  const currentFields = await ContactCustomField.findAll({
    where: { contactId }
  });

  await Promise.all(
    extraInfo.map(async (info: ExtraInfo) => {
      const existingField = currentFields.find(
        field => field.name === info.name
      );
      if (existingField) {
        await existingField.update({ value: info.value });
      } else {
        await ContactCustomField.create({ ...info, contactId });
      }
    })
  );

  await Promise.all(
    currentFields.map(async oldInfo => {
      const stillExists = extraInfo.find(info => info.name === oldInfo.name);
      if (!stillExists) {
        await ContactCustomField.destroy({ where: { id: oldInfo.id } });
      }
    })
  );
};

const UpdateContactService = async ({
  contactData,
  contactId,
  companyId
}: Request): Promise<Contact> => {
  const {
    email,
    name,
    number,
    extraInfo,
    acceptAudioMessage,
    active,
    disableBot,
    remoteJid,
    cpf,
    rg,
    birthDate,
    gender,
    street,
    addressNumber,
    complement,
    neighborhood,
    city,
    state,
    cep,
    latitude,
    longitude,
    zonaEleitoral,
    secaoEleitoral,
    tituloEleitor,
    profession,
    workplace,
    worksForPolitician,
    functionRole,
    politicalParty,
    socialMedia,
    observations,
    sourceOrigin,
    voto,
    sobrenome,
    nomeTratamento,
    pessoaRelacionada,
    unidadeVinculada,
    orgaoEmissor,
    estadoCivil,
    escolaridade,
    tratamento,
    telefoneResidencial,
    telefoneComercial,
    naturalidadePais,
    naturalidadeUF,
    naturalidadeCidade,
    filiacaoPai,
    filiacaoMae,
    familiares,
    cepComercial,
    streetComercial,
    addressNumberComercial,
    complementComercial,
    neighborhoodComercial,
    cityComercial,
    stateComercial
  } = contactData;

  const contact = await Contact.findOne({
    where: { id: contactId },
    include: ["extraInfo"]
  });

  if (!contact) {
    throw new AppError("Contato não encontrado", 404);
  }

  if (contact.companyId !== companyId) {
    throw new AppError("Não é possível alterar registros de outra empresa");
  }

  // Validação de CPF (módulo 11) — Requisito 1.7
  if (cpf && cpf.trim() !== "") {
    if (!isValidCPF(cpf)) {
      throw new AppError("CPF inválido", 400);
    }
  }

  // Validação de CEP (8 dígitos numéricos) — Requisito 1.8
  if (cep && cep.trim() !== "") {
    if (!isValidCEP(cep)) {
      throw new AppError(
        "CEP deve conter exatamente 8 dígitos numéricos",
        400
      );
    }
  }

  // Validação condicional: worksForPolitician exige functionRole — Requisito 1.9
  if (worksForPolitician === true && (!functionRole || functionRole.trim() === "")) {
    throw new AppError(
      "Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo",
      400
    );
  }

  if (extraInfo) {
    await updateCustomFields(contact.id, extraInfo);
  }

  await contact.update({
    name,
    number,
    email,
    acceptAudioMessage,
    active,
    disableBot,
    remoteJid,
    cpf: cpf ? stripCPF(cpf) : cpf,
    rg,
    birthDate,
    gender,
    street,
    addressNumber,
    complement,
    neighborhood,
    city,
    state,
    cep: cep ? stripCEP(cep) : cep,
    latitude,
    longitude,
    zonaEleitoral,
    secaoEleitoral,
    tituloEleitor,
    profession,
    workplace,
    worksForPolitician,
    functionRole,
    politicalParty,
    socialMedia,
    observations,
    sourceOrigin,
    voto,
    sobrenome,
    nomeTratamento,
    pessoaRelacionada,
    unidadeVinculada,
    orgaoEmissor,
    estadoCivil,
    escolaridade,
    tratamento,
    telefoneResidencial,
    telefoneComercial,
    naturalidadePais,
    naturalidadeUF,
    naturalidadeCidade,
    filiacaoPai,
    filiacaoMae,
    familiares,
    cepComercial,
    streetComercial,
    addressNumberComercial,
    complementComercial,
    neighborhoodComercial,
    cityComercial,
    stateComercial
  });

  // Geocodificação assíncrona — Requisito 3.1
  // Dispara quando há dados de endereço (CEP ou endereço completo) e coordenadas ausentes
  const hasAddressData = 
    (cep && cep.trim() !== "") || 
    (street && street.trim() !== "") || 
    (neighborhood && neighborhood.trim() !== "") || 
    (city && city.trim() !== "");

  const coordinatesNotProvided = latitude === undefined && longitude === undefined;
  const contactHasNoCoordinates = contact.latitude === null && contact.longitude === null;

  if (hasAddressData && coordinatesNotProvided && contactHasNoCoordinates) {
    // Fire-and-forget: não bloqueia a resposta
    setImmediate(() => {
      triggerGeocodingForContact(contact.id).catch(err => {
        logger.warn(`Erro ao disparar geocodificação para contato ${contact.id}: ${err.message}`);
      });
    });
  }

  await contact.reload({
    include: ["extraInfo"]
  });

  return contact;
};

export default UpdateContactService;
