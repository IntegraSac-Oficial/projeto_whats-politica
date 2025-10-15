import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";

type Request = {
  companyId: number;
  column: string;
};

const FindCompanySettingOneService = async ({ companyId, column }: Request): Promise<any> => {
  try {
    const validColumns = [
      "id", "companyId", "hoursCloseTicketsAuto", "chatBotType", "acceptCallWhatsapp",
      "userRandom", "sendGreetingMessageOneQueues", "sendSignMessage", "sendFarewellWaitingTicket",
      "userRating", "sendGreetingAccepted", "CheckMsgIsGroup", "sendQueuePosition", "scheduleType",
      "acceptAudioMessageContact", "sendMsgTransfTicket", "enableLGPD", "requiredTag",
      "lgpdDeleteMessage", "lgpdHideNumber", "lgpdConsent", "lgpdLink", "lgpdMessage",
      "DirectTicketsToWallets", "closeTicketOnTransfer", "transferMessage",
      "greetingAcceptedMessage", "AcceptCallWhatsappMessage", "sendQueuePositionMessage",
      "showNotificationPending", "createdAt", "updatedAt"
    ];

    if (!validColumns.includes(column)) {
      throw new AppError(`Coluna inválida: ${column}`, 400);
    }

    const setting = await CompaniesSettings.findOne({
      where: { companyId },
      attributes: [column]
    });

    if (!setting) {
      return [{ [column]: null }];
    }

    return [setting.get({ plain: true })];
  } catch (error) {
    console.error("Erro ao buscar configuração da empresa:", error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Erro ao buscar configuração da empresa", 500);
  }
};

export default FindCompanySettingOneService;