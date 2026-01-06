import CampaignAuditLog from "../../models/CampaignAuditLog";
import logger from "../../utils/logger";

type AuditAction =
  | "created"
  | "updated"
  | "started"
  | "paused"
  | "restarted"
  | "stopped"
  | "deleted";

export class CampaignAuditService {
  /**
   * Registra ação de auditoria
   */
  static async logAction(
    campaignId: number,
    userId: number | null,
    action: AuditAction,
    details?: string
  ): Promise<void> {
    try {
      await CampaignAuditLog.create({
        campaignId,
        userId,
        action,
        details: details || ""
      });
    } catch (error) {
      logger.error(`Erro ao registrar log de auditoria: ${error.message}`);
    }
  }

  /**
   * Lista logs de auditoria de uma campanha
   */
  static async getAuditLogs(
    campaignId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<{ records: CampaignAuditLog[]; count: number }> {
    try {
      const { count, rows: records } = await CampaignAuditLog.findAndCountAll({
        where: { campaignId },
        limit,
        offset,
        order: [["createdAt", "DESC"]],
        include: [
          {
            model: require("../../models/User").default,
            as: "user",
            attributes: ["id", "name", "email"]
          }
        ]
      });

      return { records, count };
    } catch (error) {
      logger.error(`Erro ao buscar logs de auditoria: ${error.message}`);
      throw error;
    }
  }
}

