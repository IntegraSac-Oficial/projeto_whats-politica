import { Op } from "sequelize";
import Product from "../../models/Product";
import ProductCategory from "../../models/ProductCategory";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  categoryId?: number;
  isAvailable?: boolean;
  isHighlighted?: boolean;
  isPromotion?: boolean;
  type?: string;
}

interface Response {
  records: Product[];
  count: number;
  hasMore: boolean;
}

const ListProductService = async ({
  searchParam = "",
  pageNumber = "1",
  companyId,
  categoryId,
  isAvailable,
  isHighlighted,
  isPromotion,
  type
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId
  };

  if (categoryId !== undefined) {
    whereCondition.categoryId = categoryId;
  }

  if (isAvailable !== undefined) {
    whereCondition.isAvailable = isAvailable;
  }

  if (isHighlighted !== undefined) {
    whereCondition.isHighlighted = isHighlighted;
  }

  if (isPromotion !== undefined) {
    whereCondition.isPromotion = isPromotion;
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

  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await Product.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["isHighlighted", "DESC"], ["name", "ASC"]],
    include: [
      {
        model: ProductCategory,
        as: "category",
        required: false
      }
    ]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListProductService;

