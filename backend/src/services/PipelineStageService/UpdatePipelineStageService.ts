import * as Yup from "yup";
import AppError from "../../errors/AppError";
import PipelineStage from "../../models/PipelineStage";
import { getIO } from "../../libs/socket";

interface Request {
  stageId: number | string;
  companyId: number | string;
  name?: string;
  description?: string;
  color?: string;
  order?: number;
  isClosed?: boolean;
  isLost?: boolean;
  isWon?: boolean;
  status?: boolean;
  autoMoveOnOrderStatus?: string;
}

const UpdatePipelineStageService = async (
  data: Request
): Promise<PipelineStage> => {
  const {
    stageId,
    companyId,
    name,
    description,
    color,
    order,
    isClosed,
    isLost,
    isWon,
    status,
    autoMoveOnOrderStatus
  } = data;

  // Validação
  const schema = Yup.object().shape({
    stageId: Yup.number().required("ERR_STAGE_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    name: Yup.string(),
    description: Yup.string(),
    color: Yup.string(),
    order: Yup.number(),
    isClosed: Yup.boolean(),
    isLost: Yup.boolean(),
    isWon: Yup.boolean(),
    status: Yup.boolean(),
    autoMoveOnOrderStatus: Yup.string()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Buscar estágio
  const stage = await PipelineStage.findOne({
    where: {
      id: stageId,
      companyId
    }
  });

  if (!stage) {
    throw new AppError("ERR_NO_STAGE_FOUND", 404);
  }

  // Validar flags: apenas um isWon e um isLost por pipeline
  if (isWon === true) {
    const existingWon = await PipelineStage.findOne({
      where: {
        id: { [require("sequelize").Op.ne]: stageId },
        pipelineId: stage.pipelineId,
        companyId,
        isWon: true,
        status: true
      }
    });

    if (existingWon) {
      throw new AppError("ERR_ALREADY_HAS_WON_STAGE", 400);
    }
  }

  if (isLost === true) {
    const existingLost = await PipelineStage.findOne({
      where: {
        id: { [require("sequelize").Op.ne]: stageId },
        pipelineId: stage.pipelineId,
        companyId,
        isLost: true,
        status: true
      }
    });

    if (existingLost) {
      throw new AppError("ERR_ALREADY_HAS_LOST_STAGE", 400);
    }
  }

  // Atualizar campos
  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (color !== undefined) updateData.color = color;
  if (order !== undefined) updateData.order = order;
  if (isClosed !== undefined) updateData.isClosed = isClosed;
  if (isLost !== undefined) updateData.isLost = isLost;
  if (isWon !== undefined) updateData.isWon = isWon;
  if (status !== undefined) updateData.status = status;
  if (autoMoveOnOrderStatus !== undefined)
    updateData.autoMoveOnOrderStatus = autoMoveOnOrderStatus;

  await stage.update(updateData);

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipelineStage`, {
    action: "update",
    stage,
    pipelineId: stage.pipelineId
  });

  return stage;
};

export default UpdatePipelineStageService;

