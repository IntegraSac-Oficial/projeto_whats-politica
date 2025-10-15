import Message from "../models/Message";
export const ensureMonotonicCreatedAt = async (
  ticketId: number,
  proposed: Date | string | undefined
): Promise<Date> => {
  let proposedDate = proposed ? new Date(proposed) : new Date();
  try {
    const last = await Message.findOne({
      where: { ticketId },
      order: [["createdAt", "DESC"]],
      attributes: ["createdAt"],
      raw: true
    });

    if (last?.createdAt) {
      const lastDate = new Date(last.createdAt as any);
      if (proposedDate.getTime() <= lastDate.getTime()) {
        proposedDate = new Date(lastDate.getTime() + 1); // +1ms
      }
    }
  } catch {
    // ignore
  }
  return proposedDate;
};

export default ensureMonotonicCreatedAt;
