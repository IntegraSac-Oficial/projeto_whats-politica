import AppError from "../../errors/AppError";
import TeamTaskItem from "../../models/TeamTaskItem";
import TeamTask from "../../models/TeamTask";

interface Request {
  itemId: number | string;
  taskId: number | string;
  companyId: number | string;
}

const ToggleTeamTaskItemService = async ({
  itemId,
  taskId,
  companyId
}: Request): Promise<TeamTaskItem> => {
  const teamTask = await TeamTask.findOne({
    where: { id: taskId, companyId }
  });

  if (!teamTask) {
    throw new AppError("Tarefa não encontrada", 404);
  }

  const item = await TeamTaskItem.findOne({
    where: { id: itemId, teamTaskId: taskId }
  });

  if (!item) {
    throw new AppError("Subtarefa não encontrada", 404);
  }

  await item.update({ completed: !item.completed });

  return item;
};

export default ToggleTeamTaskItemService;
