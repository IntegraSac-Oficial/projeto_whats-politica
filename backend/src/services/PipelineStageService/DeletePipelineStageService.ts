import AppError from "../../errors/AppError";
import PipelineStage from "../../models/PipelineStage";
import Opportunity from "../../models/Opportunity";
import { Op } from "sequelize";
import { getIO } from "../../libs/socket";

interface Request {
  stageId: number | string;
  companyId: number | string;
  transferStageId?: number | string; // Opcional: estágio para transferir oportunidades
}

const DeletePipelineStageService = async (data: Request): Promise<void> => {
  const { stageId, companyId, transferStageId } = data;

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

  // Verificar se há oportunidades neste estágio
  const opportunityCount = await Opportunity.count({
    where: {
      stageId,
      companyId
    }
  });

  if (opportunityCount > 0) {
    if (transferStageId) {
      // Transferir oportunidades para outro estágio
      const transferStage = await PipelineStage.findOne({
        where: {
          id: transferStageId,
          pipelineId: stage.pipelineId,
          companyId,
          status: true
        }
      });

      if (!transferStage) {
        throw new AppError("ERR_TRANSFER_STAGE_NOT_FOUND", 404);
      }

      // Mover todas as oportunidades para o estágio de transferência
      await Opportunity.update(
        { stageId: Number(transferStageId) },
        {
          where: {
            stageId,
            companyId
          }
        }
      );
    } else {
      throw new AppError("ERR_STAGE_HAS_OPPORTUNITIES", 400);
    }
  }

  // Desativar o estágio
  await stage.update({ status: false });

  // Reorganizar a ordem dos estágios restantes
  await PipelineStage.update(
    { order: require("sequelize").literal('"order" - 1') },
    {
      where: {
        order: { [Op.gt]: stage.order },
        pipelineId: stage.pipelineId,
        companyId,
        status: true
      }
    }
  );

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipelineStage`, {
    action: "delete",
    stageId,
    pipelineId: stage.pipelineId
  });
};

export default DeletePipelineStageService;

