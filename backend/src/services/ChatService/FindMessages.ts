import AppError from "../../errors/AppError";
import ChatMessage from "../../models/ChatMessage";
import ChatUser from "../../models/ChatUser";
import User from "../../models/User";
import { sortBy } from "lodash";

interface Request {
  chatId: string;
  ownerId: number;
  pageNumber?: string;
  pageSize?: number; 
}

interface Response {
  records: ChatMessage[];
  count: number;
  hasMore: boolean;
}


const checkUserAuthorization = async (chatId: string, ownerId: number): Promise<void> => {
  const userInChat = await ChatUser.count({
    where: { chatId, userId: ownerId }
  });

  if (userInChat === 0) {
    throw new AppError("UNAUTHORIZED", 400);
  }
};

const FindMessages = async ({
  chatId,
  ownerId,
  pageNumber = "1",
  pageSize = 20
}: Request): Promise<Response> => {
  try {
    
    await checkUserAuthorization(chatId, ownerId);

    const limit = pageSize;
    const offset = limit * (parseInt(pageNumber) - 1);

   
    const { count, rows: records } = await ChatMessage.findAndCountAll({
      where: { chatId },
      include: [{ model: User, as: "sender", attributes: ["id", "name"] }],
      limit,
      offset,
      order: [["createdAt", "DESC"]] 
    });

    
    const hasMore = count > offset + records.length;

    
    const sorted = sortBy(records, ["id", "ASC"]);

    return {
      records: sorted,
      count,
      hasMore
    };
  } catch (error) {
    
    if (error instanceof AppError) {
      throw error;
    } else {
      console.error("Erro ao buscar mensagens de bate-papo", error);
      throw new AppError("Internal Server Error", 500);
    }
  }
};

export default FindMessages;
