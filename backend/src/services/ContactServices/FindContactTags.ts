import ContactTag from "../../models/ContactTag";
import logger from "../../utils/logger";
import AppError from "../../errors/AppError";

interface Param {
    contactId: string;
}

const FindContactTags = async ({
    contactId
}: Param): Promise<ContactTag[]> => {
    try {
    
        if (!contactId || typeof contactId !== 'string') {
            throw new AppError("Invalid contactId", 400);
        }

        logger.info(`Buscando tags para ID de contato: ${contactId}`);

        const where = { contactId };

        const contactsTags = await ContactTag.findAll({
            where
        });

        logger.info(`Buscando ${contactsTags.length} tags para ID de contato: ${contactId}`);

        return contactsTags;
    } catch (error) {
     
        logger.error(`Erro ao buscar tags para ID de contato: ${contactId}`, error);

      
        throw error;
    }
};

export default FindContactTags;
