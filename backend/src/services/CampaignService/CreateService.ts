import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Campaign from "../../models/Campaign";
import ContactList from "../../models/ContactList";
import Whatsapp from "../../models/Whatsapp";
import User from "../../models/User";
import Queue from "../../models/Queue";
import CompaniesSettings from "../../models/CompaniesSettings";
import logger from "../../utils/logger";

interface Data {
  name: string;
  status: string;
  confirmation: boolean;
  scheduledAt: string;
  companyId: number;
  contactListId: number;
  whatsappId?: number | string;
  message1?: string;
  message2?: string;
  message3?: string;
  message4?: string;
  message5?: string;
  confirmationMessage1?: string;
  confirmationMessage2?: string;
  confirmationMessage3?: string;
  confirmationMessage4?: string;
  confirmationMessage5?: string;
  userId: number | string;
  queueId: number | string;
  statusTicket: string;
  openTicket: string;
  confirmationTimeoutHours?: number | null;
  channel?: string;
  emailSubject?: string;
}

const CreateService = async (data: Data): Promise<Campaign> => {
  const { name } = data;

  const ticketnoteSchema = Yup.object().shape({
    name: Yup.string()
      .min(3, "ERR_CAMPAIGN_INVALID_NAME")
      .required("ERR_CAMPAIGN_REQUIRED")
  });

  try {
    await ticketnoteSchema.validate({ name });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  if (data.scheduledAt != null && data.scheduledAt != "") {
    data.status = "PROGRAMADA";
  }

  // Verificar se WhatsApp está conectado antes de criar campanha
  if (data.whatsappId) {
    const whatsappId = typeof data.whatsappId === "string" ? Number(data.whatsappId) : data.whatsappId;
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new AppError("WhatsApp não encontrado");
    }
    if (whatsapp.status !== "CONNECTED") {
      throw new AppError(
        `WhatsApp "${whatsapp.name}" não está conectado. Conecte o WhatsApp antes de criar a campanha.`
      );
    }
  }

  // Validar configurações SMTP para campanhas de email
  if (data.channel === "email") {
    const companySettings = await CompaniesSettings.findOne({
      where: { companyId: data.companyId }
    });

    if (
      !companySettings ||
      companySettings.smtpEnabled !== "true" ||
      !companySettings.smtpHost ||
      companySettings.smtpHost.trim() === ""
    ) {
      throw new AppError(
        "SMTP não está configurado ou habilitado para esta empresa. Configure o SMTP antes de criar uma campanha de email.",
        400
      );
    }
  }

  const record = await Campaign.create(data);

  await record.reload({
    include: [
      { model: ContactList },
      { model: Whatsapp, attributes: ["id", "name"] },
      { model: User, attributes: ["id", "name"] },
      { model: Queue, attributes: ["id", "name"] }
    ]
  });

  return record;
};

export default CreateService;
