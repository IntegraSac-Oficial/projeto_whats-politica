import { startConsumer } from "./consumerFactory";
import { handleProcessCampaign } from "../../queues";

export async function initializeCampaignStartConsumer(): Promise<void> {
  await startConsumer("campaignStart", async message => {
    if (message.type === "campaign.start" && message.campaignId) {
      await handleProcessCampaign({ data: { id: message.campaignId } });
    }
  });
}
