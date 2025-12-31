import { IBaseTextCorrector } from "./BaseTextCorrector";
import {
  GeminiTextCorrector,
  validateGeminiTextCorrectorModels
} from "./gemini/GeminiTextCorrector";
import {
  GroqTextCorrector,
  validateGroqTextCorrectorModels
} from "./groq/GroqTextCorrector";
import {
  OpenAiTextCorrector,
  validateOpenAiTextCorrectorModels
} from "./openai/OpenAiTextCorrector";

export interface ITextCorrectorApiKeys {
  openai: string;
  groq: string;
  gemini: string;
}

export class TextCorrectorNotFoundError extends Error {
  constructor(model: string) {
    super(`Text corrector not found for model: ${model}`);
    this.message = `Text corrector not found for model: ${model}`;
  }
}

export class TextCorrectorFactory {
  static createFromModel(
    model: string,
    apiKeys: ITextCorrectorApiKeys
  ): IBaseTextCorrector {
    const openAiModel = validateOpenAiTextCorrectorModels(model);
    if (openAiModel) {
      return new OpenAiTextCorrector(apiKeys.openai);
    }

    const groqModel = validateGroqTextCorrectorModels(model);
    if (groqModel) {
      return new GroqTextCorrector(apiKeys.groq);
    }

    const geminiModel = validateGeminiTextCorrectorModels(model);
    if (geminiModel) {
      return new GeminiTextCorrector(apiKeys.gemini);
    }

    throw new TextCorrectorNotFoundError(model);
  }
}

