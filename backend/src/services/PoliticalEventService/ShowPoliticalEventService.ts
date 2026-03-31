import AppError from "../../errors/AppError";
import PoliticalEvent from "../../models/PoliticalEvent";
import User from "../../models/User";
import Contact from "../../models/Contact";

interface Request {
  id: number | string;
  companyId: number | string;
}

const ShowPoliticalEventService = async (data: Request): Promise<PoliticalEvent> => {
  const { id, companyId } = data;

  const event = await PoliticalEvent.findOne({
    where: {
      id,
      companyId
    },
    include: [
      { model: User, as: "user", attributes: ["id", "name"] },
      { model: Contact, as: "contacts", through: { attributes: [] } }
    ]
  });

  if (!event) {
    throw new AppError("ERR_NO_POLITICAL_EVENT_FOUND", 404);
  }

  return event;
};

export default ShowPoliticalEventService;
