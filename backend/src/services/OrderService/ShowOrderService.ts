import Order from "../../models/Order";
import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import OrderItem from "../../models/OrderItem";
import Product from "../../models/Product";
import User from "../../models/User";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";

const ShowOrderService = async (
  id: string | number,
  companyId: number
): Promise<Order> => {
  const record = await Order.findOne({
    where: { id, companyId },
    include: [
      {
        model: Contact,
        as: "contact",
        required: false
      },
      {
        model: Ticket,
        as: "ticket",
        required: false
      },
      {
        model: OrderItem,
        as: "items",
        required: false,
        include: [
          {
            model: Product,
            as: "product",
            required: false
          }
        ]
      },
      {
        model: User,
        as: "user",
        required: false,
        attributes: ["id", "name", "email"]
      },
      {
        model: Pipeline,
        as: "pipeline",
        required: false,
        attributes: ["id", "name", "color", "type"]
      },
      {
        model: PipelineStage,
        as: "stage",
        required: false,
        attributes: ["id", "name", "color", "order", "isClosed", "isWon", "isLost"]
      }
    ]
  });

  if (!record) {
    throw new AppError("ERR_NO_ORDER_FOUND", 404);
  }

  return record;
};

export default ShowOrderService;

