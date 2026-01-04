import * as Yup from "yup";
import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";
import cacheLayer from "../../libs/cache";

interface Request {
  name: string;
  flow?: object;
  variables?: object;
  userId: number;
  companyId: number;
  active?: boolean;
}

const CreateFlowBuilderService = async ({
  name,
  flow,
  variables,
  userId,
  companyId,
  active = false
}: Request): Promise<FlowBuilder> => {
  const schema = Yup.object().shape({
    name: Yup.string()
      .required("ERR_FLOWBUILDER_NAME_REQUIRED")
      .min(3, "ERR_FLOWBUILDER_NAME_TOO_SHORT")
  });

  try {
    await schema.validate({ name });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Verificar se já existe um fluxo com o mesmo nome na mesma empresa
  const existingFlow = await FlowBuilder.findOne({
    where: {
      name,
      companyId
    }
  });

  if (existingFlow) {
    throw new AppError("ERR_FLOWBUILDER_NAME_EXISTS", 400);
  }

  try {
    // Se não foi fornecido um flow, criar um flow padrão com node "Inicio"
    let defaultFlow = flow;
    if (!defaultFlow) {
      defaultFlow = {
        nodes: [
          {
            id: '1',
            type: 'start',
            position: { x: 250, y: 50 },
            data: { 
              label: 'Início do Fluxo',
              config: {}
            }
          }
        ],
        connections: []
      };
    } else {
      // Se foi fornecido um flow mas não tem nodes ou nodes está vazio, adicionar node "Inicio"
      const flowObj = defaultFlow as any;
      if (!flowObj.nodes || !Array.isArray(flowObj.nodes) || flowObj.nodes.length === 0) {
        defaultFlow = {
          nodes: [
            {
              id: '1',
              type: 'start',
              position: { x: 250, y: 50 },
              data: { 
                label: 'Início do Fluxo',
                config: {}
              }
            }
          ],
          connections: flowObj.connections || []
        };
      }
    }

    const flowBuilder = await FlowBuilder.create({
      name,
      flow: defaultFlow,
      variables: variables || {},
      userId,
      companyId,
      active
    });

    // Invalidate cache for this company's active flows
    try {
      await cacheLayer.del(`active_flows:${companyId}`);
    } catch (cacheError) {
      // Non-critical, just log
      console.warn(`Failed to invalidate cache for company ${companyId}:`, cacheError);
    }

    return flowBuilder;
  } catch (error: any) {
    // Se for erro de constraint única (nome duplicado), retornar erro específico
    if (error.name === 'SequelizeUniqueConstraintError' || error.message?.includes('unique') || error.message?.includes('duplicate')) {
      throw new AppError("ERR_FLOWBUILDER_NAME_EXISTS", 400);
    }
    throw new AppError("ERR_CREATING_FLOWBUILDER");
  }
};

export default CreateFlowBuilderService;

