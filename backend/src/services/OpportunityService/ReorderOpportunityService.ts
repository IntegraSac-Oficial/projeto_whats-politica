import AppError from "../../errors/AppError";
import Opportunity from "../../models/Opportunity";
import { getIO } from "../../libs/socket";

interface Request {
  opportunityId: number | string;
  newPosition: number;
  stageId: number | string;
  companyId: number | string;
  clientUpdatedAt?: string; // Timestamp from client for concurrency check
}

const ReorderOpportunityService = async (data: Request): Promise<void> => {
  const { opportunityId, newPosition, stageId, companyId, clientUpdatedAt } = data;

  const opportunity = await Opportunity.findOne({
    where: { id: opportunityId, companyId }
  });

  if (!opportunity) {
    throw new AppError("ERR_NO_OPPORTUNITY_FOUND", 404);
  }

  // Concurrency check: if client sent updatedAt, compare with current value
  if (clientUpdatedAt) {
    const clientTime = new Date(clientUpdatedAt).getTime();
    const serverTime = new Date(opportunity.updatedAt).getTime();
    if (clientTime < serverTime) {
      throw new AppError("ERR_OPPORTUNITY_CONFLICT", 409);
    }
  }

  if (opportunity.stageId !== Number(stageId)) {
    throw new AppError("ERR_OPPORTUNITY_STAGE_MISMATCH", 400);
  }

  // Get all opportunities in this stage ordered by current position
  const stageOpportunities = await Opportunity.findAll({
    where: { stageId, companyId },
    order: [["position", "ASC"], ["updatedAt", "DESC"]]
  });

  // Remove the dragged opportunity from the list
  const filtered = stageOpportunities.filter(o => o.id !== Number(opportunityId));

  // Insert at the new position
  const clampedPosition = Math.max(0, Math.min(newPosition, filtered.length));
  filtered.splice(clampedPosition, 0, opportunity);

  // Bulk update positions
  const updates = filtered.map((opp, index) =>
    Opportunity.update({ position: index }, { where: { id: opp.id } })
  );

  await Promise.all(updates);

  // Emit socket event so other clients stay in sync
  const io = getIO();
  io.of(String(companyId)).emit(`company-${companyId}-opportunity`, {
    action: "reorder",
    stageId: Number(stageId),
    pipelineId: opportunity.pipelineId
  });
};

export default ReorderOpportunityService;
