import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Company from "../../models/Company";
import User from "../../models/User";
import sequelize from "../../database";
import CompaniesSettings from "../../models/CompaniesSettings";

interface CompanyData {
  name: string;
  phone?: string;
  email?: string;
  status?: boolean;
  planId?: number;
  dueDate?: string;
  recurrence?: string;
  document?: string;
  paymentMethod?: string;
  password?: string;
  companyUserName?: string;
}

const CreateCompanyService = async (
  companyData: CompanyData
): Promise<Company> => {
  const {
    name,
    phone,
    password,
    email,
    status,
    planId,
    dueDate,
    recurrence,
    document,
    paymentMethod,
    companyUserName
  } = companyData;

  const companySchema = Yup.object().shape({
    name: Yup.string()
      .min(2, "ERR_COMPANY_INVALID_NAME")
      .required("ERR_COMPANY_INVALID_NAME")
  });

  try {
    await companySchema.validate({ name });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const transaction = await sequelize.transaction();

  try {
    const company = await Company.create({
      name,
      phone,
      email,
      status,
      planId,
      dueDate,
      recurrence,
      document,
      paymentMethod
    },
      { transaction: transaction }
    );

    const user = await User.create({
      name: companyUserName ? companyUserName : name,
      email: company.email,
      password: password ? password : "mudar123",
      profile: "admin",
      companyId: company.id
    },
      { transaction: transaction }
    );

    const defaultMessages = {
      transferMessage: "Seu atendimento foi transferido para o setor {{queue}}. Por favor, aguarde.",
      greetingAcceptedMessage: "Olá! Agradecemos pelo seu contato. Meu nome é {{userName}} e vou te atender agora.",
      AcceptCallWhatsappMessage: "Não oferecemos suporte por ligação. Por favor, nos envie uma mensagem de texto.",
      sendQueuePositionMessage: "Olá! Sua posição na fila de atendimento é:"
    }

    await CompaniesSettings.create({
      companyId: company.id,
      scheduleType: "disabled",
      userRating: "disabled",
      sendSignMessage: "enabled",
      sendGreetingMessageOneQueues: "disabled",
      sendFarewellWaitingTicket: "disabled",
      sendGreetingAccepted: "disabled",
      sendQueuePosition: "disabled",
      acceptAudioMessageContact: "enabled",
      hoursCloseTicketsAuto: "disabled",
      userRandom: "disabled",
      chatBotType: "text",
      CheckMsgIsGroup: "disabled",
      acceptCallWhatsapp: "disabled",
      enableLGPD: "disabled",
      requiredTag: "disabled",
      lgpdDeleteMessage: "disabled",
      lgpdHideNumber: "disabled",
      lgpdConsent: "disabled",
      lgpdMessage: "Nós da empresa XXXXX respeitamos a sua privacidade e estamos comprometidos em proteger os seus dados pessoais de acordo com a LGPD (Lei Geral de Proteção de Dados). Ao continuar esta conversa, você concorda com o nosso tratamento dos seus dados para que possamos te atender adequadamente.",
      lgpdLink: "",
      sendMsgTransfTicket: "disabled",
      transferMessage: defaultMessages.transferMessage,
      greetingAcceptedMessage: defaultMessages.greetingAcceptedMessage,
      AcceptCallWhatsappMessage: defaultMessages.AcceptCallWhatsappMessage,
      sendQueuePositionMessage: defaultMessages.sendQueuePositionMessage,
      DirectTicketsToWallets: false,
      closeTicketOnTransfer: false,
      showNotificationPending: false
    }, { transaction: transaction })

    await transaction.commit();

    return company;

  } catch (error) {
    await transaction.rollback();
    throw new AppError("Não foi possível criar a empresa!", error);
  }
};

export default CreateCompanyService;