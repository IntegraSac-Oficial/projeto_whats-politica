import AppError from "../../errors/AppError";
import Plan from "../../models/Plan";
import ShowPlanService from "./ShowPlanService";

interface PlanData {
  id: number | string;
  name?: string;
  users?: number;
  connections?: number;
  queues?: number;
  amount?: string;
  useWhatsapp?: boolean;
  useFacebook?: boolean;
  useInstagram?: boolean;
  useCampaigns?: boolean;
  useSchedules?: boolean;
  useInternalChat?: boolean;
  useExternalApi?: boolean;
  useKanban?: boolean;
  useOpenAi?: boolean;
  useIntegrations?: boolean;
  useApiDocs?: boolean;
  useAiTranscriber?: boolean;
  useTextCorrector?: boolean;
  useSales?: boolean;
  usePipeline?: boolean;
  isPublic?: boolean;
  diskQuota?: number;
}

const UpdatePlanService = async ({
  id,
  name,
  users,
  connections,
  queues,
  amount,
  useWhatsapp,
  useFacebook,
  useInstagram,
  useCampaigns,
  useSchedules,
  useInternalChat,
  useExternalApi,
  useKanban,
  useOpenAi,
  useIntegrations,
    useApiDocs,
    useAiTranscriber,
    useTextCorrector,
    useSales,
    usePipeline,
    isPublic,
    diskQuota
  }: PlanData): Promise<Plan> => {
  const plan = await ShowPlanService(id);

  if (!plan) {
    throw new AppError("ERR_NO_PLAN_FOUND", 404);
  }

  await plan.update({
    name,
    users,
    connections,
    queues,
    amount,
    useWhatsapp,
    useFacebook,
    useInstagram,
    useCampaigns,
    useSchedules,
    useInternalChat,
    useExternalApi,
    useKanban,
    useOpenAi,
    useIntegrations,
    useApiDocs,
    useAiTranscriber,
    useTextCorrector,
    useSales,
    usePipeline,
    isPublic,
    diskQuota
  });

  return plan;
};

export default UpdatePlanService;
