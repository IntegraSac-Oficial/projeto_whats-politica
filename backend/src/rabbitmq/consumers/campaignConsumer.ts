import { startConsumer } from "./consumerFactory";
import RabbitMQService from "../../services/RabbitMQService/RabbitMQService";

export async function initializeCampaignConsumer(): Promise<void> {
  await startConsumer("campaign", RabbitMQService.processCampaignMessage.bind(RabbitMQService));
} 