import ContactListItem from "../../models/ContactListItem";
import { Op, Sequelize } from "sequelize";

interface RemoveDuplicatesData {
  contactListId: number;
  companyId: number;
}

interface RemoveDuplicatesResult {
  removed: number;
  remaining: number;
}

const RemoveDuplicatesService = async ({
  contactListId,
  companyId
}: RemoveDuplicatesData): Promise<RemoveDuplicatesResult> => {
  // Buscar todos os itens da lista
  const items = await ContactListItem.findAll({
    where: { contactListId, companyId },
    order: [["id", "ASC"]] // Manter o primeiro adicionado
  });

  const seenNumbers = new Set<string>();
  const idsToRemove: number[] = [];

  for (const item of items) {
    if (seenNumbers.has(item.number)) {
      idsToRemove.push(item.id);
    } else {
      seenNumbers.add(item.number);
    }
  }

  // Remover duplicados
  if (idsToRemove.length > 0) {
    await ContactListItem.destroy({
      where: {
        id: { [Op.in]: idsToRemove }
      }
    });
  }

  return {
    removed: idsToRemove.length,
    remaining: items.length - idsToRemove.length
  };
};

export default RemoveDuplicatesService;

