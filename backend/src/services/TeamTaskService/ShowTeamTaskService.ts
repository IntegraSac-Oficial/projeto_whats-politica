import AppError from "../../errors/AppError";
import TeamTask from "../../models/TeamTask";
import TeamTaskItem from "../../models/TeamTaskItem";
import User from "../../models/User";
import Contact from "../../models/Contact";
import Chamado from "../../models/Chamado";
import PoliticalEvent from "../../models/PoliticalEvent";

interface Request {
  id: number | string;
  companyId: number | string;
}

const ShowTeamTaskService = async (data: Request): Promise<TeamTask> => {
  const { id, companyId } = data;

  const teamTask = await TeamTask.findOne({
    where: {
      id,
      companyId
    },
    include: [
      { model: TeamTaskItem, as: "items", order: [["position", "ASC"]] },
      { model: User, as: "user", attributes: ["id", "name"] },
      { model: Contact, as: "contact", attributes: ["id", "name"] },
      { model: Chamado, as: "chamado", attributes: ["id", "title"] },
      { model: PoliticalEvent, as: "politicalEvent", attributes: ["id", "title"] }
    ],
    order: [[{ model: TeamTaskItem, as: "items" }, "position", "ASC"]]
  });

  if (!teamTask) {
    throw new AppError("Tarefa não encontrada", 404);
  }

  return teamTask;
};

export default ShowTeamTaskService;
