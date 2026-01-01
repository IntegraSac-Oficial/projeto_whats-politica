import Order from "../../models/Order";
import AppError from "../../errors/AppError";

interface Data {
  id: number | string;
  status: string;
  companyId: number;
}

const UpdateOrderStatusService = async (data: Data): Promise<Order> => {
  const { id, status, companyId } = data;

  const validStatuses = ["pending", "confirmed", "cancelled"];
  if (!validStatuses.includes(status)) {
    throw new AppError("ERR_INVALID_ORDER_STATUS", 400);
  }

  const record = await Order.findOne({
    where: { id, companyId }
  });

  if (!record) {
    throw new AppError("ERR_NO_ORDER_FOUND", 404);
  }

  const previousStatus = record.status;
  await record.update({ status });

  // Sincronizar oportunidade se o status mudou
  if (previousStatus !== status) {
    try {
      const SyncOpportunityWithOrderService = require("../OpportunityService/SyncOpportunityWithOrderService").default;
      await SyncOpportunityWithOrderService({
        orderId: record.id,
        companyId
      });
    } catch (syncError) {
      // Não falhar a atualização do pedido se houver erro ao sincronizar
      console.error("Erro ao sincronizar oportunidade com pedido:", syncError);
    }
  }

  return record;
};

export default UpdateOrderStatusService;

