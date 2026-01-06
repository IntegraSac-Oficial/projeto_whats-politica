import Contact from "../../models/Contact";
import ContactListItem from "../../models/ContactListItem";
import ContactList from "../../models/ContactList";
import ContactTag from "../../models/ContactTag";
import { Op, Sequelize } from "sequelize";

interface ImportFilters {
  tagIds?: number[];
  search?: string;
  channel?: string;
  dateFrom?: string;
  dateTo?: string;
  hasTicket?: boolean;
}

interface ImportData {
  contactListId: number;
  companyId: number;
  contactIds?: number[];
  filters?: ImportFilters;
  skipDuplicates?: boolean;
}

interface ImportResult {
  imported: number;
  skipped: number;
  errors: number;
}

const ImportFromContactsService = async ({
  contactListId,
  companyId,
  contactIds,
  filters,
  skipDuplicates = true
}: ImportData): Promise<ImportResult> => {
  // Verificar se a lista existe
  const contactList = await ContactList.findOne({
    where: { id: contactListId, companyId }
  });

  if (!contactList) {
    throw new Error("Lista de contatos não encontrada");
  }

  let contacts: Contact[];

  if (contactIds && contactIds.length > 0) {
    // Buscar contatos específicos por ID
    contacts = await Contact.findAll({
      where: {
        id: { [Op.in]: contactIds },
        companyId
      }
    });
  } else if (filters) {
    // Buscar contatos por filtros
    const where: any = { companyId };

    if (filters.search) {
      const searchLower = filters.search.toLowerCase().trim();
      where[Op.or] = [
        {
          name: Sequelize.where(
            Sequelize.fn("LOWER", Sequelize.col("Contact.name")),
            "LIKE",
            `%${searchLower}%`
          )
        },
        {
          email: Sequelize.where(
            Sequelize.fn("LOWER", Sequelize.col("Contact.email")),
            "LIKE",
            `%${searchLower}%`
          )
        },
        { number: { [Op.like]: `%${searchLower}%` } }
      ];
    }

    if (filters.channel) {
      where.channel = filters.channel;
    }

    if (filters.dateFrom) {
      where.createdAt = { ...where.createdAt, [Op.gte]: new Date(filters.dateFrom) };
    }

    if (filters.dateTo) {
      where.createdAt = { ...where.createdAt, [Op.lte]: new Date(filters.dateTo) };
    }

    // Filtrar por tags
    if (filters.tagIds && filters.tagIds.length > 0) {
      const contactTags = await ContactTag.findAll({
        where: { tagId: { [Op.in]: filters.tagIds } },
        attributes: ["contactId"]
      });
      const contactIdsWithTags = contactTags.map(ct => ct.contactId);
      where.id = { [Op.in]: contactIdsWithTags };
    }

    contacts = await Contact.findAll({ where });
  } else {
    throw new Error("Informe os IDs dos contatos ou os filtros de busca");
  }

  let imported = 0;
  let skipped = 0;
  let errors = 0;

  // Buscar números já existentes na lista se skipDuplicates
  let existingNumbers: string[] = [];
  if (skipDuplicates) {
    const existingItems = await ContactListItem.findAll({
      where: { contactListId },
      attributes: ["number"]
    });
    existingNumbers = existingItems.map(item => item.number);
  }

  // Preparar items para bulk insert
  const itemsToCreate: any[] = [];

  for (const contact of contacts) {
    try {
      // Pular se já existe
      if (skipDuplicates && existingNumbers.includes(contact.number)) {
        skipped++;
        continue;
      }

      itemsToCreate.push({
        name: contact.name,
        number: contact.number,
        email: contact.email || "",
        contactListId,
        companyId,
        contactId: contact.id,
        isWhatsappValid: true,
        isGroup: contact.isGroup || false
      });

      imported++;
    } catch (err) {
      errors++;
    }
  }

  // Bulk insert para performance
  if (itemsToCreate.length > 0) {
    await ContactListItem.bulkCreate(itemsToCreate);
  }

  return { imported, skipped, errors };
};

export default ImportFromContactsService;

