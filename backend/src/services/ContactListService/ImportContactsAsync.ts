import { head, has } from "lodash";
import XLSX from "xlsx";
import ContactListItem from "../../models/ContactListItem";
import CheckContactNumber from "../WbotServices/CheckNumber";
import logger from "../../utils/logger";
import { delay } from "baileys";
import { getIO } from "../../libs/socket";
import fs from "fs";

// Configurações de performance
const BULK_BATCH_SIZE = 500;      // Tamanho do lote para bulk insert
const VALIDATION_BATCH_SIZE = 20; // Tamanho do lote para validação WhatsApp
const VALIDATION_BATCH_DELAY = 3000; // Delay entre lotes de validação (ms)

/**
 * Interface para progresso da importação
 */
export interface ImportProgress {
  processed: number;
  total: number;
  validCount: number;
  invalidCount: number;
  progress: number;
  message: string;
  phase: "reading" | "saving" | "validating" | "completed" | "error";
  speed?: number;
  estimatedTimeRemaining?: number;
}

/**
 * Interface para resultado da importação
 */
export interface ImportResult {
  totalProcessed: number;
  totalCreated: number;
  totalSkipped: number;
  validCount: number;
  invalidCount: number;
  duration: number;
}

/**
 * Interface para opções de importação
 */
export interface ImportOptions {
  validateNumbers: boolean;
  batchSize?: number;
}

/**
 * Interface para parâmetros da importação assíncrona
 */
export interface ImportContactsAsyncParams {
  contactListId: number;
  companyId: number;
  filePath: string;
  options: ImportOptions;
  onProgress?: (progress: ImportProgress) => void;
}

/**
 * Parseia os dados de uma linha do Excel para um contato
 */
function parseContactRow(row: any, contactListId: number, companyId: number) {
  let name = "";
  let number = "";
  let email = "";

  // Nome
  if (has(row, "nome") || has(row, "Nome") || has(row, "name") || has(row, "Name")) {
    name = row["nome"] || row["Nome"] || row["name"] || row["Name"] || "";
  }

  // Número
  if (
    has(row, "numero") ||
    has(row, "número") ||
    has(row, "Numero") ||
    has(row, "Número") ||
    has(row, "number") ||
    has(row, "Number") ||
    has(row, "telefone") ||
    has(row, "Telefone") ||
    has(row, "phone") ||
    has(row, "Phone")
  ) {
    number =
      row["numero"] ||
      row["número"] ||
      row["Numero"] ||
      row["Número"] ||
      row["number"] ||
      row["Number"] ||
      row["telefone"] ||
      row["Telefone"] ||
      row["phone"] ||
      row["Phone"] ||
      "";
    number = `${number}`.replace(/\D/g, "");
  }

  // Email
  if (
    has(row, "email") ||
    has(row, "e-mail") ||
    has(row, "Email") ||
    has(row, "E-mail")
  ) {
    email = row["email"] || row["e-mail"] || row["Email"] || row["E-mail"] || "";
  }

  return { name, number, email, contactListId, companyId };
}

/**
 * Importa contatos de forma assíncrona com bulk insert e validação otimizada
 */
export async function ImportContactsAsync(
  params: ImportContactsAsyncParams
): Promise<ImportResult> {
  const { contactListId, companyId, filePath, options, onProgress } = params;
  const startTime = Date.now();

  const emitProgress = (progress: ImportProgress) => {
    if (onProgress) {
      onProgress(progress);
    }
  };

  logger.info(
    `📥 Iniciando importação assíncrona: contactListId=${contactListId}, companyId=${companyId}, file=${filePath}`
  );

  try {
    // ============================================
    // FASE 1: Leitura do arquivo
    // ============================================
    emitProgress({
      processed: 0,
      total: 0,
      validCount: 0,
      invalidCount: 0,
      progress: 0,
      message: "Lendo arquivo...",
      phase: "reading"
    });

    // Verificar se arquivo existe
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo não encontrado: ${filePath}`);
    }

    const workbook = XLSX.readFile(filePath);
    const worksheet = head(Object.values(workbook.Sheets)) as any;
    const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 0 });

    if (!rows || rows.length === 0) {
      throw new Error("Arquivo vazio ou sem dados válidos");
    }

    logger.info(`📄 Arquivo lido: ${rows.length} linhas encontradas`);

    emitProgress({
      processed: 0,
      total: rows.length,
      validCount: 0,
      invalidCount: 0,
      progress: 5,
      message: `Leitura concluída: ${rows.length} contatos encontrados`,
      phase: "reading"
    });

    // ============================================
    // FASE 2: Parsing e preparação dos dados
    // ============================================
    const contacts = rows
      .map(row => parseContactRow(row, contactListId, companyId))
      .filter(c => c.number && c.number.length >= 8); // Filtrar números inválidos

    if (contacts.length === 0) {
      throw new Error("Nenhum contato válido encontrado no arquivo");
    }

    logger.info(`📋 Contatos válidos após parsing: ${contacts.length}`);

    // ============================================
    // FASE 3: Bulk Insert/Upsert
    // ============================================
    emitProgress({
      processed: 0,
      total: contacts.length,
      validCount: 0,
      invalidCount: 0,
      progress: 10,
      message: "Salvando contatos no banco de dados...",
      phase: "saving"
    });

    const createdContacts: ContactListItem[] = [];
    let totalCreated = 0;
    let totalSkipped = 0;

    // Processar em lotes para bulk insert
    for (let i = 0; i < contacts.length; i += BULK_BATCH_SIZE) {
      const batch = contacts.slice(i, i + BULK_BATCH_SIZE);

      // Buscar contatos existentes neste lote
      const existingNumbers = await ContactListItem.findAll({
        where: {
          contactListId,
          companyId,
          number: batch.map(c => c.number)
        },
        attributes: ["number"]
      });

      const existingNumbersSet = new Set(existingNumbers.map(c => c.number));

      // Filtrar apenas novos contatos
      const newContacts = batch.filter(c => !existingNumbersSet.has(c.number));
      const skippedCount = batch.length - newContacts.length;
      totalSkipped += skippedCount;

      if (newContacts.length > 0) {
        // Bulk create novos contatos
        const created = await ContactListItem.bulkCreate(
          newContacts.map(c => ({
            ...c,
            isWhatsappValid: null // Será validado depois
          })),
          {
            ignoreDuplicates: true,
            returning: true
          }
        );

        createdContacts.push(...created);
        totalCreated += created.length;
      }

      // Emitir progresso
      const processed = Math.min(i + BULK_BATCH_SIZE, contacts.length);
      const saveProgress = 10 + Math.round((processed / contacts.length) * 20);

      emitProgress({
        processed,
        total: contacts.length,
        validCount: 0,
        invalidCount: 0,
        progress: saveProgress,
        message: `Salvando contatos (${Math.round((processed / contacts.length) * 100)}%)`,
        phase: "saving"
      });
    }

    logger.info(
      `💾 Salvamento concluído: ${totalCreated} criados, ${totalSkipped} ignorados (duplicados)`
    );

    // ============================================
    // FASE 4: Validação no WhatsApp (opcional)
    // ============================================
    let validCount = 0;
    let invalidCount = 0;

    if (options.validateNumbers && createdContacts.length > 0) {
      emitProgress({
        processed: 0,
        total: createdContacts.length,
        validCount: 0,
        invalidCount: 0,
        progress: 30,
        message: `Iniciando validação de ${createdContacts.length} contatos no WhatsApp...`,
        phase: "validating"
      });

      const validationStartTime = Date.now();
      let processedValidation = 0;

      // Processar validação em lotes menores
      for (let i = 0; i < createdContacts.length; i += VALIDATION_BATCH_SIZE) {
        const batch = createdContacts.slice(i, i + VALIDATION_BATCH_SIZE);

        // Delay entre lotes (exceto primeiro)
        if (i > 0) {
          await delay(VALIDATION_BATCH_DELAY);
        }

        // Validar lote em paralelo
        const results = await Promise.allSettled(
          batch.map(async contact => {
            try {
              const validNumber = await CheckContactNumber(
                contact.number,
                companyId
              );

              contact.isWhatsappValid = true;
              contact.number = validNumber;
              await contact.save();

              return { contact, valid: true };
            } catch (e) {
              contact.isWhatsappValid = false;
              await contact.save();

              logger.debug(
                `Número inválido: ${contact.number} - ${e.message || e}`
              );

              return { contact, valid: false, error: e.message };
            }
          })
        );

        // Contar resultados
        for (const result of results) {
          if (result.status === "fulfilled" && result.value.valid) {
            validCount++;
          } else {
            invalidCount++;
          }
        }

        processedValidation += batch.length;

        // Calcular velocidade e tempo estimado
        const elapsedSeconds = (Date.now() - validationStartTime) / 1000;
        const speed = processedValidation / elapsedSeconds;
        const remaining = createdContacts.length - processedValidation;
        const estimatedTimeRemaining = remaining / speed;

        // Calcular progresso (30% a 95%)
        const validationProgress =
          30 + Math.round((processedValidation / createdContacts.length) * 65);

        emitProgress({
          processed: processedValidation,
          total: createdContacts.length,
          validCount,
          invalidCount,
          progress: validationProgress,
          message: `Validando contatos (${Math.round(
            (processedValidation / createdContacts.length) * 100
          )}%)`,
          phase: "validating",
          speed: Math.round(speed * 10) / 10,
          estimatedTimeRemaining: Math.round(estimatedTimeRemaining)
        });
      }

      logger.info(
        `✅ Validação concluída: ${validCount} válidos, ${invalidCount} inválidos`
      );
    } else if (!options.validateNumbers) {
      // Se não validar, contar todos como não validados
      validCount = 0;
      invalidCount = 0;
      logger.info("⏭️ Validação de números desativada");
    }

    // ============================================
    // FASE 5: Finalização
    // ============================================
    const duration = Date.now() - startTime;

    const result: ImportResult = {
      totalProcessed: contacts.length,
      totalCreated,
      totalSkipped,
      validCount,
      invalidCount,
      duration
    };

    emitProgress({
      processed: contacts.length,
      total: contacts.length,
      validCount,
      invalidCount,
      progress: 100,
      message: "Importação concluída com sucesso",
      phase: "completed"
    });

    logger.info(
      `🎉 Importação concluída em ${Math.round(duration / 1000)}s: ` +
        `${totalCreated} criados, ${totalSkipped} ignorados, ` +
        `${validCount} válidos, ${invalidCount} inválidos`
    );

    // Limpar arquivo temporário
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.debug(`🗑️ Arquivo temporário removido: ${filePath}`);
      }
    } catch (cleanupError) {
      logger.warn(`⚠️ Erro ao remover arquivo temporário: ${cleanupError.message}`);
    }

    return result;
  } catch (error) {
    logger.error(`❌ Erro na importação assíncrona: ${error.message}`);

    emitProgress({
      processed: 0,
      total: 0,
      validCount: 0,
      invalidCount: 0,
      progress: 0,
      message: `Erro na importação: ${error.message}`,
      phase: "error"
    });

    throw error;
  }
}

export default ImportContactsAsync;

