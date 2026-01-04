import * as Yup from "yup";
import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  name: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
  parentId?: number;
  companyId: number;
}

const CreateProductCategoryService = async (
  data: Data
): Promise<ProductCategory> => {
  const { name, companyId, image } = data;

  const schema = Yup.object().shape({
    name: Yup.string()
      .min(3, "ERR_PRODUCT_CATEGORY_INVALID_NAME")
      .required("ERR_PRODUCT_CATEGORY_NAME_REQUIRED"),
    description: Yup.string().nullable(),
    image: Yup.string().url("ERR_PRODUCT_CATEGORY_INVALID_IMAGE_URL").nullable(),
    order: Yup.number().min(0).nullable(),
    isActive: Yup.boolean().nullable(),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED")
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Validar nome único por empresa
  const existingCategory = await ProductCategory.findOne({
    where: {
      name: name.trim(),
      companyId,
      id: { [Op.ne]: null } // Garantir que não é o mesmo registro
    }
  });

  if (existingCategory) {
    throw new AppError("ERR_PRODUCT_CATEGORY_NAME_DUPLICATE", 400);
  }

  // Validar URL de imagem se fornecida
  if (image && image.trim() !== "") {
    try {
      new URL(image);
    } catch {
      throw new AppError("ERR_PRODUCT_CATEGORY_INVALID_IMAGE_URL", 400);
    }
  }

  // Validar parentId se fornecido
  if (data.parentId) {
    const parentCategory = await ProductCategory.findOne({
      where: {
        id: data.parentId,
        companyId
      }
    });

    if (!parentCategory) {
      throw new AppError("ERR_PARENT_CATEGORY_NOT_FOUND", 404);
    }
    // No create, não precisamos verificar loops pois a categoria ainda não existe
  }

  // Se order não foi informado, buscar o maior order e adicionar 1
  if (data.order === undefined || data.order === null) {
    const whereClause: any = { companyId };
    if (data.parentId) {
      whereClause.parentId = data.parentId;
    } else {
      whereClause.parentId = { [Op.is]: null };
    }
    const maxOrder = await ProductCategory.max("order", {
      where: whereClause
    }) as number | null;
    data.order = (maxOrder || 0) + 1;
  }

  // Se isActive não foi informado, definir como true
  if (data.isActive === undefined) {
    data.isActive = true;
  }

  const record = await ProductCategory.create({
    ...data,
    name: name.trim()
  });

  return record;
};

export default CreateProductCategoryService;

