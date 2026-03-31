import PDFDocument from "pdfkit";
import { Op } from "sequelize";
import Donation from "../../models/Donation";
import Expense from "../../models/Expense";
import GetFinancialKPIsService from "./GetFinancialKPIsService";

interface Request {
  companyId: number | string;
  dataInicial: string;
  dataFinal: string;
  companyName?: string;
}

const formatCurrency = (value: number): string => {
  return `R$ ${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

const formatDate = (dateStr: string): string => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

const GenerateFinancialPDFService = async ({
  companyId,
  dataInicial,
  dataFinal,
  companyName
}: Request): Promise<Buffer> => {
  const kpis = await GetFinancialKPIsService({
    companyId,
    dataInicial,
    dataFinal
  });

  const dateFilter = {
    [Op.between]: [dataInicial, dataFinal] as [string, string]
  };

  const [donations, expenses] = await Promise.all([
    Donation.findAll({
      where: { companyId, date: dateFilter },
      order: [["date", "DESC"]],
      raw: true
    }),
    Expense.findAll({
      where: { companyId, date: dateFilter },
      order: [["date", "DESC"]],
      raw: true
    })
  ]);

  return new Promise<Buffer>((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: "A4" });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks as any)));
      doc.on("error", (err: Error) => reject(err));

      // ── Header ──
      doc
        .fontSize(20)
        .text("Fluxo de Caixa", { align: "center" });

      doc.moveDown(0.5);

      if (companyName) {
        doc.fontSize(12).text(companyName, { align: "center" });
      }

      doc
        .fontSize(10)
        .text(
          `Período: ${formatDate(dataInicial)} - ${formatDate(dataFinal)}`,
          { align: "center" }
        );

      const now = new Date();
      doc.text(
        `Gerado em: ${now.toLocaleDateString("pt-BR")} ${now.toLocaleTimeString("pt-BR")}`,
        { align: "center" }
      );

      doc.moveDown(1);

      // ── KPIs Section ──
      doc.fontSize(14).text("Indicadores Financeiros (KPIs)");
      doc.moveDown(0.3);

      doc.fontSize(10);
      doc.text(`Arrecadação Total: ${formatCurrency(kpis.totalDonations)}`);
      doc.text(`Despesas Pagas: ${formatCurrency(kpis.totalExpenses)}`);
      doc.text(`Saldo Líquido: ${formatCurrency(kpis.netBalance)}`);
      doc.text(`Promessas: ${formatCurrency(kpis.totalPromises)}`);

      doc.moveDown(1);

      // ── Donations Table ──
      doc.fontSize(14).text("Doações");
      doc.moveDown(0.3);

      const donationHeaders = ["Valor", "Status", "Data", "Método", "Doador"];
      const donationColWidths = [90, 80, 80, 100, 165];
      const tableStartX = doc.x;

      // Header row
      doc.fontSize(8).font("Helvetica-Bold");
      let xPos = tableStartX;
      donationHeaders.forEach((header, i) => {
        doc.text(header, xPos, doc.y, {
          width: donationColWidths[i],
          continued: i < donationHeaders.length - 1
        });
        xPos += donationColWidths[i];
      });
      doc.text("", tableStartX); // line break
      doc.moveDown(0.2);

      // Data rows
      doc.font("Helvetica").fontSize(8);
      if (donations.length === 0) {
        doc.text("Nenhuma doação encontrada no período.");
      } else {
        for (const donation of donations) {
          const row = [
            formatCurrency(Number(donation.value)),
            donation.status,
            formatDate(donation.date),
            donation.paymentMethod || "-",
            donation.donor || "-"
          ];
          xPos = tableStartX;
          row.forEach((cell, i) => {
            doc.text(cell, xPos, doc.y, {
              width: donationColWidths[i],
              continued: i < row.length - 1
            });
            xPos += donationColWidths[i];
          });
          doc.text("", tableStartX); // line break
        }
      }

      doc.moveDown(1);

      // ── Expenses Table ──
      doc.fontSize(14).font("Helvetica-Bold").text("Despesas");
      doc.moveDown(0.3);

      const expenseHeaders = [
        "Valor",
        "Status",
        "Data",
        "Categoria",
        "Fornecedor"
      ];
      const expenseColWidths = [90, 80, 80, 100, 165];

      doc.fontSize(8).font("Helvetica-Bold");
      xPos = tableStartX;
      expenseHeaders.forEach((header, i) => {
        doc.text(header, xPos, doc.y, {
          width: expenseColWidths[i],
          continued: i < expenseHeaders.length - 1
        });
        xPos += expenseColWidths[i];
      });
      doc.text("", tableStartX);
      doc.moveDown(0.2);

      doc.font("Helvetica").fontSize(8);
      if (expenses.length === 0) {
        doc.text("Nenhuma despesa encontrada no período.");
      } else {
        for (const expense of expenses) {
          const row = [
            formatCurrency(Number(expense.value)),
            expense.status,
            formatDate(expense.date),
            expense.category || "-",
            expense.supplier || "-"
          ];
          xPos = tableStartX;
          row.forEach((cell, i) => {
            doc.text(cell, xPos, doc.y, {
              width: expenseColWidths[i],
              continued: i < row.length - 1
            });
            xPos += expenseColWidths[i];
          });
          doc.text("", tableStartX);
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

export default GenerateFinancialPDFService;
