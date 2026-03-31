import AppError from "../../errors/AppError";
import Chamado from "../../models/Chamado";
import Contact from "../../models/Contact";
import User from "../../models/User";
import { getIO } from "../../libs/socket";

interface ChamadoData {
  title?: string;
  description?: string;
  category?: string;
  priority?: string;
  status?: string;
  channel?: string;
  contactId?: number;
  userId?: number;
}

interface Request {
  chamadoData: ChamadoData;
  chamadoId: number | string;
  companyId: number;
}

const UpdateChamadoService = async ({
  chamadoData,
  chamadoId,
  companyId
}: Request): Promise<Chamado> => {
  const chamado = await Chamado.findOne({
    where: { id: chamadoId, companyId }
  });

  if (!chamado) {
    throw new AppError("Chamado não encontrado", 404);
  }

  await chamado.update(chamadoData);

  await chamado.reload({
    include: [
      { model: Contact, as: "contact", attributes: ["id", "name", "number"] },
      { model: User, as: "user", attributes: ["id", "name"] }
    ]
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-chamado`, {
    action: "update",
    chamado
  });

  return chamado;
};

export default UpdateChamadoService;
