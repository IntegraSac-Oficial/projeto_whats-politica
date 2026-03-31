import { Op, Sequelize } from "sequelize";
import Contact from "../models/Contact";
import Setting from "../models/Setting";
import Company from "../models/Company";
import CompaniesSettings from "../models/CompaniesSettings";
import GetDefaultWhatsApp from "../helpers/GetDefaultWhatsApp";
import { SendMessage } from "../helpers/SendMessage";
import { SendMail } from "../helpers/SendMail";
import logger from "../utils/logger";

/**
 * Renderiza template de mensagem substituindo variáveis.
 * Variáveis suportadas: {{name}}, {{politicianName}}
 */
export function renderTemplate(
  template: string,
  contactName: string,
  politicianName: string
): string {
  return template
    .replace(/\{\{name\}\}/g, contactName || "")
    .replace(/\{\{politicianName\}\}/g, politicianName || "");
}

/**
 * Busca o valor de uma Setting por key e companyId.
 */
async function getCompanySetting(
  key: string,
  companyId: number
): Promise<string | null> {
  const setting = await Setting.findOne({
    where: { key, companyId }
  });
  return setting?.value ?? null;
}

/**
 * Seleciona contatos aniversariantes do dia com isWhatsappValid = true.
 */
export async function selectBirthdayContacts(
  companyId: number
): Promise<Contact[]> {
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  return Contact.findAll({
    where: {
      companyId,
      isWhatsappValid: true,
      birthDate: { [Op.ne]: null },
      [Op.and]: [
        Sequelize.literal(
          `EXTRACT(MONTH FROM "Contact"."birthDate") = ${month}`
        ),
        Sequelize.literal(
          `EXTRACT(DAY FROM "Contact"."birthDate") = ${day}`
        )
      ]
    }
  });
}

const BirthdayNotificationJob = {
  async run(): Promise<void> {
    try {
      const companies = await Company.findAll({
        where: { id: { [Op.ne]: 1 } }
      });

      for (const company of companies) {
        try {
          // Check if feature is enabled
          const enabled = await getCompanySetting(
            "birthdayNotificationEnabled",
            company.id
          );
          if (enabled !== "true") continue;

          // Get template
          const template = await getCompanySetting(
            "birthdayMessageTemplate",
            company.id
          );
          if (!template) {
            logger.warn(
              `BirthdayJob: Company ${company.id} sem template configurado.`
            );
            continue;
          }

          // Get politician name from company
          const politicianName = company.name || "";

          // Select birthday contacts
          const contacts = await selectBirthdayContacts(company.id);
          if (contacts.length === 0) continue;

          logger.info(
            `BirthdayJob: Company ${company.id} — ${contacts.length} aniversariante(s).`
          );

          // Get WhatsApp connection
          let whatsapp;
          try {
            whatsapp = await GetDefaultWhatsApp(company.id);
          } catch {
            logger.warn(
              `BirthdayJob: Company ${company.id} sem WhatsApp ativo.`
            );
            continue;
          }

          if (whatsapp.status !== "CONNECTED") {
            logger.warn(
              `BirthdayJob: Company ${company.id} WhatsApp não conectado.`
            );
            continue;
          }

          for (const contact of contacts) {
            try {
              const message = renderTemplate(
                template,
                contact.name,
                politicianName
              );

              let cleanNumber = (contact.number || "").replace(/\D/g, "");
              if (!cleanNumber.startsWith("55")) {
                cleanNumber = "55" + cleanNumber;
              }

              await SendMessage(whatsapp, {
                number: cleanNumber,
                body: message,
                companyId: company.id
              });

              // Register in contact observations
              const now = new Date().toISOString().slice(0, 10);
              const note = `[${now}] Mensagem de aniversário enviada automaticamente.`;
              const currentObs = contact.observations || "";
              await contact.update({
                observations: currentObs
                  ? `${currentObs}\n${note}`
                  : note
              });

              logger.info(
                `BirthdayJob: Mensagem enviada para contato ${contact.id} (Company ${company.id}).`
              );

              // --- Envio de email de aniversário ---
              try {
                const companySettings = await CompaniesSettings.findOne({
                  where: { companyId: company.id }
                });

                if (
                  companySettings &&
                  companySettings.smtpNotificationsEnabled === "true" &&
                  contact.email &&
                  contact.email.trim() !== "" &&
                  companySettings.smtpBirthdayTemplate &&
                  companySettings.smtpBirthdayTemplate.trim() !== ""
                ) {
                  const emailHtml = renderTemplate(
                    companySettings.smtpBirthdayTemplate,
                    contact.name,
                    politicianName
                  );

                  await SendMail({
                    companyId: company.id,
                    to: contact.email,
                    subject: `Feliz Aniversário, ${contact.name}!`,
                    html: emailHtml
                  });

                  const emailNow = new Date().toISOString().slice(0, 10);
                  const emailNote = `[${emailNow}] Email de aniversário enviado automaticamente.`;
                  const currentObsEmail = contact.observations || "";
                  await contact.update({
                    observations: currentObsEmail
                      ? `${currentObsEmail}\n${emailNote}`
                      : emailNote
                  });

                  logger.info(
                    `BirthdayJob: Email enviado para contato ${contact.id} (Company ${company.id}).`
                  );
                }
              } catch (emailErr: any) {
                logger.error(
                  `BirthdayJob: Falha ao enviar email para contato ${contact.id}: ${emailErr.message}`
                );
              }
            } catch (err: any) {
              logger.error(
                `BirthdayJob: Falha ao enviar para contato ${contact.id}: ${err.message}`
              );
              // Mark for retry by appending a note
              const now = new Date().toISOString().slice(0, 10);
              const note = `[${now}] Falha no envio de mensagem de aniversário. Reenvio pendente.`;
              const currentObs = contact.observations || "";
              await contact
                .update({
                  observations: currentObs
                    ? `${currentObs}\n${note}`
                    : note
                })
                .catch(() => {});
            }
          }
        } catch (err: any) {
          logger.error(
            `BirthdayJob: Erro na Company ${company.id}: ${err.message}`
          );
        }
      }
    } catch (err: any) {
      logger.error(`BirthdayJob: Erro geral: ${err.message}`);
    }
  }
};

export default BirthdayNotificationJob;
