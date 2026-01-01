import Product from "../../models/Product";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";

const ShowProductService = async (
  id: string | number,
  companyId: number
): Promise<Product> => {
  const record = await Product.findOne({
    where: { id, companyId },
    include: [
      {
        model: ProductCategory,
        as: "category",
        required: false
      }
    ]
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  return record;
};

export default ShowProductService;

