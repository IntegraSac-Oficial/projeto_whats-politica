import sequelize from "../../database";
import AppError from "../../errors/AppError";
import { QueryTypes } from "sequelize";
import CompaniesSettings from "../../models/CompaniesSettings";

type Params = {
  companyId: number,
  column: string,
  data: any
};

const UpdateCompanySettingsService = async ({ companyId, column, data }: Params): Promise<any> => {
  try {
    const validColumns = [
      "id", "companyId", "hoursCloseTicketsAuto", "chatBotType", "acceptCallWhatsapp",
      "userRandom", "sendGreetingMessageOneQueues", "sendSignMessage", "sendFarewellWaitingTicket",
      "userRating", "sendGreetingAccepted", "CheckMsgIsGroup", "sendQueuePosition", "scheduleType",
      "acceptAudioMessageContact", "sendMsgTransfTicket", "enableLGPD", "requiredTag",
      "lgpdDeleteMessage", "lgpdHideNumber", "lgpdConsent", "lgpdLink", "lgpdMessage",
      "DirectTicketsToWallets", "closeTicketOnTransfer", "transferMessage",
      "greetingAcceptedMessage", "AcceptCallWhatsappMessage", "sendQueuePositionMessage",
      "showNotificationPending", "useAiTranscriber", "aiTranscriberOpenAiApiKey",
      "aiTranscriberGroqApiKey", "aiTranscriberGeminiApiKey",
      "aiTranscriptionExecutionMethodOnNormalTickets", "aiTranscriptionExecutionMethodOnGroupTickets",
      "aiTranscriptionPrivateModeOnNormalTickets", "aiTranscriptionPrivateModeOnGroupTickets",
      "aiTranscriptionModelOnNormalTickets", "aiTranscriptionModelOnGroupTickets",
      "useTextCorrector", "textCorrectorModel", "textCorrectorOpenAiApiKey",
      "textCorrectorGroqApiKey", "textCorrectorGeminiApiKey",
      "smtpHost", "smtpPort", "smtpUser", "smtpPass", "smtpSecure",
      "smtpFromName", "smtpFromEmail", "smtpEnabled", "smtpNotificationsEnabled",
      "smtpBirthdayTemplate", "smtpRateLimitDelay",
      "createdAt", "updatedAt"
    ];

    if (!validColumns.includes(column)) {
      throw new AppError(`Coluna inválida: ${column}`, 400);
    }

    await sequelize.query(
      `UPDATE "CompaniesSettings" SET "${column}" = :data WHERE "companyId" = :companyId`,
      {
        replacements: { data, companyId },
        type: QueryTypes.UPDATE
      }
    );

    const updatedSetting = await CompaniesSettings.findOne({
      where: { companyId },
      attributes: [column]
    });

    return updatedSetting;
  } catch (error) {
    console.error("Erro ao atualizar configuração da empresa:", error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Erro ao atualizar configuração da empresa", 500);
  }
};

export default UpdateCompanySettingsService;