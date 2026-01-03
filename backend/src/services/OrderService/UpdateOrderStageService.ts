import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Order from "../../models/Order";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import { getIO } from "../../libs/socket";

interface Request {
  orderId: number;
  stageId: number;
  companyId: number;
  userId: number;
}

const UpdateOrderStageService = async ({
  orderId,
  stageId,
  companyId,
  userId
}: Request): Promise<Order> => {
  // Validação
  const schema = Yup.object().shape({
    orderId: Yup.number().required("ID do pedido é obrigatório"),
    stageId: Yup.number().required("ID do estágio é obrigatório"),
    companyId: Yup.number().required("ID da empresa é obrigatório"),
    userId: Yup.number().required("ID do usuário é obrigatório")
  });

  try {
    await schema.validate({ orderId, stageId, companyId, userId });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Buscar o pedido
  const order = await Order.findOne({
    where: { id: orderId, companyId },
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" }
    ]
  });

  if (!order) {
    throw new AppError("ERR_ORDER_NOT_FOUND", 404);
  }

  // Buscar o novo estágio
  const newStage = await PipelineStage.findOne({
    where: { id: stageId, companyId, status: true },
    include: [{ model: Pipeline, as: "pipeline" }]
  });

  if (!newStage) {
    throw new AppError("ERR_STAGE_NOT_FOUND", 404);
  }

  // Verificar se o estágio pertence ao mesmo pipeline do pedido
  if (order.pipelineId && order.pipelineId !== newStage.pipelineId) {
    throw new AppError("ERR_STAGE_DIFFERENT_PIPELINE", 400);
  }

  // Se o pedido não tinha pipeline, definir agora
  const pipelineId = order.pipelineId || newStage.pipelineId;

  // Atualizar o pedido
  const previousStageId = order.stageId;

  await order.update({
    stageId: newStage.id,
    pipelineId: pipelineId
  });

  // Recarregar o pedido com as relações atualizadas
  await order.reload({
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" }
    ]
  });

  // Emitir evento via WebSocket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-order`, {
    action: "update",
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      stageId: order.stageId,
      pipelineId: order.pipelineId,
      stage: order.stage,
      pipeline: order.pipeline
    }
  });

  // Se houver oportunidade vinculada, sincronizar também
  if (order.id) {
    try {
      const SyncOpportunityWithOrderService = require("../OpportunityService/SyncOpportunityWithOrderService").default;
      await SyncOpportunityWithOrderService({
        orderId: order.id,
        companyId
      });
    } catch (syncError) {
      // Não falhar se houver erro na sincronização
      console.error("Erro ao sincronizar oportunidade com pedido:", syncError);
    }
  }

  return order;
};

export default UpdateOrderStageService;

