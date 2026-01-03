import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Order from "../../models/Order";
import OpportunityHistory from "../../models/OpportunityHistory";
import { getIO } from "../../libs/socket";

interface Request {
  orderId: number;
  companyId: number;
}

/**
 * Cria uma oportunidade automaticamente quando um Order é criado
 * Vincula ao pipeline de pedidos (type: 'orders')
 */
const CreateOpportunityFromOrderService = async (
  data: Request
): Promise<Opportunity | null> => {
  const { orderId, companyId } = data;

  // Buscar o pedido
  const order = await Order.findOne({
    where: {
      id: orderId,
      companyId
    },
    include: [
      {
        model: require("../../models/Contact").default,
        as: "contact",
        attributes: ["id", "name"]
      },
      {
        model: require("../../models/Ticket").default,
        as: "ticket",
        attributes: ["id"],
        required: false
      }
    ]
  });

  if (!order) {
    throw new AppError("ERR_NO_ORDER_FOUND", 404);
  }

  // Verificar se já existe oportunidade vinculada a este pedido
  const existingOpportunity = await Opportunity.findOne({
    where: {
      orderId,
      companyId
    }
  });

  if (existingOpportunity) {
    // Já existe, não criar duplicado
    console.log(
      `[Pipeline] Oportunidade ${existingOpportunity.id} já existe para o pedido ${orderId}. Não será criada duplicada.`
    );
    return existingOpportunity;
  }

  // Buscar pipeline de pedidos (type: 'orders')
  const ordersPipeline = await Pipeline.findOne({
    where: {
      companyId,
      type: "orders",
      status: true
    },
    order: [["isDefault", "DESC"], ["createdAt", "ASC"]]
  });

  if (!ordersPipeline) {
    // Pipeline de pedidos não existe, não criar oportunidade
    console.log(
      `[Pipeline] Pipeline de pedidos não encontrado para companyId ${companyId}. Oportunidade não será criada automaticamente.`
    );
    return null;
  }

  // Buscar primeiro estágio do pipeline de pedidos
  const firstStage = await PipelineStage.findOne({
    where: {
      pipelineId: ordersPipeline.id,
      companyId,
      status: true
    },
    order: [["order", "ASC"]]
  });

  if (!firstStage) {
    console.log(
      `[Pipeline] Nenhum estágio encontrado no pipeline de pedidos (ID: ${ordersPipeline.id}). Oportunidade não será criada.`
    );
    return null;
  }

  // Criar oportunidade
  const opportunity = await Opportunity.create({
    title: `Pedido #${order.orderNumber}`,
    description: `Oportunidade criada automaticamente a partir do pedido ${order.orderNumber}`,
    value: Number(order.total) || 0,
    contactId: order.contactId,
    ticketId: order.ticketId || null,
    orderId: order.id,
    pipelineId: ordersPipeline.id,
    stageId: firstStage.id,
    userId: order.userId || null,
    companyId,
    status: "open",
    source: "order",
    priority: "medium"
  });

  // Registrar no histórico
  try {
    await OpportunityHistory.create({
      action: "create",
      description: `Oportunidade criada automaticamente a partir do pedido ${order.orderNumber}`,
      details: {
        source: "order",
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderTotal: order.total
      },
      opportunityId: opportunity.id,
      userId: null, // Sistema
      companyId
    });
  } catch (historyError) {
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Recarregar oportunidade com relacionamentos para emitir via WebSocket
  await opportunity.reload({
    include: [
      {
        model: require("../../models/Contact").default,
        as: "contact",
        attributes: ["id", "name", "number", "email", "profilePicUrl"]
      },
      {
        model: require("../../models/User").default,
        as: "user",
        attributes: ["id", "name"]
      },
      {
        model: PipelineStage,
        as: "stage",
        attributes: ["id", "name", "color", "order", "isClosed", "isWon", "isLost"]
      },
      {
        model: Pipeline,
        as: "pipeline",
        attributes: ["id", "name", "color", "type"]
      },
      {
        model: Order,
        as: "order",
        attributes: ["id", "orderNumber", "status", "total"],
        required: false
      }
    ]
  });

  // Emitir evento via WebSocket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "create",
    opportunity,
    pipelineId: opportunity.pipelineId
  });

  return opportunity;
};

export default CreateOpportunityFromOrderService;

