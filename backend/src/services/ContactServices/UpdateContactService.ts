import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";

interface ExtraInfo {
  id?: number;
  name: string;
  value: string;
}

interface ContactData {
  email?: string;
  number?: string;
  name?: string;
  acceptAudioMessage?: boolean;
  active?: boolean;
  extraInfo?: ExtraInfo[];
  disableBot?: boolean;
  remoteJid?: string;
}

interface Request {
  contactData: ContactData;
  contactId: string;
  companyId: number;
}

const updateCustomFields = async (
  contactId: number,
  extraInfo: ExtraInfo[]
) => {
  const currentFields = await ContactCustomField.findAll({
    where: { contactId }
  });

  await Promise.all(
    extraInfo.map(async (info: ExtraInfo) => {
      const existingField = currentFields.find(
        field => field.name === info.name
      );
      if (existingField) {
        await existingField.update({ value: info.value });
      } else {
        await ContactCustomField.create({ ...info, contactId });
      }
    })
  );

  await Promise.all(
    currentFields.map(async oldInfo => {
      const stillExists = extraInfo.find(info => info.name === oldInfo.name);
      if (!stillExists) {
        await ContactCustomField.destroy({ where: { id: oldInfo.id } });
      }
    })
  );
};

const UpdateContactService = async ({
  contactData,
  contactId,
  companyId
}: Request): Promise<Contact> => {
  const {
    email,
    name,
    number,
    extraInfo,
    acceptAudioMessage,
    active,
    disableBot,
    remoteJid
  } = contactData;

  const contact = await Contact.findOne({
    where: { id: contactId },
    include: ["extraInfo"]
  });

  if (!contact) {
    throw new AppError("Contato não encontrado", 404);
  }

  if (contact.companyId !== companyId) {
    throw new AppError("Não é possível alterar registros de outra empresa");
  }

  if (extraInfo) {
    await updateCustomFields(contact.id, extraInfo);
  }

  await contact.update({
    name,
    number,
    email,
    acceptAudioMessage,
    active,
    disableBot,
    remoteJid
  });

  await contact.reload({
    include: ["extraInfo"]
  });

  return contact;
};

export default UpdateContactService;
