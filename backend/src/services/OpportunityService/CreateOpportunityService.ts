import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Contact from "../../models/Contact";
import User from "../../models/User";
import Ticket from "../../models/Ticket";
import Order from "../../models/Order";
import OpportunityHistory from "../../models/OpportunityHistory";
import { getIO } from "../../libs/socket";

interface Request {
  title: string;
  description?: string;
  value?: number;
  contactId: number;
  userId?: number;
  pipelineId: number;
  stageId: number;
  ticketId?: number;
  orderId?: number;
  status?: string;
  expectedCloseDate?: Date | string;
  lossReason?: string;
  probabilityRate?: number;
  priority?: string;
  source?: string;
  companyId: number;
  userActionId?: number; // ID do usuário que está criando (para histórico)
}

const CreateOpportunityService = async (data: Request): Promise<Opportunity> => {
  const {
    title,
    description = "",
    value = 0,
    contactId,
    userId,
    pipelineId,
    stageId,
    ticketId,
    orderId,
    status = "open",
    expectedCloseDate,
    lossReason,
    probabilityRate,
    priority = "medium",
    source,
    companyId,
    userActionId
  } = data;

  // Validação
  const schema = Yup.object().shape({
    title: Yup.string().required("ERR_OPPORTUNITY_TITLE_REQUIRED"),
    description: Yup.string().nullable(),
    value: Yup.number().min(0, "ERR_VALUE_MUST_BE_POSITIVE").nullable(),
    contactId: Yup.number().required("ERR_CONTACT_ID_REQUIRED"),
    userId: Yup.number().nullable(),
    pipelineId: Yup.number().required("ERR_PIPELINE_ID_REQUIRED"),
    stageId: Yup.number().required("ERR_STAGE_ID_REQUIRED"),
    ticketId: Yup.number().nullable(),
    orderId: Yup.number().nullable(),
    status: Yup.string().oneOf(["open", "won", "lost"]).nullable(),
    expectedCloseDate: Yup.date().nullable(),
    lossReason: Yup.string().nullable(),
    probabilityRate: Yup.number().min(0).max(100).nullable(),
    priority: Yup.string().oneOf(["low", "medium", "high", "urgent"]).nullable(),
    source: Yup.string().nullable(),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED")
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Validar pipeline
  const pipeline = await Pipeline.findOne({
    where: {
      id: pipelineId,
      companyId,
      status: true
    }
  });

  if (!pipeline) {
    throw new AppError("ERR_NO_PIPELINE_FOUND", 404);
  }

  // Validar estágio
  const stage = await PipelineStage.findOne({
    where: {
      id: stageId,
      pipelineId,
      companyId,
      status: true
    }
  });

  if (!stage) {
    throw new AppError("ERR_NO_STAGE_FOUND", 404);
  }

  // Validar contato
  const contact = await Contact.findOne({
    where: {
      id: contactId,
      companyId
    }
  });

  if (!contact) {
    throw new AppError("ERR_NO_CONTACT_FOUND", 404);
  }

  // Validar ticket se fornecido
  if (ticketId) {
    const ticket = await Ticket.findOne({
      where: {
        id: ticketId,
        companyId
      }
    });

    if (!ticket) {
      throw new AppError("ERR_NO_TICKET_FOUND", 404);
    }
  }

  // Validar order se fornecido
  if (orderId) {
    const order = await Order.findOne({
      where: {
        id: orderId,
        companyId
      }
    });

    if (!order) {
      throw new AppError("ERR_NO_ORDER_FOUND", 404);
    }
  }

  // Criar oportunidade
  const opportunity = await Opportunity.create({
    title,
    description,
    value,
    contactId,
    userId: userId || null,
    pipelineId,
    stageId,
    ticketId: ticketId || null,
    orderId: orderId || null,
    status,
    expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
    lossReason,
    probabilityRate,
    priority,
    source,
    companyId
  });

  // Registrar no histórico
  try {
    await OpportunityHistory.create({
      action: "create",
      description: `Oportunidade criada: ${title}`,
      details: {
        initialValues: {
          title,
          value,
          status,
          priority,
          source
        }
      },
      opportunityId: opportunity.id,
      userId: userActionId || null,
      companyId
    });
  } catch (historyError) {
    // Continuar mesmo com erro no histórico
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "create",
    opportunity,
    pipelineId: opportunity.pipelineId
  });

  // Recarregar com relacionamentos
  await opportunity.reload({
    include: [
      {
        model: Contact,
        as: "contact",
        attributes: ["id", "name", "number", "email"]
      },
      {
        model: User,
        as: "user",
        attributes: ["id", "name"],
        required: false
      },
      {
        model: PipelineStage,
        as: "stage",
        attributes: ["id", "name", "color"]
      },
      {
        model: Pipeline,
        as: "pipeline",
        attributes: ["id", "name", "color"]
      }
    ]
  });

  return opportunity;
};

export default CreateOpportunityService;

