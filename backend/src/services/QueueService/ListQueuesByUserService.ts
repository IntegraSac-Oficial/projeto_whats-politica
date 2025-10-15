import UserQueue from "../../models/UserQueue";
import Queue from "../../models/Queue";

type QueueOptionFilter = {
    userId?: string | number;
  };
  
  const ListQueuesByUserService = async ({ userId }: QueueOptionFilter): Promise<Queue[]> => {
  
    const userIdNumber = typeof userId === 'string' ? parseInt(userId, 10) : userId;
  
    const userQueues = await UserQueue.findAll({
      where: { userId: userIdNumber },
      attributes: ['queueId'] 
    });
  
    const queueIds = userQueues.map(uq => uq.queueId);
    const queues = await Queue.findAll({
      where: {
        id: queueIds
      },
      order: [["orderQueue", "ASC"]],
    });
  
    return queues;
  };
  
  export default ListQueuesByUserService;