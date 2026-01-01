import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  id: number | string;
  name?: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
  companyId: number;
}

const UpdateProductCategoryService = async (
  data: Data
): Promise<ProductCategory> => {
  const { id, companyId } = data;

  const record = await ProductCategory.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_CATEGORY_FOUND", 404);
  }

  await record.update(data);

  return record;
};

export default UpdateProductCategoryService;

