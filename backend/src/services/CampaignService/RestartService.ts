import Campaign from "../../models/Campaign";
import { handleProcessCampaign } from "../../queues";

export async function RestartService(id: number) {
  const campaign = await Campaign.findByPk(id);
  await campaign.update({ status: "EM_ANDAMENTO" });

  setTimeout(() => {
    handleProcessCampaign({ data: { id } });
  }, 3000);
}
