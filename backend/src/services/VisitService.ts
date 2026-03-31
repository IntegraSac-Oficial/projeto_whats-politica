import AppError from "../errors/AppError";
import Visit from "../models/Visit";
import Contact from "../models/Contact";

interface CreateVisitDTO {
  contactId: number;
  companyId: number;
  userId: number;
  visitDate: string; // YYYY-MM-DD
  visitTime: string; // HH:mm
  observations?: string;
}

interface ListVisitsParams {
  companyId: number;
  limit?: number;
  offset?: number;
}

interface VisitWithContact {
  id: number;
  contactId: number;
  contactName: string;
  visitDate: string;
  visitTime: string;
  observations?: string;
  createdAt: string;
}

/**
 * Cria uma nova visita após validar que o contato existe
 * e pertence ao mesmo companyId.
 */
async function createVisit(data: CreateVisitDTO): Promise<Visit> {
  const { contactId, companyId, userId, visitDate, visitTime, observations } =
    data;

  const contact = await Contact.findOne({
    where: { id: contactId, companyId }
  });

  if (!contact) {
    throw new AppError("Contato não encontrado", 404);
  }

  const visit = await Visit.create({
    contactId,
    companyId,
    userId,
    visitDate,
    visitTime,
    observations: observations || null
  });

  return visit;
}

/**
 * Lista visitas filtradas por companyId com join em Contact
 * para retornar contactName, ordenadas por visitDate/visitTime DESC
 * e com suporte a paginação (limit/offset).
 */
async function listVisits(
  params: ListVisitsParams
): Promise<{ visits: VisitWithContact[]; count: number }> {
  const { companyId, limit = 5, offset = 0 } = params;

  const { count, rows } = await Visit.findAndCountAll({
    where: { companyId },
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name"]
      }
    ],
    order: [
      ["visitDate", "DESC"],
      ["visitTime", "DESC"]
    ],
    limit,
    offset
  });

  const visits: VisitWithContact[] = rows.map(row => ({
    id: row.id,
    contactId: row.contactId,
    contactName: row.contact?.name || "",
    visitDate: row.visitDate as unknown as string,
    visitTime: row.visitTime,
    observations: row.observations || undefined,
    createdAt: row.createdAt as unknown as string
  }));

  return { visits, count };
}

export default { createVisit, listVisits };
export {
  createVisit,
  listVisits,
  CreateVisitDTO,
  ListVisitsParams,
  VisitWithContact
};
