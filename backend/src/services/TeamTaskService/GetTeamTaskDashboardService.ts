import { Op } from "sequelize";
import TeamTask from "../../models/TeamTask";
import User from "../../models/User";

interface Request {
  companyId: number | string;
}

interface Response {
  overdueCount: number;
  upcoming: TeamTask[];
}

const GetTeamTaskDashboardService = async ({
  companyId
}: Request): Promise<Response> => {
  const overdueCount = await TeamTask.count({
    where: {
      companyId,
      status: "atrasada"
    }
  });

  const today = new Date();
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(today.getDate() + 3);

  const todayStr = today.toISOString().split("T")[0];
  const futureStr = threeDaysFromNow.toISOString().split("T")[0];

  const upcoming = await TeamTask.findAll({
    where: {
      companyId,
      dueDate: {
        [Op.gte]: todayStr,
        [Op.lte]: futureStr
      },
      status: {
        [Op.ne]: "concluida"
      }
    },
    include: [
      { model: User, as: "user", attributes: ["id", "name"] }
    ],
    order: [["dueDate", "ASC"]]
  });

  return {
    overdueCount,
    upcoming
  };
};

export default GetTeamTaskDashboardService;
