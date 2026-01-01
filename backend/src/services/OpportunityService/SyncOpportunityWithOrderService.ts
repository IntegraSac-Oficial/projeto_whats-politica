import Opportunity from "../../models/Opportunity";
import PipelineStage from "../../models/PipelineStage";
import Order from "../../models/Order";
import OpportunityHistory from "../../models/OpportunityHistory";

interface Request {
  orderId: number;
  companyId: number;
}

/**
 * Sincroniza oportunidade quando Order muda de status
 * Move oportunidade para estágio correspondente baseado em autoMoveOnOrderStatus
 */
const SyncOpportunityWithOrderService = async (
  data: Request
): Promise<Opportunity | null> => {
  const { orderId, companyId } = data;

  // Buscar o pedido
  const order = await Order.findOne({
    where: {
      id: orderId,
      companyId
    }
  });

  if (!order) {
    return null;
  }

  // Buscar oportunidade vinculada ao pedido
  const opportunity = await Opportunity.findOne({
    where: {
      orderId,
      companyId
    }
  });

  if (!opportunity) {
    // Não há oportunidade vinculada, não fazer nada
    return null;
  }

  // Buscar estágio que tem autoMoveOnOrderStatus correspondente ao status do pedido
  const targetStage = await PipelineStage.findOne({
    where: {
      pipelineId: opportunity.pipelineId,
      companyId,
      status: true,
      autoMoveOnOrderStatus: order.status
    }
  });

  if (!targetStage) {
    // Não há estágio configurado para este status, não mover
    console.log(
      `[Pipeline Sync] Nenhum estágio configurado com autoMoveOnOrderStatus="${order.status}" para o pipeline ${opportunity.pipelineId}. Oportunidade não será movida.`
    );
    return opportunity;
  }

  // Se já está no estágio correto, não fazer nada
  if (opportunity.stageId === targetStage.id) {
    console.log(
      `[Pipeline Sync] Oportunidade ${opportunity.id} já está no estágio correto (${targetStage.name}). Nenhuma ação necessária.`
    );
    return opportunity;
  }

  const previousStageId = opportunity.stageId;

  // Preparar dados de atualização
  const updateData: any = {
    stageId: targetStage.id
  };

  // Atualizar valor se o pedido mudou
  if (order.total !== opportunity.value) {
    updateData.value = Number(order.total) || 0;
  }

  // Auto-atualizar status baseado no estágio
  if (targetStage.isClosed) {
    if (targetStage.isWon) {
      updateData.status = "won";
      updateData.closedAt = new Date();
    } else if (targetStage.isLost) {
      updateData.status = "lost";
      updateData.closedAt = new Date();
    }
  }

  await opportunity.update(updateData);

  // Registrar mudança no histórico
  try {
    await OpportunityHistory.create({
      action: "stage_change",
      description: `Sincronizado automaticamente: pedido mudou para status "${order.status}"`,
      details: {
        source: "order_sync",
        orderId: order.id,
        orderStatus: order.status,
        fromStageId: previousStageId,
        toStageId: targetStage.id
      },
      fromStageId: previousStageId,
      toStageId: targetStage.id,
      opportunityId: opportunity.id,
      userId: null, // Sistema
      companyId
    });
  } catch (historyError) {
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Recarregar com relacionamentos
  await opportunity.reload({
    include: [
      {
        model: require("../../models/PipelineStage").default,
        as: "stage",
        attributes: ["id", "name", "color"]
      }
    ]
  });

  return opportunity;
};

export default SyncOpportunityWithOrderService;

