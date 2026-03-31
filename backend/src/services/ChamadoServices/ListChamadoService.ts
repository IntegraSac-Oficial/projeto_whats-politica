import { Op, Filterable } from "sequelize";
import Chamado from "../../models/Chamado";
import Contact from "../../models/Contact";
import User from "../../models/User";

interface Request {
  companyId: number;
  status?: string;
  priority?: string;
  category?: string;
  channel?: string;
  userId?: number | string;
  pageNumber?: string;
  searchParam?: string;
}

interface Response {
  chamados: Chamado[];
  count: number;
  hasMore: boolean;
}

const ListChamadoService = async ({
  companyId,
  status,
  priority,
  category,
  channel,
  userId,
  pageNumber = "1",
  searchParam = ""
}: Request): Promise<Response> => {
  const limit = 20;
  const offset = limit * (Number(pageNumber) - 1);

  const whereCondition: Filterable["where"] = { companyId };

  if (status) {
    whereCondition.status = status;
  }

  if (priority) {
    whereCondition.priority = priority;
  }

  if (category) {
    whereCondition.category = category;
  }

  if (channel) {
    whereCondition.channel = channel;
  }

  if (userId) {
    whereCondition.userId = userId;
  }

  if (searchParam) {
    whereCondition.title = {
      [Op.iLike]: `%${searchParam}%`
    };
  }

  const { count, rows: chamados } = await Chamado.findAndCountAll({
    where: whereCondition,
    include: [
      { model: Contact, as: "contact", attributes: ["id", "name", "number"] },
      { model: User, as: "user", attributes: ["id", "name"] }
    ],
    limit,
    offset,
    order: [["updatedAt", "DESC"]]
  });

  const hasMore = count > offset + chamados.length;

  return { chamados, count, hasMore };
};

export default ListChamadoService;
