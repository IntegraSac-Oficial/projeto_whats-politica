import AppError from "../../errors/AppError";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Opportunity from "../../models/Opportunity";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
}

const ShowPipelineService = async ({
  pipelineId,
  companyId
}: Request): Promise<Pipeline> => {
  const pipeline = await Pipeline.findOne({
    where: {
      id: pipelineId,
      companyId
    },
    include: [
      {
        model: PipelineStage,
        as: "stages",
        attributes: [
          "id",
          "name",
          "description",
          "color",
          "order",
          "status",
          "isClosed",
          "isWon",
          "isLost",
          "autoMoveOnOrderStatus"
        ],
        order: [["order", "ASC"]]
      }
    ]
  });

  if (!pipeline) {
    throw new AppError("ERR_NO_PIPELINE_FOUND", 404);
  }

  // Adicionar estatísticas
  const totalOpportunities = await Opportunity.count({
    where: {
      pipelineId: pipeline.id,
      companyId
    }
  });

  const totalValue = await Opportunity.sum("value", {
    where: {
      pipelineId: pipeline.id,
      companyId,
      status: "open"
    }
  });

  const pipelineJson = pipeline.toJSON() as any;
  pipelineJson.statistics = {
    totalOpportunities,
    totalValue: totalValue || 0
  };

  return pipelineJson as Pipeline;
};

export default ShowPipelineService;

