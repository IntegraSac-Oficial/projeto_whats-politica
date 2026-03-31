import { Op } from "sequelize";
import TeamTask from "../../models/TeamTask";

interface Request {
  companyId: number;
}

const CheckOverdueTasksService = async ({
  companyId
}: Request): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  await TeamTask.update(
    { status: "atrasada" },
    {
      where: {
        companyId,
        dueDate: { [Op.lt]: today },
        status: { [Op.in]: ["pendente", "em_andamento"] }
      }
    }
  );
};

export default CheckOverdueTasksService;
