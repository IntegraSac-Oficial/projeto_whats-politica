import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";
import { isValidCPF, stripCPF } from "../../utils/cpfValidator";
import { isValidCEP, stripCEP } from "../../utils/cepValidator";
import { triggerGeocodingForContact } from "../GeocodingService/GeocodingService";
import logger from "../../utils/logger";

interface ExtraInfo {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  email?: string;
  profilePicUrl?: string;
  acceptAudioMessage?: boolean;
  active?: boolean;
  companyId: number;
  extraInfo?: ExtraInfo[];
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
  isWhatsappValid?: boolean;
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

const CreateContactService = async ({
  name,
  number,
  email = "",
  acceptAudioMessage,
  active,
  companyId,
  extraInfo = [],
  remoteJid = "",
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
  isWhatsappValid,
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
}: Request): Promise<Contact> => {
  const numberExists = await Contact.findOne({
    where: { number, companyId }
  });
  if (numberExists) {
    throw new AppError("ERR_DUPLICATED_CONTACT");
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

  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  const acceptAudioMessageContact =
    settings?.acceptAudioMessageContact === "enabled";

  const contact = await Contact.create(
    {
      name,
      number,
      email,
      acceptAudioMessage: acceptAudioMessageContact,
      active,
      companyId,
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
      isWhatsappValid,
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
    },
    {
      include: ["extraInfo"]
    }
  );

  if (extraInfo && extraInfo.length > 0) {
    for (const info of extraInfo) {
      await ContactCustomField.create({
        name: info.name,
        value: info.value,
        contactId: contact.id
      });
    }
  }

  // Geocodificação assíncrona — Requisito 3.1
  // Dispara quando há dados de endereço (CEP ou endereço completo) e coordenadas ausentes
  const hasAddressData = 
    (cep && cep.trim() !== "") || 
    (street && street.trim() !== "") || 
    (neighborhood && neighborhood.trim() !== "") || 
    (city && city.trim() !== "");

  const coordinatesNotProvided = latitude === undefined && longitude === undefined;

  if (hasAddressData && coordinatesNotProvided) {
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

export default CreateContactService;
