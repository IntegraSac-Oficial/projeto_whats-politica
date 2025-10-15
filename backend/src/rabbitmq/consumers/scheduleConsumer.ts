import { startConsumer } from "./consumerFactory";
import Schedule from "../../models/Schedule";
import { handleSendScheduledMessage } from "../../queues";

export async function initializeScheduleConsumer(): Promise<void> {
  await startConsumer("schedule", async message => {
    if (message.type === "schedule" && message.scheduleId) {
      const schedule = await Schedule.findByPk(message.scheduleId, {
        include: ["contact", "user"]
      });
      if (!schedule) return;
      await handleSendScheduledMessage({ data: { schedule } } as any);
    }
  });
}
