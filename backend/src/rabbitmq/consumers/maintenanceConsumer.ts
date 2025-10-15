import { startConsumer } from "./consumerFactory";
import RabbitMQService from "../../services/RabbitMQService/RabbitMQService";

export async function initializeMaintenanceConsumer(): Promise<void> {
  await startConsumer("maintenance", RabbitMQService.processMaintenanceMessage.bind(RabbitMQService));
} 