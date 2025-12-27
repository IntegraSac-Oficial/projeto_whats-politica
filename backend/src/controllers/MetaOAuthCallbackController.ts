/**
 * Controller para callback OAuth da Meta
 * Usa endpoint fixo sem whatsappId (pois Facebook não aceita wildcards)
 */

import { Request, Response } from "express";
import logger from "../utils/logger";
import Whatsapp from "../models/Whatsapp";
import MetaOAuthService from "../services/MetaAPIServices/MetaOAuthService";
import { StartWhatsAppSession } from "../services/WbotServices/StartWhatsAppSession";
import { getIO } from "../libs/socket";

/**
 * Processa callback OAuth da Meta
 * O whatsappId vem no state (format: whatsappId:randomState)
 */
export const metaOAuthCallback = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    logger.info({ query: req.query, url: req.url }, "📥 Meta OAuth Callback - Request recebido");
    const { code, state } = req.query;

    if (!code || !state) {
      const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("Código ou state OAuth não fornecido")}`;
      return res.redirect(frontendUrl);
    }

    // Extrair whatsappId do state (formato: "whatsappId:randomState")
    const stateParts = (state as string).split(":");
    const whatsappId = stateParts[0];

    if (!whatsappId || isNaN(Number(whatsappId))) {
      const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("State inválido")}`;
      return res.redirect(frontendUrl);
    }

    logger.info({ whatsappId, hasCode: !!code }, "📥 Meta OAuth Callback recebido");

    // Buscar Whatsapp para obter credenciais
    const whatsapp = await Whatsapp.findByPk(parseInt(whatsappId));
    if (!whatsapp) {
      const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("WhatsApp não encontrado")}`;
      return res.redirect(frontendUrl);
    }

    if (!whatsapp.metaAppId || !whatsapp.metaAppSecret) {
      const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("Credenciais Meta não configuradas")}`;
      return res.redirect(frontendUrl);
    }

    // URL de redirecionamento fixa (deve ser exatamente igual à configurada no Facebook)
    const redirectUri = `${process.env.BACKEND_URL || process.env.FRONTEND_URL}/meta/oauth/callback`;

    // Trocar código por token usando credenciais do Whatsapp
    const tokenResponse = await MetaOAuthService.exchangeCodeForToken(
      code as string,
      redirectUri,
      whatsapp.metaAppId,
      whatsapp.metaAppSecret
    );

    // Obter token de longa duração
    const longLivedToken = await MetaOAuthService.getLongLivedToken(
      tokenResponse.access_token,
      whatsapp.metaAppId,
      whatsapp.metaAppSecret
    );

    // Obter WABAs disponíveis
    const wabas = await MetaOAuthService.getWhatsAppBusinessAccounts(
      longLivedToken.access_token
    );

    // Se tiver apenas uma WABA, configurar automaticamente
    if (wabas.length === 1) {
      const waba = wabas[0];
      const phones = await MetaOAuthService.getPhoneNumbers(
        waba.id,
        longLivedToken.access_token
      );

      if (phones.length > 0) {
        const phone = phones[0];
        await MetaOAuthService.configureWhatsApp(parseInt(whatsappId), {
          accessToken: longLivedToken.access_token,
          phoneNumberId: phone.id,
          wabaId: waba.id,
          appId: whatsapp.metaAppId,
          appSecret: whatsapp.metaAppSecret
        });

        // Iniciar sessão
        const updatedWhatsapp = await Whatsapp.findByPk(parseInt(whatsappId));
        if (updatedWhatsapp) {
          await StartWhatsAppSession(updatedWhatsapp, updatedWhatsapp.companyId);
        }

        // Redirecionar para frontend
        const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=connected`;
        return res.redirect(frontendUrl);
      }
    }

    // Se tiver múltiplas WABAs, retornar JSON (não deveria acontecer em redirect, mas manter compatibilidade)
    // Na prática, isso precisa ser tratado no frontend de outra forma
    logger.warn({ whatsappId, wabaCount: wabas.length }, "⚠️ Múltiplas WABAs detectadas no callback OAuth");
    const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent("Múltiplas WABAs detectadas. Use configuração manual.")}`;
    return res.redirect(frontendUrl);
  } catch (error: any) {
    logger.error({ error }, "❌ Erro ao processar callback OAuth Meta");
    const frontendUrl = `${process.env.FRONTEND_URL}/connections?meta=error&error=${encodeURIComponent(error.message || "Erro ao processar callback OAuth")}`;
    return res.redirect(frontendUrl);
  }
};

