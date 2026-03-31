import AppError from "../../errors/AppError";
import Pipeline from "../../models/Pipeline";
import Opportunity from "../../models/Opportunity";
import { getIO } from "../../libs/socket";

interface Request {
  pipelineId: number | string;
  companyId: number | string;
  transferPipelineId?: number | string; // Opcional: pipeline para transferir oportunidades
}

const DeletePipelineService = async (data: Request): Promise<void> => {
  const { pipelineId, companyId, transferPipelineId } = data;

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

  // Proteger pipeline de pedidos padrão - não pode ser excluído
  if (pipeline.type === "orders" && pipeline.isDefault === true) {
    throw new AppError("ERR_CANNOT_DELETE_DEFAULT_ORDERS_PIPELINE", 403);
  }

  // Verificar se há oportunidades (abertas ou não)
  const opportunitiesCount = await Opportunity.count({
    where: {
      pipelineId,
      companyId
    }
  });

  if (opportunitiesCount > 0) {
    if (transferPipelineId) {
      // Transferir oportunidades para outro pipeline
      const transferPipeline = await Pipeline.findOne({
        where: {
          id: transferPipelineId,
          companyId,
          status: true
        }
      });

      if (!transferPipeline) {
        throw new AppError("ERR_TRANSFER_PIPELINE_NOT_FOUND", 404);
      }

      // Buscar primeiro estágio do pipeline de destino
      const PipelineStage = require("../../models/PipelineStage").default;
      const firstStage = await PipelineStage.findOne({
        where: {
          pipelineId: transferPipelineId,
          companyId,
          status: true
        },
        order: [["order", "ASC"]]
      });

      if (!firstStage) {
        throw new AppError("ERR_NO_STAGE_IN_TRANSFER_PIPELINE", 404);
      }

      // Transferir oportunidades
      await Opportunity.update(
        {
          pipelineId: transferPipelineId,
          stageId: firstStage.id
        },
        {
          where: {
            pipelineId,
            companyId
          }
        }
      );
    } else {
      // Sem pipeline de transferência: deletar as oportunidades também
      await Opportunity.destroy({
        where: {
          pipelineId,
          companyId
        }
      });
    }
  }

  // Deletar estágios do pipeline
  const PipelineStage = require("../../models/PipelineStage").default;
  await PipelineStage.destroy({
    where: {
      pipelineId,
      companyId
    }
  });

  // Deletar o pipeline de verdade
  await pipeline.destroy();

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipeline`, {
    action: "delete",
    pipelineId
  });
};

export default DeletePipelineService;

