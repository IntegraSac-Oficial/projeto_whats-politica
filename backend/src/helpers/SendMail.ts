import nodemailer from "nodemailer";
import logger from "../utils/logger";
import CompaniesSettings from "../models/CompaniesSettings";
import CryptoService from "../services/CryptoServices/CryptoService";

export interface SendMailOptions {
  companyId: number;
  to: string;
  subject: string;
  html: string;
}

export interface SmtpConfig {
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: string;
  smtpFromName: string;
  smtpFromEmail: string;
}

export const getSmtpConfig = async (
  companyId: number
): Promise<SmtpConfig | null> => {
  try {
    const settings = await CompaniesSettings.findOne({
      where: { companyId }
    });

    if (
      !settings ||
      !settings.smtpHost ||
      !settings.smtpUser
    ) {
      return null;
    }

    let decryptedPass = "";
    if (settings.smtpPass) {
      try {
        const cryptoService = new CryptoService();
        decryptedPass = cryptoService.decrypt(settings.smtpPass);
      } catch (err) {
        logger.warn(
          `Erro ao descriptografar smtpPass para empresa ${companyId}`
        );
      }
    }

    return {
      smtpHost: settings.smtpHost,
      smtpPort: settings.smtpPort || "587",
      smtpUser: settings.smtpUser,
      smtpPass: decryptedPass,
      smtpSecure: settings.smtpSecure || "false",
      smtpFromName: settings.smtpFromName || "",
      smtpFromEmail: settings.smtpFromEmail || settings.smtpUser
    };
  } catch (error) {
    logger.error(
      `Erro ao buscar configurações SMTP para empresa ${companyId}`,
      error
    );
    return null;
  }
};

export const SendMail = async ({
  companyId,
  to,
  subject,
  html
}: SendMailOptions): Promise<void> => {
  try {
    let transporter;

    const smtpConfig = await getSmtpConfig(companyId);

    if (smtpConfig) {
      transporter = nodemailer.createTransport({
        host: smtpConfig.smtpHost,
        port: parseInt(smtpConfig.smtpPort, 10),
        secure: smtpConfig.smtpSecure === "true",
        auth: {
          user: smtpConfig.smtpUser,
          pass: smtpConfig.smtpPass
        }
      });

      const fromName = smtpConfig.smtpFromName || "Sistema de Atendimento";
      const fromEmail = smtpConfig.smtpFromEmail || smtpConfig.smtpUser;

      const info = await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to,
        subject,
        html
      });

      logger.info(`Email enviado para ${to} (empresa ${companyId})`);
      return;
    }

    // Fallback para variáveis de ambiente em modo development
    if (process.env.NODE_ENV === "development") {
      if (!process.env.MAIL_HOST) {
        const testAccount = await nodemailer.createTestAccount();

        transporter = nodemailer.createTransport({
          host: "smtp.ethereal.email",
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });

        logger.info("Usando conta de teste Ethereal para envio de emails");
      } else {
        transporter = nodemailer.createTransport({
          host: process.env.MAIL_HOST,
          port: parseInt(process.env.MAIL_PORT || "587"),
          secure: process.env.MAIL_SECURE === "true",
          auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASS
          }
        });
      }

      const info = await transporter.sendMail({
        from: `"${process.env.MAIL_FROM_NAME || "Sistema de Atendimento"}" <${
          process.env.MAIL_FROM || process.env.MAIL_USER
        }>`,
        to,
        subject,
        html
      });

      logger.info(`Email enviado para ${to} (fallback development)`);

      if (!process.env.MAIL_HOST) {
        logger.info(
          `URL de visualização: ${nodemailer.getTestMessageUrl(info)}`
        );
      }

      return;
    }

    // Produção sem config SMTP — logar erro e não enviar
    logger.error(
      `Empresa ${companyId} não possui configurações SMTP. Email não enviado para ${to}.`
    );
  } catch (error) {
    logger.error("Não consegui enviar o email", error);
  }
};
