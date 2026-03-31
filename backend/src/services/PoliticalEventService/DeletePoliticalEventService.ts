import AppError from "../../errors/AppError";
import PoliticalEvent from "../../models/PoliticalEvent";

interface Request {
  id: number | string;
  companyId: number | string;
}

const DeletePoliticalEventService = async (data: Request): Promise<void> => {
  const { id, companyId } = data;

  const event = await PoliticalEvent.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!event) {
    throw new AppError("ERR_NO_POLITICAL_EVENT_FOUND", 404);
  }

  await event.destroy();
};

export default DeletePoliticalEventService;
