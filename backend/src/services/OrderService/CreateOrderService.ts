import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Order from "../../models/Order";
import OrderItem from "../../models/OrderItem";
import Product from "../../models/Product";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import { Op, Sequelize } from "sequelize";
import { getIO } from "../../libs/socket";

interface OrderItemData {
  productId: number;
  quantity: number;
  unitPrice?: number; // Opcional, usa preço do produto se não informado
}

interface Data {
  contactId: number;
  ticketId: number;
  companyId: number;
  userId?: number;
  items: OrderItemData[];
  discount?: number;
  notes?: string;
}

const CreateOrderService = async (data: Data): Promise<Order> => {
  const { contactId, ticketId, companyId, items } = data;

  // Validação com Yup
  const schema = Yup.object().shape({
    contactId: Yup.number().required("ERR_CONTACT_ID_REQUIRED"),
    ticketId: Yup.number().required("ERR_TICKET_ID_REQUIRED"),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    items: Yup.array()
      .min(1, "ERR_ORDER_MUST_HAVE_ITEMS")
      .required("ERR_ORDER_ITEMS_REQUIRED"),
    discount: Yup.number().min(0, "ERR_DISCOUNT_MUST_BE_POSITIVE").nullable()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Validar ticket
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId }
  });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  // Validar contato
  const contact = await Contact.findOne({
    where: { id: contactId, companyId }
  });

  if (!contact) {
    throw new AppError("ERR_NO_CONTACT_FOUND", 404);
  }

  // Validar produtos
  const productIds = items.map(item => item.productId);
  const products = await Product.findAll({
    where: {
      id: { [Op.in]: productIds },
      companyId
    }
  });

  if (products.length !== productIds.length) {
    throw new AppError("ERR_SOME_PRODUCTS_NOT_FOUND", 404);
  }

  // Calcular subtotal antes de criar o pedido para validar desconto
  let subtotal = 0;
  for (const itemData of items) {
    const product = products.find(p => p.id === itemData.productId);
    if (product) {
      const unitPrice = itemData.unitPrice ?? Number(product.price);
      subtotal += unitPrice * itemData.quantity;
    }
  }

  // Validar que o desconto não é maior que o subtotal
  const discount = data.discount || 0;
  if (discount > subtotal) {
    throw new AppError("ERR_DISCOUNT_EXCEEDS_SUBTOTAL", 400);
  }

  // Buscar pipeline de pedidos e estágio padrão
  const ordersPipeline = await Pipeline.findOne({
    where: {
      companyId,
      type: "orders",
      status: true
    }
  });

  let pipelineId: number | null = null;
  let stageId: number | null = null;

  if (ordersPipeline) {
    pipelineId = ordersPipeline.id;
    
    // Buscar estágio padrão para novos pedidos
    const defaultStage = await PipelineStage.findOne({
      where: {
        pipelineId: ordersPipeline.id,
        companyId,
        status: true,
        isDefaultForNewOrders: true
      },
      order: [["order", "ASC"]]
    });

    // Se não encontrar estágio marcado como padrão, usar o primeiro estágio
    if (!defaultStage) {
      const firstStage = await PipelineStage.findOne({
        where: {
          pipelineId: ordersPipeline.id,
          companyId,
          status: true
        },
        order: [["order", "ASC"]]
      });
      
      if (firstStage) {
        stageId = firstStage.id;
      }
    } else {
      stageId = defaultStage.id;
    }
  }

  // Usar transação para garantir atomicidade
  const sequelize = Order.sequelize!;
  const transaction = await sequelize.transaction();

  try {
    // Gerar orderNumber único dentro da transação
    const orderNumber = await generateOrderNumber(companyId, transaction);

    // Criar order
    const order = await Order.create(
      {
        orderNumber,
        contactId,
        ticketId,
        companyId,
        userId: data.userId || null,
        status: "pending",
        discount,
        notes: data.notes || "",
        total: 0, // Será calculado após criar items
        pipelineId: pipelineId || null,
        stageId: stageId || null
      },
      { transaction }
    );

    // Criar order items usando bulkCreate para performance
    const orderItemsData = items.map(itemData => {
      const product = products.find(p => p.id === itemData.productId)!;
      const unitPrice = itemData.unitPrice ?? Number(product.price);
      const quantity = itemData.quantity;
      const totalPrice = unitPrice * quantity;

      return {
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        productImage: product.image || null,
        quantity,
        unitPrice,
        totalPrice
      };
    });

    await OrderItem.bulkCreate(orderItemsData, { transaction });

    // Calcular total final (com desconto)
    const finalTotal = Math.max(0, subtotal - discount);

    // Atualizar total do pedido
    await order.update({ total: finalTotal }, { transaction });

    // Commit da transação
    await transaction.commit();

    // Recarregar order com items (fora da transação)
    await order.reload({
      include: [
        {
          model: OrderItem,
          as: "items"
        }
      ]
    });

    // Criar oportunidade automaticamente se pipeline de pedidos existir
    try {
      const CreateOpportunityFromOrderService = require("../OpportunityService/CreateOpportunityFromOrderService").default;
      await CreateOpportunityFromOrderService({
        orderId: order.id,
        companyId
      });
    } catch (opportunityError) {
      // Não falhar a criação do pedido se houver erro ao criar oportunidade
      console.error("Erro ao criar oportunidade a partir do pedido:", opportunityError);
    }

    // Emitir evento WebSocket para atualizar badges e listas
    const io = getIO();
    io.of(String(companyId)).emit(`company-${companyId}-order`, {
      action: "create",
      record: order
    });

    return order;
  } catch (error) {
    // Rollback em caso de erro
    await transaction.rollback();
    throw error;
  }
};

// Gerar número único de pedido por empresa usando contador sequencial
const generateOrderNumber = async (
  companyId: number,
  transaction: any
): Promise<string> => {
  // Usar data + sequência para garantir unicidade
  const today = new Date();
  const datePrefix = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  // Buscar o último pedido do dia para esta empresa (com lock para evitar race condition)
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
    // Extrair sequência do último pedido
    const parts = lastOrder.orderNumber.split("-");
    if (parts.length === 3) {
      const lastSequence = parseInt(parts[2], 10);
      if (!isNaN(lastSequence)) {
        sequence = lastSequence + 1;
      }
    }
  }

  // Formato: ORD-YYYYMMDD-XXXX (ex: ORD-20250131-0001)
  const orderNumber = `ORD-${datePrefix}-${String(sequence).padStart(4, "0")}`;

  return orderNumber;
};

export default CreateOrderService;
