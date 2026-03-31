import * as Yup from "yup";
import AppError from "../../errors/AppError";
import TeamTask from "../../models/TeamTask";
import TeamTaskItem from "../../models/TeamTaskItem";
import sequelize from "../../database";

interface ItemData {
  id?: number;
  text: string;
  completed?: boolean;
  position: number;
}

interface Request {
  id: number | string;
  companyId: number | string;
  userId?: number;
  title?: string;
  description?: string;
  dueDate?: string;
  priority?: string;
  status?: string;
  contactId?: number | null;
  chamadoId?: number | null;
  politicalEventId?: number | null;
  items?: ItemData[];
}

const UpdateTeamTaskService = async (data: Request): Promise<TeamTask> => {
  const {
    id,
    companyId,
    userId,
    title,
    description,
    dueDate,
    priority,
    status,
    contactId,
    chamadoId,
    politicalEventId,
    items
  } = data;

  const schema = Yup.object().shape({
    title: Yup.string()
      .trim()
      .max(255, "ERR_TITLE_TOO_LONG")
      .required("ERR_TITLE_REQUIRED"),
    dueDate: Yup.string().required("ERR_DUE_DATE_REQUIRED"),
    priority: Yup.string()
      .oneOf(["baixa", "media", "alta", "urgente"], "ERR_INVALID_PRIORITY")
      .required("ERR_PRIORITY_REQUIRED"),
    status: Yup.string()
      .oneOf(["pendente", "em_andamento", "concluida", "atrasada"], "ERR_INVALID_STATUS")
      .nullable(),
    userId: Yup.number().required("ERR_USER_ID_REQUIRED"),
    description: Yup.string().nullable(),
    contactId: Yup.number().nullable(),
    chamadoId: Yup.number().nullable(),
    politicalEventId: Yup.number().nullable()
  });

  try {
    await schema.validate({ title, dueDate, priority, status, userId, description, contactId, chamadoId, politicalEventId });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const teamTask = await TeamTask.findOne({
    where: { id, companyId }
  });

  if (!teamTask) {
    throw new AppError("Tarefa não encontrada", 404);
  }

  const transaction = await sequelize.transaction();

  try {
    await teamTask.update(
      {
        userId,
        title,
        description: description || null,
        dueDate,
        priority,
        status,
        contactId: contactId || null,
        chamadoId: chamadoId || null,
        politicalEventId: politicalEventId || null
      },
      { transaction }
    );

    if (items !== undefined) {
      const existingItems = await TeamTaskItem.findAll({
        where: { teamTaskId: teamTask.id }
      });

      const incomingIds = items.filter(i => i.id).map(i => i.id);
      const toRemove = existingItems.filter(ei => !incomingIds.includes(ei.id));

      // Remove items not in the incoming list
      await Promise.all(
        toRemove.map(item => item.destroy({ transaction }))
      );

      // Create or update items
      await Promise.all(
        items.map(async item => {
          if (item.id) {
            const existing = existingItems.find(ei => ei.id === item.id);
            if (existing) {
              await existing.update(
                {
                  text: item.text,
                  completed: item.completed ?? existing.completed,
                  position: item.position
                },
                { transaction }
              );
            }
          } else {
            await TeamTaskItem.create(
              {
                teamTaskId: teamTask.id,
                text: item.text,
                completed: item.completed || false,
                position: item.position
              },
              { transaction }
            );
          }
        })
      );
    }

    await transaction.commit();

    const result = await TeamTask.findByPk(teamTask.id, {
      include: [{ model: TeamTaskItem, as: "items" }]
    });

    return result!;
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
};

export default UpdateTeamTaskService;
