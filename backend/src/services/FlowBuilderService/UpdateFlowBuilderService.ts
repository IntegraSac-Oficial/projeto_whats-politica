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
  logger.info(`🔧 [UPDATE DEBUG] Starting UpdateFlowBuilderService for flowId: ${id}, companyId: ${companyId}`);
  logger.info(`🔧 [UPDATE DEBUG] Update data: name=${name}, flow=${flow ? 'provided' : 'not provided'}, variables=${JSON.stringify(variables)}, active=${active}`);
  
  const flowBuilder = await FlowBuilder.findOne({
    where: { id, companyId }
  });

  if (!flowBuilder) {
    logger.error(`❌ [UPDATE DEBUG] FlowBuilder not found for id: ${id}, companyId: ${companyId}`);
    throw new AppError("ERR_NO_FLOWBUILDER_FOUND", 404);
  }

  logger.info(`🔧 [UPDATE DEBUG] Found FlowBuilder: ${flowBuilder.id}, current variables: ${JSON.stringify(flowBuilder.variables)}`);

  // Se o nome está sendo alterado, verificar se já existe outro fluxo com o mesmo nome
  if (name !== undefined && name !== flowBuilder.name) {
    const existingFlow = await FlowBuilder.findOne({
      where: {
        name,
        companyId
      }
    });

    if (existingFlow && existingFlow.id !== +id) {
      logger.error(`❌ [UPDATE DEBUG] FlowBuilder com nome "${name}" já existe (id: ${existingFlow.id})`);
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
        } else {
          logger.info(`🔧 [UPDATE DEBUG] Skipping null/undefined variable on execution save: ${k}`);
        }
      });
      const mergedVariables = { ...existingVars, ...filteredIncoming };
      logger.info(`🔧 [UPDATE DEBUG] Merging variables (execution save): existing=${JSON.stringify(existingVars)}, incoming=${JSON.stringify(incomingVars)}, filteredIncoming=${JSON.stringify(filteredIncoming)}, merged=${JSON.stringify(mergedVariables)}`);
      updateData.variables = mergedVariables;
    } else {
      logger.info(`🔧 [UPDATE DEBUG] Using variables payload from UI (no merge), keys=${JSON.stringify(Object.keys(variables as any))}`);
      updateData.variables = variables;
    }
  }
  if (active !== undefined) updateData.active = active;

  logger.info(`🔧 [UPDATE DEBUG] Updating FlowBuilder with data: ${JSON.stringify(updateData)}`);

  await flowBuilder.update(updateData);

  await flowBuilder.reload();

  // Invalidate cache for this company's active flows (if active status changed or flow structure changed)
  if (active !== undefined || flow !== undefined) {
    try {
      await cacheLayer.del(`active_flows:${companyId}`);
      logger.info(`✅ [UPDATE DEBUG] Cache invalidated for company ${companyId}`);
    } catch (cacheError) {
      logger.warn(`⚠️ [UPDATE DEBUG] Failed to invalidate cache: ${cacheError}`);
    }
  }

  logger.info(`✅ [UPDATE DEBUG] FlowBuilder updated successfully. New variables: ${JSON.stringify(flowBuilder.variables)}`);
  logger.info(`✅ [UPDATE DEBUG] FlowBuilder updatedAt: ${flowBuilder.updatedAt}`);

  return flowBuilder;
};

export default UpdateFlowBuilderService;

