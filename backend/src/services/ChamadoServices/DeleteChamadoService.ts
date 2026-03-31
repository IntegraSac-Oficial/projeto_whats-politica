import AppError from "../../errors/AppError";
import Chamado from "../../models/Chamado";
import { getIO } from "../../libs/socket";

interface Request {
  id: number | string;
  companyId: number;
}

const DeleteChamadoService = async ({
  id,
  companyId
}: Request): Promise<void> => {
  const chamado = await Chamado.findOne({
    where: { id, companyId }
  });

  if (!chamado) {
    throw new AppError("Chamado não encontrado", 404);
  }

  await chamado.destroy();

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-chamado`, {
    action: "delete",
    chamado
  });
};

export default DeleteChamadoService;
