import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import ContactCustomField from "../../models/ContactCustomField";
import CreateContactService from "./CreateContactService";

interface ExtraInfo extends ContactCustomField {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  companyId: number;
  email?: string;
  acceptAudioMessage?: boolean;
  active?: boolean;
  profilePicUrl?: string;
  extraInfo?: ExtraInfo[];
}

const GetContactService = async ({
  name,
  number,
  companyId
}: Request): Promise<Contact> => {
  try {
   
    if (!name || !number || !companyId) {
      throw new AppError("Missing required fields", 400);
    }

    const numberExists = await Contact.findOne({
      where: { number, companyId }
    });

    if (!numberExists) {
      const contact = await CreateContactService({
        name,
        number,
        companyId
      });

      if (!contact) {
        throw new AppError("CONTACT_NOT_FOUND");
      } else {
        return contact;
      }
    }

    
    return numberExists;
  } catch (error) {
  
    if (error instanceof AppError) {
      throw error;
    } else {
      throw new AppError("Internal Server Error", 500);
    }
  }
};

export default GetContactService;
