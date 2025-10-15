import AppError from "../../errors/AppError";
import Company from "../../models/Company";
import Setting from "../../models/Setting";
import User from "../../models/User";

interface CompanyData {
  name: string;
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
    password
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

  await company.update({
    name,
    phone,
    email: isDefaultCompany ? company.email : email,
    status: isDefaultCompany ? company.status : status,
    planId,
    dueDate,
    recurrence,
    document,
    paymentMethod
  });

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
