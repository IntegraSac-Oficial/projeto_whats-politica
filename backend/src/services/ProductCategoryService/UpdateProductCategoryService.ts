import * as Yup from "yup";
import { Op } from "sequelize";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  id: number | string;
  name?: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
  parentId?: number | null;
  companyId: number;
}

const UpdateProductCategoryService = async (
  data: Data
): Promise<ProductCategory> => {
  const { id, companyId, name, image, parentId } = data;

  const record = await ProductCategory.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_CATEGORY_FOUND", 404);
  }

  // Validação com Yup
  const schema = Yup.object().shape({
    name: Yup.string().min(3, "ERR_PRODUCT_CATEGORY_INVALID_NAME").nullable(),
    description: Yup.string().nullable(),
    image: Yup.string().url("ERR_PRODUCT_CATEGORY_INVALID_IMAGE_URL").nullable(),
    order: Yup.number().min(0).nullable(),
    isActive: Yup.boolean().nullable(),
    parentId: Yup.number().nullable()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Validar nome único por empresa (se estiver alterando o nome)
  if (name && name.trim() !== record.name) {
    const existingCategory = await ProductCategory.findOne({
      where: {
        name: name.trim(),
        companyId,
        id: { [Op.ne]: id } // Excluir o próprio registro
      }
    });

    if (existingCategory) {
      throw new AppError("ERR_PRODUCT_CATEGORY_NAME_DUPLICATE", 400);
    }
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
  if (parentId !== undefined) {
    if (parentId === null) {
      // Permitir remover parentId (tornar categoria raiz)
    } else {
      // Validar que o parentId existe e pertence à empresa
      const parentCategory = await ProductCategory.findOne({
        where: {
          id: parentId,
          companyId
        }
      });

      if (!parentCategory) {
        throw new AppError("ERR_PARENT_CATEGORY_NOT_FOUND", 404);
      }

      // Prevenir loops - categoria não pode ser pai de si mesma
      if (Number(parentId) === Number(id)) {
        throw new AppError("ERR_CATEGORY_CANNOT_BE_OWN_PARENT", 400);
      }

      // Prevenir loops - verificar se a categoria não é ancestral do parentId
      const checkAncestry = async (categoryId: number, targetId: number): Promise<boolean> => {
        const category = await ProductCategory.findOne({
          where: { id: categoryId, companyId },
          attributes: ["parentId"]
        });
        if (!category || !category.parentId) return false;
        if (category.parentId === targetId) return true;
        return checkAncestry(category.parentId, targetId);
      };

      const wouldCreateLoop = await checkAncestry(Number(parentId), Number(id));
      if (wouldCreateLoop) {
        throw new AppError("ERR_CATEGORY_CANNOT_BE_OWN_PARENT", 400);
      }
    }
  }

  await record.update({
    ...data,
    name: name ? name.trim() : record.name
  });

  return record;
};

export default UpdateProductCategoryService;

