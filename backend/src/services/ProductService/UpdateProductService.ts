import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import Product from "../../models/Product";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  id: number | string;
  name?: string;
  description?: string;
  image?: string;
  images?: string[];
  price?: number;
  originalPrice?: number;
  isAvailable?: boolean;
  isHighlighted?: boolean;
  isPromotion?: boolean;
  type?: string;
  customFields?: object;
  categoryId?: number;
  companyId: number;
}

const UpdateProductService = async (data: Data): Promise<Product> => {
  const { id, companyId, categoryId, name } = data;

  const record = await Product.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  // Validar nome único por empresa (se estiver alterando o nome)
  if (name && name.trim() !== record.name) {
    const existingProduct = await Product.findOne({
      where: {
        name: name.trim(),
        companyId,
        id: { [Op.ne]: id } // Excluir o próprio registro
      }
    });

    if (existingProduct) {
      throw new AppError("ERR_PRODUCT_NAME_DUPLICATE", 400);
    }
  }

  // Validar categoria se for alterada
  if (categoryId !== undefined && categoryId !== null) {
    const category = await ProductCategory.findOne({
      where: { id: categoryId, companyId }
    });

    if (!category) {
      throw new AppError("ERR_CATEGORY_NOT_FOUND", 404);
    }
  }

  await record.update({
    ...data,
    name: name ? name.trim() : record.name
  });

  await record.reload({
    include: [
      {
        model: ProductCategory,
        as: "category",
        required: false
      }
    ]
  });

  return record;
};

export default UpdateProductService;

