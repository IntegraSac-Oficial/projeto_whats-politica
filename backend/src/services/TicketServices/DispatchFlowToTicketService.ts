import AppError from "../../errors/AppError";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import FlowBuilder from "../../models/FlowBuilder";
import { getIO } from "../../libs/socket";
import logger from "../../utils/logger";
import CreateLogTicketService from "./CreateLogTicketService";
import ShowTicketService from "./ShowTicketService";
import FindOrCreateATicketTrakingService from "./FindOrCreateATicketTrakingService";
import moment from "moment";

interface Request {
  ticketId: number | string;
  flowId: number | string;
  companyId: number;
  userId?: number; // ID do usuário que está disparando o fluxo
}

interface Response {
  ticket: Ticket;
  flowBuilder: FlowBuilder;
  success: boolean;
}

/**
 * Service para disparar um fluxo em um ticket de atendimento
 * 
 * Este service:
 * 1. Valida o ticket e o fluxo
 * 2. Atualiza o ticket para status "pending" (aguardando)
 * 3. Remove o atendente do ticket
 * 4. Reseta flags que bloqueiam o fluxo
 * 5. Executa o fluxo selecionado
 */
const DispatchFlowToTicketService = async ({
  ticketId,
  flowId,
  companyId,
  userId
}: Request): Promise<Response> => {
  const io = getIO();

  // 1. Buscar e validar o ticket
  const ticket = await ShowTicketService(ticketId, companyId);
  
  if (!ticket) {
    throw new AppError("ERR_TICKET_NOT_FOUND", 404);
  }

  if (ticket.status === "closed") {
    throw new AppError("ERR_TICKET_ALREADY_CLOSED", 400);
  }

  // 2. Buscar e validar o fluxo
  const flowBuilder = await FlowBuilder.findOne({
    where: {
      id: flowId,
      companyId,
      active: true
    }
  });

  if (!flowBuilder) {
    throw new AppError("ERR_FLOW_NOT_FOUND_OR_INACTIVE", 404);
  }

  // 3. Buscar o contato
  const contact = await Contact.findByPk(ticket.contactId);
  
  if (!contact) {
    throw new AppError("ERR_CONTACT_NOT_FOUND", 404);
  }

  // 4. Registrar log de transferência para fluxo
  await CreateLogTicketService({
    userId: userId || ticket.userId,
    queueId: ticket.queueId,
    ticketId: ticket.id,
    type: "flowDispatch"
  });

  // 5. Atualizar tracking do ticket
  const ticketTraking = await FindOrCreateATicketTrakingService({
    ticketId: ticket.id,
    companyId,
    whatsappId: ticket.whatsappId,
    userId: null
  });

  await ticketTraking.update({
    startedAt: null,
    userId: null,
    queuedAt: moment().toDate()
  });

  // 6. Atualizar o ticket para status "pending" e remover atendente
  const oldStatus = ticket.status;
  const oldUserId = ticket.userId;

  await ticket.update({
    status: "pending",
    userId: null,
    flowStopped: false, // Garantir que o fluxo pode executar
    amountUsedBotQueues: 0 // Reset para permitir execução do bot
  });

  await ticket.reload();

  logger.info({
    ticketId: ticket.id,
    flowId: flowBuilder.id,
    flowName: flowBuilder.name,
    companyId,
    oldStatus,
    oldUserId,
    action: "flowDispatch"
  }, `[DispatchFlowToTicketService] Ticket ${ticket.id} preparado para fluxo ${flowBuilder.name}`);

  // 7. Emitir eventos de atualização via socket
  // Primeiro, emitir delete para remover da lista do atendente anterior
  if (oldStatus !== "pending" || oldUserId) {
    io.of(String(companyId))
      .emit(`company-${companyId}-ticket`, {
        action: "delete",
        ticketId: ticket.id
      });
  }

  // Depois, emitir update com o novo status
  io.of(String(companyId))
    .emit(`company-${companyId}-ticket`, {
      action: "update",
      ticket
    });

  // 8. Executar o fluxo
  try {
    const ExecuteFlowBuilderService = (await import("../FlowBuilderService/ExecuteFlowBuilderService")).default;
    const executor = new ExecuteFlowBuilderService();

    // Executar o fluxo de forma assíncrona (não aguardar conclusão)
    executor.execute({
      flowId: flowBuilder.id,
      ticketId: ticket.id,
      contactId: contact.id,
      message: "", // Mensagem vazia para iniciar o fluxo do início
      companyId
    }).then(() => {
      logger.info({
        ticketId: ticket.id,
        flowId: flowBuilder.id,
        success: true
      }, `[DispatchFlowToTicketService] Fluxo ${flowBuilder.name} iniciado com sucesso para ticket ${ticket.id}`);
    }).catch((error: any) => {
      logger.error({
        ticketId: ticket.id,
        flowId: flowBuilder.id,
        error: error?.message || String(error)
      }, `[DispatchFlowToTicketService] Erro ao executar fluxo ${flowBuilder.name} para ticket ${ticket.id}`);
    });

  } catch (error: any) {
    logger.error({
      ticketId: ticket.id,
      flowId: flowBuilder.id,
      error: error?.message || String(error)
    }, `[DispatchFlowToTicketService] Erro ao iniciar execução do fluxo`);
    
    throw new AppError("ERR_FLOW_EXECUTION_FAILED", 500);
  }

  return {
    ticket,
    flowBuilder,
    success: true
  };
};

export default DispatchFlowToTicketService;

