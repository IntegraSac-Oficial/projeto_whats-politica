import Product from "../../models/Product";
import AppError from "../../errors/AppError";

const DeleteProductService = async (
  id: string | number,
  companyId: number
): Promise<void> => {
  const record = await Product.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_PRODUCT_FOUND", 404);
  }

  // Por enquanto permitimos deletar mesmo se tiver pedidos
  // (SET NULL na migration já trata isso)
  // Se quiser bloquear, podemos verificar OrderItems aqui

  await record.destroy();
};

export default DeleteProductService;

