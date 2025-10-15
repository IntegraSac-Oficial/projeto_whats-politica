import { startConsumer } from "./consumerFactory";
import RabbitMQService from "../../services/RabbitMQService/RabbitMQService";

export async function initializeOutgoingConsumer(): Promise<void> {
  await startConsumer("outgoing", RabbitMQService.processOutgoingMessage.bind(RabbitMQService));
} 