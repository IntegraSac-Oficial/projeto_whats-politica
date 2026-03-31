import { Op, Sequelize } from "sequelize";
import Contact from "../models/Contact";

interface BirthdayContact {
  id: number;
  name: string;
  profilePicUrl: string;
  birthDate: string;
  number: string;
}

interface BirthdayTodayResult {
  contacts: BirthdayContact[];
  count: number;
}

/**
 * Retorna os contatos aniversariantes do dia para uma empresa.
 * Reutiliza a lógica de selectBirthdayContacts do BirthdayNotificationJob,
 * mas sem o filtro isWhatsappValid = true.
 */
async function getBirthdaysToday(
  companyId: number
): Promise<BirthdayTodayResult> {
  const today = new Date();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  const contacts = await Contact.findAll({
    where: {
      companyId,
      birthDate: { [Op.ne]: null },
      [Op.and]: [
        Sequelize.literal(
          `EXTRACT(MONTH FROM "Contact"."birthDate") = ${month}`
        ),
        Sequelize.literal(
          `EXTRACT(DAY FROM "Contact"."birthDate") = ${day}`
        )
      ]
    },
    attributes: ["id", "name", "profilePicUrl", "birthDate", "number"]
  });

  return {
    contacts: contacts.map(c => ({
      id: c.id,
      name: c.name,
      profilePicUrl: c.profilePicUrl,
      birthDate: c.birthDate as unknown as string,
      number: c.number
    })),
    count: contacts.length
  };
}

export default { getBirthdaysToday };
export { getBirthdaysToday, BirthdayTodayResult, BirthdayContact };
