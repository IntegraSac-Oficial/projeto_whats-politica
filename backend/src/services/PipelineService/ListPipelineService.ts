import { Op } from "sequelize";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Opportunity from "../../models/Opportunity";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  type?: string;
  status?: boolean;
}

interface Response {
  records: Pipeline[];
  count: number;
}

const ListPipelineService = async ({
  searchParam = "",
  companyId,
  type,
  status
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId,
    status: true
  };

  if (status !== undefined) {
    whereCondition.status = status;
  }

  if (type) {
    whereCondition.type = type;
  }

  if (!isEmpty(searchParam)) {
    whereCondition = {
      ...whereCondition,
      [Op.or]: [
        {
          name: {
            [Op.iLike]: `%${searchParam.toLowerCase().trim()}%`
          }
        },
        {
          description: {
            [Op.iLike]: `%${searchParam.toLowerCase().trim()}%`
          }
        }
      ]
    };
  }

  const { count, rows: records } = await Pipeline.findAndCountAll({
    where: whereCondition,
    include: [
      {
        model: PipelineStage,
        as: "stages",
        attributes: ["id", "name", "color", "order", "isClosed", "isWon", "isLost"],
        where: { status: true },
        required: false
      }
    ],
    order: [["createdAt", "ASC"]]
  });

  // Adicionar contagem de oportunidades para cada pipeline
  const pipelinesWithCounts = await Promise.all(
    records.map(async (pipeline) => {
      const opportunityCount = await Opportunity.count({
        where: {
          pipelineId: pipeline.id,
          companyId
        }
      });

      const pipelineJson = pipeline.toJSON() as any;
      pipelineJson.opportunityCount = opportunityCount;

      return pipelineJson;
    })
  );

  return {
    records: pipelinesWithCounts as any,
    count
  };
};

export default ListPipelineService;

