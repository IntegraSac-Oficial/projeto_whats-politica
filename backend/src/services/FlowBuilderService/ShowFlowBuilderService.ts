import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import User from "../../models/User";

interface Request {
  id: string | number;
  companyId: number;
}

const ShowFlowBuilderService = async ({
  id,
  companyId
}: Request): Promise<FlowBuilder> => {
  const flowBuilder = await FlowBuilder.findOne({
    where: {
      id,
      companyId
    },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name", "email"]
      }
    ]
  });

  if (!flowBuilder) {
    throw new AppError("ERR_NO_FLOWBUILDER_FOUND", 404);
  }

  return flowBuilder;
};

export default ShowFlowBuilderService;

