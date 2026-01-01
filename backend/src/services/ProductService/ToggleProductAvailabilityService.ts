import Product from "../../models/Product";
import AppError from "../../errors/AppError";

const ToggleProductAvailabilityService = async (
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
    isAvailable: !record.isAvailable
  });

  return record;
};

export default ToggleProductAvailabilityService;

