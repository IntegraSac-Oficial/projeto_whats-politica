import { IBaseTranscriptor } from "./BaseTranscriptor";
import {
  GeminiTranscriptor,
  validateGeminiModels
} from "./gemini/GeminiTranscriptor";
import { GroqTranscriptor, validateGroqModels } from "./groq/GroqTranscriptor";
import {
  OpenAiTranscriptor,
  validateOpenAiModels
} from "./openai/OpenAiTranscriptor";

export interface ITranscriptorApiKeys {
  openai: string;
  groq: string;
  gemini: string;
}

class AudioTranscriptorFactoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AudioTranscriptorFactoryError";
  }
}

export class TranscriptorNotFoundError extends AudioTranscriptorFactoryError {
  constructor(model: string) {
    super(`Transcriptor not found for model: ${model}`);
  }
}

export class AudioTranscriptorFactory {
  static createFromModel(
    model: string,
    apiKeys: ITranscriptorApiKeys
  ): IBaseTranscriptor {
    const openAiModel = validateOpenAiModels(model);
    if (openAiModel) {
      return new OpenAiTranscriptor(apiKeys.openai);
    }

    const groqModel = validateGroqModels(model);
    if (groqModel) {
      return new GroqTranscriptor(apiKeys.groq);
    }

    const geminiModel = validateGeminiModels(model);
    if (geminiModel) {
      return new GeminiTranscriptor(apiKeys.gemini);
    }

    throw new TranscriptorNotFoundError(model);
  }
}


