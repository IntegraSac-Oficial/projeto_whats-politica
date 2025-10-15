import Campaign from "../../models/Campaign";
import CampaignShipping from "../../models/CampaignShipping";
import { Op } from "sequelize";
import { getIO } from "../../libs/socket";

export async function StopService(id: number) {
  const campaign = await Campaign.findByPk(id);
  if (!campaign) return;

  await CampaignShipping.update(
    { error: true, errorMessage: "Parado pelo usuário" },
    {
      where: {
        campaignId: campaign.id,
        deliveredAt: { [Op.is]: null }
      }
    }
  );

  await campaign.update({ status: "FINALIZADA", completedAt: new Date() });

  const io = getIO();
  io.of(String(campaign.companyId)).emit(
    `company-${campaign.companyId}-campaign`,
    { action: "update", record: campaign }
  );

  return campaign;
}
