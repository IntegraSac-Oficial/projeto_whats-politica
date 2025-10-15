import { Sequelize, Op } from "sequelize";
import Help from "../../models/Help";

interface Request {
  searchParam?: string;
  pageNumber?: string;
}

interface Response {
  records: Help[];
  count: number;
  hasMore: boolean;
}

const ListService = async ({
  searchParam = "",
  pageNumber = "1"
}: Request): Promise<Response> => {
  const term = searchParam.toLowerCase().trim();
  const whereCondition = term
    ? {
        [Op.or]: [
          {
            title: Sequelize.where(
              Sequelize.fn("LOWER", Sequelize.col("title")),
              "LIKE",
              `%${term}%`
            )
          },
          {
            description: Sequelize.where(
              Sequelize.fn("LOWER", Sequelize.col("description")),
              "LIKE",
              `%${term}%`
            )
          },
          {
            tags: Sequelize.where(
              Sequelize.fn("LOWER", Sequelize.col("tags")),
              "LIKE",
              `%${term}%`
            )
          }
        ]
      }
    : {};
  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await Help.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["title", "ASC"]]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListService;
