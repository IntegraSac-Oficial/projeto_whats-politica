import * as Yup from "yup";
import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import Product from "../../models/Product";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  name: string;
  description?: string;
  image?: string;
  images?: string[];
  price: number;
  originalPrice?: number;
  isAvailable?: boolean;
  isHighlighted?: boolean;
  isPromotion?: boolean;
  type?: string;
  customFields?: object;
  categoryId?: number;
  companyId: number;
}

const CreateProductService = async (data: Data): Promise<Product> => {
  const { name, price, companyId, categoryId } = data;

  const schema = Yup.object().shape({
    name: Yup.string()
      .min(3, "ERR_PRODUCT_INVALID_NAME")
      .required("ERR_PRODUCT_NAME_REQUIRED"),
    price: Yup.number()
      .min(0, "ERR_PRODUCT_INVALID_PRICE")
      .required("ERR_PRODUCT_PRICE_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    type: Yup.string().oneOf(["physical", "service"], "ERR_PRODUCT_INVALID_TYPE")
  });

  try {
    await schema.validate({ name, price, companyId, type: data.type || "physical" });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Validar nome único por empresa
  const existingProduct = await Product.findOne({
    where: {
      name: name.trim(),
      companyId,
      id: { [Op.ne]: null } // Garantir que não é o mesmo registro
    }
  });

  if (existingProduct) {
    throw new AppError("ERR_PRODUCT_NAME_DUPLICATE", 400);
  }

  // Validar categoria se informada
  if (categoryId) {
    const category = await ProductCategory.findOne({
      where: { id: categoryId, companyId }
    });

    if (!category) {
      throw new AppError("ERR_CATEGORY_NOT_FOUND", 404);
    }
  }

  // Se originalPrice não foi informado, usar price
  if (data.originalPrice === undefined || data.originalPrice === null) {
    data.originalPrice = price;
  }

  // Se type não foi informado, usar 'physical'
  if (!data.type) {
    data.type = "physical";
  }

  // Se isAvailable não foi informado, usar true
  if (data.isAvailable === undefined) {
    data.isAvailable = true;
  }

  // Se images não foi informado, usar array vazio
  if (!data.images) {
    data.images = [];
  }

  // Se customFields não foi informado, usar objeto vazio
  if (!data.customFields) {
    data.customFields = {};
  }

  const record = await Product.create({
    ...data,
    name: name.trim()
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

export default CreateProductService;

