import { Op, where, fn, col } from "sequelize";
import ProductCategory from "../../models/ProductCategory";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  isActive?: boolean;
}

interface Response {
  records: ProductCategory[];
  count: number;
  hasMore: boolean;
}

const ListProductCategoryService = async ({
  searchParam = "",
  pageNumber = "1",
  companyId,
  isActive
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId
  };

  if (isActive !== undefined) {
    whereCondition.isActive = isActive;
  }

  if (!isEmpty(searchParam)) {
    whereCondition = {
      ...whereCondition,
      [Op.or]: [
        {
          name: {
            [Op.iLike]: `%${searchParam.toLowerCase().trim()}%`
          }
        }
      ]
    };
  }

  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await ProductCategory.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["order", "ASC"], ["name", "ASC"]]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListProductCategoryService;

