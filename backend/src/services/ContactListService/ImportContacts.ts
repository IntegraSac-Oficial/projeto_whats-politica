import { head } from "lodash";
import XLSX from "xlsx";
import { has } from "lodash";
import ContactListItem from "../../models/ContactListItem";
import CheckContactNumber from "../WbotServices/CheckNumber";
import logger from "../../utils/logger";
import { delay } from "baileys";
import { getIO } from "../../libs/socket";

const BATCH_SIZE = 20;
const BATCH_DELAY = 5000;

export async function ImportContacts(
  contactListId: number,
  companyId: number,
  file: Express.Multer.File | undefined
) {
  const io = getIO();

  const emitImportEvent = (data: any) => {
    io.emit("contactList-import", {
      ...data,
      contactListId
    });

    io.of(String(companyId)).emit("contactList-import", {
      ...data,
      contactListId
    });

    io.emit(`${companyId}:contactList-import`, {
      ...data,
      contactListId
    });
  };

  emitImportEvent({
    action: "init",
    message: "Iniciando importação",
    timestamp: new Date().getTime()
  });

  try {
    const workbook = XLSX.readFile(file?.path as string);
    const worksheet = head(Object.values(workbook.Sheets)) as any;
    const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 0 });

    emitImportEvent({
      action: "read",
      message: `Leitura concluída: ${rows.length} contatos encontrados`,
      total: rows.length,
      processed: 0,
      timestamp: new Date().getTime()
    });

    const contacts = rows.map(row => {
      let name = "";
      let number = "";
      let email = "";

      if (has(row, "nome") || has(row, "Nome")) {
        name = row["nome"] || row["Nome"];
      }

      if (
        has(row, "numero") ||
        has(row, "número") ||
        has(row, "Numero") ||
        has(row, "Número")
      ) {
        number =
          row["numero"] || row["número"] || row["Numero"] || row["Número"];
        number = `${number}`.replace(/\D/g, "");
      }

      if (
        has(row, "email") ||
        has(row, "e-mail") ||
        has(row, "Email") ||
        has(row, "E-mail")
      ) {
        email = row["email"] || row["e-mail"] || row["Email"] || row["E-mail"];
      }

      return { name, number, email, contactListId, companyId };
    });

    const contactList: ContactListItem[] = [];

    emitImportEvent({
      action: "saving",
      message: "Salvando contatos no banco de dados",
      timestamp: new Date().getTime()
    });

    for (const [index, contact] of contacts.entries()) {
      const [newContact, created] = await ContactListItem.findOrCreate({
        where: {
          number: `${contact.number}`,
          contactListId: contact.contactListId,
          companyId: contact.companyId
        },
        defaults: contact
      });

      if (created) {
        contactList.push(newContact);
      }

      if (index % 20 === 0 || index === contacts.length - 1) {
        const progress = Math.round(((index + 1) / contacts.length) * 100);
        emitImportEvent({
          action: "saving-progress",
          message: `Salvando contatos (${progress}%)`,
          processed: index + 1,
          total: contacts.length,
          progress,
          timestamp: new Date().getTime()
        });
      }
    }

    if (contactList.length > 0) {
      emitImportEvent({
        action: "validation",
        message: `Iniciando validação de ${contactList.length} contatos no WhatsApp`,
        total: contactList.length,
        processed: 0,
        timestamp: new Date().getTime()
      });

      const batches = [];
      for (let i = 0; i < contactList.length; i += BATCH_SIZE) {
        batches.push(contactList.slice(i, i + BATCH_SIZE));
      }

      let processedTotal = 0;
      let validCount = 0;
      let invalidCount = 0;

      for (let [batchIndex, batch] of batches.entries()) {
        emitImportEvent({
          action: "batch-start",
          message: `Processando lote ${batchIndex + 1} de ${batches.length}`,
          batchIndex: batchIndex + 1,
          batchCount: batches.length,
          timestamp: new Date().getTime()
        });

        if (batchIndex > 0) {
          await delay(BATCH_DELAY);
        }

        const batchResults = await Promise.all(
          batch.map(async newContact => {
            try {
              const response = await CheckContactNumber(
                newContact.number,
                companyId
              );
              newContact.isWhatsappValid = response ? true : false;
              const number = response;
              newContact.number = number;
              await newContact.save();

              validCount++;

              emitImportEvent({
                action: "contact-validated",
                contactId: newContact.id,
                name: newContact.name,
                number: newContact.number,
                isValid: true,
                timestamp: new Date().getTime()
              });

              return { contact: newContact, valid: true };
            } catch (e) {
              logger.warn(
                `Número de contato inválido: ${newContact.number} - ${
                  e.message || e
                }`
              );
              newContact.isWhatsappValid = false;
              await newContact.save();

              invalidCount++;

              emitImportEvent({
                action: "contact-validated",
                contactId: newContact.id,
                name: newContact.name,
                number: newContact.number,
                isValid: false,
                error: e.message || "Número inválido",
                timestamp: new Date().getTime()
              });

              return {
                contact: newContact,
                valid: false,
                error: e.message || "Número inválido"
              };
            }
          })
        );

        processedTotal += batch.length;

        const progress = Math.round(
          (processedTotal / contactList.length) * 100
        );
        emitImportEvent({
          action: "validation-progress",
          message: `Validação em andamento (${progress}%)`,
          processed: processedTotal,
          total: contactList.length,
          validCount,
          invalidCount,
          progress,
          timestamp: new Date().getTime()
        });
      }

      emitImportEvent({
        action: "complete",
        message: "Importação concluída",
        processedCount: processedTotal,
        validCount,
        invalidCount,
        progress: 100,
        timestamp: new Date().getTime()
      });
    } else {
      emitImportEvent({
        action: "complete",
        message: "Nenhum novo contato para importar",
        processedCount: 0,
        validCount: 0,
        invalidCount: 0,
        progress: 100,
        timestamp: new Date().getTime()
      });
    }

    return contactList;
  } catch (error) {
    emitImportEvent({
      action: "error",
      message: `Erro na importação: ${error.message || "Erro desconhecido"}`,
      error: error.message || "Erro desconhecido",
      timestamp: new Date().getTime()
    });

    throw error;
  }
}
