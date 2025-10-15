import { startConsumer } from "./consumerFactory";
import RabbitMQService from "../../services/RabbitMQService/RabbitMQService";

export async function initializeIncomingConsumer(): Promise<void> {
  await startConsumer("incoming", RabbitMQService.processIncomingMessage.bind(RabbitMQService));
} 