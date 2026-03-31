import * as Yup from "yup";
import AppError from "../../errors/AppError";
import PoliticalEvent from "../../models/PoliticalEvent";
import PoliticalEventContact from "../../models/PoliticalEventContact";
import Contact from "../../models/Contact";

interface Request {
  id: number | string;
  companyId: number;
  title: string;
  type: string;
  startDate: string;
  endDate: string;
  status?: string;
  description?: string;
  location?: string;
  notes?: string;
  userId?: number;
  contactIds?: number[];
}

const UpdatePoliticalEventService = async (data: Request): Promise<PoliticalEvent> => {
  const {
    id,
    companyId,
    title,
    type,
    startDate,
    endDate,
    status,
    description,
    location,
    notes,
    userId,
    contactIds
  } = data;

  const schema = Yup.object().shape({
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    title: Yup.string()
      .trim()
      .min(1)
      .required("ERR_EVENT_TITLE_REQUIRED"),
    type: Yup.string()
      .oneOf(
        ["Reunião", "Visita", "Comício", "Audiência Pública", "Sessão", "Inauguração", "Evento Social", "Outros"]
      )
      .required("ERR_EVENT_TYPE_REQUIRED"),
    startDate: Yup.date().required("ERR_EVENT_START_DATE_REQUIRED"),
    endDate: Yup.date()
      .min(Yup.ref("startDate"), "ERR_EVENT_END_BEFORE_START")
      .required("ERR_EVENT_END_DATE_REQUIRED"),
    status: Yup.string()
      .oneOf(["Planejado", "Confirmado", "Realizado", "Cancelado"])
      .nullable(),
    description: Yup.string().nullable(),
    location: Yup.string().nullable(),
    notes: Yup.string().nullable(),
    userId: Yup.number().nullable(),
    contactIds: Yup.array().of(Yup.number()).nullable()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const event = await PoliticalEvent.findOne({
    where: { id, companyId }
  });

  if (!event) {
    throw new AppError("ERR_NO_POLITICAL_EVENT_FOUND", 404);
  }

  await event.update({
    title,
    type,
    startDate,
    endDate,
    status: status || event.status,
    description: description || null,
    location: location || null,
    notes: notes || null,
    userId: userId || null
  });

  if (contactIds) {
    await PoliticalEventContact.destroy({
      where: { politicalEventId: event.id }
    });

    if (contactIds.length > 0) {
      const contactLinks = contactIds.map(contactId => ({
        politicalEventId: event.id,
        contactId
      }));
      await PoliticalEventContact.bulkCreate(contactLinks);
    }
  }

  await event.reload({
    include: [{ model: Contact, as: "contacts", through: { attributes: [] } }]
  });

  return event;
};

export default UpdatePoliticalEventService;
