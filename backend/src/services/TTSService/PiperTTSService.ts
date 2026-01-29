import { exec, spawn } from 'child_process';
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

  /**
   * Sanitiza o texto removendo emojis e caracteres Unicode problemáticos
   * que o eSpeak (usado pelo Piper para fonemas) não consegue processar
   */
  private sanitizeTextForTTS(text: string): string {
    // Remove emojis e símbolos Unicode problemáticos
    // Ranges cobertos:
    // - Emoticons (1F600-1F64F)
    // - Misc Symbols and Pictographs (1F300-1F5FF)
    // - Transport and Map Symbols (1F680-1F6FF)
    // - Flags (1F1E0-1F1FF)
    // - Misc symbols (2600-26FF)
    // - Dingbats (2700-27BF)
    // - Supplemental Symbols (1F900-1F9FF)
    // - Symbols and Pictographs Extended-A (1FA00-1FA6F)
    // - Chess Symbols (1FA70-1FAFF)
    // - Variation Selectors (FE00-FE0F)
    // - Surrogates (D800-DFFF) - caracteres que causam o erro específico
    const emojiRegex = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{FE00}-\u{FE0F}\u{D800}-\u{DFFF}]/gu;
    
    let sanitized = text.replace(emojiRegex, '');
    
    // Remove caracteres de controle e outros problemáticos
    // eslint-disable-next-line no-control-regex
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    
    // Remove surrogates órfãos (que podem causar UnicodeEncodeError)
    // Estes são caracteres que fazem parte de pares surrogate mas estão sozinhos
    sanitized = sanitized.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '');
    sanitized = sanitized.replace(/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
    
    // Normaliza espaços múltiplos
    sanitized = sanitized.replace(/\s+/g, ' ').trim();
    
    return sanitized;
  }

  async textToSpeech(text: string, options?: TTSOptions): Promise<Buffer> {
    // Sanitizar texto removendo emojis e caracteres problemáticos
    let processedText = this.sanitizeTextForTTS(text);
    
    // Validar e truncar texto se necessário
    if (processedText.length > MAX_TEXT_LENGTH) {
      logger.warn(`[Piper TTS] Texto muito longo (${processedText.length} chars), truncando para ${MAX_TEXT_LENGTH}`);
      processedText = processedText.substring(0, MAX_TEXT_LENGTH) + '...';
    }

    if (!processedText) {
      logger.warn(`[Piper TTS] Texto ficou vazio após sanitização. Texto original: "${text.substring(0, 100)}..."`);
      throw new Error('Texto vazio não pode ser convertido em áudio (após remover emojis)');
    }
    
    logger.debug(`[Piper TTS] Texto sanitizado: "${processedText.substring(0, 100)}..." (${processedText.length} chars)`);
    
    if (text.length !== processedText.length) {
      logger.info(`[Piper TTS] Removidos ${text.length - processedText.length} caracteres problemáticos do texto`);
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

    try {
      // Criar diretório tmp se não existir
      await fs.mkdir(tempDir, { recursive: true });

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

      logger.info(`[Piper TTS] Gerando áudio: ${text.substring(0, 50)}...`);

      // Usar spawn com pipe para stdin (mais confiável que --input_file)
      const audioBuffer = await this.runPiperWithPipe(text, modelPath, outputFile, piperParams, timeout);

      if (audioBuffer.length < 100) {
        throw new Error('Arquivo de áudio gerado está vazio ou corrompido');
      }

      // Converter para MP3 se necessário e se ffmpeg estiver disponível
      const format = options?.format || 'mp3';
      if (format === 'mp3') {
        const ffmpegAvailable = await this.isFfmpegAvailable();
        
        if (ffmpegAvailable) {
          const mp3File = outputFile.replace('.wav', '.mp3');
          await this.convertToMp3(outputFile, mp3File);
          const mp3Buffer = await fs.readFile(mp3File);
          
          await this.cleanupFiles([outputFile, mp3File]);
          
          logger.info(`[Piper TTS] Áudio MP3 gerado com sucesso (${mp3Buffer.length} bytes)`);
          return mp3Buffer;
        } else {
          logger.warn('[Piper TTS] ffmpeg não disponível, retornando WAV ao invés de MP3');
        }
      }

      // Limpar arquivo temporário e retornar WAV
      await this.cleanupFiles([outputFile]);
      
      logger.info(`[Piper TTS] Áudio WAV gerado com sucesso (${audioBuffer.length} bytes)`);
      return audioBuffer;

    } catch (error: any) {
      logger.error(`[Piper TTS] Erro: ${error.message}`);
      
      await this.cleanupFiles([outputFile, outputFile.replace('.wav', '.mp3')]);
      
      throw new Error(`Falha ao gerar áudio com Piper: ${error.message}`);
    }
  }

  private runPiperWithPipe(text: string, modelPath: string, outputFile: string, piperParams: string, timeout: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const args = ['--model', modelPath, '--output_file', outputFile];
      
      // Adicionar parâmetros extras
      if (piperParams.trim()) {
        const extraArgs = piperParams.trim().split(/\s+/);
        args.push(...extraArgs);
      }

      logger.debug(`[Piper TTS] Executando: piper ${args.join(' ')}`);

      const piper = spawn('piper', args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          ...process.env,
          // Forçar encoding UTF-8 para o Python/Piper
          PYTHONIOENCODING: 'utf-8',
          PYTHONUTF8: '1',
          LC_ALL: 'C.UTF-8',
          LANG: 'C.UTF-8'
        }
      });

      let stderr = '';
      let timeoutId: NodeJS.Timeout;

      // Timeout
      timeoutId = setTimeout(() => {
        piper.kill('SIGKILL');
        reject(new Error(`Timeout após ${timeout}ms`));
      }, timeout);

      piper.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      piper.on('close', async (code) => {
        clearTimeout(timeoutId);
        
        if (code !== 0) {
          reject(new Error(`Piper saiu com código ${code}: ${stderr}`));
          return;
        }

        try {
          const audioBuffer = await fs.readFile(outputFile);
          resolve(audioBuffer);
        } catch (err: any) {
          reject(new Error(`Erro ao ler arquivo de saída: ${err.message}`));
        }
      });

      piper.on('error', (err) => {
        clearTimeout(timeoutId);
        reject(new Error(`Erro ao executar Piper: ${err.message}`));
      });

      // Enviar texto via stdin com encoding UTF-8 explícito
      // Isso é crucial para caracteres acentuados em português
      piper.stdin.setDefaultEncoding('utf8');
      piper.stdin.write(text, 'utf8');
      piper.stdin.end();
    });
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
