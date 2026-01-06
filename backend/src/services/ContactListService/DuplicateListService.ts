import ContactList from "../../models/ContactList";
import ContactListItem from "../../models/ContactListItem";

interface DuplicateData {
  sourceListId: number;
  newName: string;
  companyId: number;
}

const DuplicateListService = async ({
  sourceListId,
  newName,
  companyId
}: DuplicateData): Promise<ContactList> => {
  // Buscar lista original
  const sourceList = await ContactList.findOne({
    where: { id: sourceListId, companyId }
  });

  if (!sourceList) {
    throw new Error("Lista de contatos não encontrada");
  }

  // Criar nova lista
  const newList = await ContactList.create({
    name: newName,
    companyId,
    type: "static"
  });

  // Buscar todos os itens da lista original
  const sourceItems = await ContactListItem.findAll({
    where: { contactListId: sourceListId }
  });

  // Duplicar itens
  if (sourceItems.length > 0) {
    const itemsToCreate = sourceItems.map(item => ({
      name: item.name,
      number: item.number,
      email: item.email || "",
      contactListId: newList.id,
      companyId,
      contactId: item.contactId,
      isWhatsappValid: item.isWhatsappValid,
      isGroup: item.isGroup || false
    }));

    await ContactListItem.bulkCreate(itemsToCreate);
  }

  return newList;
};

export default DuplicateListService;

