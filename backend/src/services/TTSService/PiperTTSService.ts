import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import logger from '../../utils/logger';
import { ITTSProvider, TTSOptions } from './types';

const execAsync = promisify(exec);

// Constantes de configuração
const MAX_TEXT_LENGTH = 5000; // Limite de caracteres para evitar áudios muito longos
const MIN_TIMEOUT_MS = 30000; // Timeout mínimo de 30 segundos
const MS_PER_CHAR = 50; // ~50ms por caractere para calcular timeout
const MAX_RETRIES = 2; // Número máximo de tentativas em caso de falha

// Valores padrão para parâmetros do Piper
const DEFAULT_LENGTH_SCALE = 1.0;    // Velocidade normal
const DEFAULT_NOISE_SCALE = 0.667;   // Expressividade padrão
const DEFAULT_NOISE_W_SCALE = 0.8;   // Cadência padrão
const DEFAULT_SENTENCE_SILENCE = 0;  // Sem pausa extra entre frases

export default class PiperTTSService implements ITTSProvider {
  private modelsDir: string;
  private voice: string;

  constructor(config: { voice?: string }) {
    this.modelsDir = process.env.PIPER_MODELS_DIR || '/backend/piper-models';
    this.voice = config.voice || 'pt_BR-faber-medium';
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Tentar executar piper --help para verificar se está instalado
      // O piper não tem --version, mas --help funciona
      await execAsync('piper --help', { timeout: 5000 });
      logger.info('[Piper TTS] Piper está disponível');
      return true;
    } catch (error: any) {
      // Se o erro contém "usage: piper", significa que o piper está instalado
      // mas apenas não gostou dos argumentos
      if (error.message && error.message.includes('usage: piper')) {
        logger.info('[Piper TTS] Piper está disponível');
        return true;
      }
      
      // Se falhar, tentar via python -m piper
      try {
        await execAsync('python -m piper --help', { timeout: 5000 });
        logger.info('[Piper TTS] Piper está disponível via Python');
        return true;
      } catch (error2: any) {
        if (error2.message && error2.message.includes('usage: piper')) {
          logger.info('[Piper TTS] Piper está disponível via Python');
          return true;
        }
        logger.warn('[Piper TTS] Piper não está instalado ou não está no PATH');
        logger.warn(`[Piper TTS] Erro: ${error.message}`);
        return false;
      }
    }
  }

  async textToSpeech(text: string, options?: TTSOptions): Promise<Buffer> {
    // Validar e truncar texto se necessário
    let processedText = text.trim();
    if (processedText.length > MAX_TEXT_LENGTH) {
      logger.warn(`[Piper TTS] Texto muito longo (${processedText.length} chars), truncando para ${MAX_TEXT_LENGTH}`);
      processedText = processedText.substring(0, MAX_TEXT_LENGTH) + '...';
    }

    if (!processedText) {
      throw new Error('Texto vazio não pode ser convertido em áudio');
    }

    // Calcular timeout dinâmico baseado no tamanho do texto
    const dynamicTimeout = Math.max(MIN_TIMEOUT_MS, processedText.length * MS_PER_CHAR);
    logger.debug(`[Piper TTS] Timeout calculado: ${dynamicTimeout}ms para ${processedText.length} caracteres`);

    // Tentar com retry
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        return await this.generateAudio(processedText, options, dynamicTimeout);
      } catch (error: any) {
        lastError = error;
        logger.warn(`[Piper TTS] Tentativa ${attempt}/${MAX_RETRIES} falhou: ${error.message}`);
        
        if (attempt < MAX_RETRIES) {
          // Aguardar um pouco antes de tentar novamente
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    throw lastError || new Error('Falha ao gerar áudio após múltiplas tentativas');
  }

  private async generateAudio(text: string, options?: TTSOptions, timeout: number = MIN_TIMEOUT_MS): Promise<Buffer> {
    const tempDir = path.join(__dirname, '../../../tmp');
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(7);
    const outputFile = path.join(tempDir, `tts_${timestamp}_${randomSuffix}.wav`);
    const textFile = path.join(tempDir, `tts_${timestamp}_${randomSuffix}.txt`);

    try {
      // Criar diretório tmp se não existir
      await fs.mkdir(tempDir, { recursive: true });

      // Criar arquivo temporário com o texto
      await fs.writeFile(textFile, text, 'utf-8');

      // Caminho do modelo
      const modelPath = path.join(this.modelsDir, `${this.voice}.onnx`);

      // Verificar se modelo existe
      try {
        await fs.access(modelPath);
      } catch {
        throw new Error(`Modelo não encontrado: ${modelPath}. Verifique se PIPER_MODELS_DIR está configurado corretamente.`);
      }

      // Construir parâmetros do Piper
      const piperParams = this.buildPiperParams(options);

      // Executar Piper usando --input_file (mais compatível entre sistemas)
      const command = `piper --model "${modelPath}" --output_file "${outputFile}" --input_file "${textFile}"${piperParams}`;
      
      logger.info(`[Piper TTS] Gerando áudio: ${text.substring(0, 50)}...`);
      logger.debug(`[Piper TTS] Comando: ${command}`);
      
      await execAsync(command, { timeout });

      // Verificar se arquivo foi criado
      try {
        await fs.access(outputFile);
      } catch {
        throw new Error('Arquivo de áudio não foi gerado pelo Piper');
      }

      // Ler arquivo gerado
      const audioBuffer = await fs.readFile(outputFile);

      if (audioBuffer.length < 100) {
        throw new Error('Arquivo de áudio gerado está vazio ou corrompido');
      }

      // Converter para MP3 se necessário e se ffmpeg estiver disponível
      const format = options?.format || 'mp3';
      if (format === 'mp3') {
        // Verificar se ffmpeg está disponível
        const ffmpegAvailable = await this.isFfmpegAvailable();
        
        if (ffmpegAvailable) {
          const mp3File = outputFile.replace('.wav', '.mp3');
          await this.convertToMp3(outputFile, mp3File);
          const mp3Buffer = await fs.readFile(mp3File);
          
          // Limpar arquivos temporários
          await this.cleanupFiles([outputFile, mp3File, textFile]);
          
          logger.info(`[Piper TTS] Áudio MP3 gerado com sucesso (${mp3Buffer.length} bytes)`);
          return mp3Buffer;
        } else {
          logger.warn('[Piper TTS] ffmpeg não disponível, retornando WAV ao invés de MP3');
        }
      }

      // Limpar arquivos temporários e retornar WAV
      await this.cleanupFiles([outputFile, textFile]);
      
      logger.info(`[Piper TTS] Áudio WAV gerado com sucesso (${audioBuffer.length} bytes)`);
      return audioBuffer;

    } catch (error: any) {
      logger.error(`[Piper TTS] Erro: ${error.message}`);
      
      // Limpar arquivos em caso de erro
      await this.cleanupFiles([
        outputFile,
        outputFile.replace('.wav', '.mp3'),
        textFile
      ]);
      
      throw new Error(`Falha ao gerar áudio com Piper: ${error.message}`);
    }
  }

  /**
   * Constrói os parâmetros adicionais do Piper baseado nas opções
   * @param options Opções de TTS
   * @returns String com parâmetros do Piper
   */
  private buildPiperParams(options?: TTSOptions): string {
    const params: string[] = [];

    // Velocidade (length_scale): < 1.0 = mais rápido, > 1.0 = mais lento
    // Convertemos speed para length_scale (speed 1.5 = length_scale 0.67, speed 0.75 = length_scale 1.33)
    if (options?.speed !== undefined && options.speed !== 1.0) {
      // speed é multiplicador de velocidade, length_scale é inverso
      const lengthScale = 1.0 / options.speed;
      // Limitar entre 0.5 e 2.0 para evitar valores extremos
      const clampedScale = Math.max(0.5, Math.min(2.0, lengthScale));
      params.push(`--length_scale ${clampedScale.toFixed(2)}`);
      logger.debug(`[Piper TTS] Velocidade: ${options.speed}x (length_scale: ${clampedScale.toFixed(2)})`);
    }

    // Expressividade (noise_scale): controla variação na entonação
    if (options?.expressiveness !== undefined) {
      // Limitar entre 0.0 e 1.0
      const noiseScale = Math.max(0.0, Math.min(1.0, options.expressiveness));
      params.push(`--noise_scale ${noiseScale.toFixed(3)}`);
      logger.debug(`[Piper TTS] Expressividade: ${noiseScale.toFixed(3)}`);
    }

    // Pausa entre frases (sentence_silence): em segundos
    if (options?.sentenceSilence !== undefined && options.sentenceSilence > 0) {
      // Limitar entre 0 e 3 segundos
      const silence = Math.max(0, Math.min(3, options.sentenceSilence));
      params.push(`--sentence_silence ${silence.toFixed(2)}`);
      logger.debug(`[Piper TTS] Pausa entre frases: ${silence.toFixed(2)}s`);
    }

    return params.length > 0 ? ' ' + params.join(' ') : '';
  }

  private async cleanupFiles(files: string[]): Promise<void> {
    for (const file of files) {
      try {
        await fs.unlink(file);
      } catch {
        // Ignorar erros de limpeza (arquivo pode não existir)
      }
    }
  }

  private async isFfmpegAvailable(): Promise<boolean> {
    try {
      await execAsync('ffmpeg -version', { timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  private async convertToMp3(inputFile: string, outputFile: string): Promise<void> {
    try {
      // Usar aspas para suportar caminhos com espaços
      const command = `ffmpeg -i "${inputFile}" -codec:a libmp3lame -qscale:a 2 -y "${outputFile}"`;
      await execAsync(command, { timeout: 60000 }); // 60s para conversão
    } catch (error: any) {
      logger.error(`[Piper TTS] Erro ao converter para MP3: ${error.message}`);
      throw new Error(`Falha na conversão para MP3: ${error.message}`);
    }
  }
}
