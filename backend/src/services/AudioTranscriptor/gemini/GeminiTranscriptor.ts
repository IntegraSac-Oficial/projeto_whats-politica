import fs from "fs";
import path from "path";
import axios from "axios";
import { BaseTranscriptor } from "../BaseTranscriptor";

type TGeminiWhisperModels =
  | "gemini-2.5-pro";

export function validateGeminiModels(
  model: string
): TGeminiWhisperModels | null {
  // Apenas o Gemini 2.5 Pro suporta transcrição de áudio
  // Flash e Flash-Lite não suportam entrada de áudio
  switch (model) {
    case "gemini-2.5-pro":
      return "gemini-2.5-pro";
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
    } catch (error: any) {
      console.error("[GeminiTranscriptor] Failed to load @google/generative-ai:", error?.message || error);
      // If package not installed, will throw error when transcribe is called
      this.genAI = null;
    }
  }

  getGenerativeModel(model: TGeminiWhisperModels): any {
    if (!this.genAI) {
      throw new Error(
        "@google/generative-ai package is required for Gemini transcription. " +
        "Please install it with: npm install @google/generative-ai"
      );
    }
    return this.genAI.getGenerativeModel({
      model
    });
  }

  /**
   * Detecta o mimeType do arquivo de áudio baseado na extensão
   * Gemini suporta: audio/mpeg, audio/mp3, audio/wav, audio/webm, audio/ogg
   */
  private detectAudioMimeType(audioPath: string): string {
    const ext = path.extname(audioPath).toLowerCase();
    
    // Mapeamento de extensões para mimeTypes suportados pelo Gemini
    const mimeTypeMap: Record<string, string> = {
      ".mp3": "audio/mpeg",
      ".mpeg": "audio/mpeg",
      ".mpga": "audio/mpeg",
      ".wav": "audio/wav",
      ".webm": "audio/webm",
      ".ogg": "audio/ogg",
      ".opus": "audio/ogg",
      ".m4a": "audio/mp4",
      ".flac": "audio/flac"
    };

    // Tenta detectar pelo mapeamento primeiro
    if (mimeTypeMap[ext]) {
      return mimeTypeMap[ext];
    }

    // Fallback: tenta detectar pelo conteúdo do arquivo usando file-type
    // Se não conseguir, usa o mapeamento padrão

    // Default para audio/mpeg se não conseguir detectar
    return "audio/mpeg";
  }

  createGenerativePart(audioPath: string, mimeType?: string): any {
    const detectedMimeType = mimeType || this.detectAudioMimeType(audioPath);
    
    return {
      inlineData: {
        data: Buffer.from(fs.readFileSync(audioPath)).toString("base64"),
        mimeType: detectedMimeType
      }
    };
  }

  async transcribe(
    audioPath: string,
    model: TGeminiWhisperModels
  ): Promise<string> {
    try {
      // Verifica se o arquivo existe
      if (!fs.existsSync(audioPath)) {
        throw new Error(`Audio file not found: ${audioPath}`);
      }

      // Detecta o mimeType correto do arquivo
      const mimeType = this.detectAudioMimeType(audioPath);

      // Verifica o tamanho do arquivo (Gemini tem limites)
      const fileStats = fs.statSync(audioPath);
      const fileSizeInMB = fileStats.size / (1024 * 1024);
      
      if (fileSizeInMB > 20) {
        throw new Error(`Audio file is too large: ${fileSizeInMB.toFixed(2)}MB. Gemini supports files up to 20MB.`);
      }

      // Prepara o áudio em base64
      const audioData = fs.readFileSync(audioPath);
      const audioBase64 = audioData.toString("base64");

      // Tenta usar a biblioteca @google/generative-ai se disponível
      if (this.genAI) {
        try {
          const aiModel = this.getGenerativeModel(model);
          const prompt = "Transcreva esse áudio na lingua em que ele está falado";
          const audioPart = this.createGenerativePart(audioPath, mimeType);

          const result = await aiModel.generateContent([
            prompt,
            audioPart
          ]);

          if (!result || !result.response || !result.response.text) {
            throw new Error("Gemini API returned an empty response");
          }

          return result.response.text();
        } catch (libraryError: any) {
          console.warn("[GeminiTranscriptor] Library method failed, trying axios:", libraryError?.message);
          // Fallback para axios se a biblioteca falhar
        }
      }

      // Fallback: Usa axios diretamente (mais confiável)
      const prompt = "Transcreva esse áudio na lingua em que ele está falado";
      
      const requestBody = {
        contents: [
          {
            parts: [
              {
                text: prompt
              },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: audioBase64
                }
              }
            ]
          }
        ]
      };

      // Retry automático para erros 429 (quota exceeded)
      let retries = 0;
      const maxRetries = 3;
      let lastError: any = null;

      while (retries < maxRetries) {
        try {
          const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            requestBody,
            {
              params: {
                key: this.apiKey
              },
              headers: {
                "Content-Type": "application/json"
              }
            }
          );

          if (!response || !response.data || !response.data.candidates || 
              !response.data.candidates[0] || !response.data.candidates[0].content ||
              !response.data.candidates[0].content.parts || 
              !response.data.candidates[0].content.parts[0] ||
              !response.data.candidates[0].content.parts[0].text) {
            throw new Error("Gemini API returned an empty or invalid response");
          }

          return response.data.candidates[0].content.parts[0].text;
        } catch (axiosError: any) {
          lastError = axiosError;
          
          // Se for erro 429 (quota exceeded), tenta extrair o tempo de retry
          if (axiosError?.response?.status === 429) {
            const errorData = axiosError?.response?.data?.error;
            const retryAfter = errorData?.details?.find(
              (d: any) => d["@type"] === "type.googleapis.com/google.rpc.RetryInfo"
            )?.retryDelay || "60"; // Default 60 segundos
            
            const retrySeconds = parseFloat(retryAfter) || 60;
            
            if (retries < maxRetries - 1) {
              console.warn(
                `[GeminiTranscriptor] Quota exceeded (429). Retrying in ${retrySeconds} seconds... (attempt ${retries + 1}/${maxRetries})`
              );
              await new Promise(resolve => setTimeout(resolve, retrySeconds * 1000));
              retries++;
              continue;
            } else {
              throw new Error(
                `Gemini API quota exceeded. The free tier has no quota remaining. ` +
                `Please upgrade your API key plan or wait for quota reset. ` +
                `Original error: ${errorData?.message || axiosError.message}`
              );
            }
          }
          
          // Se não for 429, lança o erro imediatamente
          throw axiosError;
        }
      }

      // Se chegou aqui, esgotou todas as tentativas
      throw lastError || new Error("Failed after all retry attempts");
    } catch (error: any) {
      const errorMessage = error?.message || "Unknown error";
      const errorCode = error?.code || error?.status || error?.statusCode || "N/A";
      const errorResponse = error?.response?.data || error?.response || null;
      
      // Tenta extrair mais detalhes do erro
      let errorDetails = "No details available";
      if (errorResponse) {
        try {
          errorDetails = JSON.stringify(errorResponse);
        } catch {
          errorDetails = String(errorResponse);
        }
      } else if (error?.response) {
        try {
          errorDetails = JSON.stringify(error.response);
        } catch {
          errorDetails = String(error.response);
        }
      }
      
      const fullErrorMessage = `Gemini transcription failed: ${errorMessage}. ` +
        `Model: ${model}, ` +
        `Audio: ${path.basename(audioPath)}, ` +
        `Code: ${errorCode}, ` +
        `Details: ${errorDetails}`;
      
      console.error("[GeminiTranscriptor] Error details:", {
        message: errorMessage,
        code: errorCode,
        model,
        audioPath: path.basename(audioPath),
        errorResponse,
        stack: error?.stack
      });
      
      throw new Error(fullErrorMessage);
    }
  }
}

