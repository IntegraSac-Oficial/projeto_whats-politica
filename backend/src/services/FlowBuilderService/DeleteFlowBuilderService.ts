import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import cacheLayer from "../../libs/cache";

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

  // Invalidate cache for this company's active flows
  try {
    await cacheLayer.del(`active_flows:${companyId}`);
  } catch (cacheError) {
    // Non-critical, just log
    console.warn(`Failed to invalidate cache for company ${companyId}:`, cacheError);
  }
};

export default DeleteFlowBuilderService;

