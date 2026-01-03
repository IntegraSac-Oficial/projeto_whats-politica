import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import OpportunityHistory from "../../models/OpportunityHistory";
import { getIO } from "../../libs/socket";

interface Request {
  opportunityId: number | string;
  companyId: number | string;
  title?: string;
  description?: string;
  value?: number;
  contactId?: number;
  userId?: number;
  pipelineId?: number;
  stageId?: number;
  ticketId?: number;
  orderId?: number;
  status?: string;
  expectedCloseDate?: Date | string;
  closedAt?: Date | string;
  lossReason?: string;
  probabilityRate?: number;
  priority?: string;
  source?: string;
  userActionId?: number; // ID do usuário que está atualizando (para histórico)
}

const UpdateOpportunityService = async (data: Request): Promise<Opportunity> => {
  const {
    opportunityId,
    companyId,
    title,
    description,
    value,
    contactId,
    userId,
    pipelineId,
    stageId,
    ticketId,
    orderId,
    status: inputStatus,
    expectedCloseDate,
    closedAt: inputClosedAt,
    lossReason,
    probabilityRate,
    priority,
    source,
    userActionId
  } = data;

  // Variáveis mutáveis para status e closedAt (podem ser alterados com base no estágio)
  let status = inputStatus;
  let closedAt: Date | string | null | undefined = inputClosedAt;

  // Validação
  const schema = Yup.object().shape({
    opportunityId: Yup.number().required("ERR_OPPORTUNITY_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    title: Yup.string().nullable(),
    description: Yup.string().nullable(),
    value: Yup.number().min(0).nullable(),
    contactId: Yup.number().nullable(),
    userId: Yup.number().nullable(),
    pipelineId: Yup.number().nullable(),
    stageId: Yup.number().nullable(),
    ticketId: Yup.number().nullable(),
    orderId: Yup.number().nullable(),
    status: Yup.string().oneOf(["open", "won", "lost"]).nullable(),
    expectedCloseDate: Yup.date().nullable(),
    closedAt: Yup.date().nullable(),
    lossReason: Yup.string().nullable(),
    probabilityRate: Yup.number().min(0).max(100).nullable(),
    priority: Yup.string().oneOf(["low", "medium", "high", "urgent"]).nullable(),
    source: Yup.string().nullable()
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

  const previousStageId = opportunity.stageId;
  const previousValue = opportunity.value;
  const previousStatus = opportunity.status;

  // Se o estágio foi alterado, validar
  if (stageId && stageId !== opportunity.stageId) {
    const newStage = await PipelineStage.findOne({
      where: {
        id: stageId,
        companyId,
        status: true
      }
    });

    if (!newStage) {
      throw new AppError("ERR_NO_STAGE_FOUND", 404);
    }

    // Verificar se o estágio pertence ao pipeline (se pipeline também foi alterado)
    const targetPipelineId = pipelineId || opportunity.pipelineId;
    if (newStage.pipelineId !== targetPipelineId) {
      throw new AppError("ERR_STAGE_NOT_IN_PIPELINE", 400);
    }

    // Auto-atualizar status baseado no estágio
    if (newStage.isClosed) {
      if (newStage.isWon) {
        status = "won";
        if (!closedAt) {
          closedAt = new Date();
        }
      } else if (newStage.isLost) {
        status = "lost";
        if (!closedAt) {
          closedAt = new Date();
        }
      }
    } else {
      // Se voltar para estágio não fechado, reabrir
      if (opportunity.status === "won" || opportunity.status === "lost") {
        status = "open";
        closedAt = null;
      }
    }
  }

  // Se mudar o pipeline, verificar que o estágio pertence ao pipeline
  if (pipelineId && pipelineId !== opportunity.pipelineId) {
    const targetStageId = stageId || opportunity.stageId;
    const stage = await PipelineStage.findOne({
      where: {
        id: targetStageId,
        pipelineId,
        companyId,
        status: true
      }
    });

    if (!stage) {
      throw new AppError("ERR_STAGE_NOT_IN_PIPELINE", 400);
    }
  }

  // Preparar dados de atualização
  const updateData: any = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (value !== undefined) updateData.value = value;
  if (contactId !== undefined) updateData.contactId = contactId;
  if (userId !== undefined) updateData.userId = userId;
  if (pipelineId !== undefined) updateData.pipelineId = pipelineId;
  if (stageId !== undefined) updateData.stageId = stageId;
  if (ticketId !== undefined) updateData.ticketId = ticketId;
  if (orderId !== undefined) updateData.orderId = orderId;
  if (status !== undefined) updateData.status = status;
  if (expectedCloseDate !== undefined)
    updateData.expectedCloseDate = expectedCloseDate ? new Date(expectedCloseDate) : null;
  if (closedAt !== undefined)
    updateData.closedAt = closedAt ? new Date(closedAt) : null;
  if (lossReason !== undefined) updateData.lossReason = lossReason;
  if (probabilityRate !== undefined) updateData.probabilityRate = probabilityRate;
  if (priority !== undefined) updateData.priority = priority;
  if (source !== undefined) updateData.source = source;

  await opportunity.update(updateData);

  // Registrar mudanças no histórico
  try {
    const historyActions: string[] = [];

    if (stageId && stageId !== previousStageId) {
      historyActions.push("stage_change");
      await OpportunityHistory.create({
        action: "stage_change",
        description: `Estágio alterado`,
        details: {
          fromStageId: previousStageId,
          toStageId: stageId
        },
        fromStageId: previousStageId,
        toStageId: stageId,
        opportunityId: opportunity.id,
        userId: userActionId || null,
        companyId
      });
    }

    if (value !== undefined && value !== previousValue) {
      historyActions.push("value_change");
      await OpportunityHistory.create({
        action: "value_change",
        description: `Valor alterado de R$ ${previousValue} para R$ ${value}`,
        details: {
          from: previousValue,
          to: value
        },
        opportunityId: opportunity.id,
        userId: userActionId || null,
        companyId
      });
    }

    if (status && status !== previousStatus) {
      historyActions.push("status_change");
      await OpportunityHistory.create({
        action: "status_change",
        description: `Status alterado de ${previousStatus} para ${status}`,
        details: {
          from: previousStatus,
          to: status
        },
        opportunityId: opportunity.id,
        userId: userActionId || null,
        companyId
      });
    }

    // Registrar atualização geral se houver outras mudanças
    if (historyActions.length === 0) {
      await OpportunityHistory.create({
        action: "update",
        description: `Oportunidade atualizada`,
        details: updateData,
        opportunityId: opportunity.id,
        userId: userActionId || null,
        companyId
      });
    }
  } catch (historyError) {
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "update",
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
        attributes: ["id", "name", "color"]
      },
      {
        model: Pipeline,
        as: "pipeline",
        attributes: ["id", "name", "color"]
      }
    ]
  });

  return opportunity;
};

export default UpdateOpportunityService;

