import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import Contact from "../../models/Contact";
import User from "../../models/User";
import PipelineStage from "../../models/PipelineStage";
import Pipeline from "../../models/Pipeline";
import Ticket from "../../models/Ticket";
import Order from "../../models/Order";
import OpportunityHistory from "../../models/OpportunityHistory";
import OpportunityProduct from "../../models/OpportunityProduct";
import Product from "../../models/Product";

interface Request {
  opportunityId: number | string;
  companyId: number | string;
}

const ShowOpportunityService = async (data: Request): Promise<Opportunity> => {
  const { opportunityId, companyId } = data;

  const opportunity = await Opportunity.findOne({
    where: {
      id: opportunityId,
      companyId
    },
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name", "number", "email", "profilePicUrl"]
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "name"]
      },
      {
        model: PipelineStage,
        as: "stage",
        attributes: [
          "id",
          "name",
          "color",
          "order",
          "isClosed",
          "isWon",
          "isLost"
        ]
      },
      {
        model: Pipeline,
        as: "pipeline",
        attributes: ["id", "name", "color", "type"]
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
        model: OpportunityHistory,
        as: "history",
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "name"]
          },
          {
            model: PipelineStage,
            as: "fromStage",
            attributes: ["id", "name"],
            required: false
          },
          {
            model: PipelineStage,
            as: "toStage",
            attributes: ["id", "name"],
            required: false
          }
        ],
        order: [["createdAt", "DESC"]],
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
            attributes: ["id", "name", "image", "price", "description"]
          }
        ]
      }
    ]
  });

  if (!opportunity) {
    throw new AppError("ERR_NO_OPPORTUNITY_FOUND", 404);
  }

  return opportunity;
};

export default ShowOpportunityService;

