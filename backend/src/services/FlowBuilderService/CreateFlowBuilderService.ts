import * as Yup from "yup";
import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";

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
    const flowBuilder = await FlowBuilder.create({
      name,
      flow: flow || null,
      variables: variables || {},
      userId,
      companyId,
      active
    });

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

