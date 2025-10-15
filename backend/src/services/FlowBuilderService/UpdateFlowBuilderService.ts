import * as Yup from "yup";
import AppError from "../../errors/AppError";
import FlowBuilder from "../../models/FlowBuilder";

interface Request {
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
}: Request): Promise<FlowBuilder> => {
  const flowBuilder = await FlowBuilder.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!flowBuilder) {
    throw new AppError("ERR_NO_FLOWBUILDER_FOUND", 404);
  }

  if (name !== undefined) {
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
  }

  const updateData: any = {};
  if (name !== undefined) updateData.name = name;
  if (flow !== undefined) updateData.flow = flow;
  if (variables !== undefined) updateData.variables = variables;
  if (active !== undefined) updateData.active = active;

  await flowBuilder.update(updateData);

  return flowBuilder;
};

export default UpdateFlowBuilderService;

