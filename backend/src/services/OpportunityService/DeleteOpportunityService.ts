import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import OpportunityHistory from "../../models/OpportunityHistory";
import { getIO } from "../../libs/socket";

interface Request {
  opportunityId: number | string;
  companyId: number | string;
  userId?: number; // ID do usuário que está deletando (para histórico)
}

const DeleteOpportunityService = async (data: Request): Promise<void> => {
  const { opportunityId, companyId, userId } = data;

  // Buscar oportunidade
  const opportunity = await Opportunity.findOne({
    where: {
      id: opportunityId,
      companyId
    }
  });

  if (!opportunity) {
    throw new AppError("ERR_NO_OPPORTUNITY_FOUND", 404);
  }

  // Guardar pipelineId antes de deletar para emitir no evento
  const pipelineId = opportunity.pipelineId;

  // Registrar no histórico antes de deletar
  try {
    await OpportunityHistory.create({
      action: "delete",
      description: `Oportunidade "${opportunity.title}" deletada`,
      details: {
        deletedOpportunity: {
          id: opportunity.id,
          title: opportunity.title,
          value: opportunity.value,
          status: opportunity.status
        }
      },
      opportunityId: opportunity.id,
      userId: userId || null,
      companyId
    });
  } catch (historyError) {
    console.error("Erro ao registrar histórico:", historyError);
  }

  // Deletar oportunidade
  await opportunity.destroy();

  // Emitir evento socket
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "delete",
    opportunityId,
    pipelineId
  });
};

export default DeleteOpportunityService;

