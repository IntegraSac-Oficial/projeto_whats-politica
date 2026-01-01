import { Op, Sequelize } from "sequelize";
import Opportunity from "../../models/Opportunity";
import PipelineStage from "../../models/PipelineStage";
import { startOfDay, endOfDay, parseISO, differenceInDays } from "date-fns";

interface Request {
  pipelineId?: number | string;
  companyId: number | string;
  dateStart?: string;
  dateEnd?: string;
}

interface StageMetrics {
  stageId: number;
  stageName: string;
  count: number;
  value: number;
  avgDaysInStage: number;
}

interface Response {
  totalOpportunities: number;
  totalValue: number;
  wonValue: number;
  lostValue: number;
  openValue: number;
  conversionRate: number; // won / total
  stageMetrics: StageMetrics[];
  forecast: number; // soma(value × probabilityRate/100)
}

const PipelineStatisticsService = async (
  data: Request
): Promise<Response> => {
  const { pipelineId, companyId, dateStart, dateEnd } = data;

  // Construir condição Where
  let whereCondition: any = {
    companyId
  };

  if (pipelineId && pipelineId !== "all") {
    whereCondition.pipelineId = pipelineId;
  }

  // Filtro por período (data de criação)
  if (dateStart && dateEnd) {
    whereCondition.createdAt = {
      [Op.between]: [
        startOfDay(parseISO(dateStart)),
        endOfDay(parseISO(dateEnd))
      ]
    };
  }

  // Total de oportunidades
  const totalOpportunities = await Opportunity.count({
    where: whereCondition
  });

  // Valor total
  const totalValueResult = await Opportunity.findAll({
    where: whereCondition,
    attributes: [
      [Sequelize.fn("SUM", Sequelize.col("value")), "totalValue"]
    ],
    raw: true
  }) as any[];
  const totalValue = Number(totalValueResult[0]?.totalValue || 0);

  // Valor ganho
  const wonValueResult = await Opportunity.findAll({
    where: {
      ...whereCondition,
      status: "won"
    },
    attributes: [
      [Sequelize.fn("SUM", Sequelize.col("value")), "wonValue"]
    ],
    raw: true
  }) as any[];
  const wonValue = Number(wonValueResult[0]?.wonValue || 0);

  // Valor perdido
  const lostValueResult = await Opportunity.findAll({
    where: {
      ...whereCondition,
      status: "lost"
    },
    attributes: [
      [Sequelize.fn("SUM", Sequelize.col("value")), "lostValue"]
    ],
    raw: true
  }) as any[];
  const lostValue = Number(lostValueResult[0]?.lostValue || 0);

  // Valor em aberto
  const openValueResult = await Opportunity.findAll({
    where: {
      ...whereCondition,
      status: "open"
    },
    attributes: [
      [Sequelize.fn("SUM", Sequelize.col("value")), "openValue"]
    ],
    raw: true
  }) as any[];
  const openValue = Number(openValueResult[0]?.openValue || 0);

  // Taxa de conversão
  const conversionRate =
    totalOpportunities > 0 ? (wonValue / totalValue) * 100 : 0;

  // Buscar estágios do pipeline
  let stagesWhere: any = {
    companyId,
    status: true
  };

  if (pipelineId && pipelineId !== "all") {
    stagesWhere.pipelineId = pipelineId;
  }

  const stages = await PipelineStage.findAll({
    where: stagesWhere,
    order: [["order", "ASC"]]
  });

  // Métricas por estágio
  const stageMetricsPromises = stages.map(async (stage) => {
    const stageOpportunities = await Opportunity.findAll({
      where: {
        ...whereCondition,
        stageId: stage.id
      },
      attributes: ["id", "value", "createdAt", "updatedAt"]
    });

    const count = stageOpportunities.length;
    const value = stageOpportunities.reduce(
      (sum, opp) => sum + Number(opp.value || 0),
      0
    );

    // Calcular tempo médio no estágio
    let totalDays = 0;
    let countWithDays = 0;

    for (const opp of stageOpportunities) {
      const daysInStage = differenceInDays(
        opp.updatedAt || new Date(),
        opp.createdAt || new Date()
      );
      if (daysInStage >= 0) {
        totalDays += daysInStage;
        countWithDays++;
      }
    }

    const avgDaysInStage =
      countWithDays > 0 ? totalDays / countWithDays : 0;

    return {
      stageId: stage.id,
      stageName: stage.name,
      count,
      value,
      avgDaysInStage: Math.round(avgDaysInStage * 10) / 10
    };
  });

  const stageMetrics = await Promise.all(stageMetricsPromises);

  // Previsão de receita (soma de value × probabilityRate/100 para oportunidades abertas)
  const openOpportunities = await Opportunity.findAll({
    where: {
      ...whereCondition,
      status: "open"
    },
    attributes: ["value", "probabilityRate"]
  });

  const forecast = openOpportunities.reduce((sum, opp) => {
    const value = Number(opp.value || 0);
    const probability = Number(opp.probabilityRate || 0) / 100;
    return sum + value * probability;
  }, 0);

  return {
    totalOpportunities,
    totalValue,
    wonValue,
    lostValue,
    openValue,
    conversionRate: Math.round(conversionRate * 100) / 100,
    stageMetrics,
    forecast: Math.round(forecast * 100) / 100
  };
};

export default PipelineStatisticsService;

