import { Chat, Contact } from "baileys";
import Baileys from "../../models/Baileys";

interface Request {
  whatsappId: number;
  contacts?: Contact[];
  chats?: Chat[];
}

const createOrUpdateBaileysService = async ({
  whatsappId,
  contacts = [],
  chats = []
}: Request): Promise<Baileys> => {
  try {
    const baileysExists = await Baileys.findOne({
      where: { whatsappId }
    });

    if (baileysExists) {
      let existingChats: Chat[] = [];
      let existingContacts: Contact[] = [];

      // Parse existing chats and contacts if they exist
      if (
        baileysExists.chats &&
        typeof baileysExists.chats === "string" &&
        baileysExists.chats.trim().length > 0
      ) {
        try {
          existingChats = JSON.parse(baileysExists.chats) as Chat[];
        } catch (error) {
          console.error("Falha ao fazer parse dos chats existentes:", error);
        }
      }

      if (
        baileysExists.contacts &&
        typeof baileysExists.contacts === "string" &&
        baileysExists.contacts.trim().length > 0
      ) {
        try {
          existingContacts = JSON.parse(baileysExists.contacts) as Contact[];
        } catch (error) {
          console.error("Falha ao fazer parse dos contatos existentes:", error);
        }
      }

      // Merge and deduplicate chats
      if (chats.length > 0) {
        const mergedChats = [...existingChats, ...chats];
        const deduplicatedChats = mergedChats.filter(
          (chat, index, self) => self.findIndex(c => c.id === chat.id) === index
        );
        deduplicatedChats.sort((a, b) => a.id.localeCompare(b.id)); // Sort if necessary

        await baileysExists.update({
          chats: JSON.stringify(deduplicatedChats)
        });
      }

      // Merge and deduplicate contacts
      if (contacts.length > 0) {
        const mergedContacts = [...existingContacts, ...contacts];
        const deduplicatedContacts = mergedContacts.filter(
          (contact, index, self) =>
            self.findIndex(c => c.id === contact.id) === index
        );
        deduplicatedContacts.sort((a, b) => a.id.localeCompare(b.id)); // Sort if necessary

        await baileysExists.update({
          contacts: JSON.stringify(deduplicatedContacts)
        });
      }

      return baileysExists;
    }

    // If no existing record, create a new one
    const baileys = await Baileys.create({
      whatsappId,
      contacts: JSON.stringify(contacts),
      chats: JSON.stringify(chats)
    });

    await new Promise(resolve => setTimeout(resolve, 1000));
    return baileys;
  } catch (error) {
    console.error("Error in createOrUpdateBaileysService:", error);
    throw new Error(
      `Failed to create or update Baileys record: ${error.message}`
    );
  }
};

export default createOrUpdateBaileysService;
