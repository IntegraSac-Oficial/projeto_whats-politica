import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";
import Product from "../../models/Product";

interface Request {
  categoryId: number | string;
  companyId: number;
}

interface Response {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  highlightedProducts: number;
  promotionProducts: number;
  totalValue: number;
  physicalProducts: number;
  serviceProducts: number;
  subcategoriesCount: number;
  averagePrice: number;
}

const GetCategoryStatsService = async (
  data: Request
): Promise<Response> => {
  const { categoryId, companyId } = data;

  // Verificar se a categoria existe e pertence à empresa
  const category = await ProductCategory.findOne({
    where: { id: categoryId, companyId }
  });

  if (!category) {
    throw new AppError("ERR_NO_PRODUCT_CATEGORY_FOUND", 404);
  }

  // Buscar todas as subcategorias recursivamente
  const getAllSubcategoryIds = async (parentId: number): Promise<number[]> => {
    const children = await ProductCategory.findAll({
      where: {
        parentId,
        companyId
      },
      attributes: ["id"]
    });

    let allIds = [parentId];
    for (const child of children) {
      const childIds = await getAllSubcategoryIds(child.id);
      allIds = [...allIds, ...childIds];
    }
    return allIds;
  };

  const allCategoryIds = await getAllSubcategoryIds(Number(categoryId));

  // Buscar todos os produtos da categoria e subcategorias
  const products = await Product.findAll({
    where: {
      categoryId: allCategoryIds,
      companyId
    },
    attributes: [
      "id",
      "isAvailable",
      "isHighlighted",
      "isPromotion",
      "price",
      "type"
    ]
  });

  // Contar subcategorias
  const subcategoriesCount = await ProductCategory.count({
    where: {
      parentId: categoryId,
      companyId
    }
  });

  // Calcular estatísticas
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.isAvailable).length;
  const inactiveProducts = totalProducts - activeProducts;
  const highlightedProducts = products.filter((p) => p.isHighlighted).length;
  const promotionProducts = products.filter((p) => p.isPromotion).length;
  const physicalProducts = products.filter((p) => p.type === "physical").length;
  const serviceProducts = products.filter((p) => p.type === "service").length;
  const totalValue = products.reduce((sum, p) => sum + Number(p.price || 0), 0);
  const averagePrice = totalProducts > 0 ? totalValue / totalProducts : 0;

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    highlightedProducts,
    promotionProducts,
    totalValue,
    physicalProducts,
    serviceProducts,
    subcategoriesCount,
    averagePrice
  };
};

export default GetCategoryStatsService;

