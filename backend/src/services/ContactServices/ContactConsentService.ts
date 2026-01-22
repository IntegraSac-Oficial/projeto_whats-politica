/**
 * Serviço para gerenciar consentimento (opt-in/opt-out) de contatos
 */

import logger from "../../utils/logger";
import ContactConsent from "../../models/ContactConsent";
import Contact from "../../models/Contact";
import { Op } from "sequelize";

class ContactConsentService {
  /**
   * Verifica se contato tem opt-in ativo
   */
  async hasOptIn(contactId: number, companyId: number): Promise<boolean> {
    try {
      const consent = await ContactConsent.findOne({
        where: { contactId, companyId }
      });

      // Se não existe registro, assumir opt-in (compatibilidade com sistema existente)
      if (!consent) {
        return true;
      }

      return consent.optIn === true;
    } catch (error) {
      logger.error({ error, contactId, companyId }, "Erro ao verificar opt-in");
      // Em caso de erro, assumir opt-in (mais seguro para não bloquear mensagens legítimas)
      return true;
    }
  }

  /**
   * Registra opt-in de um contato
   */
  async registerOptIn(
    contactId: number,
    companyId: number,
    source: string = "manual",
    notes?: string
  ): Promise<ContactConsent> {
    try {
      const [consent, created] = await ContactConsent.findOrCreate({
        where: { contactId, companyId },
        defaults: {
          contactId,
          companyId,
          optIn: true,
          optInDate: new Date(),
          optInSource: source,
          notes
        }
      });

      if (!created && !consent.optIn) {
        // Se já existia mas estava opt-out, atualizar para opt-in
        await consent.update({
          optIn: true,
          optInDate: new Date(),
          optInSource: source,
          optOutDate: null,
          optOutReason: null,
          notes
        });
      } else if (!created) {
        // Se já existe e está opt-in, apenas atualizar data e source
        await consent.update({
          optInDate: new Date(),
          optInSource: source,
          notes
        });
      }

      logger.info({ contactId, companyId, source }, "✅ Opt-in registrado");
      return consent.reload();
    } catch (error) {
      logger.error({ error, contactId, companyId }, "Erro ao registrar opt-in");
      throw new Error("Falha ao registrar opt-in");
    }
  }

  /**
   * Registra opt-out de um contato
   */
  async registerOptOut(
    contactId: number,
    companyId: number,
    reason?: string,
    notes?: string
  ): Promise<ContactConsent> {
    try {
      const [consent, created] = await ContactConsent.findOrCreate({
        where: { contactId, companyId },
        defaults: {
          contactId,
          companyId,
          optIn: false,
          optOutDate: new Date(),
          optOutReason: reason,
          notes
        }
      });

      if (!created) {
        await consent.update({
          optIn: false,
          optOutDate: new Date(),
          optOutReason: reason,
          notes
        });
      }

      logger.info({ contactId, companyId, reason }, "✅ Opt-out registrado");
      return consent.reload();
    } catch (error) {
      logger.error({ error, contactId, companyId }, "Erro ao registrar opt-out");
      throw new Error("Falha ao registrar opt-out");
    }
  }

  /**
   * Obtém consentimento de um contato
   */
  async getConsent(contactId: number, companyId: number): Promise<ContactConsent | null> {
    try {
      return await ContactConsent.findOne({
        where: { contactId, companyId }
      });
    } catch (error) {
      logger.error({ error, contactId, companyId }, "Erro ao obter consentimento");
      return null;
    }
  }

  /**
   * Lista todos os consentimentos de uma company
   */
  async listConsents(
    companyId: number,
    filters?: {
      optIn?: boolean;
      contactId?: number;
    }
  ): Promise<ContactConsent[]> {
    try {
      const where: any = { companyId };
      
      if (filters?.optIn !== undefined) {
        where.optIn = filters.optIn;
      }
      
      if (filters?.contactId) {
        where.contactId = filters.contactId;
      }

      return await ContactConsent.findAll({
        where,
        include: [
          {
            model: Contact,
            attributes: ["id", "name", "number"]
          }
        ],
        order: [["updatedAt", "DESC"]]
      });
    } catch (error) {
      logger.error({ error, companyId }, "Erro ao listar consentimentos");
      return [];
    }
  }
}

export default new ContactConsentService();

