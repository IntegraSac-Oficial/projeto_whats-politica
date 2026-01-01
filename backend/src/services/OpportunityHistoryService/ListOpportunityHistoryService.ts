import OpportunityHistory from "../../models/OpportunityHistory";
import User from "../../models/User";
import PipelineStage from "../../models/PipelineStage";

interface Request {
  opportunityId: number | string;
  companyId: number | string;
  pageNumber?: string;
}

interface Response {
  records: OpportunityHistory[];
  count: number;
  hasMore: boolean;
}

const ListOpportunityHistoryService = async (
  data: Request
): Promise<Response> => {
  const { opportunityId, companyId, pageNumber = "1" } = data;

  const limit = 50;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await OpportunityHistory.findAndCountAll({
    where: {
      opportunityId,
      companyId
    },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name"],
        required: false
      },
      {
        model: PipelineStage,
        as: "fromStage",
        attributes: ["id", "name", "color"],
        required: false
      },
      {
        model: PipelineStage,
        as: "toStage",
        attributes: ["id", "name", "color"],
        required: false
      }
    ],
    order: [["createdAt", "DESC"]],
    limit,
    offset
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListOpportunityHistoryService;

