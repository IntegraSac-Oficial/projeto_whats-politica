import { Op } from "sequelize";
import TeamTask from "../../models/TeamTask";

interface Request {
  companyId: number | string;
  userId?: number | string;
}

interface Response {
  total: number;
  pending: number;
  overdue: number;
  completedThisWeek: number;
}

const GetTeamTaskKPIsService = async ({
  companyId,
  userId
}: Request): Promise<Response> => {
  const baseWhere: any = { companyId };

  if (userId) {
    baseWhere.userId = userId;
  }

  const total = await TeamTask.count({ where: baseWhere });

  const pending = await TeamTask.count({
    where: { ...baseWhere, status: "pendente" }
  });

  const overdue = await TeamTask.count({
    where: { ...baseWhere, status: "atrasada" }
  });

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const completedThisWeek = await TeamTask.count({
    where: {
      ...baseWhere,
      status: "concluida",
      updatedAt: { [Op.gte]: sevenDaysAgo }
    }
  });

  return {
    total,
    pending,
    overdue,
    completedThisWeek
  };
};

export default GetTeamTaskKPIsService;
