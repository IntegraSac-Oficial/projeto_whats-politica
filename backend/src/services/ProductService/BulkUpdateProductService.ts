import { Op, Transaction } from "sequelize";
import AppError from "../../errors/AppError";
import Product from "../../models/Product";
import ProductCategory from "../../models/ProductCategory";
import sequelize from "../../database";

interface Request {
  productIds: number[];
  updates: {
    isAvailable?: boolean;
    isHighlighted?: boolean;
    isPromotion?: boolean;
    categoryId?: number | null;
  };
  companyId: number;
}

const BulkUpdateProductService = async (
  data: Request
): Promise<Product[]> => {
  const { productIds, updates, companyId } = data;

  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new AppError("ERR_INVALID_PRODUCT_IDS", 400);
  }

  // Validar que todos os IDs pertencem à empresa
  const existingProducts = await Product.findAll({
    where: {
      id: productIds,
      companyId
    }
  });

  if (existingProducts.length !== productIds.length) {
    throw new AppError("ERR_INVALID_PRODUCT_IDS", 400);
  }

  // Validar categoryId se fornecido
  if (updates.categoryId !== undefined && updates.categoryId !== null) {
    const category = await ProductCategory.findOne({
      where: {
        id: updates.categoryId,
        companyId
      }
    });

    if (!category) {
      throw new AppError("ERR_CATEGORY_NOT_FOUND", 404);
    }
  }

  // Atualizar em transação
  const transaction: Transaction = await sequelize.transaction();

  try {
    await Product.update(updates, {
      where: {
        id: productIds,
        companyId
      },
      transaction
    });

    await transaction.commit();

    // Retornar produtos atualizados
    const updatedProducts = await Product.findAll({
      where: {
        id: productIds,
        companyId
      },
      include: [
        {
          model: ProductCategory,
          as: "category",
          required: false
        }
      ],
      order: [["isHighlighted", "DESC"], ["name", "ASC"]]
    });

    return updatedProducts;
  } catch (error: any) {
    await transaction.rollback();
    console.error("Erro ao atualizar produtos em massa:", error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(`ERR_BULK_UPDATE_FAILED: ${error.message || "Erro desconhecido"}`, 500);
  }
};

export default BulkUpdateProductService;

