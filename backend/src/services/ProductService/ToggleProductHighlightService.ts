import Product from "../../models/Product";
import AppError from "../../errors/AppError";

const ToggleProductHighlightService = async (
  id: string | number,
  companyId: number
): Promise<Product> => {
  const record = await Product.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  await record.update({
    isHighlighted: !record.isHighlighted
  });

  return record;
};

export default ToggleProductHighlightService;

