import Contact from "../../models/Contact";
import ContactTag from "../../models/ContactTag";
import Tag from "../../models/Tag";
import { Op } from "sequelize";

interface AssignTagsData {
  contactIds: number[];
  tagIds: number[];
  companyId: number;
  skipExisting?: boolean;
}

interface AssignTagsResult {
  assigned: number;
  skipped: number;
  errors: number;
  details: {
    contactId: number;
    tagId: number;
    status: "assigned" | "skipped" | "error";
    error?: string;
  }[];
}

const AssignTagsBulkService = async ({
  contactIds,
  tagIds,
  companyId,
  skipExisting = true
}: AssignTagsData): Promise<AssignTagsResult> => {
  if (!contactIds || contactIds.length === 0) {
    throw new Error("IDs dos contatos são obrigatórios");
  }

  if (!tagIds || tagIds.length === 0) {
    throw new Error("IDs das tags são obrigatórios");
  }

  // Verificar se os contatos existem e pertencem à empresa
  const contacts = await Contact.findAll({
    where: {
      id: { [Op.in]: contactIds },
      companyId
    }
  });

  if (contacts.length !== contactIds.length) {
    throw new Error("Um ou mais contatos não foram encontrados");
  }

  // Verificar se as tags existem e pertencem à empresa
  const tags = await Tag.findAll({
    where: {
      id: { [Op.in]: tagIds },
      companyId
    }
  });

  if (tags.length !== tagIds.length) {
    throw new Error("Uma ou mais tags não foram encontradas");
  }

  // Buscar tags já existentes se skipExisting
  let existingContactTags: Set<string> = new Set();
  if (skipExisting) {
    const existing = await ContactTag.findAll({
      where: {
        contactId: { [Op.in]: contactIds },
        tagId: { [Op.in]: tagIds }
      }
    });
    existing.forEach(ct => {
      existingContactTags.add(`${ct.contactId}-${ct.tagId}`);
    });
  }

  let assigned = 0;
  let skipped = 0;
  let errors = 0;
  const details: AssignTagsResult["details"] = [];

  // Preparar itens para bulk create
  const itemsToCreate: Array<{ contactId: number; tagId: number }> = [];

  for (const contactId of contactIds) {
    for (const tagId of tagIds) {
      const key = `${contactId}-${tagId}`;
      
      if (skipExisting && existingContactTags.has(key)) {
        skipped++;
        details.push({
          contactId,
          tagId,
          status: "skipped"
        });
        continue;
      }

      itemsToCreate.push({ contactId, tagId });
    }
  }

  // Bulk create usando findOrCreate para evitar duplicatas
  if (itemsToCreate.length > 0) {
    for (const item of itemsToCreate) {
      try {
        const [contactTag, created] = await ContactTag.findOrCreate({
          where: {
            contactId: item.contactId,
            tagId: item.tagId
          },
          defaults: {
            contactId: item.contactId,
            tagId: item.tagId
          }
        });

        if (created) {
          assigned++;
          details.push({
            contactId: item.contactId,
            tagId: item.tagId,
            status: "assigned"
          });
        } else {
          skipped++;
          details.push({
            contactId: item.contactId,
            tagId: item.tagId,
            status: "skipped"
          });
        }
      } catch (error: any) {
        errors++;
        details.push({
          contactId: item.contactId,
          tagId: item.tagId,
          status: "error",
          error: error.message
        });
      }
    }
  }

  return {
    assigned,
    skipped,
    errors,
    details
  };
};

export default AssignTagsBulkService;

