import ContactList from "../../models/ContactList";
import ContactListItem from "../../models/ContactListItem";
import Contact from "../../models/Contact";
import ContactTag from "../../models/ContactTag";
import { Op } from "sequelize";

interface DynamicFilters {
  tagIds?: number[];
  channel?: string;
  dateFrom?: string;
  dateTo?: string;
  includeGroups?: boolean;
}

interface SyncResult {
  added: number;
  removed: number;
  total: number;
}

const SyncDynamicListService = async (
  contactListId: number,
  companyId: number
): Promise<SyncResult> => {
  // Buscar a lista
  const contactList = await ContactList.findOne({
    where: { id: contactListId, companyId, type: "dynamic" }
  });

  if (!contactList) {
    throw new Error("Lista dinâmica não encontrada");
  }

  if (!contactList.dynamicFilters) {
    throw new Error("Lista não possui filtros configurados");
  }

  const filters: DynamicFilters = JSON.parse(contactList.dynamicFilters);

  // Construir query de contatos
  const where: any = { companyId };

  if (!filters.includeGroups) {
    where.isGroup = false;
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
    const contactIdsWithTags = [...new Set(contactTags.map(ct => ct.contactId))];
    where.id = { [Op.in]: contactIdsWithTags };
  }

  // Buscar contatos que atendem aos filtros
  const contacts = await Contact.findAll({ where });

  // Buscar itens atuais da lista
  const currentItems = await ContactListItem.findAll({
    where: { contactListId }
  });

  const currentNumbers = new Set(currentItems.map(item => item.number));
  const newNumbers = new Set(contacts.map(c => c.number));

  // Contatos para adicionar
  const toAdd = contacts.filter(c => !currentNumbers.has(c.number));

  // Itens para remover (não estão mais nos filtros)
  const toRemove = currentItems.filter(item => !newNumbers.has(item.number));

  // Adicionar novos
  if (toAdd.length > 0) {
    const itemsToCreate = toAdd.map(contact => ({
      name: contact.name,
      number: contact.number,
      email: contact.email || "",
      contactListId,
      companyId,
      contactId: contact.id,
      isWhatsappValid: true,
      isGroup: contact.isGroup || false
    }));

    await ContactListItem.bulkCreate(itemsToCreate);
  }

  // Remover antigos
  if (toRemove.length > 0) {
    await ContactListItem.destroy({
      where: {
        id: { [Op.in]: toRemove.map(item => item.id) }
      }
    });
  }

  // Atualizar timestamp de sincronização
  await contactList.update({ lastSyncAt: new Date() });

  return {
    added: toAdd.length,
    removed: toRemove.length,
    total: contacts.length
  };
};

export default SyncDynamicListService;

