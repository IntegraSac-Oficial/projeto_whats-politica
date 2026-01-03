import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import OpportunityProduct from "../../models/OpportunityProduct";
import OpportunityHistory from "../../models/OpportunityHistory";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Product from "../../models/Product";
import Contact from "../../models/Contact";
import Ticket from "../../models/Ticket";
import User from "../../models/User";
import { Op } from "sequelize";
import { getIO } from "../../libs/socket";

interface Request {
  contactId: number;
  ticketId: number;
  productId: number;
  companyId: number;
  userId?: number;
}

const CreateOpportunityFromCatalogService = async ({
  contactId,
  ticketId,
  productId,
  companyId,
  userId
}: Request): Promise<Opportunity> => {
  // Validação
  const schema = Yup.object().shape({
    contactId: Yup.number().required("ID do contato é obrigatório"),
    ticketId: Yup.number().required("ID do ticket é obrigatório"),
    productId: Yup.number().required("ID do produto é obrigatório"),
    companyId: Yup.number().required("ID da empresa é obrigatório")
  });

  try {
    await schema.validate({ contactId, ticketId, productId, companyId });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Buscar produto
  const product = await Product.findOne({
    where: { id: productId, companyId }
  });

  if (!product) {
    throw new AppError("ERR_PRODUCT_NOT_FOUND", 404);
  }

  // Buscar contato
  const contact = await Contact.findOne({
    where: { id: contactId, companyId }
  });

  if (!contact) {
    throw new AppError("ERR_CONTACT_NOT_FOUND", 404);
  }

  // Buscar ticket
  const ticket = await Ticket.findOne({
    where: { id: ticketId, companyId },
    include: [{ model: User, as: "user" }]
  });

  if (!ticket) {
    throw new AppError("ERR_TICKET_NOT_FOUND", 404);
  }

  // Buscar pipeline de leads
  const leadsPipeline = await Pipeline.findOne({
    where: {
      companyId,
      type: "leads",
      status: true
    }
  });

  if (!leadsPipeline) {
    // Não criar oportunidade se não houver pipeline de leads
    throw new AppError("ERR_LEADS_PIPELINE_NOT_FOUND", 404);
  }

  // Buscar primeiro estágio do pipeline de leads
  const firstStage = await PipelineStage.findOne({
    where: {
      pipelineId: leadsPipeline.id,
      companyId,
      status: true
    },
    order: [["order", "ASC"]]
  });

  if (!firstStage) {
    throw new AppError("ERR_NO_STAGE_AVAILABLE", 400);
  }

  // Verificar se já existe oportunidade aberta para este contato no pipeline de leads
  const existingOpportunity = await Opportunity.findOne({
    where: {
      contactId,
      pipelineId: leadsPipeline.id,
      status: "open",
      companyId
    },
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" }
    ]
  });

  if (existingOpportunity) {
    // Verificar se o produto já está vinculado a esta oportunidade
    const existingProduct = await OpportunityProduct.findOne({
      where: {
        opportunityId: existingOpportunity.id,
        productId
      }
    });

    if (!existingProduct) {
      // Adicionar produto à oportunidade existente
      await OpportunityProduct.create({
        opportunityId: existingOpportunity.id,
        productId: product.id,
        quantity: 1,
        unitPrice: Number(product.price),
        sentAt: new Date()
      });

      // Atualizar valor total da oportunidade
      const totalProducts = await OpportunityProduct.sum("unitPrice", {
        where: { opportunityId: existingOpportunity.id }
      });

      await existingOpportunity.update({
        value: totalProducts || 0
      });

      // Registrar no histórico
      await OpportunityHistory.create({
        opportunityId: existingOpportunity.id,
        action: "product_added",
        description: `Produto "${product.name}" adicionado à oportunidade`,
        details: {
          productId: product.id,
          productName: product.name,
          productPrice: product.price,
          addedBy: userId || ticket.userId
        },
        userId: userId || ticket.userId || null,
        companyId
      });

      // Recarregar oportunidade
      await existingOpportunity.reload({
        include: [
          { model: Pipeline, as: "pipeline" },
          { model: PipelineStage, as: "stage" },
          { model: Contact, as: "contact" },
          { model: OpportunityProduct, as: "products" }
        ]
      });

      // Emitir evento via WebSocket
      const io = getIO();
      io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
        action: "update",
        opportunity: existingOpportunity,
        pipelineId: existingOpportunity.pipelineId
      });

      return existingOpportunity;
    }

    // Produto já está vinculado, retornar oportunidade existente
    return existingOpportunity;
  }

  // Criar nova oportunidade
  const opportunity = await Opportunity.create({
    title: `Lead - ${contact.name}`,
    description: `Oportunidade criada a partir do envio de produto do catálogo`,
    contactId: contact.id,
    ticketId: ticket.id,
    pipelineId: leadsPipeline.id,
    stageId: firstStage.id,
    value: Number(product.price),
    source: "catalog",
    status: "open",
    priority: "medium",
    probabilityRate: 30,
    userId: ticket.userId || userId || null,
    companyId
  });

  // Vincular produto
  await OpportunityProduct.create({
    opportunityId: opportunity.id,
    productId: product.id,
    quantity: 1,
    unitPrice: Number(product.price),
    sentAt: new Date()
  });

  // Criar registro de histórico
  await OpportunityHistory.create({
    opportunityId: opportunity.id,
    action: "created_from_catalog",
    description: `Oportunidade criada a partir do envio do produto "${product.name}"`,
    details: {
      productId: product.id,
      productName: product.name,
      productPrice: product.price,
      ticketId: ticket.id,
      contactId: contact.id,
      contactName: contact.name,
      pipelineId: leadsPipeline.id,
      pipelineName: leadsPipeline.name,
      stageId: firstStage.id,
      stageName: firstStage.name,
      createdBy: userId || ticket.userId
    },
    userId: userId || ticket.userId || null,
    companyId
  });

  // Recarregar oportunidade com relações
  const createdOpportunity = await Opportunity.findByPk(opportunity.id, {
    include: [
      { model: Pipeline, as: "pipeline" },
      { model: PipelineStage, as: "stage" },
      { model: Contact, as: "contact" },
      { model: Ticket, as: "ticket" },
      { model: User, as: "user" },
      { model: OpportunityProduct, as: "products" }
    ]
  });

  // Emitir evento via WebSocket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "create",
    opportunity: createdOpportunity,
    pipelineId: createdOpportunity.pipelineId
  });

  return createdOpportunity!;
};

export default CreateOpportunityFromCatalogService;

