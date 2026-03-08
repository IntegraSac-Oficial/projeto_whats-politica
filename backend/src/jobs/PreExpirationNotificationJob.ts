import { Op } from "sequelize";
import moment from "moment";
import Company from "../models/Company";
import GetDefaultWhatsApp from "../helpers/GetDefaultWhatsApp";
import { SendMessage } from "../helpers/SendMessage";
import logger from "../utils/logger";

const PRE_EXPIRATION_DAYS = 3;

function buildPreExpirationMessage(companyName: string, dueDate: string): string {
  return (
    `Olá! Informamos que a assinatura da empresa *${companyName}* vence em breve, no dia ${dueDate}.\n\n` +
    `Acesse o sistema para regularizar sua assinatura e evitar a interrupção dos serviços.`
  );
}

function buildExpiredMessage(companyName: string, dueDate: string): string {
  return (
    `Olá! Informamos que a assinatura da empresa *${companyName}* está vencida desde ${dueDate}.\n\n` +
    `Acesse o sistema e regularize sua assinatura para evitar o bloqueio dos serviços.`
  );
}

export interface NotifyResult {
  companyId: number;
  companyName: string;
  success: boolean;
  error?: string;
}

/**
 * Envia notificação WhatsApp para uma empresa específica.
 * Usa o WhatsApp do superadmin (company 1) para enviar a mensagem.
 */
export async function notifyCompany(company: Company): Promise<NotifyResult> {
  const result: NotifyResult = { companyId: company.id, companyName: company.name, success: false };

  try {
    if (!company.phone || !/\d/.test(company.phone)) {
      result.error = "Sem número de telefone válido.";
      return result;
    }

    // Usar WhatsApp do superadmin (company 1) para enviar notificações
    let whatsapp;
    try {
      whatsapp = await GetDefaultWhatsApp(1);
    } catch (err: any) {
      result.error = `Sem conexão WhatsApp do superadmin: ${err.message}`;
      return result;
    }

    if (whatsapp.status !== "CONNECTED") {
      result.error = "WhatsApp do superadmin não conectado.";
      return result;
    }

    const formattedDueDate = moment(company.dueDate).format("DD/MM/YYYY");
    const now = moment();
    const dueMoment = moment(company.dueDate);
    const isExpired = now.isAfter(dueMoment, "day");

    const message = isExpired
      ? buildExpiredMessage(company.name, formattedDueDate)
      : buildPreExpirationMessage(company.name, formattedDueDate);

    // Limpar número: remover tudo que não é dígito e garantir código do país
    let cleanPhone = company.phone.replace(/\D/g, "");
    if (!cleanPhone.startsWith("55")) {
      cleanPhone = "55" + cleanPhone;
    }

    await SendMessage(whatsapp, {
      number: cleanPhone,
      body: message,
      companyId: company.id
    });

    await company.update({ lastPreExpirationNotification: new Date() });

    result.success = true;
    return result;
  } catch (err: any) {
    result.error = err.message;
    return result;
  }
}

const PreExpirationNotificationJob = {
  async run(): Promise<void> {
    try {
      const targetDate = moment().add(PRE_EXPIRATION_DAYS, "days").format("YYYY-MM-DD");
      const targetStart = `${targetDate} 00:00:00`;
      const targetEnd = `${targetDate} 23:59:59`;

      const companies = await Company.findAll({
        where: {
          id: { [Op.ne]: 1 },
          dueDate: { [Op.between]: [targetStart, targetEnd] as any }
        }
      });

      if (companies.length === 0) {
        logger.info("PreExpirationNotificationJob: nenhuma empresa com vencimento em 3 dias.");
        return;
      }

      logger.info(`PreExpirationNotificationJob: ${companies.length} empresa(s) encontrada(s).`);

      for (const company of companies) {
        try {
          // Verificar se já foi notificada neste ciclo
          if (company.lastPreExpirationNotification) {
            const lastNotif = moment(company.lastPreExpirationNotification);
            const dueMoment = moment(company.dueDate);
            if (
              lastNotif.isSameOrAfter(dueMoment.clone().subtract(PRE_EXPIRATION_DAYS, "days"), "day") &&
              lastNotif.isSameOrBefore(dueMoment, "day")
            ) {
              logger.info(`PreExpirationNotificationJob: Company ${company.id} já notificada neste ciclo.`);
              continue;
            }
          }

          const result = await notifyCompany(company);
          if (result.success) {
            logger.info(`PreExpirationNotificationJob: Notificação enviada para Company ${company.id}.`);
          } else {
            logger.warn(`PreExpirationNotificationJob: Company ${company.id}: ${result.error}`);
          }
        } catch (err: any) {
          logger.error(`PreExpirationNotificationJob: Erro na Company ${company.id}: ${err.message}`);
        }
      }
    } catch (err: any) {
      logger.error(`PreExpirationNotificationJob: Erro geral: ${err.message}`);
    }
  }
};

export default PreExpirationNotificationJob;
