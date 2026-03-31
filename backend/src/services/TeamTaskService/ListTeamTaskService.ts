import { Op } from "sequelize";
import TeamTask from "../../models/TeamTask";
import User from "../../models/User";
import CheckOverdueTasksService from "./CheckOverdueTasksService";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  status?: string;
  priority?: string;
  userId?: string;
  dueDateStart?: string;
  dueDateEnd?: string;
}

interface Response {
  records: TeamTask[];
  count: number;
  hasMore: boolean;
}

const ListTeamTaskService = async ({
  companyId,
  searchParam = "",
  pageNumber = "1",
  status,
  priority,
  userId,
  dueDateStart,
  dueDateEnd
}: Request): Promise<Response> => {
  // Update overdue tasks before returning
  await CheckOverdueTasksService({ companyId: Number(companyId) });

  const whereCondition: any = {
    companyId
  };

  if (status) {
    whereCondition.status = status;
  }

  if (priority) {
    whereCondition.priority = priority;
  }

  if (userId) {
    whereCondition.userId = userId;
  }

  if (dueDateStart && dueDateEnd) {
    whereCondition.dueDate = {
      [Op.between]: [dueDateStart, dueDateEnd]
    };
  } else if (dueDateStart) {
    whereCondition.dueDate = {
      [Op.gte]: dueDateStart
    };
  } else if (dueDateEnd) {
    whereCondition.dueDate = {
      [Op.lte]: dueDateEnd
    };
  }

  if (searchParam) {
    const searchTerm = searchParam.toLowerCase().trim();
    whereCondition.title = {
      [Op.iLike]: `%${searchTerm}%`
    };
  }

  const limit = 10;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await TeamTask.findAndCountAll({
    where: whereCondition,
    include: [
      { model: User, as: "user", attributes: ["id", "name"] }
    ],
    limit,
    offset,
    order: [["dueDate", "ASC"]]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListTeamTaskService;
