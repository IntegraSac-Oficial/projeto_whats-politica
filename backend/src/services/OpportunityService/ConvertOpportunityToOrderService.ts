import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import OpportunityProduct from "../../models/OpportunityProduct";
import OpportunityHistory from "../../models/OpportunityHistory";
import Order from "../../models/Order";
import OrderItem from "../../models/OrderItem";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import Product from "../../models/Product";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import { Op, Sequelize } from "sequelize";
import { getIO } from "../../libs/socket";

interface OrderItemData {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

interface Request {
  opportunityId: number;
  companyId: number;
  userId: number;
  items?: OrderItemData[]; // Items editados (opcional)
  discount?: number; // Desconto editado (opcional)
  notes?: string; // Observações editadas (opcional)
}

const ConvertOpportunityToOrderService = async ({
  opportunityId,
  companyId,
  userId,
  items: editedItems,
  discount: editedDiscount,
  notes: editedNotes
}: Request): Promise<Order> => {
  console.log("[ConvertToOrder] Iniciando conversão - opportunityId:", opportunityId, "companyId:", companyId, "userId:", userId);
  
  // Validação
  const schema = Yup.object().shape({
    opportunityId: Yup.number().required("ID da oportunidade é obrigatório"),
    companyId: Yup.number().required("ID da empresa é obrigatório"),
    userId: Yup.number().required("ID do usuário é obrigatório")
  });

  try {
    await schema.validate({ opportunityId, companyId, userId });
  } catch (err: any) {
    console.log("[ConvertToOrder] Erro de validação:", err.message);
    throw new AppError(err.message);
  }

  // Buscar oportunidade com produtos
  console.log("[ConvertToOrder] Buscando oportunidade...");
  const opportunity = await Opportunity.findOne({
    where: { id: opportunityId, companyId },
    include: [
      { model: Contact, as: "contact" },
      { model: Ticket, as: "ticket" },
      { model: OpportunityProduct, as: "products" }
    ]
  });

  console.log("[ConvertToOrder] Oportunidade encontrada:", opportunity?.id, "contactId:", opportunity?.contactId, "produtos:", opportunity?.products?.length);

  if (!opportunity) {
    console.log("[ConvertToOrder] Oportunidade não encontrada");
    throw new AppError("ERR_OPPORTUNITY_NOT_FOUND", 404);
  }

  if (!opportunity.contactId) {
    console.log("[ConvertToOrder] Oportunidade sem contato");
    throw new AppError("ERR_OPPORTUNITY_NO_CONTACT", 400);
  }

  // Verificar se a oportunidade já tem um pedido vinculado
  if (opportunity.orderId) {
    console.log("[ConvertToOrder] Oportunidade já tem pedido vinculado:", opportunity.orderId);
    const existingOrder = await Order.findByPk(opportunity.orderId);
    if (existingOrder) {
      throw new AppError("Esta oportunidade já foi convertida em pedido", 400);
    }
  }

  // Buscar produtos vinculados à oportunidade
  console.log("[ConvertToOrder] Buscando produtos da oportunidade...");
  const opportunityProducts = await OpportunityProduct.findAll({
    where: { opportunityId: opportunity.id },
    include: [{ model: Product, as: "product" }]
  });

  console.log("[ConvertToOrder] Produtos encontrados:", opportunityProducts.length, opportunityProducts.map(p => ({ id: p.id, productId: p.productId, productName: p.product?.name })));

  if (opportunityProducts.length === 0) {
    console.log("[ConvertToOrder] Nenhum produto vinculado à oportunidade");
    throw new AppError("ERR_OPPORTUNITY_NO_PRODUCTS", 400);
  }

  // Validar que todos os produtos ainda existem
  const productIds = opportunityProducts
    .map(op => op.productId)
    .filter(id => id !== null && id !== undefined) as number[];

  const products = await Product.findAll({
    where: {
      id: { [Op.in]: productIds },
      companyId
    }
  });

  if (products.length !== productIds.length) {
    throw new AppError("ERR_SOME_PRODUCTS_NOT_FOUND", 404);
  }

  // Usar transação para garantir atomicidade
  const sequelize = Order.sequelize!;
  const transaction = await sequelize.transaction();

  try {
    // Gerar orderNumber único
    const orderNumber = await generateOrderNumber(companyId, transaction);

    // Calcular total - usar items editados se fornecidos, senão usar da oportunidade
    let subtotal = 0;
    const orderItemsData = [];

    if (editedItems && editedItems.length > 0) {
      // Usar items editados
      console.log("[ConvertToOrder] Usando items editados:", editedItems.length);
      for (const editedItem of editedItems) {
        const product = products.find(p => p.id === editedItem.productId);
        if (!product) {
          console.log("[ConvertToOrder] Produto não encontrado:", editedItem.productId);
          continue;
        }

        const unitPrice = Number(editedItem.unitPrice) || Number(product.price);
        const quantity = editedItem.quantity || 1;
        const totalPrice = unitPrice * quantity;

        subtotal += totalPrice;

        orderItemsData.push({
          orderId: 0, // Será atualizado após criar o pedido
          productId: product.id,
          productName: product.name,
          productImage: product.image || null,
          quantity,
          unitPrice,
          totalPrice
        });
      }
    } else {
      // Usar items da oportunidade
      console.log("[ConvertToOrder] Usando items da oportunidade");
      for (const oppProduct of opportunityProducts) {
        const product = products.find(p => p.id === oppProduct.productId);
        if (!product) continue;

        const unitPrice = Number(oppProduct.unitPrice) || Number(product.price);
        const quantity = oppProduct.quantity || 1;
        const totalPrice = unitPrice * quantity;

        subtotal += totalPrice;

        orderItemsData.push({
          orderId: 0, // Será atualizado após criar o pedido
          productId: product.id,
          productName: product.name,
          productImage: product.image || null,
          quantity,
          unitPrice,
          totalPrice
        });
      }
    }

    // Aplicar desconto editado se fornecido
    const discount = editedDiscount !== undefined ? Number(editedDiscount) : 0;
    const finalTotal = Math.max(0, subtotal - discount);
    const notes = editedNotes || `Pedido criado a partir da oportunidade #${opportunity.id}`;

    console.log("[ConvertToOrder] Subtotal:", subtotal, "Desconto:", discount, "Total:", finalTotal);

    // Criar pedido
    const order = await Order.create(
      {
        orderNumber,
        contactId: opportunity.contactId,
        ticketId: opportunity.ticketId || null,
        companyId,
        userId: opportunity.userId || userId,
        status: "pending",
        discount,
        notes,
        total: finalTotal,
        pipelineId: null, // Será vinculado ao pipeline de pedidos automaticamente
        stageId: null
      },
      { transaction }
    );

    // Atualizar orderId nos items
    orderItemsData.forEach(item => {
      item.orderId = order.id;
    });

    // Criar order items
    await OrderItem.bulkCreate(orderItemsData, { transaction });

    // Mover oportunidade para o Pipeline de Pedidos
    let oldPipelineId = opportunity.pipelineId;
    console.log("[ConvertToOrder] Pipeline anterior:", oldPipelineId);
    
    // Buscar pipeline de pedidos
    console.log("[ConvertToOrder] Buscando pipeline de pedidos (type=orders)...");
    const ordersPipeline = await Pipeline.findOne({
      where: {
        companyId,
        type: "orders",
        status: true
      },
      transaction
    });

    console.log("[ConvertToOrder] Pipeline de pedidos encontrado:", ordersPipeline?.id, ordersPipeline?.name);

    if (ordersPipeline) {
      // Buscar primeiro estágio do pipeline de pedidos
      const firstOrderStage = await PipelineStage.findOne({
        where: {
          pipelineId: ordersPipeline.id,
          companyId,
          status: true
        },
        order: [["order", "ASC"]],
        transaction
      });

      console.log("[ConvertToOrder] Primeiro estágio encontrado:", firstOrderStage?.id, firstOrderStage?.name);

      if (firstOrderStage) {
        const oldStageId = opportunity.stageId;

        console.log("[ConvertToOrder] Atualizando oportunidade - orderId:", order.id, "pipelineId:", ordersPipeline.id, "stageId:", firstOrderStage.id);
        
        // Atualizar oportunidade para o pipeline de pedidos e vincular o pedido
        await opportunity.update(
          {
            orderId: order.id,
            pipelineId: ordersPipeline.id,
            stageId: firstOrderStage.id,
            source: "order" // Atualizar source para indicar que agora é um pedido
          },
          { transaction }
        );

        console.log("[ConvertToOrder] Oportunidade atualizada com sucesso");

        // Registrar no histórico
        await OpportunityHistory.create(
          {
            opportunityId: opportunity.id,
            action: "converted_to_order",
            description: `Oportunidade convertida em pedido #${order.orderNumber} e movida para Pipeline de Pedidos`,
            details: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              fromPipelineId: oldPipelineId,
              toPipelineId: ordersPipeline.id,
              fromStageId: oldStageId,
              toStageId: firstOrderStage.id
            },
            userId,
            companyId
          },
          { transaction }
        );
        console.log("[ConvertToOrder] Histórico registrado");
      } else {
        console.log("[ConvertToOrder] Nenhum estágio encontrado, apenas vinculando orderId");
        // Apenas vincular o pedido se não encontrar estágio
        await opportunity.update(
          { orderId: order.id },
          { transaction }
        );
      }
    } else {
      console.log("[ConvertToOrder] Nenhum pipeline de pedidos encontrado, apenas vinculando orderId");
      // Apenas vincular o pedido se não encontrar pipeline de pedidos
      await opportunity.update(
        { orderId: order.id },
        { transaction }
      );
    }

    // Commit da transação
    console.log("[ConvertToOrder] Fazendo commit da transação...");
    await transaction.commit();
    console.log("[ConvertToOrder] Commit realizado com sucesso");

    // Recarregar pedido com items
    await order.reload({
      include: [
        { model: OrderItem, as: "items" },
        { model: Contact, as: "contact" },
        { model: Ticket, as: "ticket" }
      ]
    });
    console.log("[ConvertToOrder] Pedido recarregado - id:", order.id, "orderNumber:", order.orderNumber);

    // Recarregar oportunidade com novos dados (fora da transação)
    await opportunity.reload({
      include: [
        { model: Contact, as: "contact" },
        { model: Ticket, as: "ticket" },
        { model: OpportunityProduct, as: "products" },
        { model: PipelineStage, as: "stage" },
        { model: Pipeline, as: "pipeline" }
      ]
    });
    console.log("[ConvertToOrder] Oportunidade recarregada - orderId:", opportunity.orderId, "pipelineId:", opportunity.pipelineId, "source:", opportunity.source);

    // Emitir evento via WebSocket
    const io = getIO();
    
    // Emitir criação do pedido
    io.of(String(companyId)).emit(`company-${companyId}-order`, {
      action: "create",
      record: order
    });

    // Emitir evento de DELETE no pipeline antigo (para remover do pipeline de leads)
    io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
      action: "delete",
      opportunityId: opportunity.id,
      pipelineId: oldPipelineId
    });

    // Emitir evento de CREATE no pipeline novo (para adicionar no pipeline de pedidos)
    io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
      action: "create",
      opportunity,
      pipelineId: opportunity.pipelineId
    });

    // Emitir atualização da oportunidade (para atualizar badges no ticket)
    io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
      action: "update",
      opportunity,
      pipelineId: opportunity.pipelineId
    });

    return order;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// Gerar número único de pedido
const generateOrderNumber = async (
  companyId: number,
  transaction: any
): Promise<string> => {
  const today = new Date();
  const datePrefix = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  const lastOrder = await Order.findOne({
    where: {
      companyId,
      orderNumber: {
        [Op.like]: `ORD-${datePrefix}-%`
      }
    },
    order: [["id", "DESC"]],
    lock: transaction.LOCK.UPDATE,
    transaction
  });

  let sequence = 1;
  if (lastOrder && lastOrder.orderNumber) {
    const parts = lastOrder.orderNumber.split("-");
    if (parts.length === 3) {
      const lastSequence = parseInt(parts[2], 10);
      if (!isNaN(lastSequence)) {
        sequence = lastSequence + 1;
      }
    }
  }

  return `ORD-${datePrefix}-${String(sequence).padStart(4, "0")}`;
};

export default ConvertOpportunityToOrderService;

