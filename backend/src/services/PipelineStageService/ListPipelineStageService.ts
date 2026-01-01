import PipelineStage from "../../models/PipelineStage";
import Opportunity from "../../models/Opportunity";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
}

interface StageWithCount extends PipelineStage {
  opportunityCount?: number;
}

const ListPipelineStageService = async ({
  pipelineId,
  companyId
}: Request): Promise<StageWithCount[]> => {
  const stages = await PipelineStage.findAll({
    where: {
      pipelineId,
      companyId,
      status: true
    },
    order: [["order", "ASC"]]
  });

  // Adicionar contagem de oportunidades para cada estágio
  const stagesWithCounts = await Promise.all(
    stages.map(async (stage) => {
      const opportunityCount = await Opportunity.count({
        where: {
          stageId: stage.id,
          companyId
        }
      });

      const stageJson = stage.toJSON() as any;
      stageJson.opportunityCount = opportunityCount;

      return stageJson;
    })
  );

  return stagesWithCounts as any;
};

export default ListPipelineStageService;

