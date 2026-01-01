import AppError from "../../errors/AppError";
import PipelineStage from "../../models/PipelineStage";

interface Request {
  stageId: number | string;
  companyId: number | string;
}

const ShowPipelineStageService = async (
  data: Request
): Promise<PipelineStage> => {
  const { stageId, companyId } = data;

  const stage = await PipelineStage.findOne({
    where: {
      id: stageId,
      companyId,
      status: true
    }
  });

  if (!stage) {
    throw new AppError("ERR_NO_STAGE_FOUND", 404);
  }

  return stage;
};

export default ShowPipelineStageService;

