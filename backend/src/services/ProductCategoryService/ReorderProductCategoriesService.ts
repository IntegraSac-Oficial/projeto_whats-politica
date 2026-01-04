import { Transaction } from "sequelize";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";
import sequelize from "../../database";

interface ReorderItem {
  id: number;
  order: number;
}

interface Request {
  categories: ReorderItem[];
  companyId: number;
}

const ReorderProductCategoriesService = async (
  data: Request
): Promise<ProductCategory[]> => {
  const { categories, companyId } = data;

  if (!Array.isArray(categories) || categories.length === 0) {
    throw new AppError("ERR_INVALID_REORDER_DATA", 400);
  }

  // Validar que todos os IDs pertencem à empresa
  const categoryIds = categories.map((cat) => cat.id);
  const existingCategories = await ProductCategory.findAll({
    where: {
      id: categoryIds,
      companyId
    }
  });

  if (existingCategories.length !== categoryIds.length) {
    throw new AppError("ERR_INVALID_CATEGORY_IDS", 400);
  }

  // Atualizar ordem em uma transação
  const transaction: Transaction = await sequelize.transaction();

  try {
    const updatePromises = categories.map(({ id, order }) => {
      if (!id || order === undefined || order === null) {
        throw new AppError("ERR_INVALID_CATEGORY_DATA", 400);
      }
      return ProductCategory.update(
        { order },
        {
          where: { id, companyId },
          transaction
        }
      );
    });

    await Promise.all(updatePromises);

    await transaction.commit();

    // Retornar categorias atualizadas
    const updatedCategories = await ProductCategory.findAll({
      where: {
        id: categoryIds,
        companyId
      },
      order: [["order", "ASC"], ["name", "ASC"]]
    });

    return updatedCategories;
  } catch (error: any) {
    await transaction.rollback();
    console.error("Erro ao reordenar categorias:", error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(`ERR_REORDER_FAILED: ${error.message || "Erro desconhecido"}`, 500);
  }
};

export default ReorderProductCategoriesService;

