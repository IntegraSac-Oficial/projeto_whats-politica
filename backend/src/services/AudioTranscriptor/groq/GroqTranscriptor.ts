import fs from "fs";
import { BaseTranscriptor } from "../BaseTranscriptor";

type TGroqWhisperModels =
  | "whisper-large-v3"
  | "whisper-large-v3-turbo"
  | "distil-whisper-large-v3-en";

export function validateGroqModels(model: string): TGroqWhisperModels | null {
  switch (model) {
    case "whisper-large-v3":
      return "whisper-large-v3";
    case "whisper-large-v3-turbo":
      return "whisper-large-v3-turbo";
    case "distil-whisper-large-v3-en":
      return "distil-whisper-large-v3-en";
    default:
      return null;
  }
}

export class GroqTranscriptor extends BaseTranscriptor<TGroqWhisperModels> {
  constructor(apiKey: string) {
    super("https://api.groq.com/openai/v1", apiKey);
  }

  async transcribe(
    audioPath: string,
    model: TGroqWhisperModels
  ): Promise<string> {
    const FormData = require("form-data");
    const form = new FormData();
    form.append("file", fs.createReadStream(audioPath));
    form.append("model", model);

    const response = await this.axiosInstance.post<{ text: string }>(
      "/audio/transcriptions",
      form,
      {
        headers: form.getHeaders()
      }
    );

    return response.data.text;
  }
}


