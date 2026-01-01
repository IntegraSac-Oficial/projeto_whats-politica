import * as Yup from "yup";
import AppError from "../../errors/AppError";
import ProductCategory from "../../models/ProductCategory";

interface Data {
  name: string;
  description?: string;
  image?: string;
  order?: number;
  isActive?: boolean;
  companyId: number;
}

const CreateProductCategoryService = async (
  data: Data
): Promise<ProductCategory> => {
  const { name, companyId } = data;

  const schema = Yup.object().shape({
    name: Yup.string()
      .min(3, "ERR_PRODUCT_CATEGORY_INVALID_NAME")
      .required("ERR_PRODUCT_CATEGORY_NAME_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED")
  });

  try {
    await schema.validate({ name, companyId });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Se order não foi informado, buscar o maior order e adicionar 1
  if (data.order === undefined || data.order === null) {
    const maxOrder = await ProductCategory.max("order", {
      where: { companyId }
    }) as number | null;
    data.order = (maxOrder || 0) + 1;
  }

  // Se isActive não foi informado, definir como true
  if (data.isActive === undefined) {
    data.isActive = true;
  }

  const record = await ProductCategory.create(data);

  return record;
};

export default CreateProductCategoryService;

