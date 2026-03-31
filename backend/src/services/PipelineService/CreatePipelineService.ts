import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Pipeline from "../../models/Pipeline";
import PipelineStage from "../../models/PipelineStage";
import Plan from "../../models/Plan";
import Company from "../../models/Company";
import { getIO } from "../../libs/socket";

interface Request {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  type?: string;
  isDefault?: boolean;
  companyId: number;
  initialStages?: Array<{
    name: string;
    description?: string;
    color?: string;
    isClosed?: boolean;
    isLost?: boolean;
    isWon?: boolean;
  }>;
}

const CreatePipelineService = async (data: Request): Promise<Pipeline> => {
  const {
    name,
    description = "",
    color = "#3F51B5",
    icon,
    type = "custom",
    isDefault = false,
    companyId,
    initialStages
  } = data;

  // Validação
  const schema = Yup.object().shape({
    name: Yup.string().required("ERR_PIPELINE_NAME_REQUIRED"),
    description: Yup.string(),
    color: Yup.string(),
    icon: Yup.string(),
    type: Yup.string().oneOf(["sales", "orders", "support", "custom", "political"]),
    isDefault: Yup.boolean(),
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED")
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  // Verificar se o plano permite pipeline
  const company = await Company.findByPk(companyId, {
    include: [{ model: Plan, as: "plan" }]
  });

  if (!company) {
    throw new AppError("ERR_NO_COMPANY_FOUND", 404);
  }

  const plan = (company as any).plan;
  if (!plan || !plan.usePipeline) {
    throw new AppError("ERR_PIPELINE_NOT_ALLOWED_IN_PLAN", 403);
  }

  // Verificar limite de pipelines
  if (plan.maxPipelines !== null) {
    const currentPipelineCount = await Pipeline.count({
      where: {
        companyId,
        status: true
      }
    });

    if (currentPipelineCount >= plan.maxPipelines) {
      throw new AppError("ERR_MAX_PIPELINES_REACHED", 403);
    }
  }

  // Se isDefault, desmarcar outros pipelines do mesmo tipo
  if (isDefault && type !== "custom") {
    await Pipeline.update(
      { isDefault: false },
      {
        where: {
          companyId,
          type,
          status: true
        }
      }
    );
  }

  // Criar pipeline
  const pipeline = await Pipeline.create({
    name,
    description,
    color,
    icon,
    type,
    isDefault,
    companyId,
    status: true
  });

  // Criar estágios
  let stagesToCreate: any[] = [];

  if (initialStages && initialStages.length > 0) {
    // Usar estágios fornecidos
    stagesToCreate = initialStages.map((stage, index) => ({
      name: stage.name,
      description: stage.description || "",
      color: stage.color || "#64B5F6",
      order: index,
      pipelineId: pipeline.id,
      companyId,
      status: true,
      isClosed: stage.isClosed || false,
      isLost: stage.isLost || false,
      isWon: stage.isWon || false
    }));
  } else {
    // Criar estágios padrão baseado no tipo
    stagesToCreate = getDefaultStagesForType(type, pipeline.id, companyId);
  }

  await PipelineStage.bulkCreate(stagesToCreate);

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-pipeline`, {
    action: "create",
    pipeline
  });

  // Recarregar com stages
  await pipeline.reload({
    include: [
      {
        model: PipelineStage,
        as: "stages",
        order: [["order", "ASC"]]
      }
    ]
  });

  return pipeline;
};

// Função auxiliar para criar estágios padrão por tipo
const getDefaultStagesForType = (
  type: string,
  pipelineId: number,
  companyId: number
): any[] => {
  const defaultStages: { [key: string]: any[] } = {
    sales: [
      { name: "Prospecção", color: "#64B5F6", order: 0 },
      { name: "Qualificação", color: "#81C784", order: 1 },
      { name: "Proposta", color: "#FFD54F", order: 2 },
      { name: "Negociação", color: "#FF8A65", order: 3 },
      { name: "Fechado Ganho", color: "#66BB6A", order: 4, isClosed: true, isWon: true },
      { name: "Fechado Perdido", color: "#E57373", order: 5, isClosed: true, isLost: true }
    ],
    orders: [
      { name: "Novo Pedido", color: "#64B5F6", order: 0, autoMoveOnOrderStatus: "pending" },
      { name: "Confirmado", color: "#81C784", order: 1, autoMoveOnOrderStatus: "confirmed" },
      { name: "Em Preparo", color: "#FFD54F", order: 2 },
      { name: "Enviado", color: "#FF8A65", order: 3 },
      { name: "Entregue", color: "#66BB6A", order: 4, isClosed: true, isWon: true },
      { name: "Cancelado", color: "#E57373", order: 5, isClosed: true, isLost: true, autoMoveOnOrderStatus: "cancelled" }
    ],
    support: [
      { name: "Novo", color: "#64B5F6", order: 0 },
      { name: "Em Análise", color: "#81C784", order: 1 },
      { name: "Aguardando", color: "#FFD54F", order: 2 },
      { name: "Resolvido", color: "#66BB6A", order: 3, isClosed: true, isWon: true },
      { name: "Fechado", color: "#E57373", order: 4, isClosed: true, isLost: true }
    ],
    custom: [
      { name: "Início", color: "#64B5F6", order: 0 },
      { name: "Em Andamento", color: "#FFD54F", order: 1 },
      { name: "Concluído", color: "#66BB6A", order: 2, isClosed: true, isWon: true }
    ],
    political: [
      { name: "Novo Contato", color: "#9e9e9e", order: 0 },
      { name: "Primeiro Contato", color: "#42a5f5", order: 1 },
      { name: "Em Relacionamento", color: "#1976d2", order: 2 },
      { name: "Engajado", color: "#ff9800", order: 3 },
      { name: "Apoiador", color: "#66bb6a", order: 4 },
      { name: "Liderança", color: "#4caf50", order: 5 },
      { name: "Fidelizado", color: "#9c27b0", order: 6 }
    ]
  };

  const stages = defaultStages[type] || defaultStages.custom;

  return stages.map(stage => ({
    ...stage,
    pipelineId,
    companyId,
    status: true,
    isClosed: stage.isClosed || false,
    isLost: stage.isLost || false,
    isWon: stage.isWon || false
  }));
};

export default CreatePipelineService;

