import ContactList from "../../models/ContactList";
import ContactListItem from "../../models/ContactListItem";
import { Op } from "sequelize";

interface MergeData {
  targetListId: number;
  sourceListIds: number[];
  companyId: number;
  removeSources?: boolean;
  skipDuplicates?: boolean;
}

interface MergeResult {
  merged: number;
  skipped: number;
  sourcesRemoved: number;
}

const MergeListsService = async ({
  targetListId,
  sourceListIds,
  companyId,
  removeSources = false,
  skipDuplicates = true
}: MergeData): Promise<MergeResult> => {
  // Verificar se a lista destino existe
  const targetList = await ContactList.findOne({
    where: { id: targetListId, companyId }
  });

  if (!targetList) {
    throw new Error("Lista de destino não encontrada");
  }

  // Verificar se as listas origem existem
  const sourceLists = await ContactList.findAll({
    where: {
      id: { [Op.in]: sourceListIds },
      companyId
    }
  });

  if (sourceLists.length !== sourceListIds.length) {
    throw new Error("Uma ou mais listas de origem não foram encontradas");
  }

  // Buscar números existentes na lista destino
  let existingNumbers: string[] = [];
  if (skipDuplicates) {
    const existingItems = await ContactListItem.findAll({
      where: { contactListId: targetListId },
      attributes: ["number"]
    });
    existingNumbers = existingItems.map(item => item.number);
  }

  let merged = 0;
  let skipped = 0;

  // Para cada lista origem
  for (const sourceListId of sourceListIds) {
    const sourceItems = await ContactListItem.findAll({
      where: { contactListId: sourceListId }
    });

    const itemsToCreate: any[] = [];

    for (const item of sourceItems) {
      // Pular duplicados
      if (skipDuplicates && existingNumbers.includes(item.number)) {
        skipped++;
        continue;
      }

      itemsToCreate.push({
        name: item.name,
        number: item.number,
        email: item.email || "",
        contactListId: targetListId,
        companyId,
        contactId: item.contactId,
        isWhatsappValid: item.isWhatsappValid,
        isGroup: item.isGroup || false
      });

      // Adicionar à lista de números existentes para evitar duplicados entre listas
      existingNumbers.push(item.number);
      merged++;
    }

    // Bulk insert
    if (itemsToCreate.length > 0) {
      await ContactListItem.bulkCreate(itemsToCreate);
    }
  }

  // Remover listas origem se solicitado
  let sourcesRemoved = 0;
  if (removeSources) {
    for (const sourceListId of sourceListIds) {
      await ContactListItem.destroy({ where: { contactListId: sourceListId } });
      await ContactList.destroy({ where: { id: sourceListId } });
      sourcesRemoved++;
    }
  }

  return { merged, skipped, sourcesRemoved };
};

export default MergeListsService;

