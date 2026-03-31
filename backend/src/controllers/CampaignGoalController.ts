import { Request, Response } from "express";
import ShowCampaignGoalService from "../services/CampaignGoalService/ShowCampaignGoalService";
import CreateOrUpdateCampaignGoalService from "../services/CampaignGoalService/CreateOrUpdateCampaignGoalService";

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;

  const record = await ShowCampaignGoalService({
    companyId
  });

  return res.status(200).json(record);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body;

  const record = await CreateOrUpdateCampaignGoalService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const { companyId } = req.user;
  const data = req.body;

  const record = await CreateOrUpdateCampaignGoalService({
    ...data,
    companyId
  });

  return res.status(200).json(record);
};
