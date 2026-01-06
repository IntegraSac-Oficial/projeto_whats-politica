import CampaignBlacklist from "../../models/CampaignBlacklist";
import CampaignShipping from "../../models/CampaignShipping";
import { Op } from "sequelize";
import logger from "../../utils/logger";
import { getIO } from "../../libs/socket";

/**
 * Palavras que indicam opt-out quando enviadas pelo contato
 */
const OPT_OUT_KEYWORDS = [
  "sair",
  "parar",
  "cancelar",
  "stop",
  "unsubscribe",
  "remover",
  "remova",
  "não quero",
  "não quero mais",
  "não enviar",
  "não envie",
  "opt-out",
  "optout"
];

export class CampaignBlacklistService {
  /**
   * Verifica se um número está na blacklist
   */
  static async isBlacklisted(
    number: string,
    companyId: number
  ): Promise<boolean> {
    try {
      const normalizedNumber = this.normalizeNumber(number);
      const count = await CampaignBlacklist.count({
        where: {
          number: normalizedNumber,
          companyId
        }
      });
      return count > 0;
    } catch (error) {
      logger.error(`Erro ao verificar blacklist: ${error.message}`);
      return false;
    }
  }

  /**
   * Adiciona número à blacklist
   */
  static async addToBlacklist(
    number: string,
    companyId: number,
    reason: string = "Opt-out solicitado pelo contato"
  ): Promise<CampaignBlacklist> {
    try {
      const normalizedNumber = this.normalizeNumber(number);

      const [blacklist, created] = await CampaignBlacklist.findOrCreate({
        where: {
          number: normalizedNumber,
          companyId
        },
        defaults: {
          number: normalizedNumber,
          companyId,
          reason
        }
      });

      if (created) {
        logger.info(
          `Número ${normalizedNumber} adicionado à blacklist da empresa ${companyId}`
        );

        // Cancelar envios pendentes deste número
        const pendingShippings = await CampaignShipping.findAll({
          where: {
            number: normalizedNumber,
            deliveredAt: { [Op.is]: null },
            [Op.or]: [
              { error: { [Op.is]: null } },
              { error: false }
            ]
          },
          include: [
            {
              model: require("../../models/Campaign").default,
              as: "campaign",
              where: { companyId }
            }
          ]
        });

        for (const shipping of pendingShippings) {
          await shipping.update({
            error: true,
            errorMessage: "Contato opt-out (blacklist)"
          });
        }

        // Notificar via Socket.io
        const io = getIO();
        io.of(String(companyId)).emit(`company-${companyId}-campaign-blacklist`, {
          action: "added",
          number: normalizedNumber,
          reason
        });
      }

      return blacklist;
    } catch (error) {
      logger.error(`Erro ao adicionar à blacklist: ${error.message}`);
      throw error;
    }
  }

  /**
   * Remove número da blacklist
   */
  static async removeFromBlacklist(
    number: string,
    companyId: number
  ): Promise<boolean> {
    try {
      const normalizedNumber = this.normalizeNumber(number);
      const deleted = await CampaignBlacklist.destroy({
        where: {
          number: normalizedNumber,
          companyId
        }
      });

      if (deleted > 0) {
        logger.info(
          `Número ${normalizedNumber} removido da blacklist da empresa ${companyId}`
        );

        const io = getIO();
        io.of(String(companyId)).emit(`company-${companyId}-campaign-blacklist`, {
          action: "removed",
          number: normalizedNumber
        });
      }

      return deleted > 0;
    } catch (error) {
      logger.error(`Erro ao remover da blacklist: ${error.message}`);
      return false;
    }
  }

  /**
   * Verifica se mensagem contém palavras de opt-out
   */
  static containsOptOutKeywords(message: string): boolean {
    if (!message) return false;

    const normalized = message
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

    return OPT_OUT_KEYWORDS.some(keyword => normalized.includes(keyword));
  }

  /**
   * Normaliza número de telefone (remove caracteres especiais)
   */
  static normalizeNumber(number: string): string {
    return number.replace(/\D/g, "");
  }

  /**
   * Lista todos os números na blacklist de uma empresa
   */
  static async listBlacklist(
    companyId: number,
    limit: number = 100,
    offset: number = 0
  ): Promise<{ records: CampaignBlacklist[]; count: number }> {
    try {
      const { count, rows: records } = await CampaignBlacklist.findAndCountAll({
        where: { companyId },
        limit,
        offset,
        order: [["createdAt", "DESC"]]
      });

      return { records, count };
    } catch (error) {
      logger.error(`Erro ao listar blacklist: ${error.message}`);
      throw error;
    }
  }
}

