import { Sequelize, Op } from "sequelize";
import Company from "../../models/Company";
import Plan from "../../models/Plan";

interface Request {
  searchParam?: string;
  pageNumber?: string;
}

interface Response {
  companies: Company[];
  count: number;
  hasMore: boolean;
}

const ListCompaniesService = async ({
  searchParam = "",
  pageNumber = "1"
}: Request): Promise<Response> => {
 
  const limit = 20;
  const page = Number(pageNumber) > 0 ? Number(pageNumber) : 1;
  const offset = limit * (page - 1);

  const whereClause = searchParam ? {
    name: {
      [Op.like]: `%${searchParam}%`
    }
  } : {};

  const { count: totalCompanies, rows: companyList } = await Company.findAndCountAll({
    where: whereClause,
    include: [{
      model: Plan,
      as: "plan",
      attributes: ["name"]
    }],
    limit,
    offset,
    order: [["name", "ASC"]]
  });

  const hasMore = totalCompanies > offset + companyList.length;

  return {
    companies: companyList,
    count: totalCompanies,
    hasMore
  };
};

export default ListCompaniesService;
