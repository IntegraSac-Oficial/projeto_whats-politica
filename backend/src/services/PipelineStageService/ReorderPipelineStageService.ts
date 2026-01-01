import * as Yup from "yup";
import AppError from "../../errors/AppError";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import { getIO } from "../../libs/socket";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
  order: number[]; // Array de IDs na nova ordem
}

const ReorderPipelineStageService = async (data: Request): Promise<PipelineStage[]> => {
  const { pipelineId, companyId, order } = data;

  // Validação
  const schema = Yup.object().shape({
    pipelineId: Yup.number().required("ERR_PIPELINE_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    order: Yup.array()
      .of(Yup.number())
      .min(1, "ERR_ORDER_ARRAY_REQUIRED")
      .required("ERR_ORDER_REQUIRED")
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

  // Verificar se todos os IDs pertencem ao pipeline
  const stages = await PipelineStage.findAll({
    where: {
      id: { [require("sequelize").Op.in]: order },
      pipelineId,
      companyId,
      status: true
    }
  });

  if (stages.length !== order.length) {
    throw new AppError("ERR_INVALID_STAGE_IDS", 400);
  }

  // Atualizar a ordem de cada estágio
  const updatePromises = order.map((stageId, index) =>
    PipelineStage.update(
      { order: index },
      {
        where: {
          id: stageId,
          pipelineId,
          companyId,
          status: true
        }
      }
    )
  );

  await Promise.all(updatePromises);

  // Buscar estágios atualizados
  const updatedStages = await PipelineStage.findAll({
    where: {
      pipelineId,
      companyId,
      status: true
    },
    order: [["order", "ASC"]]
  });

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipelineStage`, {
    action: "reorder",
    stages: updatedStages,
    pipelineId
  });

  return updatedStages;
};

export default ReorderPipelineStageService;

