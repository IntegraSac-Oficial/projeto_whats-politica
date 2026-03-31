import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import PipelineStage from "../../models/PipelineStage";
import OpportunityHistory from "../../models/OpportunityHistory";
import { getIO } from "../../libs/socket";

interface Request {
  opportunityId: number | string;
  stageId: number | string;
  companyId: number | string;
  userId?: number; // ID do usuário que está movendo (para histórico)
  clientUpdatedAt?: string; // Timestamp from client for concurrency check
}

const UpdateOpportunityStageService = async (
  data: Request
): Promise<Opportunity> => {
  const { opportunityId, stageId, companyId, userId, clientUpdatedAt } = data;

  // Validação
  const schema = Yup.object().shape({
    opportunityId: Yup.number().required("ERR_OPPORTUNITY_ID_REQUIRED"),
    stageId: Yup.number().required("ERR_STAGE_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    userId: Yup.number()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Buscar oportunidade
  const opportunity = await Opportunity.findOne({
    where: {
      id: opportunityId,
      companyId
    }
  });

  if (!opportunity) {
    throw new AppError("ERR_NO_OPPORTUNITY_FOUND", 404);
  }

  // Concurrency check: if client sent updatedAt, compare with current value
  if (clientUpdatedAt) {
    const clientTime = new Date(clientUpdatedAt).getTime();
    const serverTime = new Date(opportunity.updatedAt).getTime();
    if (clientTime < serverTime) {
      throw new AppError("ERR_OPPORTUNITY_CONFLICT", 409);
    }
  }

  const previousStageId = opportunity.stageId;

  // Se já está no mesmo estágio, retornar sem fazer nada
  if (previousStageId === Number(stageId)) {
    await opportunity.reload({
      include: [
        {
          model: require("../../models/Contact").default,
          as: "contact",
          attributes: ["id", "name"]
        },
        {
          model: require("../../models/PipelineStage").default,
          as: "stage",
          attributes: ["id", "name", "color"]
        }
      ]
    });
    return opportunity;
  }

  // Validar novo estágio
  const newStage = await PipelineStage.findOne({
    where: {
      id: stageId,
      pipelineId: opportunity.pipelineId,
      companyId,
      status: true
    }
  });

  if (!newStage) {
    throw new AppError("ERR_NO_STAGE_FOUND", 404);
  }

  // Preparar dados de atualização
  const updateData: any = {
    stageId: Number(stageId)
  };

  // Auto-atualizar status baseado no estágio
  if (newStage.isClosed) {
    if (newStage.isWon) {
      updateData.status = "won";
      updateData.closedAt = new Date();
    } else if (newStage.isLost) {
      updateData.status = "lost";
      updateData.closedAt = new Date();
    }
  } else {
    // Se voltar para estágio não fechado, reabrir
    if (opportunity.status === "won" || opportunity.status === "lost") {
      updateData.status = "open";
      updateData.closedAt = null;
    }
  }

  await opportunity.update(updateData);

  // Registrar mudança de estágio no histórico
  try {
    await OpportunityHistory.create({
      action: "stage_change",
      description: `Movido de "${(await PipelineStage.findByPk(previousStageId))?.name || "N/A"}" para "${newStage.name}"`,
      details: {
        fromStageId: previousStageId,
        toStageId: Number(stageId),
        fromStageName: (await PipelineStage.findByPk(previousStageId))?.name,
        toStageName: newStage.name
      },
      fromStageId: previousStageId,
      toStageId: Number(stageId),
      opportunityId: opportunity.id,
      userId: userId || null,
      companyId
    });
  } catch (historyError) {
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "move",
    opportunity,
    pipelineId: opportunity.pipelineId
  });

  // Recarregar com relacionamentos
  await opportunity.reload({
    include: [
      {
        model: require("../../models/Contact").default,
        as: "contact",
        attributes: ["id", "name", "number", "email"]
      },
      {
        model: require("../../models/User").default,
        as: "user",
        attributes: ["id", "name"],
        required: false
      },
      {
        model: PipelineStage,
        as: "stage",
        attributes: ["id", "name", "color", "order"]
      },
      {
        model: require("../../models/Pipeline").default,
        as: "pipeline",
        attributes: ["id", "name", "color"]
      }
    ]
  });

  return opportunity;
};

export default UpdateOpportunityStageService;

