import ProductCategory from "../../models/ProductCategory";
import AppError from "../../errors/AppError";
import Product from "../../models/Product";

const ShowProductCategoryService = async (
  id: string | number,
  companyId: number
): Promise<ProductCategory> => {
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

  // Adicionar contador de produtos
  const productCount = record.products ? record.products.length : 0;
  const recordData = record.toJSON();
  const recordWithCount = {
    ...recordData,
    productCount
  };

  return recordWithCount as any;
};

export default ShowProductCategoryService;

