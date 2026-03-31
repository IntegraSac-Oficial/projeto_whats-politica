import { Op } from "sequelize";
import PoliticalEvent from "../../models/PoliticalEvent";
import User from "../../models/User";

interface Request {
  companyId: number | string;
}

const ListUpcomingPoliticalEventService = async ({
  companyId
}: Request): Promise<PoliticalEvent[]> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records = await PoliticalEvent.findAll({
    where: {
      companyId,
      startDate: {
        [Op.gte]: today
      },
      status: {
        [Op.in]: ["Planejado", "Confirmado"]
      }
    },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name"]
      }
    ],
    order: [["startDate", "ASC"]],
    limit: 10
  });

  return records;
};

export default ListUpcomingPoliticalEventService;
