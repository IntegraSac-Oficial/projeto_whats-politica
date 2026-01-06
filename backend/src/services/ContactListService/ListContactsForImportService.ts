import Contact from "../../models/Contact";
import ContactTag from "../../models/ContactTag";
import ContactListItem from "../../models/ContactListItem";
import Tag from "../../models/Tag";
import { Op, Sequelize } from "sequelize";

interface ListFilters {
  companyId: number;
  search?: string;
  tagIds?: number[];
  channel?: string;
  dateFrom?: string;
  dateTo?: string;
  pageNumber?: number;
  limit?: number;
  excludeListId?: number;
}

interface ListResult {
  contacts: Contact[];
  count: number;
  hasMore: boolean;
}

const ListContactsForImportService = async ({
  companyId,
  search,
  tagIds,
  channel,
  dateFrom,
  dateTo,
  pageNumber = 1,
  limit = 50,
  excludeListId
}: ListFilters): Promise<ListResult> => {
  const offset = (pageNumber - 1) * limit;

  const where: any = { 
    companyId,
    isGroup: false // Não incluir grupos por padrão
  };

  if (search) {
    const searchLower = search.toLowerCase().trim();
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

  if (channel) {
    where.channel = channel;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) {
      where.createdAt[Op.gte] = new Date(dateFrom);
    }
    if (dateTo) {
      where.createdAt[Op.lte] = new Date(dateTo);
    }
  }

  // Filtrar por tags
  if (tagIds && tagIds.length > 0) {
    const contactTags = await ContactTag.findAll({
      where: { tagId: { [Op.in]: tagIds } },
      attributes: ["contactId"]
    });
    const contactIdsWithTags = [...new Set(contactTags.map(ct => ct.contactId))];
    where.id = { [Op.in]: contactIdsWithTags };
  }

  // Excluir contatos que já estão em uma lista específica
  if (excludeListId) {
    const existingItems = await ContactListItem.findAll({
      where: { contactListId: excludeListId },
      attributes: ["number"]
    });
    const existingNumbers = existingItems.map(item => item.number);
    if (existingNumbers.length > 0) {
      where.number = { [Op.notIn]: existingNumbers };
    }
  }

  const { count, rows: contacts } = await Contact.findAndCountAll({
    where,
    include: [
      {
        model: Tag,
        as: "tags",
        through: { attributes: [] },
        required: false
      }
    ],
    order: [["name", "ASC"]],
    limit,
    offset,
    distinct: true
  });

  const hasMore = count > offset + contacts.length;

  return {
    contacts,
    count,
    hasMore
  };
};

export default ListContactsForImportService;

