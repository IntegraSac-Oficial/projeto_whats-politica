import { getIO } from "../../libs/socket";
import Contact from "../../models/Contact";
import logger from "../../utils/logger";

interface ExtraInfo {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  isGroup: boolean;
  email?: string;
  commandBot?: string;
  profilePicUrl?: string;
  extraInfo?: ExtraInfo[];
  companyId: number;
}

const CreateOrUpdateContactServiceForImport = async ({
  name,
  number: rawNumber,
  profilePicUrl,
  isGroup,
  email = "",
  commandBot = "",
  extraInfo = [],
  companyId
}: Request): Promise<Contact> => {

  const number = isGroup ? rawNumber : rawNumber.replace(/[^0-9]/g, "");
  const io = getIO();

  try {
    let contact = await Contact.findOne({ where: { number, companyId } });
    let isNewContact = false;

    if (contact) {
      const updateData: any = { name, profilePicUrl };

      if (contact.companyId === null) {
        updateData.companyId = companyId;
      }

      const [updated] = await Contact.update(updateData, { where: { id: contact.id } });

      if (updated) {
        contact = await Contact.findByPk(contact.id);
        io.of(String(companyId)).emit(`company-${companyId}-contact`, {
          action: "update",
          contact
        });
      }
    } else {
      contact = await Contact.create({
        name,
        companyId,
        number,
        profilePicUrl,
        email,
        commandBot,
        isGroup,
        extraInfo
      });
      isNewContact = true;
    }

    if (isNewContact) {
      io.of(String(companyId)).emit(`company-${companyId}-contact`, {
        action: "create",
        contact
      });
    }

    return contact;
  } catch (error) {
    logger.error("Erro em CreateOrUpdateContactServiceForImport:", error);
    throw error;
  }
};

export default CreateOrUpdateContactServiceForImport;
