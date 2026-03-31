import { Op, Sequelize } from "sequelize";
import Opportunity from "../../models/Opportunity";
import Contact from "../../models/Contact";
import User from "../../models/User";
import Tag from "../../models/Tag";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import Ticket from "../../models/Ticket";
import Order from "../../models/Order";
import OpportunityProduct from "../../models/OpportunityProduct";
import Product from "../../models/Product";
import { isEmpty } from "lodash";
import { startOfDay, endOfDay, parseISO } from "date-fns";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  pipelineId?: string;
  stageId?: string;
  userId?: string;
  contactId?: string;
  ticketId?: string;
  status?: string;
  dateStart?: string;
  dateEnd?: string;
  expectedCloseDateStart?: string;
  expectedCloseDateEnd?: string;
  minValue?: string;
  maxValue?: string;
  orderBy?: string;
  order?: string;
}

interface Response {
  records: Opportunity[];
  count: number;
  hasMore: boolean;
}

const ListOpportunityService = async (data: Request): Promise<Response> => {
  const {
    companyId,
    searchParam = "",
    pageNumber = "1",
    pipelineId,
    stageId,
    userId,
    contactId,
    ticketId,
    status,
    dateStart,
    dateEnd,
    expectedCloseDateStart,
    expectedCloseDateEnd,
    minValue,
    maxValue,
    orderBy = "updatedAt",
    order = "DESC"
  } = data;

  const limit = 20;
  const offset = limit * (+pageNumber - 1);

  // Construir condição Where
  let whereCondition: any = {
    companyId
  };

  // Filtro por pipeline
  if (pipelineId && pipelineId !== "all") {
    whereCondition.pipelineId = pipelineId;
  }

  // Filtro por estágio
  if (stageId && stageId !== "all") {
    whereCondition.stageId = stageId;
  }

  // Filtro por responsável
  if (userId && userId !== "all") {
    whereCondition.userId = userId;
  }

  // Filtro por contato
  if (contactId && contactId !== "all") {
    whereCondition.contactId = contactId;
  }

  // Filtro por ticket
  if (ticketId && ticketId !== "all") {
    whereCondition.ticketId = ticketId;
  }

  // Filtro por status
  if (status && status !== "all") {
    whereCondition.status = status;
  }

  // Filtro por data de criação
  if (dateStart && dateEnd) {
    whereCondition.createdAt = {
      [Op.between]: [
        startOfDay(parseISO(dateStart)),
        endOfDay(parseISO(dateEnd))
      ]
    };
  }

  // Filtro por data prevista de fechamento
  if (expectedCloseDateStart && expectedCloseDateEnd) {
    whereCondition.expectedCloseDate = {
      [Op.between]: [
        startOfDay(parseISO(expectedCloseDateStart)),
        endOfDay(parseISO(expectedCloseDateEnd))
      ]
    };
  }

  // Filtro por valor
  if (minValue || maxValue) {
    whereCondition.value = {};
    if (minValue) {
      whereCondition.value[Op.gte] = parseFloat(minValue);
    }
    if (maxValue) {
      whereCondition.value[Op.lte] = parseFloat(maxValue);
    }
  }

  // Busca por texto
  if (!isEmpty(searchParam)) {
    const searchParamLower = searchParam.toLowerCase();
    whereCondition[Op.or] = [
      { title: { [Op.iLike]: `%${searchParamLower}%` } },
      { description: { [Op.iLike]: `%${searchParamLower}%` } },
      Sequelize.literal(`"Contact"."name" ILIKE '%${searchParamLower}%'`)
    ];
  }

  const { count, rows: records } = await Opportunity.findAndCountAll({
    where: whereCondition,
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name", "number", "email", "profilePicUrl"],
        include: [
          {
            model: Tag,
            as: "tags",
            attributes: ["id", "name", "color"],
            through: { attributes: [] },
            required: false
          }
        ]
      },
      {
        model: User,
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
        attributes: ["id", "name", "color"]
      },
      {
        model: Ticket,
        as: "ticket",
        attributes: ["id", "status", "uuid"],
        required: false
      },
      {
        model: Order,
        as: "order",
        attributes: ["id", "orderNumber", "status", "total"],
        required: false
      },
      {
        model: OpportunityProduct,
        as: "products",
        required: false,
        include: [
          {
            model: Product,
            as: "product",
            attributes: ["id", "name", "image", "price"]
          }
        ]
      }
    ],
    limit,
    offset,
    order: [[orderBy, order], ["position", "ASC"]]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListOpportunityService;

