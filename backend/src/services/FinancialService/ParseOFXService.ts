import AppError from "../../errors/AppError";
import * as fs from "fs";

interface OFXTransaction {
  type: "credit" | "debit";
  value: number;
  date: string;
  description: string;
  fitId: string;
}

const extractTagValue = (block: string, tag: string): string => {
  const regex = new RegExp(`<${tag}>([^<\\r\\n]+)`, "i");
  const match = block.match(regex);
  return match ? match[1].trim() : "";
};

const formatOFXDate = (raw: string): string => {
  const dateStr = raw.replace(/\[.*\]/, "").trim();
  if (dateStr.length < 8) return "";
  const year = dateStr.substring(0, 4);
  const month = dateStr.substring(4, 6);
  const day = dateStr.substring(6, 8);
  return `${year}-${month}-${day}`;
};

const ParseOFXService = async (
  input: Buffer | string
): Promise<OFXTransaction[]> => {
  let content: string;

  if (Buffer.isBuffer(input)) {
    if (input.length === 0) {
      throw new AppError("Arquivo OFX vazio", 400);
    }
    content = input.toString("utf-8");
  } else if (typeof input === "string") {
    if (!fs.existsSync(input)) {
      throw new AppError("Arquivo OFX não encontrado", 400);
    }
    const fileBuffer = fs.readFileSync(input);
    if (fileBuffer.length === 0) {
      throw new AppError("Arquivo OFX vazio", 400);
    }
    content = fileBuffer.toString("utf-8");
  } else {
    throw new AppError("Entrada inválida para o parser OFX", 400);
  }

  content = content.trim();
  if (content.length === 0) {
    throw new AppError("Arquivo OFX vazio", 400);
  }

  const hasOFXMarker =
    /<OFX>/i.test(content) || /OFXHEADER/i.test(content);
  if (!hasOFXMarker) {
    throw new AppError("Arquivo não está no formato OFX", 400);
  }

  const transactionBlocks = content.match(
    /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi
  );

  if (!transactionBlocks || transactionBlocks.length === 0) {
    return [];
  }

  const transactions: OFXTransaction[] = [];

  for (const block of transactionBlocks) {
    const amountStr = extractTagValue(block, "TRNAMT");
    const dateRaw = extractTagValue(block, "DTPOSTED");
    const memo = extractTagValue(block, "MEMO");
    const name = extractTagValue(block, "NAME");
    const fitId = extractTagValue(block, "FITID");

    if (!amountStr || !dateRaw || !fitId) {
      throw new AppError(
        "Arquivo OFX corrompido: transação com campos obrigatórios ausentes",
        400
      );
    }

    const amount = parseFloat(amountStr);
    if (isNaN(amount)) {
      throw new AppError(
        "Arquivo OFX corrompido: valor de transação inválido",
        400
      );
    }

    const date = formatOFXDate(dateRaw);
    if (!date) {
      throw new AppError(
        "Arquivo OFX corrompido: data de transação inválida",
        400
      );
    }

    const description = memo || name || "";
    const type: "credit" | "debit" = amount >= 0 ? "credit" : "debit";
    const value = Math.abs(amount);

    transactions.push({
      type,
      value,
      date,
      description,
      fitId
    });
  }

  return transactions;
};

export default ParseOFXService;
