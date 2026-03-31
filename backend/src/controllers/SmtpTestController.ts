import { Request, Response } from "express";
import nodemailer from "nodemailer";
import { getSmtpConfig } from "../helpers/SendMail";
import logger from "../utils/logger";

/**
 * POST /smtp/test
 * Tests the SMTP connection for the authenticated user's company
 * by sending a test email to the configured smtpFromEmail address.
 * Validates: Requirements 3.2, 3.3, 3.4
 */
export const testSmtpConnection = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;

  try {
    const smtpConfig = await getSmtpConfig(companyId);

    if (!smtpConfig) {
      return res.status(400).json({
        success: false,
        error:
          "Configurações SMTP não encontradas. Verifique se o Host e Usuário SMTP estão preenchidos."
      });
    }

    const transporter = nodemailer.createTransport({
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

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: fromEmail,
      subject: "Teste de Conexão SMTP",
      html: "<p>Este é um email de teste para verificar a configuração SMTP. Se você recebeu este email, a conexão está funcionando corretamente.</p>"
    });

    logger.info(
      `Teste SMTP bem-sucedido para empresa ${companyId} (${fromEmail})`
    );

    return res.json({
      success: true,
      message: "Conexão SMTP testada com sucesso! Email de teste enviado."
    });
  } catch (err: any) {
    const errorMessage =
      err.message || "Erro desconhecido ao testar conexão SMTP";

    logger.error(
      `Falha no teste SMTP para empresa ${companyId}: ${errorMessage}`
    );

    return res.status(400).json({
      success: false,
      error: errorMessage
    });
  }
};
