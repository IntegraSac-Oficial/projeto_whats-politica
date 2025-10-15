import AppError from "../../errors/AppError";
import CompaniesSettings from "../../models/CompaniesSettings";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";

interface ExtraInfo {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  email?: string;
  profilePicUrl?: string;
  acceptAudioMessage?: boolean;
  active?: boolean;
  companyId: number;
  extraInfo?: ExtraInfo[];
  remoteJid?: string;
}

const CreateContactService = async ({
  name,
  number,
  email = "",
  acceptAudioMessage,
  active,
  companyId,
  extraInfo = [],
  remoteJid = ""
}: Request): Promise<Contact> => {
  const numberExists = await Contact.findOne({
    where: { number, companyId }
  });
  if (numberExists) {
    throw new AppError("ERR_DUPLICATED_CONTACT");
  }

  const settings = await CompaniesSettings.findOne({
    where: { companyId }
  });

  const acceptAudioMessageContact =
    settings?.acceptAudioMessageContact === "enabled";

  const contact = await Contact.create(
    {
      name,
      number,
      email,
      acceptAudioMessage: acceptAudioMessageContact,
      active,
      companyId,
      remoteJid
    },
    {
      include: ["extraInfo"]
    }
  );

  if (extraInfo && extraInfo.length > 0) {
    for (const info of extraInfo) {
      await ContactCustomField.create({
        name: info.name,
        value: info.value,
        contactId: contact.id
      });
    }
  }

  await contact.reload({
    include: ["extraInfo"]
  });

  return contact;
};

export default CreateContactService;
