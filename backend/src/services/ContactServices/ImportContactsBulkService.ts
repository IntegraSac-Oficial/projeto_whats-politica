import Contact from "../../models/Contact";
import Tag from "../../models/Tag";
import ContactTag from "../../models/ContactTag";
import CheckContactNumber from "../WbotServices/CheckNumber";
import GetProfilePicUrl from "../WbotServices/GetProfilePicUrl";
import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import logger from "../../utils/logger";
import { getIO } from "../../libs/socket";
import { delay } from "baileys";

interface ContactImportData {
  name: string;
  number: string;
  email?: string;
  tags?: string;
}

interface ImportOptions {
  validateContact: boolean;
}

interface ImportProgress {
  processed: number;
  total: number;
  created: number;
  updated: number;
  failed: number;
  currentContact?: string;
  progress: number;
}

interface ImportResult {
  created: number;
  updated: number;
  failed: number;
  errors: { number: string; error: string }[];
}

const BATCH_SIZE = 10; // Processar 10 contatos por vez
const BATCH_DELAY = 2000; // 2 segundos entre lotes

/**
 * Serviço para importação em lote de contatos
 * Processa múltiplos contatos de forma eficiente
 */
export async function ImportContactsBulkService(
  contacts: ContactImportData[],
  companyId: number,
  options: ImportOptions,
  onProgress?: (progress: ImportProgress) => void
): Promise<ImportResult> {
  const io = getIO();
  let created = 0;
  let updated = 0;
  let failed = 0;
  const errors: { number: string; error: string }[] = [];

  logger.info(
    `📥 Iniciando importação em lote: ${contacts.length} contatos, companyId=${companyId}, validate=${options.validateContact}`
  );

  // Obter WhatsApp padrão uma única vez
  let defaultWhatsappId: number | null = null;
  try {
    const defaultWhatsapp = await GetDefaultWhatsApp(companyId);
    defaultWhatsappId = defaultWhatsapp.id;
  } catch (error) {
    logger.warn("Não foi possível obter WhatsApp padrão:", error.message);
  }

  // Processar em lotes
  for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
    const batch = contacts.slice(i, i + BATCH_SIZE);

    // Delay entre lotes (exceto o primeiro)
    if (i > 0) {
      await delay(BATCH_DELAY);
    }

    // Processar lote em paralelo
    const results = await Promise.allSettled(
      batch.map(async (contactData) => {
        try {
          const simpleNumber = String(contactData.number).replace(/[^\d.-]+/g, "");
          let validNumber = simpleNumber;
          let profilePicUrl = "";

          // Validar número no WhatsApp (se habilitado)
          if (options.validateContact) {
            try {
              validNumber = await CheckContactNumber(simpleNumber, companyId);
              
              // Buscar foto de perfil APENAS se validação estiver habilitada (com timeout curto)
              try {
                const picPromise = GetProfilePicUrl(validNumber, companyId);
                const timeoutPromise = new Promise<string>((_, reject) =>
                  setTimeout(() => reject(new Error("Timeout")), 3000)
                );
                profilePicUrl = await Promise.race([picPromise, timeoutPromise]);
              } catch (error) {
                // Ignorar erro de foto - não é crítico
                logger.debug(`Foto não disponível para ${validNumber}: ${error.message}`);
              }
            } catch (error) {
              throw new Error(`Número inválido: ${error.message}`);
            }
          }
          // Se validação desabilitada, NÃO busca foto de perfil (economiza tempo e evita erros)

          // Verificar se contato já existe
          let contact = await Contact.findOne({
            where: {
              number: validNumber,
              companyId
            }
          });

          let isNew = false;
          if (contact) {
            // Atualizar contato existente
            await contact.update({
              name: contactData.name || contact.name,
              email: contactData.email || contact.email,
              profilePicUrl: profilePicUrl || contact.profilePicUrl
            });
          } else {
            // Criar novo contato
            contact = await Contact.create({
              name: contactData.name || validNumber,
              number: validNumber,
              email: contactData.email || "",
              profilePicUrl,
              isGroup: false,
              companyId,
              whatsappId: defaultWhatsappId
            });
            isNew = true;
          }

          // Processar tags (se houver)
          if (contactData.tags && contact) {
            const tagList = contactData.tags.split(",").map(t => t.trim()).filter(t => t);
            for (const tagName of tagList) {
              try {
                const [tag] = await Tag.findOrCreate({
                  where: { name: tagName, companyId },
                  defaults: { name: tagName, companyId, color: "#A4CCCC", kanban: 0 }
                });
                await ContactTag.findOrCreate({
                  where: { contactId: contact.id, tagId: tag.id }
                });
              } catch (tagError) {
                logger.debug(`Erro ao criar tag ${tagName}: ${tagError.message}`);
              }
            }
          }

          return { contact, isNew };
        } catch (error) {
          throw { number: contactData.number, error: error.message };
        }
      })
    );

    // Processar resultados do lote
    for (const result of results) {
      if (result.status === "fulfilled") {
        if (result.value.isNew) {
          created++;
        } else {
          updated++;
        }
      } else {
        failed++;
        const err = result.reason as { number: string; error: string };
        errors.push({ number: err.number || "unknown", error: err.error || "Erro desconhecido" });
      }
    }

    // Emitir progresso
    const processed = Math.min(i + BATCH_SIZE, contacts.length);
    const progress = Math.round((processed / contacts.length) * 100);

    if (onProgress) {
      onProgress({
        processed,
        total: contacts.length,
        created,
        updated,
        failed,
        progress
      });
    }

    // Emitir via Socket.IO
    io.of(String(companyId)).emit(`company-${companyId}-contact-import`, {
      action: "progress",
      processed,
      total: contacts.length,
      created,
      updated,
      failed,
      progress,
      timestamp: new Date().getTime()
    });
  }

  // Emitir conclusão
  io.of(String(companyId)).emit(`company-${companyId}-contact-import`, {
    action: "completed",
    created,
    updated,
    failed,
    total: contacts.length,
    errors: errors.slice(0, 10), // Limitar erros reportados
    timestamp: new Date().getTime()
  });

  // Emitir reload de contatos
  io.of(String(companyId)).emit(`company-${companyId}-contact`, {
    action: "reload"
  });

  logger.info(
    `✅ Importação em lote concluída: ${created} criados, ${updated} atualizados, ${failed} falhas`
  );

  return { created, updated, failed, errors };
}

export default ImportContactsBulkService;

