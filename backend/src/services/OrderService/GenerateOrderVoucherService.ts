import Order from "../../models/Order";
import AppError from "../../errors/AppError";
import SendWhatsAppMessage from "../WbotServices/SendWhatsAppMessage";
import Ticket from "../../models/Ticket";
import OrderItem from "../../models/OrderItem";
import Contact from "../../models/Contact";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Request {
  orderId: number;
  ticketId: number;
  companyId: number;
}

const GenerateOrderVoucherService = async ({
  orderId,
  ticketId,
  companyId
}: Request): Promise<void> => {
  // Buscar pedido
  const order = await Order.findOne({
    where: { id: orderId, companyId },
    include: [
      {
        model: OrderItem,
        as: "items",
        required: false
      },
      {
        model: Contact,
        as: "contact",
        required: false
      }
    ]
  });

  if (!order) {
    throw new AppError("ERR_NO_ORDER_FOUND", 404);
  }

  // Buscar ticket
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId }
  });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  // Formatar cupom
  const contactName = order.contact?.name || "Cliente";
  const orderDate = format(new Date(order.createdAt), "dd/MM/yyyy 'às' HH:mm", {
    locale: ptBR
  });
  const statusEmoji = {
    pending: "⏳",
    confirmed: "✅",
    cancelled: "❌"
  }[order.status] || "📦";
  
  const statusText = {
    pending: "Pendente",
    confirmed: "Confirmado",
    cancelled: "Cancelado"
  }[order.status] || order.status;

  // Converter valores DECIMAL para número
  const discount = Number(order.discount) || 0;
  const total = Number(order.total) || 0;
  
  // Calcular subtotal (total + desconto)
  const subtotal = total + discount;

  let voucherText = "═══════════════════════════════\n";
  voucherText += "      *🧾 CUPOM DE PEDIDO* 🧾\n";
  voucherText += "═══════════════════════════════\n\n";
  
  voucherText += "*📋 INFORMAÇÕES DO PEDIDO*\n";
  voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
  voucherText += `📦 *Pedido:* #${order.orderNumber}\n`;
  voucherText += `📅 *Data:* ${orderDate}\n`;
  voucherText += `👤 *Cliente:* ${contactName}\n`;
  voucherText += `${statusEmoji} *Status:* ${statusText}\n\n`;

  voucherText += "*🛒 ITENS DO PEDIDO*\n";
  voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n";

  if (order.items && order.items.length > 0) {
    for (let i = 0; i < order.items.length; i++) {
      const item = order.items[i];
      // Converter valores DECIMAL para número
      const unitPrice = Number(item.unitPrice) || 0;
      const totalPrice = Number(item.totalPrice) || 0;
      
      voucherText += `${i + 1}. *${item.productName}*\n`;
      voucherText += `   📊 Qtd: ${item.quantity}x | 💵 R$ ${unitPrice.toFixed(2).replace(".", ",")}\n`;
      voucherText += `   💰 Subtotal: *R$ ${totalPrice.toFixed(2).replace(".", ",")}*\n\n`;
    }
  }

  voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
  voucherText += "*💵 RESUMO FINANCEIRO*\n";
  voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
  
  if (discount > 0) {
    voucherText += `📊 Subtotal: R$ ${subtotal.toFixed(2).replace(".", ",")}\n`;
    voucherText += `🎁 Desconto: -R$ ${discount.toFixed(2).replace(".", ",")}\n`;
    voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
  }

  voucherText += `💰 *TOTAL: R$ ${total.toFixed(2).replace(".", ",")}*\n`;
  voucherText += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";

  if (order.notes) {
    voucherText += `\n*📝 Observações:*\n${order.notes}\n`;
  }

  voucherText += "\n═══════════════════════════════\n";
  voucherText += "   *Obrigado pela preferência!* 🙏\n";
  voucherText += "═══════════════════════════════";

  // Enviar via WhatsApp
  await SendWhatsAppMessage({
    body: voucherText,
    ticket
  });
};

export default GenerateOrderVoucherService;

