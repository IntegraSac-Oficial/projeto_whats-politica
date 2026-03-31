import AppError from "../../errors/AppError";
import Chamado from "../../models/Chamado";
import Contact from "../../models/Contact";
import User from "../../models/User";

const ShowChamadoService = async (
  id: number | string,
  companyId: number
): Promise<Chamado> => {
  const chamado = await Chamado.findOne({
    where: { id, companyId },
    include: [
      { model: Contact, as: "contact", attributes: ["id", "name", "number", "email"] },
      { model: User, as: "user", attributes: ["id", "name"] }
    ]
  });

  if (!chamado) {
    throw new AppError("Chamado não encontrado", 404);
  }

  return chamado;
};

export default ShowChamadoService;
