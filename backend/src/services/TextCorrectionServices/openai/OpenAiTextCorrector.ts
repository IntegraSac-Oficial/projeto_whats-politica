import { BaseTextCorrector } from "../BaseTextCorrector";

type TOpenAiTextCorrectorModels = "gpt-4o-mini" | "gpt-4o" | "gpt-3.5-turbo";

export function validateOpenAiTextCorrectorModels(
  model: string
): TOpenAiTextCorrectorModels | null {
  switch (model) {
    case "gpt-4o-mini":
      return "gpt-4o-mini";
    case "gpt-4o":
      return "gpt-4o";
    case "gpt-3.5-turbo":
      return "gpt-3.5-turbo";
    default:
      return null;
  }
}

export class OpenAiTextCorrector extends BaseTextCorrector<TOpenAiTextCorrectorModels> {
  constructor(apiKey: string) {
    super("https://api.openai.com/v1", apiKey);
  }

  async correct(
    text: string,
    model: TOpenAiTextCorrectorModels
  ): Promise<string> {
    const response = await this.axiosInstance.post("/chat/completions", {
      model,
      messages: [
        {
          role: "user",
          content: this.createPrompt(text)
        }
      ]
    });

    return response.data.choices[0].message.content;
  }
}

