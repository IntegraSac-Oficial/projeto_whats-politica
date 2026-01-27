import PiperTTSService from './PiperTTSService';
import OpenAITTSService from './OpenAITTSService';
import AzureTTSService from './AzureTTSService';
import logger from '../../utils/logger';
import { ITTSProvider, TTSConfig, TTSProviderType } from './types';

export class TTSServiceFactory {
  /**
   * Cria uma instância do provider TTS baseado na configuração
   * @param config Configuração do TTS
   * @returns Instância do provider TTS
   */
  static create(config: TTSConfig): ITTSProvider {
    logger.info(`[TTS Factory] Criando provider: ${config.provider}`);

    switch (config.provider) {
      case 'piper':
        return new PiperTTSService({ voice: config.voice });

      case 'openai':
        if (!config.apiKey) {
          throw new Error('OpenAI API Key não fornecida');
        }
        return new OpenAITTSService({
          apiKey: config.apiKey,
          voice: config.voice,
        });

      case 'azure':
        if (!config.apiKey || !config.azureRegion) {
          throw new Error('Azure API Key e Region não fornecidas');
        }
        return new AzureTTSService({
          apiKey: config.apiKey,
          azureRegion: config.azureRegion,
          voice: config.voice,
        });

      case 'disabled':
        throw new Error('TTS está desabilitado');

      default:
        throw new Error(`Provider TTS desconhecido: ${config.provider}`);
    }
  }

  /**
   * Testa se um provider está disponível e configurado corretamente
   * @param config Configuração do TTS
   * @returns true se disponível, false caso contrário
   */
  static async testProvider(config: TTSConfig): Promise<boolean> {
    try {
      const provider = this.create(config);
      const isAvailable = await provider.isAvailable();
      
      if (isAvailable) {
        logger.info(`[TTS Factory] Provider ${config.provider} está disponível`);
      } else {
        logger.warn(`[TTS Factory] Provider ${config.provider} não está disponível`);
      }
      
      return isAvailable;
    } catch (error: any) {
      logger.error(`[TTS Factory] Erro ao testar provider: ${error.message}`);
      return false;
    }
  }
}

// Exportar tipos para uso externo
export * from './types';
export { default as PiperTTSService } from './PiperTTSService';
export { default as OpenAITTSService } from './OpenAITTSService';
export { default as AzureTTSService } from './AzureTTSService';
