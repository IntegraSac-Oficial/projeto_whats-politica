import AppError from "../../errors/AppError";
import Product from "../../models/Product";
import ProductCategory from "../../models/ProductCategory";

interface Request {
  companyId: number;
  categoryId?: number;
}

interface Response {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  highlightedProducts: number;
  promotionProducts: number;
  physicalProducts: number;
  serviceProducts: number;
  totalValue: number;
  averagePrice: number;
  productsByCategory: Array<{
    categoryId: number | null;
    categoryName: string | null;
    count: number;
  }>;
}

const GetProductStatsService = async (
  data: Request
): Promise<Response> => {
  try {
    const { companyId, categoryId } = data;

    if (!companyId) {
      throw new AppError("companyId é obrigatório", 400);
    }

    let whereCondition: any = { companyId };

    if (categoryId) {
      whereCondition.categoryId = categoryId;
    }

    // Buscar todos os produtos
    const products = await Product.findAll({
      where: whereCondition,
      include: [
        {
          model: ProductCategory,
          as: "category",
          required: false,
          attributes: ["id", "name"]
        }
      ],
      attributes: [
        "id",
        "isAvailable",
        "isHighlighted",
        "isPromotion",
        "price",
        "type",
        "categoryId"
      ]
    });

    // Calcular estatísticas
    const totalProducts = products.length;
    const activeProducts = products.filter((p) => p.isAvailable === true).length;
    const inactiveProducts = totalProducts - activeProducts;
    const highlightedProducts = products.filter((p) => p.isHighlighted === true).length;
    const promotionProducts = products.filter((p) => p.isPromotion === true).length;
    const physicalProducts = products.filter((p) => p.type === "physical").length;
    const serviceProducts = products.filter((p) => p.type === "service").length;
    
    // Converter preços de forma segura (DECIMAL pode vir como string ou objeto)
    const totalValue = products.reduce((sum, p) => {
      const price = p.price;
      if (price === null || price === undefined) return sum;
      const numPrice = typeof price === "string" ? parseFloat(price) : Number(price);
      return sum + (isNaN(numPrice) ? 0 : numPrice);
    }, 0);
    
    const averagePrice = totalProducts > 0 ? totalValue / totalProducts : 0;

    // Agrupar por categoria
    const categoryMap = new Map<number | null, { name: string | null; count: number }>();
    
    products.forEach((product) => {
      const catId = product.categoryId ?? null;
      const catName = product.category?.name || null;
      
      if (!categoryMap.has(catId)) {
        categoryMap.set(catId, { name: catName, count: 0 });
      }
      const entry = categoryMap.get(catId);
      if (entry) {
        entry.count++;
      }
    });

    const productsByCategory = Array.from(categoryMap.entries()).map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.name,
      count: data.count
    }));

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      highlightedProducts,
      promotionProducts,
      totalValue,
      physicalProducts,
      serviceProducts,
      averagePrice,
      productsByCategory
    };
  } catch (error: any) {
    console.error("Erro em GetProductStatsService:", error);
    throw error;
  }
};

export default GetProductStatsService;

