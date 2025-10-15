import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";

interface Request {
  id: string | number;
  companyId: number;
}

const DeleteFlowBuilderService = async ({
  id,
  companyId
}: Request): Promise<void> => {
  const flowBuilder = await FlowBuilder.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!flowBuilder) {
    throw new AppError("ERR_NO_FLOWBUILDER_FOUND", 404);
  }

  await flowBuilder.destroy();
};

export default DeleteFlowBuilderService;

