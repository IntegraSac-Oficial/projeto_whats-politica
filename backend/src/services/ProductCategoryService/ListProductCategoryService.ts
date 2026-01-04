import { Op, where, fn, col } from "sequelize";
import ProductCategory from "../../models/ProductCategory";
import Product from "../../models/Product";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  isActive?: boolean;
  parentId?: number | null;
  includeChildren?: boolean;
}

interface Response {
  records: (ProductCategory & { productCount?: number })[];
  count: number;
  hasMore: boolean;
}

const ListProductCategoryService = async ({
  searchParam = "",
  pageNumber = "1",
  companyId,
  isActive,
  parentId,
  includeChildren = false
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId
  };

  if (isActive !== undefined) {
    whereCondition.isActive = isActive;
  }

  if (parentId !== undefined) {
    // Se parentId foi especificado explicitamente, usar o filtro especificado
    if (parentId === null) {
      whereCondition.parentId = { [Op.is]: null };
    } else {
      whereCondition.parentId = parentId;
    }
  } else {
    // Se parentId não foi especificado:
    // - Se includeChildren for true, mostrar todas as categorias (não aplicar filtro)
    // - Se includeChildren for false, mostrar apenas categorias raiz (parentId IS NULL)
    if (!includeChildren) {
      whereCondition.parentId = { [Op.is]: null };
    }
    // Se includeChildren for true, não aplicar filtro de parentId (mostrar todas)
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
    order: [["order", "ASC"], ["name", "ASC"]],
    include: [
      {
        model: Product,
        as: "products",
        required: false,
        attributes: ["id"]
      },
      {
        model: ProductCategory,
        as: "parent",
        required: false,
        attributes: ["id", "name"]
      },
      {
        model: ProductCategory,
        as: "children",
        required: false,
        attributes: ["id", "name", "order"]
      }
    ]
  });

  // Adicionar contador de produtos a cada categoria
  const recordsWithCount = records.map((record) => {
    const productCount = record.products ? record.products.length : 0;
    const recordData = record.toJSON();
    return {
      ...recordData,
      productCount
    };
  });

  const hasMore = count > offset + records.length;

  return {
    records: recordsWithCount as any,
    count,
    hasMore
  };
};

export default ListProductCategoryService;

