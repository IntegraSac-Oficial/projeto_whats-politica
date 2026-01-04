import ProductCategory from "../../models/ProductCategory";
import AppError from "../../errors/AppError";
import Product from "../../models/Product";

const DeleteProductCategoryService = async (
  id: string | number,
  companyId: number
): Promise<void> => {
  const record = await ProductCategory.findOne({
    where: { id, companyId },
    include: [
      {
        model: Product,
        as: "products",
        required: false
      }
    ]
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_CATEGORY_FOUND", 404);
  }

  // Verificar se tem produtos associados e bloquear exclusão
  if (record.products && record.products.length > 0) {
    throw new AppError(
      `ERR_CATEGORY_HAS_PRODUCTS: Esta categoria possui ${record.products.length} produto(s) associado(s). Remova ou mova os produtos antes de excluir a categoria.`,
      400
    );
  }

  await record.destroy();
};

export default DeleteProductCategoryService;

