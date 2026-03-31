import ParseOFXService from "../ParseOFXService";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const buildOFXContent = (transactions: string[]): string => {
  return [
    "OFXHEADER:100",
    "DATA:OFXSGML",
    "<OFX>",
    "<BANKMSGSRSV1>",
    "<STMTTRNRS>",
    "<STMTRS>",
    "<BANKTRANLIST>",
    ...transactions,
    "</BANKTRANLIST>",
    "</STMTRS>",
    "</STMTTRNRS>",
    "</BANKMSGSRSV1>",
    "</OFX>"
  ].join("\n");
};

const buildTransaction = (opts: {
  amount: string;
  date: string;
  memo?: string;
  name?: string;
  fitId: string;
}): string => {
  const lines = ["<STMTTRN>", `<TRNAMT>${opts.amount}`];
  lines.push(`<DTPOSTED>${opts.date}`);
  if (opts.memo) lines.push(`<MEMO>${opts.memo}`);
  if (opts.name) lines.push(`<NAME>${opts.name}`);
  lines.push(`<FITID>${opts.fitId}`);
  lines.push("</STMTTRN>");
  return lines.join("\n");
};

describe("ParseOFXService", () => {
  describe("Buffer input", () => {
    it("should parse a valid OFX buffer with credit transactions", async () => {
      const txn = buildTransaction({
        amount: "500.00",
        date: "20250701",
        memo: "TED recebida",
        fitId: "202507010001"
      });
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        type: "credit",
        value: 500.0,
        date: "2025-07-01",
        description: "TED recebida",
        fitId: "202507010001"
      });
    });

    it("should parse debit transactions (negative amounts)", async () => {
      const txn = buildTransaction({
        amount: "-200.50",
        date: "20250702",
        memo: "Pagamento fornecedor",
        fitId: "202507020001"
      });
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        type: "debit",
        value: 200.5,
        date: "2025-07-02",
        description: "Pagamento fornecedor",
        fitId: "202507020001"
      });
    });

    it("should parse multiple transactions", async () => {
      const txns = [
        buildTransaction({
          amount: "1000.00",
          date: "20250701",
          memo: "Doação PIX",
          fitId: "001"
        }),
        buildTransaction({
          amount: "-300.00",
          date: "20250702",
          name: "Aluguel",
          fitId: "002"
        }),
        buildTransaction({
          amount: "50.75",
          date: "20250703",
          memo: "Depósito",
          fitId: "003"
        })
      ];
      const content = buildOFXContent(txns);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result).toHaveLength(3);
      expect(result[0].type).toBe("credit");
      expect(result[0].value).toBe(1000.0);
      expect(result[1].type).toBe("debit");
      expect(result[1].value).toBe(300.0);
      expect(result[2].type).toBe("credit");
      expect(result[2].value).toBe(50.75);
    });

    it("should use NAME when MEMO is absent", async () => {
      const txn = buildTransaction({
        amount: "100.00",
        date: "20250701",
        name: "Transfer from John",
        fitId: "ABC123"
      });
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result[0].description).toBe("Transfer from John");
    });

    it("should prefer MEMO over NAME when both present", async () => {
      const txn = [
        "<STMTTRN>",
        "<TRNAMT>100.00",
        "<DTPOSTED>20250701",
        "<MEMO>Memo text",
        "<NAME>Name text",
        "<FITID>XYZ",
        "</STMTTRN>"
      ].join("\n");
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result[0].description).toBe("Memo text");
    });

    it("should handle date with timezone bracket", async () => {
      const txn = buildTransaction({
        amount: "100.00",
        date: "20250701120000[-3:BRT]",
        memo: "Test",
        fitId: "TZ001"
      });
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result[0].date).toBe("2025-07-01");
    });

    it("should return empty array for OFX with no transactions", async () => {
      const content = buildOFXContent([]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result).toEqual([]);
    });

    it("should treat zero amount as credit", async () => {
      const txn = buildTransaction({
        amount: "0.00",
        date: "20250701",
        memo: "Zero txn",
        fitId: "ZERO1"
      });
      const content = buildOFXContent([txn]);
      const buffer = Buffer.from(content, "utf-8");

      const result = await ParseOFXService(buffer);

      expect(result[0].type).toBe("credit");
      expect(result[0].value).toBe(0);
    });
  });

  describe("Validation errors", () => {
    it("should throw for empty buffer", async () => {
      const buffer = Buffer.alloc(0);
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: "Arquivo OFX vazio",
        statusCode: 400
      });
    });

    it("should throw for whitespace-only content", async () => {
      const buffer = Buffer.from("   \n\t  ", "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: "Arquivo OFX vazio",
        statusCode: 400
      });
    });

    it("should throw for non-OFX content", async () => {
      const buffer = Buffer.from("<html><body>Not OFX</body></html>", "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: "Arquivo não está no formato OFX",
        statusCode: 400
      });
    });

    it("should throw for transaction missing TRNAMT", async () => {
      const content = buildOFXContent([
        "<STMTTRN>\n<DTPOSTED>20250701\n<FITID>001\n<MEMO>Test\n</STMTTRN>"
      ]);
      const buffer = Buffer.from(content, "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: expect.stringContaining("campos obrigatórios")
      });
    });

    it("should throw for transaction with invalid amount", async () => {
      const content = buildOFXContent([
        "<STMTTRN>\n<TRNAMT>abc\n<DTPOSTED>20250701\n<FITID>001\n<MEMO>Test\n</STMTTRN>"
      ]);
      const buffer = Buffer.from(content, "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: expect.stringContaining("valor de transação inválido")
      });
    });

    it("should throw for transaction missing FITID", async () => {
      const content = buildOFXContent([
        "<STMTTRN>\n<TRNAMT>100.00\n<DTPOSTED>20250701\n<MEMO>Test\n</STMTTRN>"
      ]);
      const buffer = Buffer.from(content, "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: expect.stringContaining("campos obrigatórios")
      });
    });

    it("should throw for transaction with short date", async () => {
      const content = buildOFXContent([
        "<STMTTRN>\n<TRNAMT>100.00\n<DTPOSTED>2025\n<FITID>001\n<MEMO>Test\n</STMTTRN>"
      ]);
      const buffer = Buffer.from(content, "utf-8");
      await expect(ParseOFXService(buffer)).rejects.toMatchObject({
        message: expect.stringContaining("data de transação inválida")
      });
    });
  });

  describe("File path input", () => {
    let tmpFile: string;

    afterEach(() => {
      if (tmpFile && fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    });

    it("should parse OFX from a file path", async () => {
      const txn = buildTransaction({
        amount: "750.00",
        date: "20250715",
        memo: "File test",
        fitId: "FILE001"
      });
      const content = buildOFXContent([txn]);
      tmpFile = path.join(os.tmpdir(), `test-${Date.now()}.ofx`);
      fs.writeFileSync(tmpFile, content, "utf-8");

      const result = await ParseOFXService(tmpFile);

      expect(result).toHaveLength(1);
      expect(result[0].value).toBe(750.0);
      expect(result[0].fitId).toBe("FILE001");
    });

    it("should throw for non-existent file path", async () => {
      await expect(
        ParseOFXService("/tmp/nonexistent-file-12345.ofx")
      ).rejects.toMatchObject({
        message: expect.stringContaining("não encontrado")
      });
    });

    it("should throw for empty file", async () => {
      tmpFile = path.join(os.tmpdir(), `test-empty-${Date.now()}.ofx`);
      fs.writeFileSync(tmpFile, "", "utf-8");

      await expect(ParseOFXService(tmpFile)).rejects.toMatchObject({
        message: expect.stringContaining("vazio")
      });
    });
  });
});
