/**
 * Serviço para gerenciar OAuth e configuração da Meta WhatsApp Cloud API
 */

import axios from "axios";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import metaApiConfig from "../../config/metaApi";
import crypto from "crypto";

interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

interface PhoneNumberInfo {
  id: string;
  display_phone_number: string;
  verified_name: string;
  quality_rating: string;
}

class MetaOAuthService {
  /**
   * Gera URL para início do fluxo OAuth
   * @param whatsappId ID do WhatsApp
   * @param redirectUri URI de redirecionamento
   * @param appId App ID da Meta (do Whatsapp ou fallback para .env)
   */
  async generateOAuthUrl(whatsappId: number, redirectUri: string, appId?: string): Promise<string> {
    const state = crypto.randomBytes(16).toString("hex");
    
    // Buscar appId do Whatsapp se não fornecido
    let clientId = appId;
    if (!clientId) {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      clientId = whatsapp?.metaAppId || process.env.META_APP_ID || "";
    }
    
    if (!clientId) {
      throw new Error("META_APP_ID não configurado. Configure no frontend antes de conectar.");
    }
    
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state: `${whatsappId}:${state}`,
      scope: "whatsapp_business_management,whatsapp_business_messaging",
      response_type: "code"
    });

    // URL do OAuth do Facebook não usa versão da API no dialog
    return `https://www.facebook.com/dialog/oauth?${params.toString()}`;
  }

  /**
   * Troca código de autorização por access token
   * @param code Código OAuth
   * @param redirectUri URI de redirecionamento
   * @param appId App ID da Meta
   * @param appSecret App Secret da Meta
   */
  async exchangeCodeForToken(
    code: string,
    redirectUri: string,
    appId: string,
    appSecret: string
  ): Promise<OAuthTokenResponse> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/oauth/access_token`,
        {
          params: {
            client_id: appId,
            client_secret: appSecret,
            redirect_uri: redirectUri,
            code
          }
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao trocar código por token");
      throw new Error("Falha ao obter token de acesso");
    }
  }

  /**
   * Obtém token de longa duração (60 dias)
   * @param shortLivedToken Token de curta duração
   * @param appId App ID da Meta
   * @param appSecret App Secret da Meta
   */
  async getLongLivedToken(
    shortLivedToken: string,
    appId: string,
    appSecret: string
  ): Promise<OAuthTokenResponse> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/oauth/access_token`,
        {
          params: {
            grant_type: "fb_exchange_token",
            client_id: appId,
            client_secret: appSecret,
            fb_exchange_token: shortLivedToken
          }
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter token de longa duração");
      throw new Error("Falha ao obter token de longa duração");
    }
  }

  /**
   * Obtém informações das WABA (WhatsApp Business Accounts)
   */
  async getWhatsAppBusinessAccounts(accessToken: string): Promise<any[]> {
    try {
      // Primeiro, obter business accounts
      const businessResponse = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/me/businesses`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      const wabas: any[] = [];

      // Para cada business, obter WABAs
      for (const business of businessResponse.data.data || []) {
        const wabaResponse = await axios.get(
          `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${business.id}/owned_whatsapp_business_accounts`,
          {
            headers: { Authorization: `Bearer ${accessToken}` }
          }
        );

        for (const waba of wabaResponse.data.data || []) {
          wabas.push({
            ...waba,
            businessId: business.id,
            businessName: business.name
          });
        }
      }

      return wabas;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter WABAs");
      throw new Error("Falha ao obter contas WhatsApp Business");
    }
  }

  /**
   * Obtém números de telefone de uma WABA
   */
  async getPhoneNumbers(wabaId: string, accessToken: string): Promise<PhoneNumberInfo[]> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${wabaId}/phone_numbers`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      return response.data.data || [];
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "Erro ao obter números de telefone");
      throw new Error("Falha ao obter números de telefone");
    }
  }

  /**
   * Configura webhook na Meta
   */
  async subscribeWebhook(
    wabaId: string,
    accessToken: string,
    webhookUrl: string,
    verifyToken: string
  ): Promise<boolean> {
    try {
      logger.info({ wabaId, webhookUrl }, "🔧 Tentando configurar webhook na Meta");
      
      // IMPORTANTE: Este método apenas assina o app na WABA
      // A URL do webhook precisa ser configurada MANUALMENTE no Facebook Developer
      // Ou via API usando a configuração do app (não da WABA)
      
      // Configurar webhook fields (apenas assina o app)
      await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${wabaId}/subscribed_apps`,
        null,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      logger.info({ wabaId, webhookUrl, verifyToken }, "✅ App assinado na WABA. ⚠️ Configure a URL do webhook manualmente no Facebook Developer!");
      logger.warn({ webhookUrl, verifyToken }, "⚠️ IMPORTANTE: Configure o webhook manualmente no Facebook Developer com esta URL e verify token");
      return true;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message, wabaId, webhookUrl }, "Erro ao assinar app na WABA");
      return false;
    }
  }

  /**
   * Valida token existente
   * @param accessToken Token a validar
   * @param appId App ID da Meta
   * @param appSecret App Secret da Meta
   */
  async validateToken(
    accessToken: string,
    appId: string,
    appSecret: string
  ): Promise<boolean> {
    try {
      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/debug_token`,
        {
          params: {
            input_token: accessToken,
            access_token: `${appId}|${appSecret}`
          }
        }
      );

      return response.data.data?.is_valid === true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Configura WhatsApp com credenciais Meta
   */
  async configureWhatsApp(
    whatsappId: number,
    config: {
      accessToken: string;
      phoneNumberId: string;
      wabaId: string;
      appId?: string | null;
      appSecret?: string | null;
      webhookVerifyToken?: string;
    }
  ): Promise<Whatsapp> {
    const whatsapp = await Whatsapp.findByPk(whatsappId);
    if (!whatsapp) {
      throw new Error("WhatsApp não encontrado");
    }

    // Gerar verify token se não fornecido
    const verifyToken = config.webhookVerifyToken || crypto.randomBytes(32).toString("hex");

    // Preparar dados de atualização
    const updateData: any = {
      provider: "meta",
      metaAccessToken: config.accessToken,
      metaPhoneNumberId: config.phoneNumberId,
      metaWabaId: config.wabaId,
      metaWebhookVerifyToken: verifyToken
    };

    // Apenas atualizar App ID e Secret se fornecidos (opcionais para configuração manual)
    if (config.appId !== undefined && config.appId !== null) {
      updateData.metaAppId = config.appId;
    }
    if (config.appSecret !== undefined && config.appSecret !== null) {
      updateData.metaAppSecret = config.appSecret;
    }

    await whatsapp.update(updateData);

    logger.info({ whatsappId }, "✅ WhatsApp configurado com Meta API");
    
    return whatsapp.reload();
  }
}

export default new MetaOAuthService();



















