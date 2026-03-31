import { Request, Response } from "express";
import { Op, Sequelize } from "sequelize";
import Chamado from "../models/Chamado";
import Contact from "../models/Contact";
import User from "../models/User";
import logger from "../utils/logger";

interface ProductivityRow {
  userId: number;
  userName: string;
  resolvedCount: number;
  inProgressCount: number;
  avgResolutionTimeMinutes: number;
}

/**
 * Compute dateFrom/dateTo from query params.
 * Priority: explicit dateFrom/dateTo > period > default (current month).
 */
export function resolveDateRange(query: {
  dateFrom?: string;
  dateTo?: string;
  period?: string;
}): { dateFrom: Date; dateTo: Date } {
  const now = new Date();

  if (query.dateFrom && query.dateTo) {
    return {
      dateFrom: new Date(`${query.dateFrom}T00:00:00`),
      dateTo: new Date(`${query.dateTo}T23:59:59`)
    };
  }

  if (query.period) {
    const p = query.period.toLowerCase();
    if (p === "day" || p === "dia") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
      return { dateFrom: start, dateTo: end };
    }
    if (p === "week" || p === "semana") {
      const dayOfWeek = now.getDay();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (6 - dayOfWeek), 23, 59, 59);
      return { dateFrom: start, dateTo: end };
    }
  }

  // Default: current month
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return { dateFrom: start, dateTo: end };
}

const RESOLVED_STATUSES = ["resolved", "closed", "concluído", "concluída"];
const IN_PROGRESS_STATUSES = ["em_andamento", "em_analise", "aberto", "nova"];

export const productivity = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { dateFrom, dateTo, period } = req.query as {
    dateFrom?: string;
    dateTo?: string;
    period?: string;
  };

  try {
    const range = resolveDateRange({ dateFrom, dateTo, period });

    // Fetch resolved chamados grouped by userId within the date range
    const resolvedData = await Chamado.findAll({
      where: {
        companyId,
        channel: "proposicao",
        status: { [Op.in]: RESOLVED_STATUSES },
        updatedAt: {
          [Op.between]: [range.dateFrom, range.dateTo] as any
        }
      },
      attributes: [
        "userId",
        [Sequelize.fn("COUNT", Sequelize.col("Chamado.id")), "resolvedCount"],
        [
          Sequelize.fn(
            "AVG",
            Sequelize.literal(
              `EXTRACT(EPOCH FROM ("Chamado"."updatedAt" - "Chamado"."createdAt")) / 60`
            )
          ),
          "avgResolutionTimeMinutes"
        ]
      ],
      include: [
        {
          model: User,
          as: "user",
          attributes: ["name"]
        }
      ],
      group: ["Chamado.userId", "user.id", "user.name"],
      raw: true,
      nest: true
    });

    // Fetch in-progress chamados grouped by userId (no date filter on these — they're currently open)
    const inProgressData = await Chamado.findAll({
      where: {
        companyId,
        channel: "proposicao",
        status: { [Op.in]: IN_PROGRESS_STATUSES }
      },
      attributes: [
        "userId",
        [Sequelize.fn("COUNT", Sequelize.col("Chamado.id")), "inProgressCount"]
      ],
      group: ["Chamado.userId"],
      raw: true
    });

    const inProgressMap = new Map<number, number>();
    for (const row of inProgressData as any[]) {
      inProgressMap.set(Number(row.userId), Number(row.inProgressCount) || 0);
    }

    const rows: ProductivityRow[] = (resolvedData as any[]).map((row: any) => ({
      userId: Number(row.userId),
      userName: row.user?.name || "Sem atendente",
      resolvedCount: Number(row.resolvedCount) || 0,
      inProgressCount: inProgressMap.get(Number(row.userId)) || 0,
      avgResolutionTimeMinutes: Math.round(Number(row.avgResolutionTimeMinutes) || 0)
    }));

    // Include users that have in-progress but no resolved in the period
    for (const [userId, count] of inProgressMap) {
      if (!rows.find(r => r.userId === userId)) {
        // Need to fetch user name
        const user = await User.findByPk(userId, { attributes: ["name"] });
        rows.push({
          userId,
          userName: user?.name || "Sem atendente",
          resolvedCount: 0,
          inProgressCount: count,
          avgResolutionTimeMinutes: 0
        });
      }
    }

    // Sort by resolved count descending
    rows.sort((a, b) => b.resolvedCount - a.resolvedCount);

    return res.status(200).json(rows);
  } catch (error) {
    logger.error("Erro ao gerar relatório de produtividade:", error);
    return res
      .status(500)
      .json({ error: "Erro ao gerar relatório de produtividade" });
  }
};

export const productivityDrilldown = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { companyId } = req.user;
  const { userId } = req.params;
  const { dateFrom, dateTo, period } = req.query as {
    dateFrom?: string;
    dateTo?: string;
    period?: string;
  };

  try {
    const range = resolveDateRange({ dateFrom, dateTo, period });

    const chamados = await Chamado.findAll({
      where: {
        companyId,
        userId: Number(userId),
        channel: "proposicao",
        status: { [Op.in]: RESOLVED_STATUSES },
        updatedAt: {
          [Op.between]: [range.dateFrom, range.dateTo] as any
        }
      },
      include: [
        {
          model: Contact,
          as: "contact",
          attributes: ["id", "name"]
        }
      ],
      order: [["updatedAt", "DESC"]]
    });

    const result = chamados.map(c => ({
      id: c.id,
      title: c.title,
      status: c.status,
      category: c.category,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      contactName: c.contact?.name || null
    }));

    return res.status(200).json(result);
  } catch (error) {
    logger.error("Erro ao gerar drill-down de produtividade:", error);
    return res
      .status(500)
      .json({ error: "Erro ao gerar drill-down de produtividade" });
  }
};
