import * as Yup from "yup";
import AppError from "../../errors/AppError";
import TeamTask from "../../models/TeamTask";
import TeamTaskItem from "../../models/TeamTaskItem";
import sequelize from "../../database";

interface ItemData {
  text: string;
  completed?: boolean;
  position: number;
}

interface Request {
  companyId: number;
  userId: number;
  title: string;
  description?: string;
  dueDate: string;
  priority: string;
  status?: string;
  contactId?: number | null;
  chamadoId?: number | null;
  politicalEventId?: number | null;
  items?: ItemData[];
}

const CreateTeamTaskService = async (data: Request): Promise<TeamTask> => {
  const schema = Yup.object().shape({
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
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
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const {
    companyId,
    userId,
    title,
    description,
    dueDate,
    priority,
    status = "pendente",
    contactId,
    chamadoId,
    politicalEventId,
    items
  } = data;

  const transaction = await sequelize.transaction();

  try {
    const teamTask = await TeamTask.create(
      {
        companyId,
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

    if (items && items.length > 0) {
      await Promise.all(
        items.map(item =>
          TeamTaskItem.create(
            {
              teamTaskId: teamTask.id,
              text: item.text,
              completed: item.completed || false,
              position: item.position
            },
            { transaction }
          )
        )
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

export default CreateTeamTaskService;
