/**
 * Controller para webhooks da Meta WhatsApp Cloud API
 */

import { Request, Response } from "express";
import logger from "../utils/logger";
import MetaWebhookService from "../services/MetaAPIServices/MetaWebhookService";
import metaApiConfig from "../config/metaApi";
import crypto from "crypto";
import Whatsapp from "../models/Whatsapp";

class MetaWebhookController {
  /**
   * GET - Verificação do webhook (Meta chama isso para validar)
   */
  async verify(req: Request, res: Response): Promise<Response> {
    try {
      const mode = req.query["hub.mode"];
      const token = req.query["hub.verify_token"];
      const challenge = req.query["hub.challenge"];

      // Verificar se é uma requisição de verificação válida
      // Pode usar token global ou token específico do whatsapp
      const { whatsappId } = req.params;
      
      let verifyToken = metaApiConfig.WEBHOOK_VERIFY_TOKEN;
      
      // Se tiver whatsappId, tentar buscar token específico
      if (whatsappId) {
        try {
          const whatsapp = await Whatsapp.findByPk(whatsappId);
          if (whatsapp?.metaWebhookVerifyToken) {
            verifyToken = whatsapp.metaWebhookVerifyToken;
          }
        } catch (error) {
          logger.warn({ error, whatsappId }, "⚠️ Meta Webhook: Erro ao buscar token específico, usando token global");
        }
      }

      logger.info({ 
        mode, 
        tokenReceived: token ? "***" : "empty",
        tokenExpected: verifyToken ? "***" : "empty",
        tokensMatch: token === verifyToken,
        hasChallenge: !!challenge
      }, "🔍 Meta Webhook: Verificação recebida");

      if (mode === "subscribe" && token === verifyToken) {
        logger.info({ challenge }, "✅ Meta Webhook: Verificação bem-sucedida");
        return res.status(200).send(challenge);
      }

      logger.warn({ 
        mode, 
        tokenReceived: token || "empty",
        tokenExpected: verifyToken || "empty",
        tokensMatch: token === verifyToken
      }, "❌ Meta Webhook: Verificação falhou - tokens não coincidem");
      return res.status(403).json({ error: "Verification failed" });
    } catch (error) {
      logger.error({ error }, "❌ Meta Webhook: Erro na verificação");
      return res.status(500).json({ error: "Internal server error" });
    }
  }

  /**
   * POST - Recebimento de eventos (mensagens, status, etc.)
   */
  async receive(req: Request, res: Response): Promise<Response> {
    // Responder imediatamente com 200 (Meta requer resposta rápida)
    // Processar em background
    res.status(200).send("EVENT_RECEIVED");

    // Processar em background (não esperar)
    (async () => {
      try {
        const body = req.body;
        
        logger.info({ 
          url: req.url, 
          method: req.method,
          hasBody: !!body,
          bodyObject: body?.object,
          entryCount: body?.entry?.length || 0,
          hasSignature: !!req.headers["x-hub-signature-256"]
        }, "📥 Meta Webhook: POST recebido");
        
        // Extrair phone_number_id para verificação de assinatura
        const phoneNumberId = body.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
        
        logger.info({ 
          phoneNumberId,
          hasEntry: !!body.entry,
          entryLength: body.entry?.length,
          firstChangeField: body.entry?.[0]?.changes?.[0]?.field,
          hasMessages: !!body.entry?.[0]?.changes?.[0]?.value?.messages,
          hasStatuses: !!body.entry?.[0]?.changes?.[0]?.value?.statuses
        }, "📥 Meta Webhook: Estrutura do evento");
        
        // Verificar assinatura (opcional mas recomendado)
        const signature = req.headers["x-hub-signature-256"] as string;
        if (signature && !(await this.verifySignature(req, signature, phoneNumberId))) {
          logger.warn({ phoneNumberId }, "⚠️ Meta Webhook: Assinatura inválida");
          return;
        }

        logger.info({ 
          bodyPreview: JSON.stringify(body).substring(0, 1000) 
        }, "📥 Meta Webhook: Corpo do evento (primeiros 1000 chars)");

        // Verificar se é evento do WhatsApp
        if (body.object !== "whatsapp_business_account") {
          logger.warn({ object: body.object }, "⚠️ Meta Webhook: Evento não é do WhatsApp, ignorando");
          return;
        }

        // Processar cada entry
        if (body.entry && Array.isArray(body.entry)) {
          logger.info({ entryCount: body.entry.length }, "📥 Meta Webhook: Processando entries");
          for (const entry of body.entry) {
            await MetaWebhookService.processEntry(entry);
          }
        } else {
          logger.warn("⚠️ Meta Webhook: Nenhuma entry encontrada no evento");
        }
      } catch (error) {
        logger.error({ error }, "❌ Meta Webhook: Erro ao processar evento");
      }
    })();

    // Retornar resposta (já enviada acima)
    return res;
  }

  /**
   * Verifica assinatura do webhook
   * Para multitenant: busca appSecret do Whatsapp identificado pelo phone_number_id
   */
  private async verifySignature(req: Request, signature: string, phoneNumberId?: string): Promise<boolean> {
    try {
      let appSecret: string | null = null;

      // Se tiver phone_number_id, buscar appSecret do Whatsapp correspondente
      if (phoneNumberId) {
        const whatsapp = await Whatsapp.findOne({
          where: { metaPhoneNumberId: phoneNumberId }
        });
        appSecret = whatsapp?.metaAppSecret || null;
      }

      // Fallback para .env se não encontrou no Whatsapp
      if (!appSecret) {
        appSecret = process.env.META_APP_SECRET || null;
      }

      if (!appSecret) {
        logger.warn("⚠️ META_APP_SECRET não configurado, pulando verificação de assinatura");
        return true; // Permite passar se não configurado (para desenvolvimento)
      }

      // Verificar formato da assinatura (deve ser "sha256=HASH")
      if (!signature || !signature.includes("=")) {
        logger.warn({ signature: signature ? "presente mas formato inválido" : "ausente" }, "⚠️ Meta Webhook: Formato de assinatura inválido");
        return true; // Permite passar para não bloquear (pode ajustar para false em produção)
      }

      const signatureHash = signature.split("=")[1];
      if (!signatureHash) {
        logger.warn({ signature }, "⚠️ Meta Webhook: Hash da assinatura não encontrado");
        return true; // Permite passar para não bloquear
      }

      const expectedSignature = crypto
        .createHmac("sha256", appSecret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      // Comparar tamanhos antes de usar timingSafeEqual (evita crash)
      if (expectedSignature.length !== signatureHash.length) {
        logger.warn({ 
          expectedLength: expectedSignature.length, 
          receivedLength: signatureHash.length 
        }, "⚠️ Meta Webhook: Tamanho de assinatura diferente");
        return false;
      }

      const isValid = crypto.timingSafeEqual(
        new Uint8Array(Buffer.from(expectedSignature)),
        new Uint8Array(Buffer.from(signatureHash))
      );

      if (!isValid) {
        logger.warn({ phoneNumberId }, "⚠️ Meta Webhook: Assinatura não confere");
      }

      return isValid;
    } catch (error: any) {
      logger.error({ 
        error: error.message, 
        stack: error.stack,
        phoneNumberId 
      }, "❌ Meta Webhook: Erro ao verificar assinatura");
      return true; // Permite passar em caso de erro para não bloquear o webhook
    }
  }
}

export default new MetaWebhookController();



















