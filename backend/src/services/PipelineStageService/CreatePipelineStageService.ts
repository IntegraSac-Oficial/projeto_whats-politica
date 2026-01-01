import * as Yup from "yup";
import AppError from "../../errors/AppError";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import { getIO } from "../../libs/socket";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
  name: string;
  description?: string;
  color?: string;
  isClosed?: boolean;
  isLost?: boolean;
  isWon?: boolean;
  autoMoveOnOrderStatus?: string;
}

const CreatePipelineStageService = async (
  data: Request
): Promise<PipelineStage> => {
  const {
    pipelineId,
    companyId,
    name,
    description = "",
    color = "#64B5F6",
    isClosed = false,
    isLost = false,
    isWon = false,
    autoMoveOnOrderStatus
  } = data;

  // Validação
  const schema = Yup.object().shape({
    pipelineId: Yup.number().required("ERR_PIPELINE_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    name: Yup.string().required("ERR_STAGE_NAME_REQUIRED"),
    description: Yup.string(),
    color: Yup.string(),
    isClosed: Yup.boolean(),
    isLost: Yup.boolean(),
    isWon: Yup.boolean(),
    autoMoveOnOrderStatus: Yup.string()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Verificar se o pipeline existe
  const pipeline = await Pipeline.findOne({
    where: {
      id: pipelineId,
      companyId,
      status: true
    }
  });

  if (!pipeline) {
    throw new AppError("ERR_NO_PIPELINE_FOUND", 404);
  }

  // Validar flags: apenas um isWon e um isLost por pipeline
  if (isWon) {
    const existingWon = await PipelineStage.findOne({
      where: {
        pipelineId,
        companyId,
        isWon: true,
        status: true
      }
    });

    if (existingWon) {
      throw new AppError("ERR_ALREADY_HAS_WON_STAGE", 400);
    }
  }

  if (isLost) {
    const existingLost = await PipelineStage.findOne({
      where: {
        pipelineId,
        companyId,
        isLost: true,
        status: true
      }
    });

    if (existingLost) {
      throw new AppError("ERR_ALREADY_HAS_LOST_STAGE", 400);
    }
  }

  // Encontrar o maior valor de order para adicionar ao final
  const maxOrderStage = await PipelineStage.findOne({
    where: { pipelineId, companyId },
    order: [["order", "DESC"]]
  });

  const order = maxOrderStage ? maxOrderStage.order + 1 : 0;

  // Criar estágio
  const stage = await PipelineStage.create({
    name,
    description,
    color,
    order,
    pipelineId: Number(pipelineId),
    companyId: Number(companyId),
    status: true,
    isClosed,
    isLost,
    isWon,
    autoMoveOnOrderStatus
  });

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipelineStage`, {
    action: "create",
    stage,
    pipelineId
  });

  return stage;
};

export default CreatePipelineStageService;

