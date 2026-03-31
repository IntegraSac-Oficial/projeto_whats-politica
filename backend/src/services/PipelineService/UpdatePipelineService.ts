import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Pipeline from "../../models/Pipeline";
import { getIO } from "../../libs/socket";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  type?: string;
  isDefault?: boolean;
  status?: boolean;
}

const UpdatePipelineService = async (data: Request): Promise<Pipeline> => {
  const {
    pipelineId,
    companyId,
    name,
    description,
    color,
    icon,
    type,
    isDefault,
    status
  } = data;

  // Validação
  const schema = Yup.object().shape({
    pipelineId: Yup.number().required("ERR_PIPELINE_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    name: Yup.string(),
    description: Yup.string(),
    color: Yup.string(),
    icon: Yup.string(),
    type: Yup.string().oneOf(["sales", "orders", "support", "custom", "political"]),
    isDefault: Yup.boolean(),
    status: Yup.boolean()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Buscar pipeline
  const pipeline = await Pipeline.findOne({
    where: {
      id: pipelineId,
      companyId
    }
  });

  if (!pipeline) {
    throw new AppError("ERR_NO_PIPELINE_FOUND", 404);
  }

  // Se isDefault, desmarcar outros pipelines do mesmo tipo
  if (isDefault && type) {
    await Pipeline.update(
      { isDefault: false },
      {
        where: {
          id: { [require("sequelize").Op.ne]: pipelineId },
          companyId,
          type,
          status: true
        }
      }
    );
  }

  // Atualizar campos
  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (color !== undefined) updateData.color = color;
  if (icon !== undefined) updateData.icon = icon;
  if (type !== undefined) updateData.type = type;
  if (isDefault !== undefined) updateData.isDefault = isDefault;
  if (status !== undefined) updateData.status = status;

  await pipeline.update(updateData);

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipeline`, {
    action: "update",
    pipeline
  });

  return pipeline;
};

export default UpdatePipelineService;

