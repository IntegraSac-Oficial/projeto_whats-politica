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
  } catch (error) {
    throw new AppError("ERR_CREATING_FLOWBUILDER");
  }
};

export default CreateFlowBuilderService;

