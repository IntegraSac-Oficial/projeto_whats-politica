import { Request, Response } from "express";
import {
  AudioTranscriptorFactory,
  ITranscriptorApiKeys,
  TranscriptorNotFoundError
} from "../services/AudioTranscriptor/AudioTranscriptorFactory";
import FindCompanySettingsService from "../services/CompaniesSettings/FindCompanySettingsService";
import CryptoService from "../services/CryptoServices/CryptoService";
import ShowMessageService from "../services/MessageServices/ShowMessageService";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import SendTranscribeAudioMessageService from "../services/TranscriberServices/SendTranscribeAudioMessageService";
import TranscribeAudioMessageService from "../services/TranscriberServices/TranscribeAudioMessageService";
import ValidateTranscriberOnCompanyPlanService from "../services/TranscriberServices/ValidateTranscriberOnCompanyPlanService";
import logger from "../utils/logger";

interface IBaseTranscribeReqBody {
  messageId: number;
}

interface ITranscribeFromMeReqBody extends IBaseTranscribeReqBody {
  privateMode: boolean;
}

export const transcribe = async ({
  companyId,
  messageId
}: {
  companyId: number;
  messageId: number;
}) => {
  const isTranscriberEnabledOnPlan =
    await ValidateTranscriberOnCompanyPlanService({
      companyId
    });

  if (!isTranscriberEnabledOnPlan) {
    throw new Error("Transcriber is disabled for company");
  }

  const companiesSettings = await FindCompanySettingsService({ companyId });
  const isTranscribeEnabled = companiesSettings.useAiTranscriber === "enabled";

  if (!isTranscribeEnabled) {
    logger.error(`Transcribe is disabled for company ${companyId}`);
    throw new Error(`Transcribe is disabled for company ${companyId}`);
  }

  const message = await ShowMessageService(String(messageId));
  const ticket = await ShowTicketService(message.ticketId, companyId);

  if (!message) {
    throw new Error("Message not found");
  }

  const isGroupTicket = ticket.isGroup;

  const transcriptionModel = isGroupTicket
    ? companiesSettings.aiTranscriptionModelOnGroupTickets
    : companiesSettings.aiTranscriptionModelOnNormalTickets;

  const transcriptionMessageIsPrivate = isGroupTicket
    ? companiesSettings.aiTranscriptionPrivateModeOnGroupTickets === "enabled"
    : companiesSettings.aiTranscriptionPrivateModeOnNormalTickets === "enabled";

  const apiKeys: ITranscriptorApiKeys = {
    openai: companiesSettings.aiTranscriberOpenAiApiKey || "",
    groq: companiesSettings.aiTranscriberGroqApiKey || "",
    gemini: companiesSettings.aiTranscriberGeminiApiKey || ""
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
    const transcriptor = AudioTranscriptorFactory.createFromModel(
      transcriptionModel,
      apiKeys
    );

    const transcription = await TranscribeAudioMessageService({
      messageId,
      transcriptor,
      transcriptorModel: transcriptionModel
    });

    await SendTranscribeAudioMessageService({
      ticket,
      isPrivate: transcriptionMessageIsPrivate,
      message,
      transcription
    });

    return transcription;
  } catch (err: any) {
    if (err instanceof TranscriptorNotFoundError) {
      logger.error(`Transcriptor not found for model: ${transcriptionModel}`);
    } else {
      const errorMessage = err?.message || "Unknown error";
      const errorStack = err?.stack || "No stack trace";
      const errorResponse = err?.response?.data || err?.response || null;
      const errorDetails = {
        message: errorMessage,
        model: transcriptionModel,
        companyId,
        messageId,
        response: errorResponse,
        stack: errorStack
      };
      logger.error(`Error on transcriber: ${errorMessage}`, errorDetails);
    }

    throw err;
  }
};

export const transcribeRoute = async (req: Request, res: Response) => {
  const { companyId } = req.user;
  const { messageId } = req.body as IBaseTranscribeReqBody;

  try {
    const transcription = await transcribe({ companyId, messageId });

    return res.json({ transcription });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || error });
  }
};

export const transcribeFromMe = async ({
  companyId,
  messageId,
  privateMode
}: {
  companyId: number;
  messageId: number;
  privateMode: boolean;
}) => {
  const isTranscriberEnabledOnPlan =
    await ValidateTranscriberOnCompanyPlanService({
      companyId
    });

  if (!isTranscriberEnabledOnPlan) {
    throw new Error("Transcriber is disabled for company");
  }

  const companiesSettings = await FindCompanySettingsService({ companyId });
  const isTranscribeEnabled = companiesSettings.useAiTranscriber === "enabled";

  if (!isTranscribeEnabled) {
    logger.error(`Transcribe is disabled for company ${companyId}`);
    throw new Error(`Transcribe is disabled for company ${companyId}`);
  }

  const message = await ShowMessageService(String(messageId));
  const ticket = await ShowTicketService(message.ticketId, companyId);

  if (!message) {
    throw new Error("Message not found");
  }

  const isGroupTicket = ticket.isGroup;

  const transcriptionModel = isGroupTicket
    ? companiesSettings.aiTranscriptionModelOnGroupTickets
    : companiesSettings.aiTranscriptionModelOnNormalTickets;

  const apiKeys: ITranscriptorApiKeys = {
    openai: companiesSettings.aiTranscriberOpenAiApiKey || "",
    groq: companiesSettings.aiTranscriberGroqApiKey || "",
    gemini: companiesSettings.aiTranscriberGeminiApiKey || ""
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
    const transcriptor = AudioTranscriptorFactory.createFromModel(
      transcriptionModel,
      apiKeys
    );

    const transcription = await TranscribeAudioMessageService({
      messageId,
      transcriptor,
      transcriptorModel: transcriptionModel
    });

    await SendTranscribeAudioMessageService({
      ticket,
      isPrivate: privateMode,
      message,
      transcription
    });

    return transcription;
  } catch (err: any) {
    if (err instanceof TranscriptorNotFoundError) {
      logger.error(`Transcriptor not found for model: ${transcriptionModel}`);
    } else {
      const errorMessage = err?.message || "Unknown error";
      const errorStack = err?.stack || "No stack trace";
      const errorResponse = err?.response?.data || err?.response || null;
      const errorDetails = {
        message: errorMessage,
        model: transcriptionModel,
        companyId,
        messageId,
        response: errorResponse,
        stack: errorStack
      };
      logger.error(`Error on transcriber: ${errorMessage}`, errorDetails);
    }

    throw err;
  }
};

export const transcribeFromMeRoute = async (req: Request, res: Response) => {
  const { companyId } = req.user;
  const { messageId, privateMode } = req.body as ITranscribeFromMeReqBody;

  try {
    const transcription = await transcribeFromMe({
      companyId,
      messageId,
      privateMode
    });

    return res.json({ transcription });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || error });
  }
};


