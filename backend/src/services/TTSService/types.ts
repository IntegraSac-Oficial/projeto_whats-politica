/**
 * Tipos e interfaces para o serviço de Text-to-Speech (TTS)
 */

export type TTSProviderType = 'piper' | 'openai' | 'azure' | 'disabled';

export interface TTSOptions {
  voice?: string;
  format?: 'mp3' | 'wav' | 'ogg';
  speed?: number;           // Velocidade da fala (0.5 = 2x mais rápido, 2.0 = 2x mais lento)
  pitch?: number;
  // Opções específicas do Piper
  expressiveness?: number;  // Variação na entonação (0.0-1.0, padrão 0.667)
  sentenceSilence?: number; // Pausa entre frases em segundos (0-2)
}

export interface TTSConfig {
  provider: TTSProviderType;
  apiKey?: string;
  voice?: string;
  azureRegion?: string;
  format?: 'mp3' | 'wav' | 'ogg';
}

export interface ITTSProvider {
  /**
   * Converte texto em áudio
   * @param text Texto a ser convertido
   * @param options Opções de geração de áudio
   * @returns Buffer contendo o áudio gerado
   */
  textToSpeech(text: string, options?: TTSOptions): Promise<Buffer>;

  /**
   * Verifica se o provider está disponível e configurado corretamente
   * @returns true se disponível, false caso contrário
   */
  isAvailable(): Promise<boolean>;
}
