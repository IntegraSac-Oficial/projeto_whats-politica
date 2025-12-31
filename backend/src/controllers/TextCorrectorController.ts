import { Request, Response } from "express";
import { ITranscriptorApiKeys } from "../services/AudioTranscriptor/AudioTranscriptorFactory";
import FindCompanySettingsService from "../services/CompaniesSettings/FindCompanySettingsService";
import CryptoService from "../services/CryptoServices/CryptoService";
import {
  TextCorrectorFactory,
  TextCorrectorNotFoundError
} from "../services/TextCorrectionServices/TextCorrectorFactory";
import ValidateTextCorrectorOnCompanyPlanService from "../services/TextCorrectionServices/ValidateTextCorrectorOnCompanyPlanService";
import logger from "../utils/logger";

interface ICorrectReqBody {
  text: string;
}

export const correct = async ({
  companyId,
  text
}: {
  companyId: number;
  text: string;
}) => {
  const isTextCorrectorEnabledOnPlan =
    await ValidateTextCorrectorOnCompanyPlanService({
      companyId
    });

  if (!isTextCorrectorEnabledOnPlan) {
    throw new Error("Text corrector is disabled for company");
  }

  const companiesSettings = await FindCompanySettingsService({ companyId });
  const isTextCorrectorEnabled =
    companiesSettings.useTextCorrector === "enabled";

  if (!isTextCorrectorEnabled) {
    logger.error(`Text corrector is disabled for company ${companyId}`);
    throw new Error(`Text corrector is disabled for company ${companyId}`);
  }

  if (!text) {
    throw new Error("Text not found");
  }

  const textCorrectorModel = companiesSettings.textCorrectorModel;

  const apiKeys: ITranscriptorApiKeys = {
    openai: companiesSettings.textCorrectorOpenAiApiKey || "",
    groq: companiesSettings.textCorrectorGroqApiKey || "",
    gemini: companiesSettings.textCorrectorGeminiApiKey || ""
  };

  const cryptoService = new CryptoService();

  Object.keys(apiKeys).forEach(key => {
    if (apiKeys[key as keyof ITranscriptorApiKeys]) {
      apiKeys[key as keyof ITranscriptorApiKeys] = cryptoService.decrypt(
        apiKeys[key as keyof ITranscriptorApiKeys]
      );
    }
  });

  try {
    const textCorrector = TextCorrectorFactory.createFromModel(
      textCorrectorModel,
      apiKeys
    );

    const correctedText = await textCorrector.correct(text, textCorrectorModel);

    return correctedText.trim();
  } catch (err) {
    if (err instanceof TextCorrectorNotFoundError) {
      logger.error(`Text corrector not found for model: ${textCorrectorModel}`);
    } else {
      logger.error(`Unknown error on text corrector: ${JSON.stringify(err)}`);
    }

    throw err;
  }
};

export const correctRoute = async (req: Request, res: Response) => {
  const { companyId } = req.user;
  const { text } = req.body as ICorrectReqBody;

  try {
    const correctedText = await correct({ companyId, text });

    return res.json({ text: correctedText });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || error });
  }
};

