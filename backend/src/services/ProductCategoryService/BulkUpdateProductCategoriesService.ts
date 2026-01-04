import { Op, Transaction } from "sequelize";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";
import sequelize from "../../database";

interface Request {
  categoryIds: number[];
  updates: {
    isActive?: boolean;
    parentId?: number | null;
  };
  companyId: number;
}

const BulkUpdateProductCategoriesService = async (
  data: Request
): Promise<ProductCategory[]> => {
  const { categoryIds, updates, companyId } = data;

  if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
    throw new AppError("ERR_INVALID_CATEGORY_IDS", 400);
  }

  // Validar que todos os IDs pertencem à empresa
  const existingCategories = await ProductCategory.findAll({
    where: {
      id: categoryIds,
      companyId
    }
  });

  if (existingCategories.length !== categoryIds.length) {
    throw new AppError("ERR_INVALID_CATEGORY_IDS", 400);
  }

  // Validar parentId se fornecido
  if (updates.parentId !== undefined && updates.parentId !== null) {
    const parentCategory = await ProductCategory.findOne({
      where: {
        id: updates.parentId,
        companyId
      }
    });

    if (!parentCategory) {
      throw new AppError("ERR_PARENT_CATEGORY_NOT_FOUND", 404);
    }

    // Prevenir loops - verificar se alguma categoria selecionada é ancestral do parentId
    const wouldCreateLoop = categoryIds.includes(updates.parentId);
    if (wouldCreateLoop) {
      throw new AppError("ERR_CATEGORY_CANNOT_BE_OWN_PARENT", 400);
    }
  }

  // Atualizar em transação
  const transaction: Transaction = await sequelize.transaction();

  try {
    await ProductCategory.update(updates, {
      where: {
        id: categoryIds,
        companyId
      },
      transaction
    });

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
    console.error("Erro ao atualizar categorias em massa:", error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(`ERR_BULK_UPDATE_FAILED: ${error.message || "Erro desconhecido"}`, 500);
  }
};

export default BulkUpdateProductCategoriesService;

