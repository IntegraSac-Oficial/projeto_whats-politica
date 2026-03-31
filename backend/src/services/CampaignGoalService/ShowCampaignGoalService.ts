import CampaignGoal from "../../models/CampaignGoal";

interface Request {
  companyId: number | string;
}

const ShowCampaignGoalService = async (
  data: Request
): Promise<CampaignGoal | null> => {
  const { companyId } = data;

  const goal = await CampaignGoal.findOne({
    where: {
      companyId
    }
  });

  return goal;
};

export default ShowCampaignGoalService;
