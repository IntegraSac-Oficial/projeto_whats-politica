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

  // Verificar se tem produtos associados (opcional: podemos permitir ou bloquear)
  // Por enquanto vamos permitir deletar mesmo com produtos (SET NULL na migration)
  // Se quiser bloquear, descomente as linhas abaixo:
  /*
  if (record.products && record.products.length > 0) {
    throw new AppError(
      "ERR_CATEGORY_HAS_PRODUCTS",
      400
    );
  }
  */

  await record.destroy();
};

export default DeleteProductCategoryService;

