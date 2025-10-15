import { Op } from "sequelize";
import FlowBuilder from "../../models/FlowBuilder";
import User from "../../models/User";

interface Request {
  companyId: number;
  searchParam?: string;
  pageNumber?: string;
}

interface Response {
  flowBuilders: FlowBuilder[];
  count: number;
  hasMore: boolean;
}

const ListFlowBuildersService = async ({
  companyId,
  searchParam = "",
  pageNumber = "1"
}: Request): Promise<Response> => {
  const whereCondition: any = {
    companyId
  };

  if (searchParam) {
    whereCondition.name = {
      [Op.like]: `%${searchParam.toLowerCase().trim()}%`
    };
  }

  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: flowBuilders } = await FlowBuilder.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name", "email"]
      }
    ]
  });

  const hasMore = count > offset + flowBuilders.length;

  return {
    flowBuilders,
    count,
    hasMore
  };
};

export default ListFlowBuildersService;

