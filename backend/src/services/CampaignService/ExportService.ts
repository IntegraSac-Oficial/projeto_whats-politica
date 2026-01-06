import Campaign from "../../models/Campaign";
import CampaignShipping from "../../models/CampaignShipping";
import ContactListItem from "../../models/ContactListItem";
import ContactList from "../../models/ContactList";
import XLSX from "xlsx";
import { Response } from "express";
import logger from "../../utils/logger";
import moment from "moment";

interface ExportOptions {
  format: "csv" | "xlsx";
  includeMessage?: boolean;
  includeErrorDetails?: boolean;
}

/**
 * Exporta relatório de campanha em CSV ou Excel
 */
export async function exportCampaignReport(
  campaignId: number,
  companyId: number,
  options: ExportOptions = { format: "xlsx" }
): Promise<{ filename: string; buffer: Buffer; mimeType: string }> {
  try {
    // Buscar campanha
    const campaign = await Campaign.findByPk(campaignId, {
      include: [
        {
          model: ContactList,
          as: "contactList",
          attributes: ["id", "name"]
        }
      ]
    });

    if (!campaign) {
      throw new Error("Campanha não encontrada");
    }

    // Buscar todos os envios da campanha
    const shippings = await CampaignShipping.findAll({
      where: { campaignId },
      include: [
        {
          model: ContactListItem,
          as: "contact",
          attributes: ["id", "name", "number", "email"]
        }
      ],
      order: [["createdAt", "ASC"]]
    });

    // Preparar dados para exportação
    const rows = shippings.map(shipping => {
      const contact = shipping.contact || ({} as any);
      
      // Determinar status
      let status = "Pendente";
      if (shipping.deliveredAt) {
        status = "Enviado";
      } else if (shipping.error) {
        status = "Erro";
      } else if (shipping.confirmedAt) {
        status = "Confirmado";
      } else if (shipping.confirmationRequestedAt && !shipping.confirmedAt) {
        status = "Aguardando Confirmação";
      } else if (shipping.notConfirmedAt) {
        status = "Não Confirmado";
      }

      const row: any = {
        "Nome do Contato": contact.name || shipping.number || "N/A",
        "Número": shipping.number || contact.number || "N/A",
        "Email": contact.email || "N/A",
        "Status": status,
        "Data/Hora de Envio": shipping.deliveredAt
          ? moment(shipping.deliveredAt).format("DD/MM/YYYY HH:mm:ss")
          : "Não enviado",
        "Data/Hora de Confirmação": shipping.confirmedAt
          ? moment(shipping.confirmedAt).format("DD/MM/YYYY HH:mm:ss")
          : "",
        "Data/Hora Solicitação Confirmação": shipping.confirmationRequestedAt
          ? moment(shipping.confirmationRequestedAt).format("DD/MM/YYYY HH:mm:ss")
          : "",
        "Data/Hora Não Confirmado": shipping.notConfirmedAt
          ? moment(shipping.notConfirmedAt).format("DD/MM/YYYY HH:mm:ss")
          : ""
      };

      if (options.includeMessage) {
        row["Mensagem Enviada"] = shipping.message || "";
        row["Mensagem de Confirmação"] = shipping.confirmationMessage || "";
      }

      if (options.includeErrorDetails && shipping.error) {
        row["Erro"] = shipping.errorMessage || "Erro desconhecido";
      }

      return row;
    });

    // Se não há envios, criar linha vazia com informações da campanha
    if (rows.length === 0) {
      rows.push({
        "Nome do Contato": "Nenhum envio registrado",
        "Número": "",
        "Email": "",
        "Status": "Sem dados",
        "Data/Hora de Envio": "",
        "Data/Hora de Confirmação": "",
        "Data/Hora Solicitação Confirmação": "",
        "Data/Hora Não Confirmado": ""
      });
    }

    // Criar workbook
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Ajustar largura das colunas
    const columnWidths = [
      { wch: 25 }, // Nome
      { wch: 15 }, // Número
      { wch: 30 }, // Email
      { wch: 20 }, // Status
      { wch: 20 }, // Data Envio
      { wch: 20 }, // Data Confirmação
      { wch: 25 }, // Data Solicitação
      { wch: 20 }  // Data Não Confirmado
    ];

    if (options.includeMessage) {
      columnWidths.push({ wch: 50 }, { wch: 50 });
    }

    if (options.includeErrorDetails) {
      columnWidths.push({ wch: 50 });
    }

    worksheet["!cols"] = columnWidths;

    // Criar workbook
    const workbook = XLSX.utils.book_new();
    
    // Adicionar worksheet com nome da campanha (limitado a 31 caracteres)
    const sheetName = campaign.name.substring(0, 31) || "Campanha";
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    // Adicionar sheet de resumo
    const summaryData = [
      { "Campanha": campaign.name },
      { "Status": campaign.status },
      { "Total de Contatos": rows.length },
      {
        "Enviados": rows.filter(r => r.Status === "Enviado").length
      },
      {
        "Confirmados": rows.filter(r => r.Status === "Confirmado").length
      },
      {
        "Erros": rows.filter(r => r.Status === "Erro").length
      },
      {
        "Pendentes": rows.filter(r => r.Status === "Pendente").length
      },
      {
        "Aguardando Confirmação": rows.filter(
          r => r.Status === "Aguardando Confirmação"
        ).length
      },
      {
        "Não Confirmados": rows.filter(r => r.Status === "Não Confirmado")
          .length
      },
      {
        "Data de Criação": campaign.createdAt
          ? moment(campaign.createdAt).format("DD/MM/YYYY HH:mm:ss")
          : ""
      },
      {
        "Data Agendada": campaign.scheduledAt
          ? moment(campaign.scheduledAt).format("DD/MM/YYYY HH:mm:ss")
          : ""
      },
      {
        "Data de Conclusão": campaign.completedAt
          ? moment(campaign.completedAt).format("DD/MM/YYYY HH:mm:ss")
          : ""
      }
    ];

    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    summarySheet["!cols"] = [{ wch: 25 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Resumo");

    // Gerar buffer
    let buffer: Buffer;
    let filename: string;
    let mimeType: string;

    if (options.format === "csv") {
      // Para CSV, usar apenas a primeira sheet
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      buffer = Buffer.from(csv, "utf-8");
      filename = `campanha_${campaign.id}_${moment().format("YYYYMMDD_HHmmss")}.csv`;
      mimeType = "text/csv";
    } else {
      // Para Excel
      buffer = XLSX.write(workbook, {
        type: "buffer",
        bookType: "xlsx"
      });
      filename = `campanha_${campaign.id}_${moment().format("YYYYMMDD_HHmmss")}.xlsx`;
      mimeType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    }

    logger.info(
      `Relatório exportado: Campanha ${campaignId}, Formato: ${options.format}, Registros: ${rows.length}`
    );

    return { filename, buffer, mimeType };
  } catch (error) {
    logger.error(`Erro ao exportar relatório da campanha ${campaignId}: ${error.message}`);
    throw error;
  }
}

/**
 * Envia arquivo de exportação como resposta HTTP
 */
export function sendExportResponse(
  res: Response,
  filename: string,
  buffer: Buffer,
  mimeType: string
): void {
  res.setHeader("Content-Type", mimeType);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${encodeURIComponent(filename)}"`
  );
  res.setHeader("Content-Length", buffer.length.toString());
  res.send(buffer);
}

