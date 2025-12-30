import fs from "fs";
import { BaseTranscriptor } from "../BaseTranscriptor";

type TGeminiWhisperModels =
  | "gemini-2.0-flash"
  | "gemini-2.0-flash-lite"
  | "gemini-2.0-pro-exp-02-05"
  | "gemini-1.5-pro"
  | "gemini-1.5-flash"
  | "gemini-1.5-flash-8b";

export function validateGeminiModels(
  model: string
): TGeminiWhisperModels | null {
  switch (model) {
    case "gemini-2.0-flash":
      return "gemini-2.0-flash";
    case "gemini-2.0-flash-lite":
      return "gemini-2.0-flash-lite";
    case "gemini-2.0-pro-exp-02-05":
      return "gemini-2.0-pro-exp-02-05";
    case "gemini-1.5-pro":
      return "gemini-1.5-pro";
    case "gemini-1.5-flash":
      return "gemini-1.5-flash";
    case "gemini-1.5-flash-8b":
      return "gemini-1.5-flash-8b";
    default:
      return null;
  }
}

export class GeminiTranscriptor extends BaseTranscriptor<TGeminiWhisperModels> {
  private genAI: any;

  constructor(apiKey: string) {
    super("https://generativelanguage.googleapis.com/v1beta", apiKey);
    
    // Try to load @google/generative-ai if available
    try {
      const { GoogleGenerativeAI } = require("@google/generative-ai");
      this.genAI = new GoogleGenerativeAI(apiKey);
    } catch (error) {
      // If package not installed, will throw error when transcribe is called
      this.genAI = null;
    }
  }

  getGenerativeModel(model: TGeminiWhisperModels): any {
    if (!this.genAI) {
      throw new Error(
        "@google/generative-ai package is required for Gemini transcription. Install it with: npm install @google/generative-ai"
      );
    }
    return this.genAI.getGenerativeModel({
      model
    });
  }

  createGenerativePart(audioPath: string, mimeType: string): any {
    return {
      inlineData: {
        data: Buffer.from(fs.readFileSync(audioPath)).toString("base64"),
        mimeType
      }
    };
  }

  async transcribe(
    audioPath: string,
    model: TGeminiWhisperModels
  ): Promise<string> {
    const aiModel = this.getGenerativeModel(model);

    const prompt = "Transcreva esse áudio na lingua em que ele está falado";
    const result = await aiModel.generateContent([
      prompt,
      this.createGenerativePart(audioPath, "audio/mp3")
    ]);

    return result.response.text();
  }
}

