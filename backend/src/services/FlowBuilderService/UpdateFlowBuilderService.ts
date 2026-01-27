import * as Yup from "yup";
import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import logger from "../../utils/logger";
import cacheLayer from "../../libs/cache";

interface UpdateFlowBuilderData {
  id: string | number;
  companyId: number;
  name?: string;
  flow?: object;
  variables?: object;
  active?: boolean;
}

const UpdateFlowBuilderService = async ({
  id,
  companyId,
  name,
  flow,
  variables,
  active
}: UpdateFlowBuilderData): Promise<FlowBuilder> => {
  const flowBuilder = await FlowBuilder.findOne({
    where: { id, companyId }
  });

  if (!flowBuilder) {
    throw new AppError("ERR_NO_FLOWBUILDER_FOUND", 404);
  }

  // Se o nome está sendo alterado, verificar se já existe outro fluxo com o mesmo nome
  if (name !== undefined && name !== flowBuilder.name) {
    const existingFlow = await FlowBuilder.findOne({
      where: {
        name,
        companyId
      }
    });

    if (existingFlow && existingFlow.id !== +id) {
      throw new AppError("ERR_FLOWBUILDER_NAME_EXISTS", 400);
    }
  }

  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (flow !== undefined) updateData.flow = flow;
  // Se vier apenas variables (sem flow), é salvamento de execução → merge.
  // Se vier flow junto (salvamento da UI), usa o payload como fonte autoritativa (permite exclusões).
  if (variables !== undefined) {
    if (flow === undefined) {
      // Execução do fluxo → merge, mas não sobrescrever com null/undefined
      const existingVars = flowBuilder.variables || {};
      const incomingVars = variables as any;
      const filteredIncoming: Record<string, any> = {};
      Object.entries(incomingVars || {}).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          filteredIncoming[k] = v;
        }
      });
      const mergedVariables = { ...existingVars, ...filteredIncoming };
      updateData.variables = mergedVariables;
    } else {
      updateData.variables = variables;
    }
  }
  if (active !== undefined) updateData.active = active;

  await flowBuilder.update(updateData);

  await flowBuilder.reload();

  // Invalidate cache for this company's active flows (if active status changed or flow structure changed)
  if (active !== undefined || flow !== undefined) {
    try {
      await cacheLayer.del(`active_flows:${companyId}`);
    } catch (cacheError) {
      logger.warn(`Failed to invalidate cache for company ${companyId}: ${cacheError}`);
    }
  }

  return flowBuilder;
};

export default UpdateFlowBuilderService;

