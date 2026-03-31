import * as Yup from "yup";
import AppError from "../../errors/AppError";
import CampaignGoal from "../../models/CampaignGoal";

interface Request {
  companyId: number;
  goalValue: number;
  description?: string;
}

const CreateOrUpdateCampaignGoalService = async (
  data: Request
): Promise<CampaignGoal> => {
  const { companyId, goalValue, description } = data;

  const schema = Yup.object().shape({
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    goalValue: Yup.number()
      .moreThan(0, "ERR_GOAL_VALUE_MUST_BE_POSITIVE")
      .required("ERR_GOAL_VALUE_REQUIRED"),
    description: Yup.string().nullable()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const existingGoal = await CampaignGoal.findOne({
    where: { companyId }
  });

  if (existingGoal) {
    await existingGoal.update({
      goalValue,
      description: description || null
    });
    return existingGoal;
  }

  const goal = await CampaignGoal.create({
    companyId,
    goalValue,
    description: description || null
  });

  return goal;
};

export default CreateOrUpdateCampaignGoalService;
