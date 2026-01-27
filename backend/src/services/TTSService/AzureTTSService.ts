import {
  SpeechConfig,
  SpeechSynthesizer,
  AudioConfig
} from 'microsoft-cognitiveservices-speech-sdk';
import * as fs from 'fs/promises';
import * as path from 'path';
import logger from '../../utils/logger';
import { ITTSProvider, TTSOptions } from './types';

export default class AzureTTSService implements ITTSProvider {
  private subscriptionKey: string;
  private serviceRegion: string;
  private voice: string;

  constructor(config: { apiKey: string; azureRegion: string; voice?: string }) {
    if (!config.apiKey || !config.azureRegion) {
      throw new Error('Azure API Key e Region são obrigatórias');
    }

    this.subscriptionKey = config.apiKey;
    this.serviceRegion = config.azureRegion;
    // Vozes PT-BR: pt-BR-FabioNeural, pt-BR-FranciscaNeural, pt-BR-AntonioNeural
    this.voice = config.voice || 'pt-BR-FabioNeural';
  }

  async isAvailable(): Promise<boolean> {
    return !!(this.subscriptionKey && this.serviceRegion);
  }

  async textToSpeech(text: string, options?: TTSOptions): Promise<Buffer> {
    const tempDir = path.join(__dirname, '../../../tmp');
    const timestamp = Date.now();
    const outputFile = path.join(tempDir, `tts_${timestamp}.wav`);

    return new Promise(async (resolve, reject) => {
      try {
        if (!text || text.trim().length === 0) {
          throw new Error('Texto vazio');
        }

        await fs.mkdir(tempDir, { recursive: true });

        const speechConfig = SpeechConfig.fromSubscription(
          this.subscriptionKey,
          this.serviceRegion
        );
        speechConfig.speechSynthesisVoiceName = this.voice;

        const audioConfig = AudioConfig.fromAudioFileOutput(outputFile);
        const synthesizer = new SpeechSynthesizer(speechConfig, audioConfig);

        logger.info(`[Azure TTS] Gerando áudio: ${text.substring(0, 50)}...`);

        synthesizer.speakTextAsync(
          text,
          async (result) => {
            try {
              if (result) {
                const audioBuffer = await fs.readFile(outputFile);
                await fs.unlink(outputFile).catch(() => {});
                
                logger.info(`[Azure TTS] Áudio gerado com sucesso (${audioBuffer.length} bytes)`);
                synthesizer.close();
                resolve(audioBuffer);
              } else {
                synthesizer.close();
                reject(new Error('Nenhum resultado do Azure TTS'));
              }
            } catch (error: any) {
              synthesizer.close();
              reject(error);
            }
          },
          (error) => {
            logger.error(`[Azure TTS] Erro: ${error}`);
            synthesizer.close();
            
            // Limpar arquivo em caso de erro
            fs.unlink(outputFile).catch(() => {});
            
            // Tratamento de erros específicos do Azure
            if (error.includes('401')) {
              reject(new Error('Azure API Key inválida'));
            } else if (error.includes('429')) {
              reject(new Error('Limite de requisições Azure excedido'));
            } else {
              reject(new Error(`Falha ao gerar áudio com Azure: ${error}`));
            }
          }
        );
      } catch (error: any) {
        logger.error(`[Azure TTS] Erro: ${error.message}`);
        
        // Limpar arquivo em caso de erro
        await fs.unlink(outputFile).catch(() => {});
        
        reject(error);
      }
    });
  }
}
