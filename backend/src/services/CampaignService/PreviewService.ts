import Campaign from "../../models/Campaign";
import ContactListItem from "../../models/ContactListItem";
import ContactList from "../../models/ContactList";
import CampaignSetting from "../../models/CampaignSetting";
import { isEmpty, isNil } from "lodash";
import AppError from "../../errors/AppError";

interface PreviewRequest {
  campaignId?: number;
  message: string;
  contactListId?: number;
  companyId: number;
}

/**
 * Substitui variáveis na mensagem com dados de um contato
 */
function getProcessedMessage(
  msg: string,
  variables: any[],
  contact: ContactListItem
): string {
  let finalMessage = msg;

  if (finalMessage.includes("{nome}")) {
    finalMessage = finalMessage.replace(/{nome}/g, contact.name || "Nome");
  }

  if (finalMessage.includes("{email}")) {
    finalMessage = finalMessage.replace(/{email}/g, contact.email || "email@exemplo.com");
  }

  if (finalMessage.includes("{numero}")) {
    finalMessage = finalMessage.replace(/{numero}/g, contact.number || "11999999999");
  }

  if (variables && variables.length > 0 && variables[0]?.value !== "[]") {
    variables.forEach(variable => {
      if (finalMessage.includes(`{${variable.key}}`)) {
        const regex = new RegExp(`{${variable.key}}`, "g");
        finalMessage = finalMessage.replace(regex, variable.value || "");
      }
    });
  }

  return finalMessage;
}

/**
 * Obtém variáveis customizadas das configurações
 */
async function getVariables(companyId: number): Promise<any[]> {
  try {
    const settings = await CampaignSetting.findAll({
      where: { companyId },
      attributes: ["key", "value"]
    });

    const variablesSetting = settings.find(s => s.key === "variables");
    if (variablesSetting) {
      try {
        return JSON.parse(variablesSetting.value);
      } catch {
        return [];
      }
    }

    return [];
  } catch (error) {
    return [];
  }
}

/**
 * Gera preview de mensagem com variáveis substituídas
 */
export async function generatePreview(
  data: PreviewRequest
): Promise<{
  originalMessage: string;
  previewMessage: string;
  contact: {
    id: number;
    name: string;
    number: string;
    email: string;
  };
}> {
  let contact: ContactListItem | null = null;
  let message = data.message;
  let variables: any[] = [];

  // Se tem campaignId, buscar dados da campanha
  if (data.campaignId) {
    const campaign = await Campaign.findByPk(data.campaignId, {
      include: [
        {
          model: ContactList,
          as: "contactList",
          include: [
            {
              model: ContactListItem,
              as: "contacts",
              where: { isWhatsappValid: true },
              limit: 1
            }
          ]
        }
      ]
    });

    if (!campaign) {
      throw new AppError("Campanha não encontrada");
    }

    // Usar mensagem da campanha se não foi fornecida
    if (!message || message.trim() === "") {
      const messages = [
        campaign.message1,
        campaign.message2,
        campaign.message3,
        campaign.message4,
        campaign.message5
      ].filter(m => !isEmpty(m) && !isNil(m));

      if (messages.length > 0) {
        message = messages[0]; // Usar primeira mensagem
      }
    }

    // Buscar contato da lista
    if (campaign.contactList?.contacts && campaign.contactList.contacts.length > 0) {
      contact = campaign.contactList.contacts[0];
    }

    // Buscar variáveis
    variables = await getVariables(data.companyId);
  }

  // Se tem contactListId mas não tem contato ainda
  if (!contact && data.contactListId) {
    contact = await ContactListItem.findOne({
      where: {
        contactListId: data.contactListId,
        isWhatsappValid: true
      },
      order: [["id", "ASC"]]
    });
  }

  // Se ainda não tem contato, buscar qualquer contato válido da empresa
  if (!contact) {
    const contactList = await ContactList.findOne({
      where: { companyId: data.companyId },
      include: [
        {
          model: ContactListItem,
          as: "contacts",
          where: { isWhatsappValid: true },
          limit: 1
        }
      ]
    });

    if (contactList?.contacts && contactList.contacts.length > 0) {
      contact = contactList.contacts[0];
    }
  }

  // Se ainda não tem contato, criar um mock
  if (!contact) {
    contact = {
      id: 0,
      name: "João Silva",
      number: "11999999999",
      email: "joao@exemplo.com"
    } as any;
  }

  // Buscar variáveis se ainda não foram buscadas
  if (variables.length === 0) {
    variables = await getVariables(data.companyId);
  }

  const previewMessage = getProcessedMessage(message, variables, contact);

  return {
    originalMessage: message,
    previewMessage,
    contact: {
      id: contact.id,
      name: contact.name,
      number: contact.number,
      email: contact.email || ""
    }
  };
}

/**
 * Gera múltiplos previews com diferentes contatos
 */
export async function generateMultiplePreviews(
  data: PreviewRequest,
  count: number = 3
): Promise<Array<{
  originalMessage: string;
  previewMessage: string;
  contact: {
    id: number;
    name: string;
    number: string;
    email: string;
  };
}>> {
  const results = [];

  // Buscar múltiplos contatos
  let contacts: ContactListItem[] = [];

  if (data.contactListId) {
    contacts = await ContactListItem.findAll({
      where: {
        contactListId: data.contactListId,
        isWhatsappValid: true
      },
      limit: count,
      order: [["id", "ASC"]]
    });
  } else if (data.campaignId) {
    const campaign = await Campaign.findByPk(data.campaignId, {
      include: [
        {
          model: ContactList,
          as: "contactList",
          include: [
            {
              model: ContactListItem,
              as: "contacts",
              where: { isWhatsappValid: true },
              limit: count
            }
          ]
        }
      ]
    });

    if (campaign?.contactList?.contacts) {
      contacts = campaign.contactList.contacts;
    }
  }

  // Se não encontrou contatos suficientes, buscar de qualquer lista da empresa
  if (contacts.length < count) {
    const additionalContacts = await ContactListItem.findAll({
      include: [
        {
          model: ContactList,
          as: "contactList",
          where: { companyId: data.companyId }
        }
      ],
      where: { isWhatsappValid: true },
      limit: count - contacts.length,
      order: [["id", "ASC"]]
    });

    contacts = [...contacts, ...additionalContacts];
  }

  // Criar mocks se necessário
  while (contacts.length < count) {
    contacts.push({
      id: contacts.length,
      name: `Contato ${contacts.length + 1}`,
      number: `1199999999${contacts.length}`,
      email: `contato${contacts.length + 1}@exemplo.com`
    } as any);
  }

  const variables = await getVariables(data.companyId);
  const message = data.message || "";

  for (const contact of contacts.slice(0, count)) {
    const previewMessage = getProcessedMessage(message, variables, contact);
    results.push({
      originalMessage: message,
      previewMessage,
      contact: {
        id: contact.id,
        name: contact.name,
        number: contact.number,
        email: contact.email || ""
      }
    });
  }

  return results;
}

