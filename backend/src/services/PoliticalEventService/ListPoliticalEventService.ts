import { Op } from "sequelize";
import PoliticalEvent from "../../models/PoliticalEvent";
import User from "../../models/User";
import Contact from "../../models/Contact";

interface Request {
  companyId: number | string;
  type?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  userId?: string;
}

interface Response {
  records: PoliticalEvent[];
  count: number;
}

const ListPoliticalEventService = async ({
  companyId,
  type,
  status,
  startDate,
  endDate,
  userId
}: Request): Promise<Response> => {
  const whereCondition: any = {
    companyId
  };

  if (type) {
    whereCondition.type = { [Op.eq]: type };
  }

  if (status) {
    whereCondition.status = { [Op.eq]: status };
  }

  if (userId) {
    whereCondition.userId = { [Op.eq]: userId };
  }

  if (startDate && endDate) {
    whereCondition.startDate = {
      [Op.between]: [startDate, endDate]
    };
  } else if (startDate) {
    whereCondition.startDate = {
      [Op.gte]: startDate
    };
  } else if (endDate) {
    whereCondition.startDate = {
      [Op.lte]: endDate
    };
  }

  const { count, rows: records } = await PoliticalEvent.findAndCountAll({
    where: whereCondition,
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name"]
      },
      {
        model: Contact,
        as: "contacts",
        attributes: ["id", "name"],
        through: { attributes: [] }
      }
    ],
    order: [["startDate", "ASC"]]
  });

  return {
    records,
    count
  };
};

export default ListPoliticalEventService;
