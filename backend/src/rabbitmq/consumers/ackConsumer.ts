import { startConsumer } from "./consumerFactory";
import RabbitMQService from "../../services/RabbitMQService/RabbitMQService";

export async function initializeAckConsumer(): Promise<void> {
  await startConsumer("ack", RabbitMQService.processAckMessage.bind(RabbitMQService));
} 