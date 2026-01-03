import { Op } from "sequelize";
import Order from "../../models/Order";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import OrderItem from "../../models/OrderItem";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  contactId?: number;
  ticketId?: number;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

interface Response {
  records: Order[];
  count: number;
  hasMore: boolean;
}

const ListOrderService = async ({
  searchParam = "",
  pageNumber = "1",
  companyId,
  contactId,
  ticketId,
  status,
  dateFrom,
  dateTo
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId
  };

  if (contactId !== undefined) {
    whereCondition.contactId = contactId;
  }

  if (ticketId !== undefined) {
    whereCondition.ticketId = ticketId;
  }

  if (status) {
    whereCondition.status = status;
  }

  if (dateFrom || dateTo) {
    whereCondition.createdAt = {};
    if (dateFrom) {
      whereCondition.createdAt[Op.gte] = new Date(dateFrom);
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      whereCondition.createdAt[Op.lte] = toDate;
    }
  }

  if (!isEmpty(searchParam)) {
    whereCondition = {
      ...whereCondition,
      [Op.or]: [
        {
          orderNumber: {
            [Op.iLike]: `%${searchParam.trim()}%`
          }
        }
      ]
    };
  }

  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await Order.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: Contact,
        as: "contact",
        required: false,
        attributes: ["id", "name", "number"]
      },
      {
        model: Ticket,
        as: "ticket",
        required: false,
        attributes: ["id", "status"]
      },
      {
        model: OrderItem,
        as: "items",
        required: false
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

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListOrderService;

