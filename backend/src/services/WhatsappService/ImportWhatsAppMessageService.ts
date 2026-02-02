import AppError from "../../errors/AppError";

import Whatsapp from "../../models/Whatsapp";

import { getIO } from "../../libs/socket";
import Ticket from "../../models/Ticket";
import { Op } from "sequelize";
import { add } from "date-fns";
import UpdateTicketService from "../TicketServices/UpdateTicketService";
import { getWbot } from "../../libs/wbot";
import { handleMessage } from "../WbotServices/wbotMessageListener";
import moment from "moment";
import { addLogs } from "../../helpers/addLogs";
import { dataMessages } from "../../libs/wbot";
import logger from "../../utils/logger";

const canceledImports = new Set();

export const cancelImportProcess = (whatsappId: number | string) => {
  canceledImports.add(whatsappId.toString());

  addLogs({
    fileName: `preparingImportMessagesWppId${whatsappId}.txt`,
    text: `
Processo de importação interrompido manualmente pelo usuário em ${moment().format(
      "DD/MM/YYYY HH:mm:ss"
    )}
    `
  });
};

export const closeTicketsImported = async whatsappId => {
  const tickets = await Ticket.findAll({
    where: {
      status: { [Op.in]: ["pending", "group"] },
      whatsappId,
      imported: { [Op.lt]: +add(new Date(), { hours: +5 }) }
    }
  });

  for (const ticket of tickets) {
    await new Promise(r => setTimeout(r, 330));
    await UpdateTicketService({
      ticketData: { status: "closed" },
      ticketId: ticket.id,
      companyId: ticket.companyId
    });
  }
  let whatsApp = await Whatsapp.findByPk(whatsappId);
  whatsApp.update({ statusImportMessages: null });
  const io = getIO();
  io.of(whatsApp.companyId.toString()).emit(
    `importMessages-${whatsApp.companyId}`,
    {
      action: "refresh"
    }
  );
};

function sortByMessageTimestamp(a, b) {
  return b.messageTimestamp - a.messageTimestamp;
}

function cleaner(array) {
  if (!Array.isArray(array) || array.length === 0) {
    return [];
  }

  const uniqueIds = new Set();
  const resultado = [];

  const sortedArray = [...array].sort(sortByMessageTimestamp);

  for (const objeto of sortedArray) {
    if (!objeto.key || !objeto.key.id) continue;

    const valorChave = objeto.key.id;
    if (!uniqueIds.has(valorChave)) {
      uniqueIds.add(valorChave);
      resultado.push(objeto);
    }
  }

  return resultado;
}

const ImportWhatsAppMessageService = async (whatsappId: number | string) => {
  let whatsApp = await Whatsapp.findByPk(whatsappId);
  const wbot = getWbot(whatsApp.id);

  try {
    canceledImports.delete(whatsappId.toString());

    const io = getIO();
    const messages = cleaner(dataMessages[whatsappId]);
    const qtd = messages.length;
    let i = 0;

    // Se não houver mensagens, limpar e finalizar
    if (qtd === 0) {
      addLogs({
        fileName: `processImportMessagesWppId${whatsappId}.txt`,
        text: `Importação iniciada mas nenhuma mensagem foi coletada. Limpando configurações.`
      });

      dataMessages[whatsappId] = [];
      await whatsApp.update({
        statusImportMessages: null,
        importOldMessages: null,
        importRecentMessages: null
      });

      io.of(whatsApp.companyId.toString()).emit(
        `importMessages-${whatsApp.companyId}`,
        {
          action: "refresh",
          whatsappId
        }
      );

      return "no_messages";
    }

    io.of(whatsApp.companyId.toString()).emit(
      `importMessages-${whatsApp.companyId}`,
      {
        action: "update",
        status: {
          this: 0,
          all: qtd,
          date: moment().format("DD/MM/YY HH:mm:ss")
        },
        whatsappId
      }
    );

    const batchSize = 5;
    const timeoutMs = parseInt(process.env.TIMEOUT_TO_IMPORT_MESSAGE) || 300;

    while (i < qtd) {
      if (canceledImports.has(whatsappId.toString())) {
        addLogs({
          fileName: `processImportMessagesWppId${whatsappId}.txt`,
          text: `
Processo de importação interrompido após processar ${i} de ${qtd} mensagens.
          `
        });

        dataMessages[whatsappId] = [];
        await whatsApp.update({
          statusImportMessages: null,
          importOldMessages: null,
          importRecentMessages: null
        });

        io.of(whatsApp.companyId.toString()).emit(
          `importMessages-${whatsApp.companyId}`,
          {
            action: "refresh",
            whatsappId
          }
        );

        return "canceled";
      }

      const currentBatch = messages.slice(i, i + batchSize);
      const batchPromises = currentBatch.map(async (msg, index) => {
        try {
          await handleMessage(msg, wbot, whatsApp.companyId, true);

          if (index === 0) {
            addLogs({
              fileName: `processImportMessagesWppId${whatsappId}.txt`,
              text: `
Processando lote de mensagens ${i + 1} a ${Math.min(
                i + batchSize,
                qtd
              )} de ${qtd}
              `
            });
          }

          return msg;
        } catch (error) {
          logger.error(`[ImportWhatsAppMessageService] Erro ao processar mensagem ${i + index + 1}:`, error);
          return null;
        }
      });

      const processedMessages = await Promise.all(batchPromises);

      const lastValidMsg = processedMessages.filter(m => m !== null).pop();
      if (lastValidMsg) {
        const timestampMsg = Math.floor(
          lastValidMsg.messageTimestamp["low"] * 1000
        );
        io.of(whatsApp.companyId.toString()).emit(
          `importMessages-${whatsApp.companyId}`,
          {
            action: "update",
            status: {
              this: i + currentBatch.length,
              all: qtd,
              date: moment(timestampMsg).format("DD/MM/YY HH:mm:ss")
            },
            whatsappId
          }
        );
      }

      i += batchSize;

      await new Promise(r => setTimeout(r, timeoutMs));
    }

    dataMessages[whatsappId] = [];
    if (whatsApp.closedTicketsPostImported) {
      await closeTicketsImported(whatsappId);
    }
    await whatsApp.update({
      statusImportMessages: whatsApp.closedTicketsPostImported
        ? null
        : "renderButtonCloseTickets",
      importOldMessages: null,
      importRecentMessages: null
    });
    io.of(whatsApp.companyId.toString()).emit(
      `importMessages-${whatsApp.companyId}`,
      {
        action: "refresh",
        whatsappId
      }
    );
  } catch (error) {
    throw new AppError("ERR_NOT_MESSAGE_TO_IMPORT", 403);
  }
  return "whatsapps";
};

export default ImportWhatsAppMessageService;
