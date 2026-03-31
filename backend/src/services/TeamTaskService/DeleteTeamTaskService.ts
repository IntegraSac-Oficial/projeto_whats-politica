import AppError from "../../errors/AppError";
import TeamTask from "../../models/TeamTask";

interface Request {
  id: number | string;
  companyId: number | string;
}

const DeleteTeamTaskService = async (data: Request): Promise<TeamTask> => {
  const { id, companyId } = data;

  const teamTask = await TeamTask.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!teamTask) {
    throw new AppError("Tarefa não encontrada", 404);
  }

  await teamTask.destroy();

  return teamTask;
};

export default DeleteTeamTaskService;
