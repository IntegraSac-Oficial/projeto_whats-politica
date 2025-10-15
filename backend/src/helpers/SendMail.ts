import nodemailer from "nodemailer";
import logger from "../utils/logger";

interface EmailData {
  to: string;
  subject: string;
  text: string;
}

export const SendMail = async ({
  to,
  subject,
  text
}: EmailData): Promise<void> => {
  try {
    let transporter;

    if (process.env.NODE_ENV === "development" && !process.env.MAIL_HOST) {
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
      html: text
    });

    logger.info(`Email enviado para ${to}`);

    if (process.env.NODE_ENV === "development" && !process.env.MAIL_HOST) {
      logger.info(`URL de visualização: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (error) {
    logger.error("Não consegui enviar o email de verificação", error);
  }
};
