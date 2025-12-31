import { BaseTextCorrector } from "../BaseTextCorrector";

type TGeminiTextCorrectorModels =
  | "gemini-2.5-flash"
  | "gemini-2.5-flash-lite"
  | "gemini-2.5-pro";

export function validateGeminiTextCorrectorModels(
  model: string
): TGeminiTextCorrectorModels | null {
  switch (model) {
    case "gemini-2.5-flash":
      return "gemini-2.5-flash";
    case "gemini-2.5-flash-lite":
      return "gemini-2.5-flash-lite";
    case "gemini-2.5-pro":
      return "gemini-2.5-pro";
    default:
      return null;
  }
}

export class GeminiTextCorrector extends BaseTextCorrector<TGeminiTextCorrectorModels> {
  constructor(apiKey: string) {
    super("https://generativelanguage.googleapis.com/v1beta", apiKey, {
      putAuthHeader: false
    });
  }

  async correct(
    text: string,
    model: TGeminiTextCorrectorModels
  ): Promise<string> {
    const response = await this.axiosInstance.post(
      `/models/${model}:generateContent`,
      {
        contents: [
          {
            parts: [
              {
                text: this.createPrompt(text)
              }
            ]
          }
        ]
      },
      {
        params: {
          key: this.apiKey
        }
      }
    );

    return response.data.candidates[0].content.parts[0].text;
  }
}

