import AppError from "../../errors/AppError";
import Company from "../../models/Company";
import Setting from "../../models/Setting";
import User from "../../models/User";

interface CompanyData {
  name?: string;
  id?: number | string;
  phone?: string;
  email?: string;
  status?: boolean;
  planId?: number;
  campaignsEnabled?: boolean;
  dueDate?: string;
  recurrence?: string;
  document?: string;
  paymentMethod?: string;
  password?: string;
  ttsProvider?: string;
  ttsConfig?: {
    apiKey?: string;
    azureRegion?: string;
    voice?: string;
    format?: string;
    speed?: number;
    expressiveness?: number;
    sentenceSilence?: number;
  };
  // Endereço
  street?: string;
  addressNumber?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  cep?: string;
  mandateType?: string;
  politicianName?: string;
  politicalParty?: string;
  politicianCity?: string;
  politicianState?: string;
  politicianAlias?: string;
  politicianMaritalStatus?: string;
  politicianEmail?: string;
  politicianPhone?: string;
}

const UpdateCompanyService = async (
  companyData: CompanyData
): Promise<Company> => {
  const company = await Company.findByPk(companyData.id);
  const {
    name,
    phone,
    email,
    status,
    planId,
    campaignsEnabled,
    dueDate,
    recurrence,
    document,
    paymentMethod,
    password,
    ttsProvider,
    ttsConfig,
    street,
    addressNumber,
    complement,
    neighborhood,
    city,
    state,
    cep,
    mandateType,
    politicianName,
    politicalParty,
    politicianCity,
    politicianState,
    politicianAlias,
    politicianMaritalStatus,
    politicianEmail,
    politicianPhone
  } = companyData;

  if (!company) {
    throw new AppError("ERR_NO_COMPANY_FOUND", 404);
  }

  const isDefaultCompany = String(company.id) === "1";

  if (isDefaultCompany) {
    if (email && email !== company.email) {
      throw new AppError("ERR_FORBIDDEN_UPDATE_DEFAULT_COMPANY_EMAIL", 403);
    }
    if (typeof password === "string" && password.trim() !== "") {
      throw new AppError("ERR_FORBIDDEN_UPDATE_DEFAULT_COMPANY_PASSWORD", 403);
    }
    if (typeof status === "boolean" && status !== company.status) {
      throw new AppError("ERR_FORBIDDEN_UPDATE_DEFAULT_COMPANY_STATUS", 403);
    }
  }

  // Só validar e atualizar usuário se email for fornecido
  if (email) {
    const existUser = await User.findOne({
      where: {
        companyId: company.id,
        email: email
      }
    });

    if (existUser && existUser.email !== company.email) {
      throw new AppError("Usuário já existe com esse e-mail!", 404);
    }

    const user = await User.findOne({
      where: {
        companyId: company.id,
        email: company.email
      }
    });

    if (!user) {
      throw new AppError("ERR_NO_USER_FOUND", 404);
    }

    if (!isDefaultCompany) {
      await user.update({ email, password });
    } else {
      await user.update({});
    }
  }

  // Atualizar empresa com apenas os campos fornecidos
  const updateData: any = {};
  
  if (name !== undefined) updateData.name = name;
  if (phone !== undefined) updateData.phone = phone;
  if (email !== undefined) updateData.email = isDefaultCompany ? company.email : email;
  if (status !== undefined) updateData.status = isDefaultCompany ? company.status : status;
  if (planId !== undefined) updateData.planId = planId;
  if (dueDate !== undefined) updateData.dueDate = dueDate;
  if (recurrence !== undefined) updateData.recurrence = recurrence;
  if (document !== undefined) updateData.document = document;
  if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod;
  if (ttsProvider !== undefined) updateData.ttsProvider = ttsProvider;
  if (ttsConfig !== undefined) updateData.ttsConfig = ttsConfig;
  if (street !== undefined) updateData.street = street;
  if (addressNumber !== undefined) updateData.addressNumber = addressNumber;
  if (complement !== undefined) updateData.complement = complement;
  if (neighborhood !== undefined) updateData.neighborhood = neighborhood;
  if (city !== undefined) updateData.city = city;
  if (state !== undefined) updateData.state = state;
  if (cep !== undefined) updateData.cep = cep;
  if (mandateType !== undefined) updateData.mandateType = mandateType;
  if (politicianName !== undefined) updateData.politicianName = politicianName;
  if (politicalParty !== undefined) updateData.politicalParty = politicalParty;
  if (politicianCity !== undefined) updateData.politicianCity = politicianCity;
  if (politicianState !== undefined) updateData.politicianState = politicianState;
  if (politicianAlias !== undefined) updateData.politicianAlias = politicianAlias;
  if (politicianMaritalStatus !== undefined) updateData.politicianMaritalStatus = politicianMaritalStatus;
  if (politicianEmail !== undefined) updateData.politicianEmail = politicianEmail;
  if (politicianPhone !== undefined) updateData.politicianPhone = politicianPhone;

  await company.update(updateData);

  if (companyData.campaignsEnabled !== undefined) {
    const [setting, created] = await Setting.findOrCreate({
      where: {
        companyId: company.id,
        key: "campaignsEnabled"
      },
      defaults: {
        companyId: company.id,
        key: "campaignsEnabled",
        value: `${campaignsEnabled}`
      }
    });
    if (!created) {
      await setting.update({ value: `${campaignsEnabled}` });
    }
  }

  return company;
};

export default UpdateCompanyService;
