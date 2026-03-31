import AppError from "../../errors/AppError";
import Chamado from "../../models/Chamado";
import Contact from "../../models/Contact";
import User from "../../models/User";
import { getIO } from "../../libs/socket";

interface Request {
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  status?: string;
  channel?: string;
  contactId?: number;
  userId?: number;
  companyId: number;
}

const CreateChamadoService = async ({
  title,
  description,
  category,
  priority,
  status = "aberto",
  channel,
  contactId,
  userId,
  companyId
}: Request): Promise<Chamado> => {
  if (!title || title.trim() === "") {
    throw new AppError("Título do chamado é obrigatório", 400);
  }

  const chamado = await Chamado.create({
    title,
    description,
    category,
    priority,
    status,
    channel,
    contactId,
    userId,
    companyId
  });

  await chamado.reload({
    include: [
      { model: Contact, as: "contact", attributes: ["id", "name", "number"] },
      { model: User, as: "user", attributes: ["id", "name"] }
    ]
  });

  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-chamado`, {
    action: "create",
    chamado
  });

  return chamado;
};

export default CreateChamadoService;
