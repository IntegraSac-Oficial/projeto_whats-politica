import { BaseTextCorrector } from "../BaseTextCorrector";

type TGroqTextCorrectorModels =
  | "llama-3.3-70b-versatile"
  | "llama3-70b-8192"
  | "gemma2-9b-it";

export function validateGroqTextCorrectorModels(
  model: string
): TGroqTextCorrectorModels | null {
  switch (model) {
    case "llama-3.3-70b-versatile":
      return "llama-3.3-70b-versatile";
    case "llama3-70b-8192":
      return "llama3-70b-8192";
    case "gemma2-9b-it":
      return "gemma2-9b-it";
    default:
      return null;
  }
}

export class GroqTextCorrector extends BaseTextCorrector<TGroqTextCorrectorModels> {
  constructor(apiKey: string) {
    super("https://api.groq.com/openai/v1", apiKey);
  }

  async correct(
    text: string,
    model: TGroqTextCorrectorModels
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

