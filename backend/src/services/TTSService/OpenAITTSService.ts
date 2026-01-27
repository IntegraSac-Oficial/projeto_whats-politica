import OpenAI from 'openai';
import logger from '../../utils/logger';
import { ITTSProvider, TTSOptions } from './types';

export default class OpenAITTSService implements ITTSProvider {
  private client: OpenAI;
  private voice: string;

  constructor(config: { apiKey: string; voice?: string }) {
    if (!config.apiKey) {
      throw new Error('OpenAI API Key é obrigatória');
    }

    this.client = new OpenAI({ apiKey: config.apiKey });
    // Vozes disponíveis: alloy, echo, fable, onyx, nova, shimmer
    this.voice = config.voice || 'alloy';
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Testar se API key é válida fazendo uma chamada simples
      await this.client.models.list();
      return true;
    } catch (error: any) {
      logger.warn(`[OpenAI TTS] API key inválida ou serviço indisponível: ${error.message}`);
      return false;
    }
  }

  async textToSpeech(text: string, options?: TTSOptions): Promise<Buffer> {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error('Texto vazio');
      }

      logger.info(`[OpenAI TTS] Gerando áudio: ${text.substring(0, 50)}...`);

      const response = await this.client.audio.speech.create({
        model: 'tts-1', // ou 'tts-1-hd' para qualidade superior (2x mais caro)
        voice: this.voice as any,
        input: text,
        response_format: (options?.format || 'mp3') as any,
        speed: options?.speed || 1.0,
      });

      const buffer = Buffer.from(await response.arrayBuffer());
      
      logger.info(`[OpenAI TTS] Áudio gerado com sucesso (${buffer.length} bytes)`);
      return buffer;
    } catch (error: any) {
      logger.error(`[OpenAI TTS] Erro: ${error.message}`);
      
      // Tratamento de erros específicos da OpenAI
      if (error.status === 401) {
        throw new Error('OpenAI API Key inválida');
      } else if (error.status === 429) {
        throw new Error('Limite de requisições OpenAI excedido');
      } else if (error.status === 500) {
        throw new Error('Erro interno da OpenAI');
      }
      
      throw new Error(`Falha ao gerar áudio com OpenAI: ${error.message}`);
    }
  }
}
