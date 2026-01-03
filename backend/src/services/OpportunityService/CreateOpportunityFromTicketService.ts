import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import OpportunityHistory from "../../models/OpportunityHistory";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Ticket from "../../models/Ticket";
import Contact from "../../models/Contact";
import User from "../../models/User";
import { Op } from "sequelize";
import { getIO } from "../../libs/socket";

interface Request {
  ticketId: number;
  companyId: number;
  userId: number;
  pipelineId?: number;
  title?: string;
  description?: string;
  value?: number;
  expectedCloseDate?: string;
  probabilityRate?: number;
  priority?: string;
  forceCreate?: boolean; // Forçar criação mesmo se existir outra oportunidade
}

interface Response {
  opportunity: Opportunity;
  isNew: boolean;
  existingInvalid?: boolean; // Se existe mas está em pipeline/stage inválido
}

const CreateOpportunityFromTicketService = async ({
  ticketId,
  companyId,
  userId,
  pipelineId,
  title,
  description,
  value,
  expectedCloseDate,
  probabilityRate,
  priority,
  forceCreate = false
}: Request): Promise<Response> => {
  // Validação básica
  const schema = Yup.object().shape({
    ticketId: Yup.number().required("ID do ticket é obrigatório"),
    companyId: Yup.number().required("ID da empresa é obrigatório"),
    userId: Yup.number().required("ID do usuário é obrigatório")
  });

  try {
    await schema.validate({ ticketId, companyId, userId });
  } catch (err) {
    throw new AppError(err.message);
  }

  // Buscar o ticket com o contato
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId },
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name", "number", "email"]
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "name"]
      }
    ]
  });

  if (!ticket) {
    throw new AppError("ERR_TICKET_NOT_FOUND", 404);
  }

  if (!ticket.contactId) {
    throw new AppError("ERR_TICKET_NO_CONTACT", 400);
  }

  // Verificar se já existe uma oportunidade para este ticket
  const existingOpportunity = await Opportunity.findOne({
    where: { ticketId, companyId },
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" },
      { model: Contact, as: "contact" }
    ]
  });

  if (existingOpportunity && !forceCreate) {
    // Verificar se a oportunidade existente está em um pipeline/stage válido
    const pipelineValid = existingOpportunity.pipeline && existingOpportunity.pipeline.status === true;
    const stageValid = existingOpportunity.stage && existingOpportunity.stage.status === true;
    
    if (!pipelineValid || !stageValid) {
      // A oportunidade existe mas está em estado inválido
      // Retornar informação para o frontend decidir o que fazer
      return { 
        opportunity: existingOpportunity, 
        isNew: false,
        existingInvalid: true
      };
    }
    
    return { opportunity: existingOpportunity, isNew: false };
  }

  // Se forceCreate, desvincular a oportunidade antiga do ticket (não deletar, apenas remover vínculo)
  if (existingOpportunity && forceCreate) {
    await existingOpportunity.update({ ticketId: null });
    
    // Registrar no histórico
    await OpportunityHistory.create({
      opportunityId: existingOpportunity.id,
      action: "unlinked_from_ticket",
      description: `Oportunidade desvinculada do Ticket #${ticketId} para criação de nova oportunidade`,
      details: {
        ticketId,
        unlinkedBy: userId
      },
      userId,
      companyId
    });
  }

  // Buscar o pipeline (se não fornecido, usar o primeiro ativo da empresa)
  let pipeline: Pipeline | null = null;

  if (pipelineId) {
    pipeline = await Pipeline.findOne({
      where: { id: pipelineId, companyId, status: true }
    });
  }

  if (!pipeline) {
    // Buscar qualquer pipeline ativo que não seja do tipo 'orders'
    pipeline = await Pipeline.findOne({
      where: {
        companyId,
        status: true,
        type: { [Op.ne]: "orders" }
      },
      order: [["isDefault", "DESC"], ["createdAt", "ASC"]]
    });
  }

  if (!pipeline) {
    throw new AppError("ERR_NO_PIPELINE_AVAILABLE", 400);
  }

  // Buscar o primeiro estágio do pipeline
  const firstStage = await PipelineStage.findOne({
    where: { pipelineId: pipeline.id, companyId, status: true },
    order: [["order", "ASC"]]
  });

  if (!firstStage) {
    throw new AppError("ERR_NO_STAGE_AVAILABLE", 400);
  }

  // Criar título padrão se não fornecido
  const opportunityTitle = title || `Oportunidade - ${ticket.contact?.name || `Ticket #${ticketId}`}`;

  // Criar a oportunidade
  const opportunity = await Opportunity.create({
    title: opportunityTitle,
    description: description || "",
    value: value || 0,
    expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
    probabilityRate: probabilityRate || 50,
    priority: priority || "medium",
    status: "open",
    source: "ticket",
    pipelineId: pipeline.id,
    stageId: firstStage.id,
    contactId: ticket.contactId,
    ticketId: ticket.id,
    userId: ticket.userId || userId,
    companyId
  });

  // Criar registro de histórico
  await OpportunityHistory.create({
    opportunityId: opportunity.id,
    action: "created_from_ticket",
    description: `Oportunidade criada a partir do Ticket #${ticketId}`,
    details: {
      ticketId,
      contactId: ticket.contactId,
      contactName: ticket.contact?.name,
      pipelineId: pipeline.id,
      pipelineName: pipeline.name,
      stageId: firstStage.id,
      stageName: firstStage.name,
      createdBy: userId
    },
    userId,
    companyId
  });

  // Recarregar a oportunidade com as relações
  const createdOpportunity = await Opportunity.findByPk(opportunity.id, {
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" },
      { model: Contact, as: "contact" },
      { model: Ticket, as: "ticket" },
      { model: User, as: "user" }
    ]
  });

  // Emitir evento via WebSocket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "create",
    opportunity: createdOpportunity,
    pipelineId: createdOpportunity.pipelineId
  });

  return { opportunity: createdOpportunity!, isNew: true };
};

export default CreateOpportunityFromTicketService;

