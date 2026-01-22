/**
 * Serviço para gerenciar templates de mensagem da Meta WhatsApp Cloud API
 */

import axios from "axios";
import logger from "../../utils/logger";
import Whatsapp from "../../models/Whatsapp";
import WhatsappTemplate from "../../models/WhatsappTemplate";
import metaApiConfig from "../../config/metaApi";
import { Op } from "sequelize";
import Message from "../../models/Message";
import Contact from "../../models/Contact";

interface TemplateComponent {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS";
  format?: "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT";
  text?: string;
  example?: any;
  buttons?: any[];
}

interface CreateTemplateRequest {
  name: string;
  language: string;
  category: "AUTHENTICATION" | "MARKETING" | "UTILITY";
  components: TemplateComponent[];
}

class MetaTemplateService {
  /**
   * Lista templates da WABA
   */
  async listTemplates(whatsappId: number): Promise<any[]> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      const response = await axios.get(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
          params: { limit: 100 }
        }
      );

      const templates = response.data.data || [];

      // Sincronizar com banco local
      for (const template of templates) {
        // Extrair motivo de rejeição se disponível
        let rejectionReason = null;
        if (template.status === "REJECTED") {
          // A Meta API pode retornar o motivo em diferentes campos
          rejectionReason = 
            template.quality_score?.reject_reason ||
            template.reject_reason ||
            template.quality?.reject_reason ||
            template.message_template_quality?.reject_reason ||
            "Template rejeitado pela Meta. Verifique as políticas de conteúdo do WhatsApp.";
        }

        await WhatsappTemplate.upsert({
          whatsappId,
          companyId: whatsapp.companyId,
          name: template.name,
          language: template.language,
          category: template.category,
          status: template.status,
          components: template.components,
          metaTemplateId: template.id,
          rejectionReason: rejectionReason
        }, {
          // Atualizar também o rejectionReason se o template já existe
          returning: true
        });
      }

      return templates;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao listar templates");
      throw new Error("Falha ao listar templates");
    }
  }

  /**
   * Cria novo template
   */
  async createTemplate(
    whatsappId: number,
    templateData: CreateTemplateRequest
  ): Promise<any> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      const response = await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        templateData,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` }
        }
      );

      // Salvar no banco local
      await WhatsappTemplate.create({
        whatsappId,
        companyId: whatsapp.companyId,
        name: templateData.name,
        language: templateData.language,
        category: templateData.category,
        status: "PENDING",
        components: templateData.components,
        metaTemplateId: response.data.id
      });

      logger.info({ whatsappId, templateName: templateData.name }, "✅ Template criado");
      
      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao criar template");
      throw new Error(error.response?.data?.error?.message || "Falha ao criar template");
    }
  }

  /**
   * Deleta template
   */
  async deleteTemplate(
    whatsappId: number,
    templateName: string
  ): Promise<boolean> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaWabaId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      await axios.delete(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaWabaId}/message_templates`,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` },
          params: { name: templateName }
        }
      );

      // Remover do banco local
      await WhatsappTemplate.destroy({
        where: { whatsappId, name: templateName }
      });

      logger.info({ whatsappId, templateName }, "✅ Template deletado");
      
      return true;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao deletar template");
      throw new Error("Falha ao deletar template");
    }
  }

  /**
   * Envia mensagem usando template
   */
  async sendTemplateMessage(
    whatsappId: number,
    to: string,
    templateName: string,
    language: string = "pt_BR",
    components?: any[]
  ): Promise<any> {
    try {
      const whatsapp = await Whatsapp.findByPk(whatsappId);
      if (!whatsapp || !whatsapp.metaAccessToken || !whatsapp.metaPhoneNumberId) {
        throw new Error("WhatsApp ou credenciais não encontrados");
      }

      const formattedNumber = to.replace("@s.whatsapp.net", "").replace("@g.us", "");

      const payload: any = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formattedNumber,
        type: "template",
        template: {
          name: templateName,
          language: {
            code: language
          }
        }
      };

      if (components && components.length > 0) {
        payload.template.components = components;
      }

      const response = await axios.post(
        `${metaApiConfig.GRAPH_API_BASE_URL}/${metaApiConfig.GRAPH_API_VERSION}/${whatsapp.metaPhoneNumberId}/messages`,
        payload,
        {
          headers: { Authorization: `Bearer ${whatsapp.metaAccessToken}` }
        }
      );

      logger.info({ whatsappId, templateName, to }, "✅ Template enviado");
      
      return response.data;
    } catch (error: any) {
      logger.error({ error: error.response?.data || error.message }, "❌ Erro ao enviar template");
      throw new Error(error.response?.data?.error?.message || "Falha ao enviar template");
    }
  }

  /**
   * Verifica se precisa usar template (fora da janela de 24h)
   */
  async needsTemplate(
    whatsappId: number,
    contactNumber: string
  ): Promise<boolean> {
    try {
      // Buscar contato
      const contact = await Contact.findOne({
        where: { 
          number: contactNumber.replace(/\D/g, ""),
          companyId: (await Whatsapp.findByPk(whatsappId))?.companyId
        }
      });

      if (!contact) {
        return true; // Novo contato, precisa de template
      }

      // Buscar última mensagem recebida do contato
      const lastMessage = await Message.findOne({
        where: {
          contactId: contact.id,
          fromMe: false,
          createdAt: {
            [Op.gte]: new Date(Date.now() - metaApiConfig.CONVERSATION_WINDOW_MS)
          }
        },
        order: [["createdAt", "DESC"]]
      });

      return !lastMessage; // Se não há mensagem nas últimas 24h, precisa de template
    } catch (error) {
      logger.error({ error, whatsappId, contactNumber }, "Erro ao verificar necessidade de template");
      // Em caso de erro, assumir que precisa de template (mais seguro)
      return true;
    }
  }
}

export default new MetaTemplateService();



















