import fs from "fs";
import { BaseTranscriptor } from "../BaseTranscriptor";

type TOpenAiWhisperModels = "whisper-1";

export function validateOpenAiModels(
  model: string
): TOpenAiWhisperModels | null {
  switch (model) {
    case "whisper-1":
      return "whisper-1";
    default:
      return null;
  }
}

export class OpenAiTranscriptor extends BaseTranscriptor<TOpenAiWhisperModels> {
  constructor(apiKey: string) {
    super("https://api.openai.com/v1", apiKey);
  }

  async transcribe(
    audioPath: string,
    model: TOpenAiWhisperModels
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


